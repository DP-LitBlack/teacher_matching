import { z } from "zod";
import { db, getTeacher, handle, identity, json, Problem, readBody } from "@/lib/server";
import { scheduleSchema } from "@/lib/validation";
import { scheduleOf, dateKey, wallClock } from "@/lib/schedule";

export const dynamic = "force-dynamic";

const updateHours = z
  .object({ id: z.string().uuid(), version: z.number().int(), schedule: scheduleSchema })
  .strict();

export const PUT = handle(async (req) => {
  const me = await identity();
  const { id, version, schedule } = updateHours.parse(await readBody(req));
  const row = await getTeacher(id);
  if (!row || row.owner !== me.userId || row.status !== "approved")
    throw new Problem(403, "Only a listed teacher can update their availability.");
  const stale = "Your hours have changed in another window. Refresh your teacher space and try again.";
  if (row.submitted !== version) throw new Problem(409, stale);
  const now = Date.now();
  const today = dateKey(wallClock(now, schedule.zone));
  // Only these schedule fields may change without another review. Explicit
  // undefined values clear any previous overrides when serializing.
  const profile = {
    ...JSON.parse(row.profile),
    ...scheduleOf(schedule),
    closedDates: schedule.closedDates?.filter((date) => date >= today),
  };
  // The same revision is checked by the atomic slot hold. A student who has
  // an old calendar open cannot race this write and book a removed start.
  const revision = Math.max(now, row.submitted + 1);
  const result = await db
    .prepare(
      "UPDATE teachers SET profile=?,submitted=? WHERE id=? AND owner=? AND status='approved' AND submitted=?",
    )
    .bind(JSON.stringify(profile), revision, id, me.userId, version)
    .run();
  if (!result.meta.changes) throw new Problem(409, stale);
  return json({ revision });
});
