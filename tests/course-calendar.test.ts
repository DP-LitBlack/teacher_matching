import { test } from "node:test";
import assert from "node:assert/strict";
import { findMatches, comparisonSearch } from "../lib/match";
import { demoGoals, type Goals, type Teacher } from "../lib/model";
import { examples } from "../lib/examples";
import { experiment } from "../lib/experiment";
import { courseDates, reviewDates } from "../lib/course-calendar";
import {
  day,
  bookingWindow,
  inTeachingHours,
  lessonTime,
  wallClock,
  repeatedHour,
} from "../lib/schedule";
import { withinPreferences, beforeDeadline } from "../lib/routine";

const now = Date.parse("2026-12-13T00:15:00Z");
const simple: Teacher = { ...examples[0], zone: "UTC", weekdays: [1, 4], hours: [10] };
const goals: Goals = { ...demoGoals, zone: "UTC" };

test("a late sprint start can use the last morning before the exam, including an exact finish", () => {
  const teacher = { ...simple, weekdays: [0, 1, 3], hours: [7] };
  const g: Goals = { ...goals, deadline: 2 };
  const start = Date.parse("2026-12-14T07:50Z");
  const wednesday = Date.parse("2026-12-16T07:00Z");
  const sunday = Date.parse("2026-12-20T07:00Z");
  const last = Date.parse("2026-12-28T07:00Z");
  // The first study week runs from Sunday through Saturday. The initial
  // Mon–Sun availability check alone would wrongly discard this start.
  const match = findMatches([teacher], g, start).matches[0];
  assert.deepEqual(match.courseSlots, [wednesday, sunday]);
  const dates = courseDates(match, g, start, sunday);
  assert.equal(dates.length, 4);
  assert.equal(dates[0], sunday);
  assert.equal(dates.at(-1), last);
  assert.equal(last + lessonTime, start + 14 * day);
  for (const m of [
    findMatches([teacher], g, start - 60_000).matches[0],
    findMatches([teacher], g, start, { [teacher.id]: [last] }).matches[0],
    findMatches([{ ...teacher, closedDates: ["2026-12-28"] }], g, start).matches[0],
  ])
    assert.deepEqual(m.courseSlots, [wednesday]);
});

test("one closed day in week five can rule out a full course without hiding available single lessons", () => {
  const teacher = { ...simple, closedDates: ["2027-01-14"] };
  const normal = findMatches([simple], goals, now).matches[0];
  const reduced = findMatches([teacher], goals, now).matches[0];
  assert.equal(normal.canCourse, true);
  assert.equal(reduced.routine.canKeepPace, true);
  assert.equal(reduced.canCourse, false);
  assert.deepEqual(reduced.slots, normal.slots);
  assert.deepEqual(reduced.courseSlots, []);
  assert.deepEqual(courseDates(reduced, goals, now, reduced.routine.preferred), []);
  assert.match(reduced.caveats[0], /later weeks/);
  const alternate = { ...simple, id: "alternative", rate: 34 };
  assert.equal(findMatches([teacher, alternate], goals, now).matches[0].teacher.id, "alternative");
  const compare = comparisonSearch({ teachers: [teacher], busy: {} }, now);
  for (const deadline of [8, 2, 8] as const) {
    const request = { ...goals, deadline };
    assert.deepEqual(compare(request), findMatches([teacher], request, now));
    assert.equal(compare(request).matches[0].canCourse, deadline === 2);
  }
});

test("a course calendar holds the selected start, finds a replacement day and retains the price", () => {
  const teacher = { ...simple, weekdays: [1, 4, 5], hours: [9, 10, 16], closedDates: ["2027-01-14"] };
  const {
    matches: [m],
    plan,
  } = findMatches([teacher], goals, now);
  const first = Date.parse("2026-12-14T16:00Z");
  const dates = courseDates(m, goals, now, first);
  assert.equal(dates.length, plan.lessons);
  assert.equal(dates[0], first);
  assert.ok(dates.includes(Date.parse("2027-01-15T16:00Z")));
  assert.ok(dates.every((d) => inTeachingHours(teacher, d)));
  assert.equal(m.courseTotal, plan.lessons * teacher.rate);
  assert.ok(dates.some((d) => d > now + bookingWindow));
  assert.ok(m.courseSlots.every((d) => d < now + bookingWindow));
  assert.deepEqual(courseDates(m, goals, now, first + 1), []);
  const busied = Date.parse("2027-01-15T16:00Z");
  const rerun = findMatches([teacher], goals, now, { [teacher.id]: [busied] });
  const fresh = courseDates(rerun.matches[0], goals, now, first, [busied]);
  assert.equal(fresh.length, plan.lessons);
  assert.ok(!fresh.includes(busied));
  assert.notDeepEqual(fresh, dates);
});

