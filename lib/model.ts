import type { TeachingExample, StylePreference, ReplyReview } from "./teaching-samples";
import type { History, Usefulness } from "./feedback";
import type { Emphasis, Method, SectionBands, Signal, Stage, Topic } from "./learning";

export const exams = ["Academic", "General Training"] as const;
export const skills = ["Speaking", "Writing", "Reading", "Listening"] as const;
export const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
export const dayParts = ["Morning", "Afternoon", "Evening"] as const;
export type Exam = (typeof exams)[number];
export type Skill = (typeof skills)[number];
export type DayPart = (typeof dayParts)[number];

export interface Goals {
  exam: Exam | "Undecided";
  current: number | null;
  target: number;
  focus: Skill[]; // Empty means balanced practice across all four sections.
  deadline: 2 | 4 | 8 | 12 | 0;
  pace: 1 | 2 | 3;
  when: DayPart | "Weekends" | "Flexible";
  budget: number; // 0 means no cap.
  sections?: SectionBands;
  lessonFocus?: Skill; // Only set on an explicit single-lesson request.
  lessonTopic?: Topic;
  minimum?: number;
  minimums?: SectionBands;
  topics?: Topic[];
  methods?: Method[];
  methodPriority?: Method;
  feedbackStyle?: StylePreference;
  evidence?: Signal[];
  studyDays?: number[];
  spoken?: string; // Explicit requirement, independent of the interface language.
  courseBudget?: number;
  minutes?: 15 | 30 | 45 | 60;
  emphasis?: Emphasis;
  zone: string;
}

export type Profile = {
  name: string;
  country: string;
  languages: string;
  qualification: string;
  years: number;
  exams: Exam[];
  skills: Skill[];
  expertise?: Topic[];
  demonstrations?: TeachingExample[];
  methods?: Method[];
  levels?: Stage[];
  rate: number;
  bio: string;
  bioZh?: string;
  zone: string;
  weekdays: number[];
  hours: number[];
  closedDates?: string[]; // Local calendar dates skipped without changing the weekly schedule.
  customHours?: Partial<Record<number, number[]>>; // Replaces the regular hours on a selected weekday.
};

export type Teacher = Profile & {
  id: string;
  portrait?: number;
  history?: History[];
  sample?: boolean;
  photo?: string;
};

export type ApplicationStatus = "pending" | "approved" | "declined" | "paused";
export type Application = {
  id: string;
  profile: Profile;
  status: ApplicationStatus;
  submitted: number;
  replyReview?: ReplyReview;
  photo?: string;
  email: string;
};
export type ReservationStatus =
  | "requested"
  | "accepted"
  | "checkout"
  | "paid"
  | "declined"
  | "cancelled"
  | "expired";
export type Reservation = {
  id: string;
  teacherId: string;
  teacherName: string;
  studentName: string;
  contact: string | null;
  starts: number;
  status: ReservationStatus;
  displayZone?: string;
  proposedStarts?: number[];
  studentNote?: string;
  teacherNote?: string;
  rate: number;
  lessons: number;
  course: string;
  goals: Goals | null;
  response?: Usefulness;
  feedbackSkill?: Skill;
  created: number;
};
export type Account = {
  name: string;
  email: string;
  reviewer: boolean;
  payments: boolean;
  application: Application | null;
  teaching: Reservation[];
  bookings: Reservation[];
};
export type Catalog = {
  teachers: Teacher[];
  busy: Record<string, number[]>;
};

export const generalZone = "America/Chicago";
// Some engines still enumerate older IANA links. Prefer the current city
// names when both spellings resolve and preserve already-saved identifiers.
const aliases: Record<string, string> = {
  "Asia/Calcutta": "Asia/Kolkata",
  "Asia/Katmandu": "Asia/Kathmandu",
  "Asia/Saigon": "Asia/Ho_Chi_Minh",
  "Europe/Kiev": "Europe/Kyiv",
  "Asia/Rangoon": "Asia/Yangon",
};
export function preferredZone(zone: string) {
  const current = aliases[zone];
  if (!current) return zone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: current });
    return current;
  } catch {
    return zone;
  }
}
export function browserZone() {
  return preferredZone(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC");
}
export const exampleGoals: Goals = {
  exam: "Academic",
  current: 6,
  target: 7,
  focus: ["Writing", "Speaking"],
  deadline: 8,
  pace: 2,
  when: "Flexible",
  budget: 35,
  zone: generalZone,
};
// Hold all goals constant except the section results in the demo experiment.
export const demoGoals: Goals = {
  ...exampleGoals,
  sections: { Writing: 5, Speaking: 6, Reading: 6.5, Listening: 6.5 },
  minimum: 6.5,
  methods: ["marking", "mock"],
  minutes: 30,
};
export const singleLessonTitle = (g: Goals | null | undefined) =>
  g?.lessonFocus
    ? g.lessonFocus + " focus lesson"
    : g?.current === null
      ? "IELTS level check"
      : "One-to-one IELTS lesson";
export const bandLabel = (score: number | null) => (score === null ? "Unsure" : score.toFixed(1));
export const firstName = (name: string) => name.trim().split(/\s+/)[0];
export const focusLabel = (goals: Goals) => goals.focus.join(" & ") || "All four skills";
export const examLabel = (goals: Goals) =>
  goals.exam === "Undecided" ? "IELTS" : "IELTS " + goals.exam;
export const dateLabel = (starts: number, zone: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", { ...options, timeZone: zone }).format(new Date(starts));
export const slotLabel = (starts: number, zone: string) =>
  dateLabel(starts, zone, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
export const zoneLabel = (zone: string) =>
  preferredZone(zone).replaceAll("_", " ").replaceAll("/", " / ");

export type DemoLesson = {
  status: "requested" | "accepted" | "declined" | "cancelled";
  proposedStarts?: number[];
  studentNote?: string;
  teacherNote?: string;
  created: number;
  displayZone: string;
  teacher: Teacher;
  goals: Goals;
  starts: number;
  course: string;
  lessons: number;
};
