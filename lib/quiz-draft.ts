import { z } from "zod";
import type { Goals } from "./model";
import { goalSchema } from "./validation";

export const quizSteps = ["Test", "Score", "Skills", "Timeline", "Preferences"];
const index = z
  .number()
  .int()
  .min(0)
  .max(quizSteps.length - 1);
const courseGoals = goalSchema.refine((goals) => !goals.lessonFocus);
const draftSchema = z
  .object({
    original: courseGoals.nullable(),
    answers: courseGoals,
    step: index,
    reached: index,
  })
  .strict()
  .refine((d) => d.step <= d.reached);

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