test("local hours after a clock change are checked even beyond the booking window", () => {
  const start = Date.parse("2027-02-14T06:00Z");
  const t = { ...simple, zone: "America/New_York", hours: [12] };
  const g: Goals = { ...goals, when: "Evening" };
  const evening = findMatches([t], g, start).matches[0];
  assert.ok(evening.routine.canKeepPace);
  assert.equal(evening.canCourse, false);
  const flexible = findMatches([t], goals, start).matches[0];
  const times = courseDates(flexible, goals, start, flexible.routine.preferred);
  assert.deepEqual([...new Set(times.map((s) => new Date(s).getUTCHours()))], [17, 16]);
  assert.ok(times.every((d) => inTeachingHours(t, d)));
});

test("every offered starting date yields a complete local week at every pace within the time limit", () => {
  const start = Date.parse("2027-03-05T07:00Z");
  for (const zone of [
    "America/Chicago",
    "Europe/Dublin",
    "Asia/Kathmandu",
    "Pacific/Auckland",
    "Asia/Shanghai",
  ]) {
    for (const pace of [1, 2, 3] as const) {
      const g: Goals = { ...demoGoals, deadline: 4, pace, zone };
      const t = {
        ...simple,
        zone: "America/New_York",
        weekdays: [1, 2, 3, 4, 5, 6, 0],
        hours: [7, 12, 21],
      };
      const {
        matches: [m],
        plan,
      } = findMatches([t], g, start);
      assert.ok(m.canCourse);
      assert.ok(m.courseSlots.includes(m.routine.preferred));
      for (const first of m.courseSlots) {
        const dates = courseDates(m, g, start, first);
        assert.equal(dates.length, plan.lessons);
        assert.equal(dates[0], first);
        const days = dates.map((s) => Math.floor(wallClock(s, zone) / day));
        assert.equal(new Set(days).size, plan.lessons);
        dates.forEach((s, i) => {
          assert.ok(inTeachingHours(t, s) && withinPreferences(s, g) && beforeDeadline(s, start, g));
          assert.ok(!i || dates[i - 1] + lessonTime <= s);
          assert.equal(Math.floor((days[i] - days[0]) / 7), Math.floor(i / pace));
        });
      }
    }
  }
});

test("recover multiple changes in a week without moving the first lesson or editing stored dates", () => {
  const t = { ...simple, weekdays: [1, 2, 3, 4, 5, 6], hours: [10] };
  const request: Goals = { ...goals, pace: 3 };
  const lesson = (date: number) => Date.UTC(2026, 11, date, 10);
  const dates = [14, 16, 18, 21, 23, 25].map(lesson);
  const initial = dates.slice();
  const busy = [lesson(16), lesson(18), lesson(24)];
  const changed = { ...t, closedDates: ["2026-12-14", "2026-12-21", "2026-12-23", "2026-12-25"] };
  const issues = reviewDates(changed, request, dates, now, now, busy);
  assert.ok(!issues.has(dates[0]));
  assert.equal(issues.size, 5);
  // Only two usable days in week two. The third must remain unresolved.
  assert.equal([...issues.values()].filter((t) => t === null).length, 1);
  const suggested = dates.map((d) => issues.get(d) ?? d);
  assert.deepEqual(
    suggested,
    suggested.slice().sort((a, b) => a - b),
  );
  assert.equal(new Set(suggested).size, dates.length);
  for (const [original, alternative] of issues) {
    if (!alternative) continue;
    assert.ok(inTeachingHours(changed, alternative));
    assert.ok(!busy.includes(alternative));
    assert.equal(
      Math.floor((alternative - dates[0]) / (day * 7)),
      Math.floor((original - dates[0]) / (day * 7)),
    );
  }
  assert.deepEqual(dates, initial);
  assert.equal(reviewDates(t, request, dates, now, now).size, 0);
});

