import { z } from "zod";
import { maxDaysOff } from "./schedule";
import { teachingStyles, exampleLimit, exampleMinimum, translationMinimum } from "./teaching-samples";
import { hasContact, noteSchema } from "./lesson-note";
import { spokenKeys } from "./i18n/labels";
import { dimensions, methods, topics, stages, emphases, topicFits, teacherTopics } from "./learning";
import { applicable, checkSize, itemById, validItemSequence } from "./questions";
import { overallBand } from "./needs";
import { exams, skills, dayParts } from "./model";

export const validZone = z
  .string()
  .min(1)
  .max(64)
  .refine((zone) => {
    try {
      new Intl.DateTimeFormat("en-US", { timeZone: zone });
      return true;
    } catch {
      return false;
    }
  }, "Please choose a valid time zone.");
const band = z.number().min(1).max(9).multipleOf(0.5);
const sections = z
  .object({
    Writing: band.optional(),
    Speaking: band.optional(),
    Reading: band.optional(),
    Listening: band.optional(),
  })
  .strict();
const unique = (values: unknown[]) => new Set(values).size === values.length;
const preference = z.object({ skill: z.enum(skills), style: z.enum(teachingStyles) }).strict();
export const teachingDraft = preference.extend({
  reply: z.string().max(exampleLimit),
  replyZh: z.string().max(exampleLimit).optional(),
});
const anonymous = (text: string) => !hasContact(text);
export const teachingExample = teachingDraft.extend({
  reply: z.string().trim().min(exampleMinimum).max(exampleLimit).refine(anonymous),
  replyZh: z.string().trim().min(translationMinimum).max(exampleLimit).refine(anonymous).optional(),
});
export const goalSchema = z
  .object({
    exam: z.enum([...exams, "Undecided"]),
    current: band.nullable(),
    target: band,
    focus: z.array(z.enum(skills)).max(2).refine(unique),
    deadline: z.union([z.literal(0), z.literal(2), z.literal(4), z.literal(8), z.literal(12)]),
    pace: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    when: z.enum([...dayParts, "Flexible", "Weekends"]),
    budget: z.union([z.literal(0), z.number().int().min(5).max(500)]),
    zone: validZone,
    sections: sections.optional(),
    lessonFocus: z.enum(skills).optional(),
    lessonTopic: z.enum(topics).optional(),
    minimum: band.optional(),
    minimums: sections.optional(),
    topics: z.array(z.enum(topics)).max(4).refine(unique).optional(),
    methods: z.array(z.enum(methods)).max(2).refine(unique).optional(),
    methodPriority: z.enum(methods).optional(),
    feedbackStyle: preference.optional(),
    evidence: z
      .array(z.object({ item: z.string().min(1).max(32), correct: z.boolean().nullable() }).strict())
      .max(checkSize)
      .refine(validItemSequence)
      .optional(),
    spoken: z.string().trim().min(1).max(120).optional(),
    studyDays: z.array(z.number().int().min(0).max(6)).max(7).refine(unique).optional(),
    courseBudget: z.number().int().min(5).max(12000).optional(),
    minutes: z.union([z.literal(15), z.literal(30), z.literal(45), z.literal(60)]).optional(),
    emphasis: z.enum(emphases).optional(),
  })
  .strict()
  .refine(
    (g) =>
      !g.lessonTopic ||
      (g.lessonFocus === dimensions[g.lessonTopic].area && topicFits(g.lessonTopic, g.exam)),
    "Choose a lesson topic that fits the skill and test.",
  )
  .refine(
    (g) => g.topics?.every((t) => topicFits(t, g.exam)) ?? true,
    "Choose a topic for your test type.",
  )
  .refine(
    (g) =>
      g.evidence?.every((r) => {
        const q = itemById(r.item);
        return q && applicable(q, g);
      }) ?? true,
    "This skill check belongs to a different test.",
  )
  .refine(
    (g) => !g.methodPriority || (g.methods?.length === 2 && g.methods.includes(g.methodPriority)),
    "Choose which of your two feedback preferences matters most.",
  )
  .transform((g) => ({ ...g, current: overallBand(g.sections) ?? g.current }));

