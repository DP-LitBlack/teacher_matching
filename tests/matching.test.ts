import { test } from "node:test";
import assert from "node:assert/strict";
import { findMatches, recommend } from "../lib/match";
import { examples } from "../lib/examples";
import { exampleGoals, type Goals } from "../lib/model";
import { practiceFor } from "../lib/practice";
import { goalSchema, profileSchema } from "../lib/validation";
import {
  availableSlots,
  bookingLead,
  bookingWindow,
  day,
  groupSlots,
  inWindow,
  minute,
  suggestedSlot,
} from "../lib/schedule";

const now = Date.parse("2026-12-12T22:55:00Z");

test("the walkthrough is a real six-week recommendation with a daytime suggestion", () => {
  const plan = recommend(exampleGoals);
  assert.equal(plan.weeks, 6);
  assert.equal(plan.lessons, 12);
  const { matches } = findMatches(examples, exampleGoals, now);
  assert.equal(matches[0].teacher.id, "ellie");
  assert.equal(matches[0].teacher.rate * plan.lessons, 384);
  const suggested = suggestedSlot(matches[0].slots, exampleGoals.zone);
  assert.equal(new Date(suggested).toISOString(), "2026-12-14T16:00:00.000Z");
  assert.equal(matches[1].teacher.id, "daniel");
});

test("each pace and deadline fits the available coaching block, including unknown or higher starting scores", () => {
  for (const current of [null, 1, 4.5, 6, 6.5, 7, 8, 9]) {
    for (const deadline of [0, 2, 4, 8, 12] as const) {
      for (const pace of [1, 2, 3] as const) {
        const plan = recommend({ ...exampleGoals, current, deadline, pace });
        assert.ok(plan.weeks >= 2 && (!deadline || plan.weeks <= deadline));
        assert.equal(plan.weeks * pace, plan.lessons);
        assert.equal(plan.curriculum[0].number, 1);
        assert.equal(plan.curriculum.at(-1)?.number, plan.weeks);
        assert.ok(plan.curriculum.every((week) => week.units.length === pace));
        if (current === null) assert.match(plan.rationale, /level check/);
        if (plan.limited) assert.match(plan.rationale, /deadline/);
        if (current !== null && current >= 7) assert.match(plan.rationale, /consistency/);
      }
    }
  }
});

test("curriculum is exam-specific and does not prescribe a made-up score", () => {
  const academic = recommend(exampleGoals);
  const general = recommend({ ...exampleGoals, exam: "General Training" });
  assert.ok(
    academic.curriculum
      .flatMap((w) => w.units)
      .some((u) => u.topic === "overview" && /trends/.test(u.task)),
  );
  assert.ok(
    general.curriculum.flatMap((w) => w.units).some((u) => u.topic === "tone" && /manager/.test(u.task)),
  );
  const balanced = recommend({ ...exampleGoals, focus: [], current: null, exam: "Undecided" });
  assert.equal(new Set(balanced.curriculum.flatMap((w) => w.units.map((u) => u.skill))).size, 4);
  assert.match(balanced.curriculum[0].units[0].task, /Confirm the right test type/);
  assert.doesNotMatch(balanced.rationale, /band \d/);
});

test("each mini-lesson offers actionable feedback and one supported answer", () => {
  for (const exam of ["Academic", "General Training", "Undecided"] as const) {
    for (const skill of ["Listening", "Speaking", "Writing", "Reading"] as const) {
      const exercise = practiceFor(skill, exam);
      assert.equal(exercise.options.length, 3);
      assert.equal(exercise.options.filter((option) => option.correct).length, 1);
      assert.equal(new Set(exercise.options.map((option) => option.text)).size, 3);
      assert.ok(exercise.options.every((option) => option.feedback.length > 45));
      assert.match(exercise.next, /teacher/);
    }
  }
  assert.match(practiceFor("Writing", "Academic").question, /overview/);
  assert.match(practiceFor("Writing", "General Training").context, /hotel manager/);
});

