import { z } from "zod";
import { courseDates } from "@/lib/course-calendar";
import { noteSchema } from "@/lib/lesson-note";
import { singleLessonTitle } from "@/lib/model";
import {
  activeStatuses,
  db,
  getTeacher,
  handle,
  identity,
  json,
  Problem,
  readBody,
  bookingQuery,
  type BookingRow,
} from "@/lib/server";
import { findMatches, type Recommendation } from "@/lib/match";
import type { Profile } from "@/lib/model";
import { availableSlots, bookingWindow, lessonTime } from "@/lib/schedule";
import { bookingSchema } from "@/lib/validation";
import {
  cutoff,
  responseLimit,
  expireSql,
  expiryParams,
  holdParams,
  holdSql,
  nextStatus,
  validStart,
} from "@/lib/reservations";

export const dynamic = "force-dynamic";

export const POST = handle(async (req) => {
  const user = await identity();
  const {
    teacherId,
    starts,
    goals,
    kind,
    studentName,
    studentNote,
    displayZone,
    expectedRate,
    proposedStarts,
  } = bookingSchema.parse(await readBody(req));
  const t = await getTeacher(teacherId);
  if (!t || t.status !== "approved")
    throw new Problem(409, "This teacher is no longer listed. Choose another teacher.");
  if (user.userId === t.owner) throw new Problem(403, "You can’t book your own lesson.");
  const profile: Profile = JSON.parse(t.profile);
  const now = Date.now();
  if (profile.rate !== expectedRate)
    throw new Problem(
      409,
      "This teacher’s price has changed. Reopen their profile for the current price.",
    );
  if (!validStart(starts, now) || !availableSlots(profile, now).includes(starts))
    throw new Problem(409, "That time is no longer available. Please choose a different time.");
  if (kind === "course" && !goals)
    throw new Problem(400, "Please get a study plan before booking a course.");
  let course: Recommendation | null = null;
  let proposal: number[] | undefined;
  if (goals) {
    const holds = await db
      .prepare(
        "SELECT r.starts FROM reservations r JOIN teachers t ON r.teacher=t.id WHERE r.status IN " +
          activeStatuses +
          " AND r.starts BETWEEN ? AND ? AND (r.status!='requested' OR (r.created>? AND r.starts>?))" +
          " AND (r.teacher=? OR r.student=? OR r.student=? OR t.owner=?)",
      )
      .bind(
        now,
        now + bookingWindow + lessonTime,
        now - responseLimit,
        now + cutoff,
        teacherId,
        user.userId,
        t.owner,
        user.userId,
      )
      .all<{ starts: number }>();
    const busy = holds.results.map((c) => c.starts);
    const report = findMatches([{ ...profile, id: teacherId }], goals, now, { [teacherId]: busy });
    // The client already resolves specialist bookings before review.
    // Reassigning the skill here could turn a stale request into another lesson.
    if (!profile.skills.includes(report.plan.curriculum[0].units[0].skill))
      throw new Problem(
        409,
        "This teacher no longer teaches the skill for your first lesson. Review your plan and choose another teacher.",
      );
    const match = report.matches[0];
    if (!match || !match.slots.includes(starts))
      throw new Problem(
        409,
        "This time or teacher no longer matches your preferences. Review your plan.",
      );
    if (kind === "course") {
      if (!match.canCourse || !match.courseSlots.includes(starts))
        throw new Problem(
          409,
          "This full course no longer fits the teacher’s skills, schedule or your deadline. Refresh the plan to see other options.",
        );
      course = report.plan;
      // Compute the private snapshot from the current calendars. The optional
      // client copy detects changes since review and is never trusted as input.
      proposal = courseDates(match, goals, now, starts, busy);
      if (
        proposal.length !== course.lessons ||
        (proposedStarts &&
          (proposedStarts.length !== proposal.length ||
            proposal.some((s, i) => proposedStarts[i] !== s)))
      ) {
        throw new Problem(409, "The proposed dates changed. Go back and review the updated schedule.");
      }
    }
  }
  const id = crypto.randomUUID();
  const params = holdParams({
    id,
    teacherId,
    teacherName: profile.name,
    version: t.submitted,
    student: user.userId,
    studentName,
    email: user.email,
    starts,
    rate: profile.rate,
    lessons: course?.lessons ?? 1,
    title: course?.title ?? singleLessonTitle(goals),
    goals: goals ? JSON.stringify(goals) : null,
    now,
  });
  // The collision check and insert run in the same database statement.
  const [, result] = await db.batch([
    db.prepare(expireSql).bind(...expiryParams(now)),
    db.prepare(holdSql).bind(...params),
    ...(proposal
      ? [
          db
            .prepare(
              "INSERT INTO course_proposals (booking,starts_json) SELECT id,? FROM reservations WHERE id=? AND student=?",
            )
            .bind(JSON.stringify(proposal), id, user.userId),
        ]
      : []),
    ...(displayZone
      ? [
          db
            .prepare(
              "INSERT INTO booking_zones (booking,zone) SELECT id,? FROM reservations WHERE id=? AND student=?",
            )
            .bind(displayZone, id, user.userId),
        ]
      : []),
    ...(studentNote
      ? [
          db
            .prepare(
              "INSERT INTO lesson_notes (booking,author,body) SELECT id,'student',? FROM reservations WHERE id=? AND student=?",
            )
            .bind(studentNote, id, user.userId),
        ]
      : []),
  ]);
  if (!result.meta.changes)
    throw new Problem(
      409,
      "This slot conflicts with an existing booking or the teacher’s schedule has changed. Please choose another time.",
    );
  return json({ id, status: "requested" }, 201);
});

export const PATCH = handle(async (req) => {
  const user = await identity();
  const { id, action, teacherNote } = z
    .object({
      id: z.string().uuid(),
      action: z.enum(["accept", "decline", "cancel"]),
      teacherNote: noteSchema.optional(),
    })
    .strict()
    .refine((data) => data.teacherNote === undefined || data.action === "accept")
    .parse(await readBody(req));
  const now = Date.now();
  await db
    .prepare(expireSql)
    .bind(...expiryParams(now))
    .run();
  const row = await db
    .prepare(bookingQuery + " WHERE r.id=? AND (r.student=? OR t.owner=?)")
    .bind(id, user.userId, user.userId)
    .first<BookingRow>();
  if (!row) throw new Problem(404, "Booking not found.");
  const next = nextStatus(row.status, action, row.owner === user.userId, row.starts, now);
  if (!next)
    throw new Problem(
      409,
      "You can’t make that change to this booking. Refresh to see its current status.",
    );
  // Only the accepting teacher can add preparation. Check the old status in the
  // same transaction, so a stale acceptance cannot attach a note after another reply.
  const results = await db.batch([
    ...(teacherNote && next === "accepted"
      ? [
          db
            .prepare(
              "INSERT INTO lesson_notes (booking,author,body) SELECT id,'teacher',? FROM reservations WHERE id=? AND status='requested'",
            )
            .bind(teacherNote, id),
        ]
      : []),
    db.prepare("UPDATE reservations SET status=? WHERE id=? AND status=?").bind(next, id, row.status),
  ]);
  const result = results[results.length - 1];
  if (!result.meta.changes) throw new Problem(409, "The booking has already changed. Please refresh.");
  return json({ status: next });
});