test("a recovery keeps the closest practical hour, the deadline and the student's local days", () => {
  const first = Date.parse("2026-12-14T10:00Z");
  const original = Date.parse("2026-12-17T10:00Z");
  const dates = [first, original];
  const busy = [original + 30 * 60000];
  const t = { ...simple, weekdays: [1, 3, 4, 5], hours: [9, 10, 11, 13] };
  const request: Goals = { ...goals, when: "Morning", studyDays: [1, 4] };
  assert.equal(reviewDates(t, request, dates, now, now, busy).get(original), original - 3600000);
  assert.equal(
    reviewDates({ ...t, hours: [10, 11, 13] }, request, dates, now, now, busy).get(original),
    null,
  );
  const late = { ...t, weekdays: [1, 0] };
  assert.equal(
    reviewDates(late, { ...goals, deadline: 2 }, dates, now, now).get(original),
    Date.parse("2026-12-20T10:00Z"),
  );
  const shorter = [first, original, first + 7 * day, original + 7 * day];
  assert.equal(
    reviewDates(late, { ...goals, deadline: 2 }, shorter, now, now).get(original + 7 * day),
    null,
  );
  assert.equal(reviewDates(late, goals, dates, now, original + 1).size, 0);
});

test("civil minute reuse stays local to each zone, including after many different course dates", () => {
  const spring = Date.parse("2027-03-14T07:00:00Z");
  const check = () => {
    for (const offset of [0, 59000]) {
      assert.equal(wallClock(spring + offset, "America/New_York"), Date.UTC(2027, 2, 14, 3));
      assert.equal(wallClock(spring + offset, "Asia/Kathmandu"), Date.UTC(2027, 2, 14, 12, 45));
    }
    assert.equal(wallClock(spring - 1, "America/New_York"), Date.UTC(2027, 2, 14, 1, 59));
    assert.equal(wallClock(spring, "UTC"), spring);
  };
  check();
  for (let i = 0; i < 8300; i++) {
    const instant = spring + 3600000 * i;
    assert.equal(wallClock(instant, "Asia/Shanghai"), instant + 8 * 3600000);
  }
  check();
});

test("the lab can demonstrate a later absence with identical student constraints on both sides", () => {
  for (const zone of [
    "America/Chicago",
    "Asia/Shanghai",
    "Australia/Lord_Howe",
    "Europe/Dublin",
    "Pacific/Auckland",
    "Asia/Kathmandu",
  ]) {
    for (const time of [now, Date.parse("2027-02-26T17:30Z"), Date.parse("2027-10-20T04:00Z")]) {
      const x = experiment(zone, time, 4, 4);
      assert.deepEqual(x.before, x.after);
      assert.deepEqual(x.before.studyDays, [1, 3]);
      const course = x.original.matches[0],
        unavailable = x.result.matches.find((m) => m.teacher.id === course.teacher.id)!;
      assert.ok(course.canCourse);
      assert.ok(unavailable.routine.canKeepPace);
      assert.equal(unavailable.canCourse, false);
      assert.ok(x.result.matches[0].canCourse);
      assert.notEqual(x.result.matches[0].teacher.id, course.teacher.id);
      assert.equal(x.weeklyDays?.length, 6);
      assert.deepEqual(x.weeklyDays?.map((n, i) => (n < x.after.pace ? i + 1 : 0)).filter(Boolean), [5]);
      assert.deepEqual(x.original.plan, x.result.plan);
      assert.equal(x.teachers.filter((t) => t.closedDates?.length === 7).length, 1);
      assert.ok(examples.every((t) => !t.closedDates?.length));
    }
  }
});

test("both copies of a repeated wall-clock time need an offset, including a half-hour change", () => {
  for (const [zone, early, late] of [
    ["America/New_York", "2027-11-07T05:00Z", "2027-11-07T06:00Z"],
    ["Europe/London", "2027-10-31T00:59Z", "2027-10-31T01:59Z"],
    ["Australia/Lord_Howe", "2027-04-03T14:30Z", "2027-04-03T15:00Z"],
  ]) {
    const first = Date.parse(early);
    const second = Date.parse(late);
    assert.equal(wallClock(first, zone), wallClock(second, zone));
    assert.equal(repeatedHour(first, zone), true);
    assert.equal(repeatedHour(second, zone), true);
    assert.equal(repeatedHour(first - 3600000, zone), false);
    assert.equal(repeatedHour(second + 3600000, zone), false);
    assert.equal(repeatedHour(first, "Asia/Shanghai"), false);
  }
  assert.equal(repeatedHour(Date.parse("2027-03-14T07:00Z"), "America/New_York"), false);
});
