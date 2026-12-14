import { z } from "zod";
import type { Goals } from "./model";
import { goalSchema } from "./validation";
import { applicable, itemById } from "./questions";
import { teachingStyles } from "./teaching-samples";

export const quizSteps = ["Test", "Score", "Skills", "Timeline", "Preferences"];
const index = z
  .number()
  .int()
  .min(0)
  .max(quizSteps.length - 1);
const courseGoals = goalSchema.refine((goals) => !goals.lessonFocus);
// A round is provisional until the learner chooses to use it. Keep only
// frozen question IDs and results, never the text or the distractor picked.
const quickRound = z
  .object({
    page: z.union([z.literal(0), z.literal(1), z.literal(2)]),
    items: z
      .array(z.object({ item: z.string(), correct: z.boolean().optional() }).strict())
      .min(1)
      .max(2),
    style: z.enum(teachingStyles).optional(),
  })
  .strict();
export type QuickRound = z.infer<typeof quickRound>;
const draftSchema = z
  .object({
    original: courseGoals.nullable(),
    answers: courseGoals,
    step: index,
    reached: index,
    round: quickRound.optional(),
  })
  .strict()
  .refine((d) => d.step <= d.reached)
  .refine(({ round, answers, step }) => {
    if (!round) return true;
    const { page, items } = round;
    return (
      step === 2 &&
      items.length > Math.min(page, 1) &&
      new Set(items.map((s) => s.item)).size === items.length &&
      items.every(({ item, correct }, i) => {
        const q = itemById(item);
        return (
          q && applicable(q, answers) && (correct !== undefined || (i === items.length - 1 && i >= page))
        );
      })
    );
  });

export type QuizDraft = z.infer<typeof draftSchema>;
const key = "bw.quiz";
export function readDraft(plan: Goals | null): QuizDraft | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const draft = draftSchema.safeParse(JSON.parse(raw));
    // A draft must never silently replace a plan that changed in another tab.
    return draft.success && JSON.stringify(draft.data.original) === JSON.stringify(plan)
      ? draft.data
      : null;
  } catch {
    return null;
  }
}
export function storeDraft(value: QuizDraft | null) {
  try {
    if (value) sessionStorage.setItem(key, JSON.stringify(value));
    else sessionStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
