import assert from "node:assert/strict";
import { test } from "node:test";
import { examples } from "../lib/examples";
import { demoGoals, type Goals, type Reservation } from "../lib/model";
import { comparisonSearch, findMatches } from "../lib/match";
import { recoveries } from "../lib/advice";
import { directoryMatches, teacherOffer } from "../lib/offers";
import { availableSlots, day, scheduleGroups, wallClock, weeklyStarts } from "../lib/schedule";
import { goalSchema, profileSchema } from "../lib/validation";
import { agendaFor, currentBooking } from "../lib/agenda";
import { lessonWarmup } from "../lib/warmup";
import { recommend } from "../lib/course";
import { noteSchema } from "../lib/lesson-note";
import { expiresAt } from "../lib/reservations";

const now = Date.UTC(2026, 11, 13, 8);
const { id, portrait, sample, ...profile } = examples[0];
test("spoken language is an explicit limit across full plans, lessons, filters and price recoveries", () => {
  const g: Goals = { ...demoGoals, focus: ["Reading"], spoken: "Mandarin", sections: undefined };
  const directory = { teachers: examples, busy: {} };
  assert.equal(goalSchema.parse(g).spoken, "Mandarin");
  const compare = comparisonSearch(directory, now);
  for (const goals of [
    g,
    { ...g, lessonFocus: "Writing" as const },
    { ...g, budget: 20 },
    { ...g, courseBudget: 85 },
  ]) {
    const en = findMatches(examples, goals, now);
    const zh = findMatches(examples, goals, now, {}, true);
    assert.equal(en.excluded.exam, 1);
    assert.equal(en.excluded.language, 6);
    assert.deepEqual(
      zh.matches.map((m) => m.teacher.id),
      en.matches.map((m) => m.teacher.id),
    );
    assert.deepEqual(en, compare(goals));
    for (const match of [...en.matches, ...directoryMatches(examples, goals, now, {})])
      assert.equal(match.teacher.id, "sophia");
    for (const fix of recoveries(goals, en, directory, now)) {
      if (fix.label === "Allow any language") assert.equal(fix.goals.spoken, undefined);
      else assert.equal(fix.first.teacher.id, "sophia");
    }
  }
  assert.equal(compare(g).matches[0].teacher.id, "sophia");
  assert.equal(compare(demoGoals).matches[0].teacher.id, "ellie");
  const teacher = { ...examples[0], languages: "英语、普通话（流利）" };
  assert.equal(findMatches([teacher], { ...demoGoals, spoken: "Mandarin" }, now).matches.length, 1);
  assert.match(
    teacherOffer(teacher, { ...demoGoals, spoken: "Cantonese" }, now, {}, g.zone).reason,
    /Cantonese/,
  );
  assert.equal(teacherOffer(examples[0], g, now, {}, g.zone).match, undefined);
  assert.match(findMatches([examples[0]], g, now, {}, true).reason, /语言/);
});
test("a weekday override changes only that day, including across a daylight saving change", () => {
  const p = {
    ...profile,
    weekdays: [6, 1, 3],
    hours: [18, 20],
    customHours: { 6: [9, 10, 11] },
    zone: "America/Chicago",
  };
  assert.deepEqual(profileSchema.parse(p), p);
  assert.equal(weeklyStarts(p), 7);
  assert.deepEqual(scheduleGroups(p), [
    { weekdays: [1, 3], hours: [18, 20] },
    { weekdays: [6], hours: [9, 10, 11] },
  ]);
  const starts = availableSlots(p, Date.UTC(2027, 2, 7, 6));
  assert.ok(starts.length >= 14);
  const sat: number[] = [];
  for (const start of starts) {
    const local = new Date(wallClock(start, p.zone));
    const weekday = local.getUTCDay();
    assert.ok([1, 3, 6].includes(weekday));
    assert.ok((weekday === 6 ? p.customHours[6] : p.hours).includes(local.getUTCHours()));
    if (weekday === 6 && local.getUTCHours() === 9) sat.push(start);
  }
  assert.equal(sat[1] - sat[0], 7 * day - 3600000);
  const teacher = { ...p, id };
  const goals = { ...demoGoals, zone: p.zone, when: "Morning" as const, pace: 1 as const };
  const one = findMatches([teacher], goals, now).matches[0];
  assert.ok(one.canCourse);
  assert.ok(one.courseSlots.every((t) => new Date(wallClock(t, p.zone)).getUTCDay() === 6));
  assert.equal(findMatches([teacher], { ...goals, pace: 2 }, now).matches[0].canCourse, false);
  assert.ok(
    !findMatches([teacher], goals, now, { [id]: [one.routine.preferred] }).matches[0].slots.includes(
      one.routine.preferred,
    ),
  );
});
test("invalid weekly schedules and empty language lists cannot be published", () => {
  for (const customHours of [
    { 6: [] },
    { 1: [12, 12] },
    { 0: [5] },
    { 1: [-1] },
    { 1: [1.5] },
    { 1: [24] },
    { 9: [18] },
  ]) {
    assert.equal(profileSchema.safeParse({ ...profile, customHours }).success, false);
  }
  assert.equal(profileSchema.safeParse({ ...profile, languages: "、 ， ; " }).success, false);
  assert.ok(profileSchema.safeParse(profile).success);
});
test("booking lists prioritize replies for teachers and upcoming lessons for learners, including expired requests", () => {
  const item = (
    id: string,
    start: number,
    status: Reservation["status"],
    created = now,
  ): Reservation => ({
    id,
    teacherId: "T",
    teacherName: "Teacher",
    studentName: "Learner",
    starts: start,
    status,
    created,
    rate: 29,
    lessons: 1,
    course: "IELTS",
    goals: null,
    contact: null,
  });
  const soon = item("later reply", now + day, "requested");
  const urgent = item("reply first", now + day * 3, "requested", now - day * 1.9);
  const expired = item("expired", now + day * 3, "requested", now - 2 * day);
  const next = item("next lesson", now + day / 3, "accepted");
  const old = item("last month", now - day * 30, "paid");
  const rows = [soon, old, expired, next, urgent];
  assert.deepEqual(
    agendaFor(rows, now, true).all.map((x) => x.id),
    [urgent.id, soon.id, next.id, expired.id, old.id],
  );
  assert.equal(agendaFor(rows, now, false).all[0].id, next.id);
  assert.equal(agendaFor(rows, now, true).history[0].status, "expired");
  assert.equal(currentBooking(urgent, expiresAt(urgent.starts, urgent.created)).status, "expired");
  assert.equal(expired.status, "requested");
  const continuing = {
    ...old,
    lessons: 2,
    proposedStarts: [old.starts, now + day],
  };
  const cancelled = { ...continuing, id: "cancelled", starts: now + day, status: "cancelled" as const };
  const agenda = agendaFor([expired, cancelled, next, continuing], now, true);
  assert.deepEqual(
    agenda.upcoming.map((x) => x.id),
    [next.id],
  );
  assert.deepEqual(
    agenda.history.map((x) => x.id),
    [continuing.id, expired.id, cancelled.id],
  );
});
test("lesson notes keep original writing and reject common contact details, links and overlong text", () => {
  assert.equal(noteSchema.parse("  我想把作文的论据写得更具体。  "), "我想把作文的论据写得更具体。");
  assert.ok(noteSchema.safeParse("I’m at 5.5 and need 6.5 by March 14.").success);
  for (const note of [
    "Call 800-555-0123",
    "test＠example.com",
    "https://example.test",
    "ｗｗｗ.example.com",
    "太".repeat(281),
  ])
    assert.equal(noteSchema.safeParse(note).success, false);
});

test("the student warm-up follows the teacher brief and respects previous answers and ungraded pronunciation", () => {
  const request = { ...demoGoals, lessonFocus: "Writing" as const, lessonTopic: "argument" as const };
  for (const zh of [true, false]) {
    const opening = lessonWarmup(request, zh);
    assert.deepEqual(opening.first, recommend(request, zh).curriculum[0].units[0]);
    assert.equal(opening.question?.id, "park");
    const answered = { ...request, evidence: [{ item: "park", correct: true }] };
    assert.equal(lessonWarmup(answered, zh).question?.id, "office");
    const reviewed = lessonWarmup(
      { ...answered, evidence: [...answered.evidence, { item: "office", correct: false }] },
      zh,
    );
    assert.equal(reviewed.question, undefined);
    assert.ok(reviewed.check);
    const speech = lessonWarmup(
      { ...demoGoals, lessonFocus: "Speaking", lessonTopic: "pronunciation" },
      zh,
    );
    assert.equal(speech.question, undefined);
    assert.equal(speech.first.topic, "pronunciation");
  }
});
