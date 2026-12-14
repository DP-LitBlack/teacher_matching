import { z } from "zod";
import type { Account, Profile } from "./model";
import { exams, skills } from "./model";
import { profileFields, teachingDraft } from "./validation";
import { sameReplies } from "./teaching-samples";
import { spokenKeys } from "./i18n/labels";

// Drafts can contain unfinished fields. Keep exactly the same bounds and
// enumerations as the public form, with empty values permitted until review.
const draftProfile = profileFields.extend({
  name: z.string().max(70),
  country: z.string().max(70),
  languages: z.string().max(120),
  bio: z.string().max(800),
  bioZh: z.string().max(800).optional(),
  qualification: z.string().max(85),
  demonstrations: z.array(teachingDraft).max(skills.length).optional(),
  years: z.number().finite().nullable(),
  rate: z.number().finite().nullable(),
  skills: z.array(z.enum(skills)).max(4),
  exams: z.array(z.enum(exams)).max(2),
  weekdays: z.array(z.number().int().min(0).max(6)).max(7),
  hours: z.array(z.number().int().min(0).max(23)).max(24),
});
const draftSchema = z
  .object({
    owner: z.string(),
    application: z.string().nullable(),
    version: z.number().nullable(),
    reviewBase: z.string().max(16000).optional(),
    step: z.number().int().min(0).max(2),
    reached: z.number().int().min(0).max(2),
    profile: draftProfile,
    photo: z
      .string()
      .max(220000)
      .regex(/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/)
      .nullable()
      .optional(),
  })
  .strict()
  .refine((d) => d.step <= d.reached);

export type TeacherDraft = { step: number; reached: number; profile: Profile; photo?: string | null };
export type PracticeDraft = { teacherId: string; value: TeacherDraft };
const key = "bw.application";
type Owner = Pick<Account, "email" | "application">;
// A reply review can finish while a teacher has an unrelated profile draft.
// Only carry that draft forward when all other public fields still match
// and the draft left the prior replies untouched. Never copy private reviews.
function reviewBase(account: Owner, draft: Profile) {
  const live = account.application;
  if (!live || live.status !== "approved") return;
  const { demonstrations, ...fields } = live.profile;
  if (!sameReplies(demonstrations, draft.demonstrations)) return;
  return JSON.stringify(fields);
}
export function writeTeacherDraft(account: Owner, draft: TeacherDraft | null) {
  try {
    if (!draft) sessionStorage.removeItem(key);
    else
      sessionStorage.setItem(
        key,
        JSON.stringify({
          owner: account.email,
          application: account.application?.id ?? null,
          version: account.application?.submitted ?? null,
          reviewBase: reviewBase(account, draft.profile),
          ...draft,
        }),
      );
    return true;
  } catch {
    return false;
  }
}
export function clearTeacherDraft() {
  try {
    sessionStorage.removeItem(key);
  } catch {}
}

export function readTeacherDraft(account: Owner): TeacherDraft | null {
  try {
    const saved = sessionStorage.getItem(key);
    if (!saved) return null;
    const result = draftSchema.safeParse(JSON.parse(saved));
    if (
      !result.success ||
      result.data.owner !== account.email ||
      result.data.application !== (account.application?.id ?? null)
    ) {
      clearTeacherDraft();
      return null;
    }
    const { step, reached, photo, profile: p } = result.data;
    const profile: Profile = { ...p, rate: p.rate ?? NaN, years: p.years ?? NaN };
    const live = account.application;
    if (result.data.version !== (live?.submitted ?? null)) {
      if (
        !live ||
        result.data.version === null ||
        result.data.version >= live.submitted ||
        !result.data.reviewBase ||
        result.data.reviewBase !== reviewBase(account, live.profile)
      ) {
        clearTeacherDraft();
        return null;
      }
      const replies = live.profile.demonstrations?.filter((item) => profile.skills.includes(item.skill));
      profile.demonstrations = replies?.length ? replies : undefined;
    }
    return { profile, step: Math.min(step, firstIncomplete(profile)), reached, photo };
  } catch {
    return null;
  }
}
// Leaving the introduction blank opts into a facts-only summary. The public
// profile schema still requires complete text before submission.
export const aboutFields = profileFields
  .pick({ name: true, country: true, languages: true, bio: true, bioZh: true })
  .extend({
    bio: z.preprocess(
      (v) => (typeof v === "string" && !v.trim() ? undefined : v),
      profileFields.shape.bio.optional(),
    ),
  })
  .strip();
export const teachingFields = profileFields
  .pick({
    qualification: true,
    years: true,
    rate: true,
    exams: true,
    skills: true,
    demonstrations: true,
  })
  .strip();

export function firstIncomplete(p: Profile) {
  if (!aboutFields.safeParse(p).success || !spokenKeys(p.languages).length) return 0;
  return teachingFields.safeParse(p).success ? 2 : 1;
}
