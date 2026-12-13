import { z } from "zod";
import {
  applicationOf,
  db,
  getTeacher,
  handle,
  identity,
  isReviewer,
  json,
  Problem,
  readBody,
  teacherColumns,
  type TeacherRow,
} from "@/lib/server";
import { profileSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";
const application = z
  .object({
    profile: profileSchema,
    consent: z.literal(true),
    version: z.number().int().nullable(),
    photo: z.string().max(220_000).nullable().optional(),
  })
  .strict();
const review = z
  .object({
    id: z.string().uuid(),
    version: z.number().int(),
    action: z.enum(["approve", "decline", "pause", "withdraw"]),
  })
  .strict();

export const GET = handle(async () => {
  const user = await identity();
  if (!isReviewer(user.email)) throw new Problem(403, "Only the site reviewer can see applications.");
  const result = await db
    .prepare("SELECT " + teacherColumns + " FROM teachers ORDER BY submitted DESC")
    .all<TeacherRow>();
  return json({ applications: result.results.map(applicationOf) });
});

function decodePhoto(photo?: string | null) {
  if (photo == null) return null;
  if (!/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(photo))
    throw new Problem(400, "Please use a valid photo.");
  const raw = photo.slice(photo.indexOf(",") + 1);
  if (raw.length % 4 !== 0) throw new Problem(400, "Invalid photo data.");
  const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
  if (
    bytes.length < 100 ||
    bytes[0] !== 255 ||
    bytes[1] !== 216 ||
    bytes[2] !== 255 ||
    bytes.at(-2) !== 255 ||
    bytes.at(-1) !== 217
  )
    throw new Problem(400, "Invalid photo data.");
  return bytes;
}

export const POST = handle(async (req) => {
  const user = await identity();
  const { profile, version, photo, consent } = application.parse(await readBody(req, 245_000));
  if (!consent) throw new Problem(400, "Please confirm your application.");
  const now = Date.now();
  const bytes = decodePhoto(photo);
  const id = crypto.randomUUID();
  const result =
    version === null
      ? await db
          .prepare(
            "INSERT OR IGNORE INTO teachers(id,owner,email,profile,photo,status,submitted) VALUES (?,?,?,?,?,'pending',?)",
          )
          .bind(id, user.userId, user.email, JSON.stringify(profile), bytes, now)
          .run()
      : await db
          .prepare(
            "UPDATE teachers SET email=?, profile=?, photo=CASE WHEN ?=1 THEN photo ELSE ? END, status='pending', submitted=? WHERE owner=? AND submitted=?",
          )
          .bind(
            user.email,
            JSON.stringify(profile),
            photo === undefined ? 1 : 0,
            bytes,
            // Profile and hours edits share this revision. A repeated clock
            // tick must still invalidate stale drafts and review decisions.
            Math.max(now, version + 1),
            user.userId,
            version,
          )
          .run();
  if (!result.meta.changes)
    throw new Problem(
      409,
      "This application changed in another window. Reload before submitting again.",
    );
  return json({ submitted: true }, 201);
});

export const PATCH = handle(async (req) => {
  const user = await identity();
  const { id, action, version } = review.parse(await readBody(req));
  const row = await getTeacher(id);
  const own = row?.owner === user.userId;
  const reviewAllowed = isReviewer(user.email);
  if (
    !row ||
    (action === "withdraw" ? !own : action === "pause" ? !own && !reviewAllowed : !reviewAllowed)
  )
    throw new Problem(403, "You can’t change this application.");
  if (
    row.submitted !== version ||
    ((action === "approve" || action === "decline" || action === "withdraw") &&
      row.status !== "pending") ||
    (action === "pause" && row.status !== "approved")
  )
    throw new Problem(409, "This application has changed. Refresh and try again.");
  const next = { approve: "approved", decline: "declined", pause: "paused", withdraw: "paused" }[action];
  const update = await db
    .prepare("UPDATE teachers SET status=? WHERE id=? AND status=? AND submitted=?")
    .bind(next, id, row.status, version)
    .run();
  if (!update.meta.changes) throw new Problem(409, "Someone has already reviewed this application.");
  return json({ status: next });
});
