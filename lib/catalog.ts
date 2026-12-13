import { activeStatuses, db, photoOf, teacherColumns, type TeacherRow } from "./server";
import { cutoff, responseLimit } from "./reservations";
import { bookingWindow, dateKey, wallClock } from "./schedule";
import { groupHistory, summariesQuery } from "./feedback-server";
import type { Catalog, Profile } from "./model";

export async function liveCatalog(): Promise<Catalog> {
  const now = Date.now();
  const [directory, slots, feedback] = await db.batch([
    db.prepare(
      "SELECT " + teacherColumns + " FROM teachers WHERE status='approved' ORDER BY submitted DESC",
    ),
    db
      .prepare(
        "WITH occupied AS (SELECT teacher,student,starts FROM reservations WHERE status IN " +
          activeStatuses +
          " AND starts BETWEEN ? AND ? AND (status!='requested' OR (created>? AND starts>?)))" +
          // Expose conflicts only for listed instructors. An active teacher who
          // studies with a paused instructor still needs their own slot blocked.
          " SELECT o.teacher,o.starts FROM occupied o JOIN teachers t ON t.id=o.teacher WHERE t.status='approved'" +
          " UNION SELECT t.id AS teacher,o.starts FROM occupied o JOIN teachers t ON t.owner=o.student WHERE t.status='approved'",
      )
      .bind(now, now + bookingWindow, now - responseLimit, now + cutoff),
    summariesQuery(now),
  ]);
  const history = groupHistory(feedback.results as Parameters<typeof groupHistory>[0]);
  const teachers = (directory.results as TeacherRow[]).map((row) => {
    const profile = JSON.parse(row.profile) as Profile;
    if (profile.closedDates?.length) {
      const today = dateKey(wallClock(now, profile.zone));
      profile.closedDates = profile.closedDates.filter((date) => date >= today);
    }
    return {
      ...profile,
      id: row.id,
      history: history.get(row.id),
      photo: photoOf(row),
    };
  });
  const busy: Record<string, number[]> = {};
  for (const { teacher, starts } of slots.results as { teacher: string; starts: number }[])
    (busy[teacher] ??= []).push(starts);
  return { teachers, busy };
}
