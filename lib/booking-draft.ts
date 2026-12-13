import { z } from "zod";
import type { Goals, Teacher } from "./model";
import { goalSchema, validZone } from "./validation";

// A sign-in redirect can outlast a calendar update or an edit in another tab.
// Keep only the selected offer, never the student's name, notes or consent.
const key = "bw.booking";
const start = z.number().int().positive().max(8_640_000_000_000_000);
const offer = z
  .object({
    id: z.string().uuid(),
    kind: z.enum(["course", "lesson"]),
    starts: start,
    zone: validZone,
    expectedRate: z.number().int().min(5).max(500),
    goals: goalSchema.nullable(),
    separate: z.boolean(),
    proposedStarts: z.array(start).min(2).max(24).optional(),
  })
  .strict()
  .refine((d) =>
    d.kind === "course"
      ? d.goals && !d.goals.lessonFocus && d.proposedStarts?.[0] === d.starts
      : !d.proposedStarts,
  );

export function clearBookingDraft() {
  try {
    sessionStorage.removeItem(key);
  } catch {}
}

export function storeBookingDraft(value: z.input<typeof offer>) {
  clearBookingDraft();
  try {
    sessionStorage.setItem(key, JSON.stringify(offer.parse(value)));
  } catch {
    // Sign-in is still available when the browser blocks tab storage.
  }
}

export function takeBookingDraft(teachers: Teacher[], plan: Goals | null, ownId?: string) {
  let raw: string | null;
  try {
    raw = sessionStorage.getItem(key);
  } catch {
    return;
  }
  if (!raw) return;
  clearBookingDraft();
  let draft: z.output<typeof offer>;
  try {
    draft = offer.parse(JSON.parse(raw));
  } catch {
    return { error: "We couldn't restore your booking. Please choose a time again." } as const;
  }
  const teacher = teachers.find((t) => t.id === draft.id && !t.sample);
  if (!teacher) return { error: "This teacher is no longer listed. Choose another teacher." } as const;
  if (teacher.id === ownId) return { error: "You can’t book your own lesson." } as const;
  if (teacher.rate !== draft.expectedRate)
    return {
      error: "This teacher’s price has changed. Reopen their profile for the current price.",
    } as const;
  const { goals, kind, starts, zone, proposedStarts } = draft;
  if (goals) {
    const { lessonFocus, lessonTopic, ...original } = goals;
    // The single-lesson selection is local to checkout. All other answers
    // must still describe the learner's current plan after sign-in.
    if (JSON.stringify(original) !== JSON.stringify(plan))
      return {
        error:
          "Your study plan changed while you signed in. Review your current plan and choose a time again.",
      } as const;
  }
  return {
    teacher,
    goals,
    separate: !goals && draft.separate,
    resume: { kind, starts, zone, proposedStarts },
  };
}
