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
});
