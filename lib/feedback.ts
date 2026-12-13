import type { Goals, Reservation, Skill, Teacher } from "./model";
import { day, lessonTime } from "./schedule";

export type Usefulness = -1 | 0 | 1;
export type History = {
  exam: Goals["exam"];
  skill: Skill;
  group: "5–9" | "10–24" | "25–49" | "50+";
  points: number;
};
export const sampleMinimum = 5;
export const responsePeriod = 90 * day;
export const historyPeriod = 365 * day;
export const maxEffect = 4;

export function canRespond(r: Pick<Reservation, "goals" | "status" | "starts">, now: number) {
  const sinceEnd = now - r.starts - lessonTime;
  return (
    !!r.goals && ["accepted", "paid"].includes(r.status) && sinceEnd >= 0 && sinceEnd <= responsePeriod
  );
}

// Each learner contributes just the latest response for this teacher, exam and
// skill. Treat "partly" as half helpful. A Beta(4,4) prior pulls small samples
// toward a neutral effect. Publish only bucketed support and rounded effects.
export function summarize(
  exam: Goals["exam"],
  skill: Skill,
  n: number,
  net: number,
): History | undefined {
  if (n < sampleMinimum || Math.abs(net) > n || !Number.isInteger(net) || !Number.isInteger(n)) return;
  const points = Math.sign(net) * Math.round((maxEffect * Math.abs(net)) / (n + 8)) || 0;
  const group = n < 10 ? "5–9" : n < 25 ? "10–24" : n < 50 ? "25–49" : "50+";
  return { exam, skill, group, points };
}
export const relevantHistory = (teacher: Teacher, goals: Goals, skill: Skill) =>
  teacher.skills.includes(skill)
    ? teacher.history?.find((h) => h.exam === goals.exam && h.skill === skill)
    : undefined;
export const signed = (x: number) => (x > 0 ? "+" : "") + x;
export const responseLabels = ["No", "Partly", "Yes"] as const;
