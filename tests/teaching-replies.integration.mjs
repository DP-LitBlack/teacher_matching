import { test } from "node:test";
import assert from "node:assert/strict";
import { createFixture } from "./fixture.mjs";

test("teaching replies are private until review, survive calendar edits and never interrupt a live listing", async (t) => {
  const { mf } = await createFixture();
  t.after(() => mf.dispose());
  const api = (user, path, method = "GET", body) =>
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
  const account = async () => (await (await api("author", "account")).json()).account.application;
  const publicProfile = async () => (await (await api(null, "catalog")).json()).teachers[0];
  const profile = {
    name: "Taylor Chen",
    country: "Canada",
    languages: "English",
    qualification: "TESOL",
    years: 5,
    exams: ["Academic"],
    skills: ["Writing"],
    rate: 30,
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    hours: [11, 15],
    zone: "UTC",
    bio: "I teach essay structure and how to support a main idea with relevant examples.",
  };
  const old = {
    skill: "Writing",
    style: "model",
    reply: "Protected cycle lanes give families a safer way to travel to school.",
  };
  const next = {
    skill: "Writing",
    style: "guide",
    reply: "Who needs a safer route and what would separate them from traffic?",
    replyZh: "谁需要更安全的路线？什么可以让他们与车流分开？",
  };
  const post = (user, data) => api(user, "teaching-replies", "POST", data);
  const act = (user, data) => api(user, "teaching-replies", "PATCH", data);
  const apply = (data) => api("author", "applications", "POST", data);
  assert.equal(
    (await apply({ profile: { ...profile, demonstrations: [old] }, version: null, consent: true }))
      .status,
    201,
  );
  const { id, submitted: version } = await account();
  const proposal = { id, version, consent: true, replaces: null, replies: [next] };
  assert.equal((await post("author", proposal)).status, 403);
  assert.equal(
    (await api("reviewer", "applications", "PATCH", { id, version, action: "approve" })).status,
    200,
  );
  assert.equal((await post(null, proposal)).status, 401);
  assert.equal((await post("other", proposal)).status, 403);
  for (const fields of [
    { replies: [old] },
    { consent: false },
    { rate: 99 },
    { replies: [next, next] },
    { replies: [{ ...next, skill: "Speaking" }] },
    { replies: [{ ...next, reply: "Contact me at teacher@example.test" }] },
    { replies: [{ ...next, replyZh: "请发送电子邮件至 example@example.test" }] },
  ])
    assert.equal((await post("author", { ...proposal, ...fields })).status, 400);
  assert.equal((await post("author", proposal)).status, 201);
  assert.equal((await post("author", proposal)).status, 409);
  const first = (await account()).replyReview;
  assert.deepEqual(first.replies, [next]);
  assert.equal(first.reason, null);
  assert.deepEqual((await publicProfile()).demonstrations, [old]);
  assert.ok(!JSON.stringify(await publicProfile()).includes(next.reply));
  assert.equal((await api("student", "applications")).status, 403);
  const review = (await (await api("reviewer", "applications")).json()).applications[0];
  assert.deepEqual(review.replyReview, first);
  const decision = { id, version, reviewId: first.id, action: "approve" };
  assert.equal((await act("author", decision)).status, 403);
  assert.equal((await act("student", { ...decision, action: "withdraw" })).status, 403);
  assert.equal((await act("reviewer", { ...decision, replies: [] })).status, 400);
  assert.equal(
    (await act("reviewer", { ...decision, action: "return", reason: "translation" })).status,
    200,
  );
  assert.equal((await account()).replyReview.reason, "translation");
  assert.equal((await act("reviewer", decision)).status, 409);
  assert.equal((await post("author", { ...proposal, replaces: first.id })).status, 201);
  assert.equal((await act("reviewer", decision)).status, 409);
  const second = (await account()).replyReview;
  const schedule = { zone: profile.zone, weekdays: profile.weekdays, hours: [11, 15, 18] };
  assert.equal((await api("author", "availability", "PUT", { id, version, schedule })).status, 200);
  const refreshed = await account();
  assert.equal(refreshed.replyReview.id, second.id);
  const approval = { ...decision, reviewId: second.id };
  assert.equal((await act("reviewer", approval)).status, 409);
  const starts = new Date(Date.now() + 3 * 86400000);
  starts.setUTCHours(15, 0, 0, 0);
  const booking = await api("student", "reservations", "POST", {
    teacherId: id,
    kind: "lesson",
    studentName: "Student",
    goals: null,
    starts: starts.getTime(),
    expectedRate: 30,
    consent: true,
  });
  assert.equal(booking.status, 201);
  const fresh = { ...approval, version: refreshed.submitted };
  assert.equal((await act("reviewer", fresh)).status, 200);
  assert.equal((await act("reviewer", fresh)).status, 409);
  const live = await publicProfile();
  assert.deepEqual(live.demonstrations, [next]);
  assert.deepEqual(live.hours, schedule.hours);
  assert.equal(live.rate, 30);
  assert.equal(live.bio, profile.bio);
  const after = await account();
  assert.equal(after.replyReview, undefined);
  assert.equal(after.status, "approved");
  assert.equal((await (await api("author", "account")).json()).account.teaching.length, 1);
  const removal = { ...proposal, version: after.submitted, replies: [] };
  assert.equal((await post("author", removal)).status, 201);
  const removalReview = { id, version: after.submitted, reviewId: (await account()).replyReview.id };
  assert.equal((await act("author", { ...removalReview, action: "withdraw" })).status, 200);
  assert.equal((await act("reviewer", { ...removalReview, action: "approve" })).status, 409);
  assert.deepEqual((await publicProfile()).demonstrations, [next]);
  assert.equal((await post("author", removal)).status, 201);
  assert.equal(
    (
      await act("reviewer", {
        ...removalReview,
        reviewId: (await account()).replyReview.id,
        action: "approve",
      })
    ).status,
    200,
  );
  assert.equal((await publicProfile()).demonstrations, undefined);
  const final = (await account()).submitted;
  assert.equal((await post("author", { ...proposal, version: final })).status, 201);
  assert.equal((await apply({ profile, version: final, consent: true })).status, 201);
  assert.equal((await account()).replyReview, undefined);
  assert.equal(await publicProfile(), undefined);
  // A bad optional sample should not block a good teacher or leak one word.
  const pending = await account();
  const profileOnly = { id, version: pending.submitted, action: "approve-profile", reason: "approach" };
  assert.equal((await api("reviewer", "applications", "PATCH", profileOnly)).status, 409);
  assert.equal(
    (
      await apply({
        profile: { ...profile, demonstrations: [old] },
        version: pending.submitted,
        consent: true,
      })
    ).status,
    201,
  );
  profileOnly.version = (await account()).submitted;
  assert.equal((await api("author", "applications", "PATCH", profileOnly)).status, 403);
  for (const patch of [
    { reason: undefined },
    { reason: "anything" },
    { action: "approve" },
    { replies: [next] },
  ]) {
    assert.equal(
      (await api("reviewer", "applications", "PATCH", { ...profileOnly, ...patch })).status,
      400,
    );
  }
  assert.equal(await publicProfile(), undefined);
  assert.equal((await api("reviewer", "applications", "PATCH", profileOnly)).status, 200);
  assert.equal((await api("reviewer", "applications", "PATCH", profileOnly)).status, 409);
  const listed = await account();
  assert.equal(listed.status, "approved");
  assert.deepEqual(listed.profile, profile);
  assert.equal(listed.replyReview.reason, "approach");
  assert.deepEqual(listed.replyReview.replies, [old]);
  assert.equal((await publicProfile()).demonstrations, undefined);
  assert.ok(!JSON.stringify(await publicProfile()).includes(old.reply));
  assert.equal(
    (
      await act("reviewer", {
        id,
        version: listed.submitted,
        action: "approve",
        reviewId: listed.replyReview.id,
      })
    ).status,
    409,
  );
  assert.equal(
    (await post("author", { ...proposal, version: listed.submitted, replaces: listed.replyReview.id }))
      .status,
    201,
  );
  const revised = await account();
  assert.equal(
    (
      await act("reviewer", {
        id,
        version: revised.submitted,
        action: "approve",
        reviewId: revised.replyReview.id,
      })
    ).status,
    200,
  );
  assert.deepEqual((await publicProfile()).demonstrations, [next]);
  assert.equal((await account()).replyReview, undefined);
});
