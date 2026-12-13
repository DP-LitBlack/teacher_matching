import { db } from "./server";
import { historyPeriod, sampleMinimum, summarize, type History } from "./feedback";
import type { Goals, Skill } from "./model";

// Perform suppression server-side. A public catalog must never contain an
// attendee identity, an individual answer, or counts for a small group.
export function summariesQuery(now: number) {
  return db
    .prepare(
      `
  WITH ranked AS (
   SELECT r.teacher, f.exam, f.skill, f.usefulness,
     ROW_NUMBER() OVER (
       PARTITION BY r.teacher,r.student,f.exam,f.skill ORDER BY r.starts DESC,f.booking DESC
     ) AS ordinal
   FROM lesson_feedback f
   JOIN reservations r ON r.id=f.booking
   JOIN teachers t ON t.id=r.teacher
   WHERE f.submitted>=? AND r.starts>=? AND t.status='approved'
    AND r.student!=t.owner AND r.status IN ('accepted','paid')
  )
  SELECT teacher, exam, skill, COUNT(*) AS n, SUM(usefulness) AS net
  FROM ranked WHERE ordinal=1 GROUP BY teacher, exam, skill HAVING COUNT(*)>=?
 `,
    )
    .bind(now - historyPeriod, now - historyPeriod, sampleMinimum);
}
type SummaryRow = { teacher: string; exam: Goals["exam"]; skill: Skill; n: number; net: number };
export function groupHistory(rows: SummaryRow[]) {
  const byTeacher = new Map<string, History[]>();
  for (const r of rows) {
    const summary = summarize(r.exam, r.skill, r.n, r.net);
    if (summary) byTeacher.set(r.teacher, [...(byTeacher.get(r.teacher) ?? []), summary]);
  }
  return byTeacher;
}
