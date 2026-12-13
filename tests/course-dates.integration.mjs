import { test } from "node:test";
import assert from "node:assert/strict";
import { createFixture } from "./fixture.mjs";

test("a course shares a server-checked proposed schedule with two participants and holds only the first date", async (t) => {
  const { mf, db } = await createFixture();
  t.after(() => mf.dispose());
  const teacherId = crypto.randomUUID(),
    now = Date.now(),
    day = 86400000;
  const profile = {
    name: "Jia Sun",
    skills: ["Speaking", "Writing", "Reading", "Listening"],
    exams: ["Academic"],
    rate: 25,
    languages: "English, Mandarin",
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    hours: [10],
    zone: "UTC",
  };
  await db
    .prepare(
      "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,'faculty','faculty@example.test',?,'approved',?)",
    )
    .bind(teacherId, JSON.stringify(profile), now)
    .run();
  const when = new Date(now + day * 2);
  when.setUTCHours(10, 0, 0, 0);
  const starts = when.getTime();
  const goals = {
    exam: "Academic",
    focus: ["Writing", "Speaking"],
    sections: { Writing: 5, Speaking: 6, Listening: 6.5, Reading: 6.5 },
    minimum: 6.5,
    current: 6,
    target: 7,
    when: "Flexible",
    deadline: 8,
    pace: 2,
    budget: 40,
    courseBudget: 450,
    zone: "UTC",
    feedbackStyle: { skill: "Writing", style: "guide" },
  };
  const request = (who, path, method = "GET", data) =>
    mf.dispatchFetch("http://127.0.0.1/api/" + path, {
      method,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        "content-type": "application/json",
        ...(who
          ? { "oai-authenticated-user-id": who, "oai-authenticated-user-email": who + "@example.test" }
          : {}),
      },
    });
  const book = (who, changes = {}) =>
    request(who, "reservations", "POST", {
      teacherId,
      starts,
      goals,
      kind: "course",
      studentName: "Lara",
      displayZone: "Asia/Shanghai",
      expectedRate: 25,
      consent: true,
      ...changes,
    });
  const account = async (who) => (await (await request(who, "account")).json()).account;
  const occupied = async () => (await (await request(null, "catalog")).json()).busy[teacherId] ?? [];
  const changed = Array.from({ length: 12 }, (_, i) => starts + day * i);
  assert.equal((await book("learner", { kind: "lesson", proposedStarts: changed })).status, 400);
  assert.equal((await book("learner", { proposedStarts: changed })).status, 409);
  assert.deepEqual(await occupied(), []);
  const result = await book("learner");
  assert.equal(result.status, 201);
  const { id } = await result.json();
  const learner = (await account("learner")).bookings[0];
  const teacher = (await account("faculty")).teaching[0];
  assert.equal(teacher.id, id);
  assert.deepEqual(learner.proposedStarts, teacher.proposedStarts);
  assert.equal(teacher.proposedStarts.length, teacher.lessons);
  assert.equal(teacher.proposedStarts[0], starts);
  assert.equal(teacher.proposedStarts[2], starts + 7 * day);
  assert.equal(teacher.goals.courseBudget, undefined);
  assert.equal(teacher.goals.budget, 0);
  assert.deepEqual(await occupied(), [starts]);
  for (const [user, path] of [
    [null, "catalog"],
    ["visitor", "account"],
    ["reviewer", "applications"],
  ]) {
    const reply = await request(user, path);
    assert.equal(reply.status, 200);
    assert.doesNotMatch(await reply.text(), /proposedStarts|starts_json/);
  }
  assert.equal(
    (await request("learner", "reservations", "PATCH", { id, action: "cancel" })).status,
    200,
  );
  const exact = await book("next", { proposedStarts: teacher.proposedStarts });
  assert.equal(exact.status, 201);
  const nextId = (await exact.json()).id;
  assert.equal(
    (await request("faculty", "reservations", "PATCH", { id: nextId, action: "accept" })).status,
    200,
  );
  const second = teacher.proposedStarts[1];
  // A later suggestion held no slot. A different student can still take that time.
  assert.equal((await book("someone", { kind: "lesson", starts: second })).status, 201);
  assert.deepEqual((await occupied()).sort(), [starts, second].sort());
  assert.deepEqual((await account("next")).bookings[0].proposedStarts, teacher.proposedStarts);
  assert.equal((await account("someone")).bookings[0].proposedStarts, undefined);
  // Even if the published calendar changes, both sides see the original proposal.
  profile.closedDates = [new Date(teacher.proposedStarts[4]).toISOString().slice(0, 10)];
  await db
    .prepare("UPDATE teachers SET profile=? WHERE id=?")
    .bind(JSON.stringify(profile), teacherId)
    .run();
  const retained = (await account("faculty")).teaching.find((r) => r.id === nextId);
  assert.deepEqual(retained.proposedStarts, teacher.proposedStarts);

  // Lesson one is over. Hundreds of more recent cancellations should not
  // make the rest of this course disappear from either participant's calendar.
  const shifted = teacher.proposedStarts.map((t) => t - 7 * day);
  await db.batch([
    db
      .prepare("UPDATE reservations SET starts=?, created=? WHERE id=?")
      .bind(shifted[0], now - 7 * day, nextId),
    db
      .prepare("UPDATE course_proposals SET starts_json=? WHERE booking=?")
      .bind(JSON.stringify(shifted), nextId),
    db
      .prepare(
        `WITH RECURSIVE n(i) AS (VALUES (1) UNION ALL SELECT i+1 FROM n WHERE i<210)
      INSERT INTO reservations
        (id,teacher,teacher_name,student,student_name,student_email,starts,status,rate,lessons,course,created)
      SELECT 'old-'||i,teacher,teacher_name,student,student_name,student_email,?,'cancelled',rate,1,course,?-i
      FROM reservations CROSS JOIN n WHERE id=?`,
      )
      .bind(starts, now, nextId),
  ]);
  for (const [user, role, limit] of [
    ["next", "bookings", 100],
    ["faculty", "teaching", 200],
  ]) {
    const rows = (await account(user))[role];
    assert.equal(rows.length, limit);
    assert.deepEqual(rows.find((r) => r.id === nextId)?.proposedStarts, shifted, role);
    if (role === "teaching") assert.equal(rows[0].status, "requested");
  }
  assert.deepEqual(await occupied(), [second]);

  // Pausing a listing must remove its busy times from the public directory,
  // including when the student is also an approved teacher. The student still
  // has to be shown as busy, and the private request must remain visible.
  const studentTeacherId = crypto.randomUUID();
  await db.batch([
    db.prepare("UPDATE teachers SET status='paused' WHERE id=?").bind(teacherId),
    db
      .prepare(
        "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,'someone','someone@example.test',?,'approved',?)",
      )
      .bind(studentTeacherId, JSON.stringify({ ...profile, name: "Other instructor" }), now),
  ]);
  const directory = await (await request(null, "catalog")).json();
  assert.deepEqual(
    directory.teachers.map((t) => t.id),
    [studentTeacherId],
  );
  assert.deepEqual(directory.busy, { [studentTeacherId]: [second] });
  assert.equal((await account("someone")).bookings[0].starts, second);
  assert.equal((await account("faculty")).teaching[0].starts, second);
});