const hourList = z
  .array(z.number().int().min(0).max(23))
  .max(24)
  .refine(unique, "Choose different start times.");
const weeklyHours = z.record(z.enum(["0", "1", "2", "3", "4", "5", "6"]), hourList);
const short = z.string().trim().min(2, "Enter at least two characters.").max(70);
const privateText = "Remove contact details and links from your public profile.";
export const bioMinimum = (text: string) =>
  (text.match(/\p{Script=Han}/gu)?.length ?? 0) >= 10 ? 20 : 60;
export const profileFields = z
  .object({
    name: short.refine(anonymous, privateText),
    country: short.refine(anonymous, privateText),
    languages: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .refine(anonymous, privateText)
      .refine((v) => spokenKeys(v).length > 0, "List at least one language you speak."),
    qualification: z.string().trim().min(2).max(85).refine(anonymous, privateText),
    years: z.number().int().min(0).max(75),
    exams: z.array(z.enum(exams)).min(1, "Select a test type.").max(2).refine(unique),
    skills: z.array(z.enum(skills)).min(1, "Select a skill.").max(4).refine(unique),
    demonstrations: z
      .array(teachingExample)
      .max(skills.length)
      .refine((items) => unique(items.map((item) => item.skill)))
      .optional(),
    expertise: z.array(z.enum(topics)).max(6).refine(unique).optional(),
    methods: z.array(z.enum(methods)).max(3).refine(unique).optional(),
    levels: z.array(z.enum(stages)).max(3).refine(unique).optional(),
    rate: z.number().int().min(5, "Lesson price must be at least $5.").max(500),
    bio: z
      .string()
      .trim()
      .max(800)
      .refine(anonymous, privateText)
      .refine(
        (v) => v.length >= bioMinimum(v),
        "Use 60 characters for English or 20 for Chinese, or leave this blank for a draft.",
      ),
    bioZh: z
      .string()
      .trim()
      .min(20, "Enter at least 20 characters for the Chinese introduction.")
      .max(800)
      .refine(anonymous, privateText)
      .optional(),
    zone: validZone,
    weekdays: z
      .array(z.number().int().min(0).max(6))
      .min(1, "Select at least one day.")
      .max(7)
      .refine(unique),
    closedDates: z.array(z.string().date()).max(maxDaysOff).refine(unique).optional(),
    customHours: weeklyHours.optional(),
    hours: z
      .array(z.number().int().min(0).max(23))
      .min(1, "Select at least one start time.")
      .max(24)
      .refine(unique),
  })
  .strict();

const hasStartTimes = (p: Pick<z.infer<typeof profileFields>, "weekdays" | "customHours">) =>
  Object.entries(p.customHours ?? {}).every(
    ([key, values]) => p.weekdays.includes(Number(key)) && !!values?.length,
  );
const missingHours = "Choose at least one time for each teaching day.";
export const scheduleSchema = profileFields
  .pick({ weekdays: true, hours: true, zone: true, customHours: true, closedDates: true })
  .refine(hasStartTimes, missingHours);
export const profileSchema = profileFields
  .refine(hasStartTimes, missingHours)
  .refine(
    (p) => p.demonstrations?.every((item) => p.skills.includes(item.skill)) ?? true,
    "Include examples only for skills you teach.",
  )
  .refine(
    (p) => p.expertise?.every((t) => teacherTopics(p.skills, p.exams).includes(t)) ?? true,
    "Each specialty must match a skill and test type that you teach.",
  );

export const bookingSchema = z
  .object({
    teacherId: z.string().uuid(),
    starts: z.number().int().positive(),
    goals: goalSchema.nullable(),
    studentName: short,
    studentNote: noteSchema.optional(),
    displayZone: validZone.optional(),
    kind: z.enum(["lesson", "course"]),
    proposedStarts: z.array(z.number().int().positive()).min(2).max(24).optional(),
    expectedRate: z.number().int().min(5).max(500),
    consent: z.literal(true),
  })
  .strict()
  .refine(
    (b) => b.kind === "course" || !b.proposedStarts,
    "Suggested dates can only be included with a course.",
  )
  .refine(
    (b) => b.kind === "lesson" || !b.goals?.lessonFocus,
    "A focused lesson cannot be submitted as a course.",
  );
