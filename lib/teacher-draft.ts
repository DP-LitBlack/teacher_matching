import { z } from "zod";
import type { Account, Profile } from "./model";
import { exams, skills } from "./model";
import { profileFields, teachingDraft } from "./validation";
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
      result.data.application !== (account.application?.id ?? null) ||
      result.data.version !== (account.application?.submitted ?? null)
    ) {
      clearTeacherDraft();
      return null;
    }
    const { step, reached, photo, profile: p } = result.data;
    const profile: Profile = { ...p, rate: p.rate ?? NaN, years: p.years ?? NaN };
    return { profile, step: Math.min(step, firstIncomplete(profile)), reached, photo };
  } catch {
    return null;
  }
}
const about = profileFields
  .pick({ name: true, country: true, languages: true, bio: true, bioZh: true })
  .strip();
const teaching = profileFields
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
  if (!about.safeParse(p).success || !spokenKeys(p.languages).length) return 0;
  return teaching.safeParse(p).success ? 2 : 1;
}
