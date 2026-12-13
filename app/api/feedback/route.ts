import { z } from "zod";
import {
  handle,
  identity,
  Problem,
  db,
  readBody,
  json,
  bookingQuery,
  type BookingRow,
} from "@/lib/server";
import { goalSchema } from "@/lib/validation";
import { canRespond } from "@/lib/feedback";
import { firstLessonSkill } from "@/lib/course";
import type { Profile } from "@/lib/model";

export const dynamic = "force-dynamic";
const key = z.object({ id: z.string().uuid() }).strict();
const input = key.extend({
  usefulness: z.union([z.literal(-1), z.literal(0), z.literal(1)]),
  attended: z.literal(true),
});

export const POST = handle(async (req) => {
  const me = await identity();
  const { id, usefulness } = input.parse(await readBody(req, 1024));
  const row = await db
    .prepare(bookingQuery + " WHERE r.id=? AND r.student=? AND t.owner!=?")
    .bind(id, me.userId, me.userId)
    .first<BookingRow>();
  if (!row) throw new Problem(404, "Booking not found.");
  const now = Date.now();
  const goals = row.goals ? goalSchema.parse(JSON.parse(row.goals)) : null;
  if (!goals || !canRespond({ ...row, goals }, now))
    throw new Problem(409, "You can respond for 90 days after your scheduled lesson ends.");
  // Derive the test and first lesson skill from the booked plan. The caller cannot
  // choose a teacher, change the cohort or set their own response date.
  const skill = firstLessonSkill(goals);
  const teacher = JSON.parse(row.teacher_profile) as Profile;
  if (!teacher?.skills.includes(skill))
    throw new Problem(409, "This teacher does not list the skill from your first lesson.");
  const written = await db
    .prepare(
      `
  INSERT INTO lesson_feedback (booking,exam,skill,usefulness,submitted)
   SELECT id,?,?,?,? FROM reservations WHERE id=? AND student=? AND status IN ('accepted','paid')
   ON CONFLICT(booking) DO UPDATE SET skill=excluded.skill, usefulness=excluded.usefulness, submitted=excluded.submitted
 `,
    )
    .bind(goals.exam, skill, usefulness, now, id, me.userId)
    .run();
  if (!written.meta.changes) throw new Problem(409, "This booking has changed. Refresh and try again.");
  return json({ saved: true });
});
export const DELETE = handle(async (req) => {
  const me = await identity();
  const { id } = key.parse(await readBody(req, 1024));
  const result = await db
    .prepare(
      "DELETE FROM lesson_feedback WHERE booking=? AND booking IN (SELECT id FROM reservations WHERE student=?)",
    )
    .bind(id, me.userId)
    .run();
  if (!result.meta.changes) throw new Problem(404, "Response not found.");
  return json({ removed: true });
});