test("budget and exam are hard limits and the first skill matters", () => {
  const match = (p: Partial<Goals>) => findMatches(examples, { ...exampleGoals, ...p }, now);
  assert.equal(match({ budget: 25 }).matches[0].teacher.id, "daniel");
  assert.equal(match({ focus: ["Speaking", "Writing"] }).matches[0].teacher.id, "daniel");
  const general = match({ exam: "General Training", budget: 25, when: "Evening", zone: "Asia/Kolkata" });
  assert.ok(general.matches.length > 0);
  for (const { teacher, slots } of general.matches) {
    assert.ok(teacher.rate <= 25);
    assert.ok(teacher.exams.includes("General Training"));
    assert.ok(slots.every((s) => inWindow(s, "Asia/Kolkata", "Evening")));
  }
  const none = findMatches([examples[0]], { ...exampleGoals, budget: 25 }, now);
  assert.equal(none.matches.length, 0);
  assert.match(none.reason, /price limit/);
  assert.match(
    findMatches([examples[2]], { ...exampleGoals, exam: "General Training" }, now).reason,
    /test type/,
  );
  assert.match(
    findMatches([examples[2]], { ...exampleGoals, focus: ["Listening"] }, now).reason,
    /specializes/,
  );
});

test("full calendars are excluded and openings respect local rather than teacher weekends", () => {
  const slots = availableSlots(examples[0], now);
  const empty = findMatches([examples[0]], exampleGoals, now, { ellie: slots });
  assert.equal(empty.matches.length, 0);
  assert.match(empty.reason, /schedule/);
  const weekend = Date.parse("2027-01-02T00:30:00Z");
  assert.equal(inWindow(weekend, "America/Los_Angeles", "Weekends"), false);
  assert.equal(inWindow(weekend, "Asia/Tokyo", "Weekends"), true);
});

test("local start times survive DST changes and missing spring-forward hours are skipped", () => {
  const profile = { zone: "America/New_York", weekdays: [0], hours: [2, 9] };
  const spring = availableSlots(profile, Date.parse("2026-03-06T12:00:00Z"));
  assert.deepEqual(
    spring.map((s) => new Date(s).toISOString().slice(0, 16)),
    ["2026-03-08T13:00", "2026-03-15T06:00", "2026-03-15T13:00"],
  );
  const fall = availableSlots({ ...profile, hours: [1] }, Date.parse("2026-10-30T12:00:00Z"));
  assert.equal(fall.length, 2);
  assert.equal(new Set(fall).size, 2);
});

test("fractional offsets, blocked times and booking lead are preserved", () => {
  const p = { zone: "Asia/Kathmandu", weekdays: [1, 3], hours: [9, 11] };
  const raw = availableSlots(p, now);
  assert.ok(
    raw.every(
      (t) => t >= now + bookingLead && t < now + bookingWindow && new Date(t).getUTCMinutes() === 15,
    ),
  );
  const filtered = availableSlots(p, now, [raw[0] + 30 * minute]);
  assert.deepEqual(filtered, raw.slice(1));
  assert.deepEqual(groupSlots(raw, p.zone).flat(), raw);
  assert.ok(groupSlots(raw, p.zone).every((group) => group.length === 2));
  assert.equal(bookingWindow, 15 * day);
});

test("input schemas reject invalid scores, duplicate skill choices and unsupported zones", () => {
  assert.equal(goalSchema.safeParse(exampleGoals).success, true);
  for (const patch of [
    { target: 6.3 },
    { current: 10 },
    { focus: ["Writing", "Writing"] },
    { zone: "Atlantis/City" },
    { budget: -1 },
    { pace: 4 },
  ])
    assert.equal(goalSchema.safeParse({ ...exampleGoals, ...patch }).success, false);
  for (const { id, sample, portrait, ...p } of examples)
    assert.equal(profileSchema.safeParse(p).success, true);
});
