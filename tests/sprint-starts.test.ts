import { test } from "node:test";
import assert from "node:assert/strict";
import { findMatches } from "../lib/match";
import { courseDates } from "../lib/course-calendar";
import { examples } from "../lib/examples";
import { demoGoals, type Goals, type Teacher } from "../lib/model";

// A two-week sprint is shorter than the booking window. We can enumerate
// every eligible teacher hour independently without using the planner's
// slot generation, clock conversion or course feasibility functions.
test("every viable sprint start is offered across weekday combinations and clock changes", () => {
  const day = 86_400_000,
    hour = 3_600_000,
    lesson = 50 * 60_000;
  const hours = [0, 7, 16, 23];
  const clocks = ["2026-12-14T07:50Z", "2027-03-07T23:21Z", "2027-10-29T01:00Z", "2027-09-26T11:10Z"];
  const zones = [
    "UTC",
    "Asia/Shanghai",
    "Asia/Kathmandu",
    "America/New_York",
    "Europe/London",
    "Australia/Lord_Howe",
    "Pacific/Auckland",
  ];
  for (const clock of clocks)
    for (const zone of zones) {
      const now = Date.parse(clock);
      const earliest = now + 12 * hour,
        deadline = now + 14 * day;
      const fmt = new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
      });
      function civilDay(time: number) {
        const parts = Object.fromEntries(
          fmt.formatToParts(time).map(({ type, value }) => [type, Number(value)]),
        );
        return Date.UTC(parts.year, parts.month - 1, parts.day) / day;
      }
      const offset = civilDay(earliest);
      const local = new Map<number, number>();
      for (let t = Math.ceil(earliest / hour) * hour; t + lesson <= deadline; t += hour) {
        if (hours.includes(new Date(t).getUTCHours())) local.set(t, civilDay(t) - offset);
      }
      for (let mask = 1; mask < 128; mask++) {
        const weekdays = [0, 1, 2, 3, 4, 5, 6].filter((d) => mask & (1 << d));
        const teacher: Teacher = {
          ...examples[0],
          zone: "UTC",
          skills: ["Writing", "Speaking", "Listening", "Reading"],
          hours,
          weekdays,
        };
        const openings = [...local.keys()].filter((t) => weekdays.includes(new Date(t).getUTCDay()));
        const dates = [...new Set(openings.map((t) => local.get(t)!))];
        const weekSize = (from: number) => dates.filter((d) => d >= from && d < from + 7).length;
        for (const pace of [1, 2, 3] as const) {
          const g: Goals = { ...demoGoals, zone, deadline: 2, pace };
          const report = findMatches([teacher], g, now);
          const m = report.matches[0];
          const context = JSON.stringify({ clock, zone, weekdays, pace });
          assert.equal(report.plan.weeks, 2);
          assert.deepEqual(m?.slots ?? [], openings, context);
          // The two-week routine may begin one day later if the initial
          // partial date has no openings. Each course then has its own start.
          const fits = (from: number) => weekSize(from) >= pace && weekSize(from + 7) >= pace;
          const regular = fits(0) || (!dates.includes(0) && weekSize(0) < pace && fits(1));
          const viable = regular ? openings.filter((t) => fits(local.get(t)!)) : [];
          assert.deepEqual(m?.courseSlots ?? [], viable, context);
          for (const start of viable) {
            const schedule = courseDates(m, g, now, start);
            assert.equal(schedule[0], start, context);
            assert.equal(schedule.length, 2 * pace, context);
            assert.equal(new Set(schedule.map((s) => local.get(s))).size, 2 * pace, context);
            schedule.forEach((s, i) => {
              assert.ok(openings.includes(s) && s + lesson <= deadline, context);
              assert.equal(
                Math.floor((local.get(s)! - local.get(start)!) / 7),
                Math.floor(i / pace),
                context,
              );
              assert.ok(!i || s - schedule[i - 1] >= lesson, context);
            });
          }
        }
      }
    }
});
