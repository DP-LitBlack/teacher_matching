import { test } from "node:test";
import assert from "node:assert/strict";
import { createFixture } from "./fixture.mjs";
test("lesson feedback is private, linked to past bookings, deduplicated and suppressed in small cohorts", async (t) => {
  const { mf, db } = await createFixture();
  t.after(() => mf.dispose());
  const teacher = crypto.randomUUID(),
    now = Date.now(),
    day = 86400000;
  const goals = {
    current: 6,
    target: 7,
    focus: ["Writing", "Speaking"],
    exam: "Academic",
    deadline: 8,
    pace: 2,
    budget: 35,
    courseBudget: 499,
    when: "Flexible",
    zone: "America/Chicago",
  };
  const profile = {
    name: "Instructor",
    skills: ["Writing", "Speaking", "Reading"],
    exams: ["Academic"],
    rate: 30,
    weekdays: [1, 2],
    hours: [10],
    zone: "America/Chicago",
  };
  await db
    .prepare(
      "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,?,?,?,'approved',?)",
    )
    .bind(teacher, "owner", "teacher@example.test", JSON.stringify(profile), now)
    .run();
  let serial = 0;
  async function booking(student, ago = 1, status = "accepted", prefs = goals, lessons = 12) {
    const id = crypto.randomUUID();
    await db
      .prepare(
        "INSERT INTO reservations(id,teacher,teacher_name,student,student_name,student_email,starts,status,rate,lessons,course,goals,created) VALUES(?,?,'Instructor',?,'Learner',?,?,?,30,?,?,?,?)",
      )
      .bind(
        id,
        teacher,
        student,
        student + "@example.test",
        now - ago * day - serial++ * 60000,
        status,
        lessons,
        lessons === 2 ? "Exam sprint" : "Writing",
        prefs ? JSON.stringify(prefs) : null,
        now - (ago + 2) * day,
      )
      .run();
    return id;
  }
  const request = (user, path, method = "GET", body) =>
    mf.dispatchFetch("http://127.0.0.1/api/" + path, {
      method,
      headers: {
        "content-type": "application/json",
        ...(user
          ? { "oai-authenticated-user-id": user, "oai-authenticated-user-email": user + "@example.test" }
          : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  const send = (user, id, usefulness = 1, extra = {}) =>
    request(user, "feedback", "POST", { id, attended: true, usefulness, ...extra });
  const catalog = async () => (await (await request(null, "catalog")).json()).teachers[0];
  const account = async (user) => (await (await request(user, "account")).json()).account;
  const sprintId = await booking(
    "sprint",
    1,
    "accepted",
    {
      ...goals,
      target: 6.5,
      minimum: 6.5,
      sections: { Writing: 7, Speaking: 6, Reading: 6, Listening: 7 },
      focus: ["Writing"],
      topics: ["argument"],
      deadline: 2,
      pace: 1,
    },
    2,
  );
  assert.equal((await account("sprint")).bookings[0].feedbackSkill, "Speaking");
  assert.equal((await send("sprint", sprintId)).status, 200);
  assert.equal(
    (await db.prepare("SELECT skill FROM lesson_feedback WHERE booking=?").bind(sprintId).first()).skill,
    "Speaking",
  );
  const id = await booking("alpha");
  assert.equal((await send(null, id)).status, 401);
  assert.equal((await send("owner", id)).status, 404);
  assert.equal((await send("wrong", id)).status, 404);
  assert.equal((await send("alpha", id, 1, { attended: false })).status, 400);
  assert.equal((await send("alpha", id, 1, { teacher: crypto.randomUUID() })).status, 400);
  assert.equal((await send("alpha", id, 2)).status, 400);
  for (const [i, ago, status, prefs] of [
    [1, -1, "accepted", goals],
    [2, 1, "cancelled", goals],
    [3, 100, "paid", goals],
    [4, 1, "requested", goals],
    [5, 1, "accepted", null],
    [6, 0, "paid", goals],
  ]) {
    const who = "invalid" + i;
    assert.equal((await send(who, await booking(who, ago, status, prefs))).status, 409);
  }
  assert.equal((await send("alpha", id)).status, 200);
  assert.equal((await send("alpha", id)).status, 200);
  const a = (await account("alpha")).bookings[0];
  assert.equal(a.response, 1);
  assert.equal(a.goals.budget, 35);
  assert.equal(a.feedbackSkill, "Writing");
  const toTeacher = (await account("owner")).teaching.find((b) => b.id === id);
  assert.equal(toTeacher.response, undefined);
  assert.equal(toTeacher.goals.budget, 0);
  assert.equal(toTeacher.goals.courseBudget, undefined);
  assert.equal(toTeacher.feedbackSkill, undefined);
  for (const name of ["beta", "gamma", "delta"])
    assert.equal((await send(name, await booking(name))).status, 200);
  assert.equal((await send("alpha", await booking("alpha", 3), -1)).status, 200);
  assert.equal(
    (await send("other", await booking("other", 1, "paid", { ...goals, focus: ["Speaking"] }))).status,
    200,
  );
  assert.equal((await catalog()).history, undefined);
  const last = await booking("fifth", 1, "paid");
  assert.equal((await send("fifth", last)).status, 200);
  const summary = (await catalog()).history;
  assert.deepEqual(summary, [{ exam: "Academic", skill: "Writing", group: "5–9", points: 2 }]);
  assert.equal((await send("fifth", last, -1)).status, 200);
  assert.equal((await catalog()).history[0].points, 1);
  assert.equal((await request("owner", "feedback", "DELETE", { id: last })).status, 404);
  assert.equal((await request("fifth", "feedback", "DELETE", { id: last })).status, 200);
  assert.equal((await catalog()).history, undefined);
  assert.equal((await account("fifth")).bookings[0].response, undefined);
});
