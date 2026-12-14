import { env } from "cloudflare:workers";
import { getChatGPTUser } from "@/app/chatgpt-auth";
import type { Application, Profile, Reservation, ReservationStatus } from "./model";
import { z } from "zod";
import { firstLessonSkill } from "./course";
import { expiresAt } from "./reservations";

export const bindings = env as unknown as Cloudflare.Env;
export const db = bindings.DB;
export const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
export const json = (value: unknown, status = 200) => Response.json(value, { status, headers: noStore });
export const canPay = () =>
  Boolean(
    bindings.STRIPE_SECRET_KEY &&
    bindings.STRIPE_WEBHOOK_SECRET &&
    bindings.BANDWISE_ORIGIN?.startsWith("https://"),
  );
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function handle(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      if (!["GET", "HEAD"].includes(req.method)) {
        const origin = req.headers.get("Origin");
        if (
          (origin && origin !== new URL(req.url).origin) ||
          req.headers.get("Sec-Fetch-Site") === "cross-site"
        )
          throw new Problem(403, "Please submit from Bandwise.");
        if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
          throw new Problem(415, "Please send a JSON request.");
      }
      return await handler(req);
    } catch (e) {
      if (e instanceof Problem) return json({ error: e.message }, e.status);
      if (e instanceof z.ZodError)
        return json({ error: e.issues[0]?.message || "Please check the form." }, 400);
      if (e instanceof SyntaxError) return json({ error: "Please check your submission." }, 400);
      console.error(
        "Request failed",
        req.method,
        new URL(req.url).pathname,
        e instanceof Error ? e.name : "unknown",
      );
      return json({ error: "Couldn’t load your details. Please try again." }, 500);
    }
  };
}

export async function readBody(req: Request, limit = 12_000) {
  if (Number(req.headers.get("content-length")) > limit)
    throw new Problem(413, "Your submission is too large.");
  if (!req.body) throw new Problem(400, "Missing details.");
  const reader = req.body.getReader();
  const decoder = new TextDecoder();
  let text = "",
    size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Problem(413, "Your submission is too large.");
    }
    text += decoder.decode(value, { stream: true });
  }
  return JSON.parse(text + decoder.decode());
}

export async function identity() {
  const user = await getChatGPTUser();
  if (!user) throw new Problem(401, "Sign in to continue.");
  return user;
}
export const isReviewer = (email: string) =>
  !!bindings.BANDWISE_REVIEWER_EMAIL &&
  email.trim().toLowerCase() === bindings.BANDWISE_REVIEWER_EMAIL.toLowerCase().trim();

export type TeacherRow = {
  id: string;
  email: string;
  profile: string;
  submitted: number;
  status: Application["status"];
  hasPhoto: number;
  owner: string;
  replyReview?: string | null;
};
export const teacherColumns =
  "id, email, profile, status, submitted, owner, photo IS NOT NULL AS hasPhoto";
// Read proposed text only for the listing owner or a reviewer. The public
// catalog, matching and booking code query teacherColumns instead.
export const applicationColumns =
  teacherColumns +
  ", (SELECT json_object('id',q.id,'submitted',q.submitted,'replies',json(q.replies),'reason',q.reason) FROM teacher_reply_reviews q WHERE q.teacher=teachers.id) AS replyReview";
export const photoOf = (row: TeacherRow) =>
  row.hasPhoto ? "/api/photo?id=" + encodeURIComponent(row.id) + "&v=" + row.submitted : undefined;
export const applicationOf = (row: TeacherRow): Application => ({
  id: row.id,
  email: row.email,
  profile: JSON.parse(row.profile) as Profile,
  submitted: row.submitted,
  status: row.status,
  photo: photoOf(row),
  replyReview: row.replyReview ? JSON.parse(row.replyReview) : undefined,
});
export async function getTeacher(id: string) {
  return await db
    .prepare("SELECT " + teacherColumns + " FROM teachers WHERE id=?")
    .bind(id)
    .first<TeacherRow>();
}
export const activeStatuses = "('requested','accepted','checkout','paid')";
export type BookingRow = {
  id: string;
  teacher: string;
  teacher_name: string;
  student: string;
  student_name: string;
  student_email: string;
  student_note?: string | null;
  teacher_note?: string | null;
  starts: number;
  status: ReservationStatus;
  rate: number;
  lessons: number;
  course: string;
  goals: string | null;
  created: number;
  teacher_email: string;
  owner: string;
  teacher_profile: string;
  booking_zone: string | null;
  proposal: string | null;
  student_response: Reservation["response"] | null;
  checkout_id: string | null;
  checkout_since: number | null;
};
export const bookingQuery =
  "SELECT r.*, t.email AS teacher_email, t.owner AS owner, t.profile AS teacher_profile, f.usefulness AS student_response, s.body AS student_note, m.body AS teacher_note, z.zone AS booking_zone, c.starts_json AS proposal FROM reservations r JOIN teachers t ON t.id = r.teacher LEFT JOIN lesson_feedback f ON f.booking=r.id LEFT JOIN lesson_notes s ON s.booking=r.id AND s.author='student' LEFT JOIN lesson_notes m ON m.booking=r.id AND m.author='teacher' LEFT JOIN booking_zones z ON z.booking=r.id LEFT JOIN course_proposals c ON c.booking=r.id";
function sharedGoals(goals: NonNullable<Reservation["goals"]>, asTeacher: boolean) {
  if (!asTeacher) return goals;
  // The agreed price is visible. The learner's private spending ceiling is not.
  const { courseBudget, emphasis, ...rest } = goals;
  return { ...rest, budget: 0 };
}
export function bookingOf(row: BookingRow, asTeacher: boolean): Reservation {
  const goals = row.goals ? sharedGoals(JSON.parse(row.goals), asTeacher) : null;
  const primary = !asTeacher && goals ? firstLessonSkill(goals) : undefined;
  const ask = primary && (JSON.parse(row.teacher_profile) as Profile).skills?.includes(primary);
  const share = ["accepted", "checkout", "paid"].includes(row.status);
  return {
    id: row.id,
    teacherId: row.teacher,
    teacherName: row.teacher_name,
    studentName: row.student_name,
    displayZone: row.booking_zone ?? undefined,
    proposedStarts: row.proposal ? JSON.parse(row.proposal) : undefined,
    studentNote: row.student_note ?? undefined,
    teacherNote: row.teacher_note ?? undefined,
    starts: row.starts,
    status:
      row.status === "requested" && expiresAt(row.starts, row.created) <= Date.now()
        ? "expired"
        : row.status,
    created: row.created,
    rate: row.rate,
    lessons: row.lessons,
    course: row.course,
    goals,
    ...(ask ? { feedbackSkill: primary } : {}),
    ...(!asTeacher && row.student_response != null ? { response: row.student_response } : {}),
    contact: share ? (asTeacher ? row.student_email : row.teacher_email) : null,
  };
}
