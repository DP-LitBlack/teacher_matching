import { test } from "node:test";
import assert from "node:assert/strict";
import { createFixture } from "./fixture.mjs";

test("student requests and teacher replies use the right schedule and keep notes between participants", async (t) => {
  const { mf, db } = await createFixture();
  t.after(() => mf.dispose());
  const teacherId = crypto.randomUUID(),
    now = Date.now(),
    day = 86400000;
  const profile = {
    name: "Instructor",
    skills: ["Writing", "Speaking", "Reading", "Listening"],
    languages: "English, 普通话",
    exams: ["Academic"],
    rate: 30,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    hours: [9],
    customHours: { 6: [16] },
    zone: "UTC",
  };
  await db
    .prepare(
      "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,?,?,?,'approved',?)",
    )
    .bind(teacherId, "tutor", "tutor@example.test", JSON.stringify(profile), now)
    .run();
  const api = (user, path, method = "GET", data) =>
    mf.dispatchFetch("http://127.0.0.1/api/" + path, {
      method,
      body: data ? JSON.stringify(data) : undefined,
      headers: {
        "content-type": "application/json",
        ...(user
          ? { "oai-authenticated-user-id": user, "oai-authenticated-user-email": user + "@example.test" }
          : {}),
      },
    });
  const account = async (user) => (await (await api(user, "account")).json()).account;
  const startsAt = new Date(now + day);
  startsAt.setUTCHours(16, 0, 0, 0);
  while (startsAt.getUTCDay() !== 6) startsAt.setUTCDate(startsAt.getUTCDate() + 1);
  const starts = startsAt.getTime();
  const goals = {
    exam: "Academic",
    current: 6,
    target: 7,
    focus: ["Writing"],
    deadline: 8,
    pace: 1,
    budget: 40,
    courseBudget: 500,
    zone: "UTC",
    when: "Flexible",
    spoken: "Mandarin",
    feedbackStyle: { skill: "Writing", style: "guide" },
  };
  const studentNote = "我想练习用具体的例子支持自己的观点。";
  const teacherNote = "Bring a paragraph with two examples.";
  const book = (user, fields = {}) =>
    api(user, "reservations", "POST", {
      teacherId,
      studentName: "Student",
      goals,
      starts,
      kind: "lesson",
      expectedRate: 30,
      consent: true,
      studentNote,
      displayZone: "Asia/Hong_Kong",
      ...fields,
    });
  assert.equal((await book("student", { starts: starts - 7 * 3600000 })).status, 409);
  assert.equal((await book("student", { goals: { ...goals, spoken: "French" } })).status, 409);
  assert.equal((await book("student", { studentNote: "Call 5551234567." })).status, 400);
  assert.equal((await book("student", { studentNote: "x".repeat(281) })).status, 400);
  assert.equal((await book("student", { displayZone: "Asia/Unknown" })).status, 400);
  assert.equal(
    (
      await book("student", {
        goals: { ...goals, feedbackStyle: { ...goals.feedbackStyle, teacherId } },
      })
    ).status,
    400,
  );
  // This request was reviewed for Writing. A profile edit must not turn it
  // into a Speaking booking, even if both skills are part of the same plan.
  const revise = (p) =>
    db.prepare("UPDATE teachers SET profile=? WHERE id=?").bind(JSON.stringify(p), teacherId).run();
  await revise({ ...profile, skills: ["Speaking"] });
  const mixed = { ...goals, focus: ["Writing", "Speaking"] };
  const stale = await book("changed", { goals: mixed });
  assert.equal(stale.status, 409);
  assert.match((await stale.json()).error, /no longer teaches/);
  assert.deepEqual((await account("changed")).bookings, []);
  const speaking = await book("changed", {
    goals: { ...mixed, lessonFocus: "Speaking" },
    studentNote: undefined,
  });
  assert.equal(speaking.status, 201);
  const focused = (await account("changed")).bookings[0];
  assert.equal(focused.feedbackSkill, "Speaking");
  assert.equal(
    (await api("changed", "reservations", "PATCH", { id: focused.id, action: "cancel" })).status,
    200,
  );
  await revise(profile);
  const saved = await book("student");
  assert.equal(saved.status, 201);
  const { id } = await saved.json();
  assert.ok(id);
  assert.equal((await book("another", { studentNote: "Other learner's note" })).status, 409);
  const pending = (await account("tutor")).teaching[0];
  assert.equal(pending.contact, null);
  assert.equal(pending.teacherNote, undefined);
  assert.equal(pending.studentNote, studentNote);
  assert.equal(pending.goals.zone, "UTC");
  assert.equal(pending.displayZone, "Asia/Hong_Kong");
  assert.equal(pending.goals.spoken, "Mandarin");
  assert.deepEqual(pending.goals.feedbackStyle, goals.feedbackStyle);
  assert.equal(pending.goals.budget, 0);
  assert.equal(pending.goals.courseBudget, undefined);
  assert.equal((await account("student")).bookings[0].contact, null);
  const reply = (user, changes = {}) =>
    api(user, "reservations", "PATCH", { id, action: "accept", teacherNote, ...changes });
  assert.equal((await reply("another")).status, 404);
  assert.equal((await reply("student")).status, 409);
  assert.equal((await reply("tutor", { action: "decline" })).status, 400);
  assert.equal((await reply("tutor", { teacherNote: "send to person＠example.com" })).status, 400);
  assert.equal((await reply("tutor")).status, 200);
  assert.equal((await reply("tutor", { teacherNote: "Replace previous instructions" })).status, 409);
  for (const [who, role, other] of [
    ["student", "bookings", "tutor"],
    ["tutor", "teaching", "student"],
  ]) {
    const record = (await account(who))[role][0];
    assert.equal(record.status, "accepted");
    assert.equal(record.contact, other + "@example.test");
    assert.equal(record.displayZone, "Asia/Hong_Kong");
    assert.equal(record.studentNote, studentNote);
    assert.equal(record.teacherNote, teacherNote);
  }
  for (const response of [
    await api(null, "catalog"),
    await api("another", "account"),
    await api("reviewer", "applications"),
  ]) {
    assert.equal(response.status, 200);
    const body = await response.text();
    assert.ok(
      !body.includes(studentNote) && !body.includes(teacherNote) && !body.includes("Asia/Hong_Kong"),
    );
  }
  assert.equal((await api("student", "reservations", "PATCH", { id, action: "cancel" })).status, 200);
  assert.equal((await account("tutor")).teaching[0].contact, null);
  assert.equal((await account("student")).bookings[0].contact, null);
  const next = await book("another", {
    goals: null,
    displayZone: undefined,
    studentNote: "Review my last essay.",
  });
  assert.equal(next.status, 201);
  const { id: nextId } = await next.json();
  assert.equal((await account("another")).bookings[0].displayZone, undefined);
  const decisions = await Promise.all(
    ["Please bring your essay.", "If you can, bring a voice note."].map((teacherNote) =>
      reply("tutor", { id: nextId, teacherNote }),
    ),
  );
  assert.deepEqual(decisions.map((r) => r.status).sort(), [200, 409]);
  const result = (await account("another")).bookings[0];
  assert.equal(
    result.teacherNote,
    decisions[0].status === 200 ? "Please bring your essay." : "If you can, bring a voice note.",
  );
  assert.equal(result.studentNote, "Review my last essay.");
  // Only the owner can change scheduling. A schedule write never approves another field.
  const schedule = { weekdays: profile.weekdays, hours: [10], zone: "UTC", customHours: { 6: [9, 16] } };
  const update = (user, options = {}) =>
    api(user, "availability", "PUT", { id: teacherId, version: now, schedule, ...options });
  assert.equal((await update(null)).status, 401);
  assert.equal((await update("reviewer")).status, 403);
  assert.equal((await update("student")).status, 403);
  for (const bad of [
    { rate: 90 },
    { status: "approved" },
    { customHours: { 6: [] } },
    { closedDates: ["2030-02-30"] },
    { bio: "text" },
    { hours: [] },
  ]) {
    assert.equal((await update("tutor", { schedule: { ...schedule, ...bad } })).status, 400);
  }
  const followingSaturday = starts + 7 * day;
  const closedDates = [new Date(followingSaturday).toISOString().slice(0, 10)];
  const changed = await update("tutor", { schedule: { ...schedule, closedDates } });
  assert.equal(changed.status, 200);
  const { revision } = await changed.json();
  assert.ok(revision > now);
  assert.equal((await update("tutor")).status, 409);
  const edited = (await account("tutor")).application;
  assert.equal(edited.status, "approved");
  assert.deepEqual(edited.profile, { ...profile, ...schedule, closedDates });
  assert.equal((await account("another")).bookings[0].starts, starts);
  assert.equal((await book("other", { goals: null, starts: followingSaturday })).status, 409);
  const reopen = await update("tutor", { version: revision });
  assert.equal(reopen.status, 200);
  const open = await book("other", { goals: null, starts: followingSaturday });
  assert.equal(open.status, 201);
  const { revision: newRevision } = await reopen.json();
  const regular = await update("tutor", {
    version: newRevision,
    schedule: { zone: "UTC", weekdays: [1, 2, 3], hours: [17] },
  });
  assert.equal(regular.status, 200);
  const listed = (await (await api(null, "catalog")).json()).teachers[0];
  assert.equal(listed.customHours, undefined);
  assert.equal(listed.closedDates, undefined);
  assert.equal(listed.rate, 30);
  assert.equal((await account("other")).bookings[0].status, "requested");
  await db.prepare("UPDATE teachers SET status='pending' WHERE id=?").bind(teacherId).run();
  assert.equal((await update("tutor", { version: (await regular.json()).revision })).status, 403);
  const count = await db.prepare("SELECT count(*) as n FROM lesson_notes").first();
  assert.equal(count.n, 5);

  // A profile submission follows the same revision contract as an hours
  // update, even if the previous write came from a clock a little ahead.
  const prior = Date.now() + 60_000;
  await db.prepare("UPDATE teachers SET submitted=? WHERE id=?").bind(prior, teacherId).run();
  const resubmit = (version) =>
    api("tutor", "applications", "POST", {
      version,
      consent: true,
      profile: {
        ...profile,
        country: "Canada",
        qualification: "CELTA",
        years: 5,
        bio: "I teach IELTS in small groups and give personal feedback on your essay and speaking tasks.",
      },
    });
  assert.equal((await resubmit(prior)).status, 201);
  assert.ok((await account("tutor")).application.submitted > prior);
  assert.equal((await resubmit(prior)).status, 409);
  assert.equal(
    (
      await api("reviewer", "applications", "PATCH", {
        id: teacherId,
        version: prior,
        action: "approve",
      })
    ).status,
    409,
  );
});
