import { bookingLead, bookingWindow, day, lessonTime } from "./schedule";
import type { ReservationStatus } from "./model";

// A request only temporarily holds a time while the teacher responds.
// Accepted bookings persist, including while a hosted checkout is open.
export const responseLimit = 2 * day;
export const cutoff = bookingLead / 3;
export function expiresAt(starts: number, created: number) {
  return Math.min(starts - cutoff, created + responseLimit);
}

export type Decision = "accept" | "decline" | "cancel";
export function nextStatus(
  status: ReservationStatus,
  action: Decision,
  asTeacher: boolean,
  starts: number,
  now: number,
): ReservationStatus | null {
  if (now >= starts) return null;
  if (asTeacher && status === "requested" && action === "accept") return "accepted";
  if (asTeacher && status === "requested" && action === "decline") return "declined";
  if (action === "cancel" && (status === "accepted" || (!asTeacher && status === "requested")))
    return "cancelled";
  return null;
}

export const expireSql =
  "UPDATE reservations SET status='expired' WHERE status='requested' AND (created<=? OR starts<=?)";
export const expiryParams = (now: number) => [now - responseLimit, now + cutoff];
export const holdSql = `
  INSERT OR IGNORE INTO reservations
    (id,teacher,teacher_name,student,student_name,student_email,starts,status,rate,lessons,course,goals,created)
  SELECT ?,?,?,?,?,?,?,'requested',?,?,?,?,?
  WHERE EXISTS (SELECT 1 FROM teachers WHERE id=? AND status='approved' AND submitted=?)
  AND NOT EXISTS (
    SELECT 1 FROM reservations
    WHERE (teacher=? OR student=? OR student=(SELECT owner FROM teachers WHERE id=?)
          OR teacher=(SELECT id FROM teachers WHERE owner=?)) AND status IN ('requested','accepted','checkout','paid')
    AND starts>? AND starts<?
  )`;

export function holdParams(args: {
  id: string;
  teacherId: string;
  teacherName: string;
  version: number;
  student: string;
  studentName: string;
  email: string;
  starts: number;
  rate: number;
  lessons: number;
  title: string;
  goals: string | null;
  now: number;
}) {
  const {
    id,
    teacherId,
    teacherName,
    version,
    student,
    studentName,
    email,
    starts,
    rate,
    lessons,
    title,
    goals,
    now,
  } = args;
  return [
    id,
    teacherId,
    teacherName,
    student,
    studentName,
    email,
    starts,
    rate,
    lessons,
    title,
    goals,
    now,
    teacherId,
    version,
    teacherId,
    student,
    teacherId,
    student,
    starts - lessonTime,
    starts + lessonTime,
  ];
}

export function validStart(starts: number, now: number) {
  return starts >= now + bookingLead && starts < now + bookingWindow;
}
