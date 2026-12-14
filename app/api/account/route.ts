import { expiryParams } from "@/lib/reservations";
import { lessonTime } from "@/lib/schedule";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import {
  applicationOf,
  bookingOf,
  bookingQuery,
  canPay,
  db,
  handle,
  isReviewer,
  json,
  applicationColumns,
  type BookingRow,
  type TeacherRow,
} from "@/lib/server";

export const dynamic = "force-dynamic";

export const GET = handle(async () => {
  const me = await getChatGPTUser();
  if (!me) return json({ account: null });
  const now = Date.now();
  // Long histories of completed or cancelled lessons must not crowd active
  // requests out of the result before the inbox can sort them. Keep proposed
  // dates after lesson one visible to both sides without treating them as holds.
  const bookingsFor = (asTeacher: boolean) =>
    db
      .prepare(
        bookingQuery +
          (asTeacher ? " WHERE t.owner=? " : " WHERE r.student=? ") +
          " ORDER BY CASE WHEN r.status='requested' AND r.created>? AND r.starts>? THEN 0 " +
          " WHEN r.status IN ('accepted','checkout','paid') AND r.starts>? THEN 0 " +
          " WHEN r.status IN ('accepted','checkout','paid') AND json_extract(c.starts_json,'$[#-1]')>? THEN 1 " +
          " ELSE 2 END, r.created DESC LIMIT ?",
      )
      .bind(me.userId, ...expiryParams(now), now - lessonTime, now, asTeacher ? 200 : 100);
  const [teacher, bookings, teaching] = await db.batch([
    db.prepare("SELECT " + applicationColumns + " FROM teachers WHERE owner=?").bind(me.userId),
    bookingsFor(false),
    bookingsFor(true),
  ]);
  return json({
    account: {
      name: me.displayName,
      email: me.email,
      reviewer: isReviewer(me.email),
      payments: canPay(),
      application: teacher.results.length ? applicationOf(teacher.results[0] as TeacherRow) : null,
      bookings: (bookings.results as BookingRow[]).map((r) => bookingOf(r, false)),
      teaching: (teaching.results as BookingRow[]).map((r) => bookingOf(r, true)),
    },
  });
});
