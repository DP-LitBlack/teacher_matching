import { z } from "zod";
import type { Profile } from "@/lib/model";
import { db, getTeacher, handle, identity, isReviewer, json, Problem, readBody } from "@/lib/server";
import { returnReasons, sameReplies } from "@/lib/teaching-samples";
import { profileFields } from "@/lib/validation";

export const dynamic = "force-dynamic";

const ref = z.object({ id: z.string().uuid(), version: z.number().int() }).strict();
const replies = profileFields.shape.demonstrations.unwrap();
const submit = ref.extend({
  replaces: z.string().uuid().nullable(),
  replies,
  consent: z.literal(true),
});
const change = ref
  .extend({
    reviewId: z.string().uuid(),
    action: z.enum(["approve", "return", "withdraw"]),
    reason: z.enum(returnReasons).optional(),
  })
  .refine((p) => (p.action === "return") === !!p.reason);
const stale = "This application has changed. Refresh and try again.";
const denied = "You can’t change this application.";

export const POST = handle(async (req) => {
  const me = await identity();
  const { id, version, replies: next, replaces } = submit.parse(await readBody(req));
  const row = await getTeacher(id);
  if (!row || row.owner !== me.userId || row.status !== "approved") throw new Problem(403, denied);
  if (row.submitted !== version) throw new Problem(409, stale);
  const profile = JSON.parse(row.profile) as Profile;
  if (next.some((item) => !profile.skills.includes(item.skill)))
    throw new Problem(400, "Include examples only for skills you teach.");
  if (sameReplies(profile.demonstrations, next))
    throw new Problem(400, "Change a reply before submitting it.");
  // A new request must have no predecessor. Only the exact returned set may
  // be resubmitted. Pending reviews are immutable until withdrawn.
  const result = await db
    .prepare(
      "INSERT INTO teacher_reply_reviews(teacher,id,submitted,replies) " +
        "SELECT id,?,?,? FROM teachers WHERE id=? AND owner=? AND status='approved' AND submitted=? " +
        "AND COALESCE((SELECT r.id FROM teacher_reply_reviews r WHERE r.teacher=teachers.id),'')=? " +
        "ON CONFLICT(teacher) DO UPDATE SET id=excluded.id,submitted=excluded.submitted,replies=excluded.replies,reason=NULL " +
        "WHERE teacher_reply_reviews.reason IS NOT NULL",
    )
    .bind(crypto.randomUUID(), Date.now(), JSON.stringify(next), id, me.userId, version, replaces ?? "")
    .run();
  if (!result.meta.changes) throw new Problem(409, stale);
  return json({ submitted: true }, 201);
});

export const PATCH = handle(async (req) => {
  const me = await identity();
  const { id, version, action, reviewId, reason } = change.parse(await readBody(req));
  const teacher = await getTeacher(id);
  if (!teacher || (action === "withdraw" ? teacher.owner !== me.userId : !isReviewer(me.email)))
    throw new Problem(403, denied);
  if (teacher.status !== "approved" || teacher.submitted !== version) throw new Problem(409, stale);
  const current =
    " WHERE teacher=? AND id=? AND EXISTS (SELECT 1 FROM teachers WHERE id=? AND status='approved' AND submitted=?)";
  const keys = [id, reviewId, id, version];
  if (action !== "approve") {
    const stmt =
      action === "return"
        ? db
            .prepare("UPDATE teacher_reply_reviews SET reason=?" + current + " AND reason IS NULL")
            .bind(reason!, ...keys)
        : db.prepare("DELETE FROM teacher_reply_reviews" + current).bind(...keys);
    if (!(await stmt.run()).meta.changes) throw new Problem(409, stale);
    return json({ saved: true });
  }
  // Use the stored submission, never text supplied by the reviewer. Start
  // from the current profile so a schedule edited during review is retained.
  const record = await db
    .prepare("SELECT replies FROM teacher_reply_reviews WHERE teacher=? AND id=? AND reason IS NULL")
    .bind(id, reviewId)
    .first<{ replies: string }>();
  if (!record) throw new Problem(409, stale);
  const next = replies.parse(JSON.parse(record.replies));
  const profile = JSON.parse(teacher.profile) as Profile;
  if (
    next.some((item) => !profile.skills.includes(item.skill)) ||
    sameReplies(profile.demonstrations, next)
  )
    throw new Problem(409, stale);
  profile.demonstrations = next.length ? next : undefined;
  const result = await db
    .prepare(
      "UPDATE teachers SET profile=?,submitted=? WHERE id=? AND status='approved' AND submitted=? " +
        "AND EXISTS (SELECT 1 FROM teacher_reply_reviews WHERE teacher=teachers.id AND id=? AND reason IS NULL)",
    )
    .bind(JSON.stringify(profile), Math.max(Date.now(), version + 1), id, version, reviewId)
    .run();
  if (!result.meta.changes) throw new Problem(409, stale);
  return json({ saved: true });
});
