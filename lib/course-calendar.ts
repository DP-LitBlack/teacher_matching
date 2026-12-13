import type { Goals, Teacher } from "./model";
import type { RankedTeacher } from "./match";
import {
  bookingWindow,
  day,
  minute,
  openingsBetween,
  wallClock,
  bookingLead,
  lessonTime,
  inTeachingHours,
  type TeachingSchedule,
} from "./schedule";
import { beforeDeadline, conveniences, withinPreferences } from "./routine";

type Calendar = Map<number, number[]>;
const localDay = (instant: number, zone: string) => Math.floor(wallClock(instant, zone) / day);
const clock = (instant: number, zone: string) => (wallClock(instant, zone) % day) / minute;

// Use actual matching openings inside the bookable window. Project the rest
// from the published timetable in the teacher's zone, then apply student rules.
// A study week is seven civil dates from the selected first lesson.
function calendar(
  teacher: Teacher,
  goals: Goals,
  now: number,
  weeks: number,
  slots: number[],
  busy: number[],
): Calendar {
  const days: Calendar = new Map();
  function add(instant: number) {
    const key = localDay(instant, goals.zone);
    const row = days.get(key);
    if (row) row.push(instant);
    else days.set(key, [instant]);
  }
  for (const slot of slots) add(slot);
  const start = now + bookingWindow;
  // Extra day covers a local offset change at the end of a week.
  const end = Math.min(
    start + (weeks * 7 + 1) * day,
    goals.deadline ? now + goals.deadline * 7 * day : Infinity,
  );
  for (const slot of openingsBetween(teacher, start, end, busy)) {
    if (beforeDeadline(slot, now, goals) && withinPreferences(slot, goals)) add(slot);
  }
  return days;
}

// Every time on the same local start date has the same remaining study days.
// Never turn an estimated future time into a bookable first appointment.
export function feasibleStarts(
  teacher: Teacher,
  goals: Goals,
  now: number,
  weeks: number,
  slots: number[],
  busy: number[] = [],
) {
  if (!slots.length || goals.lessonFocus) return [];
  const days = calendar(teacher, goals, now, weeks, slots, busy);
  const checked = new Map<number, boolean>();
  // Anchor study weeks to each selected start. A cutoff based on the
  // current week could throw away a valid start before an exam.
  return slots.filter((slot) => {
    const first = localDay(slot, goals.zone);
    if (checked.has(first)) return checked.get(first);
    for (let w = 0; w < weeks; w++) {
      let count = 0;
      for (let d = first + w * 7; d < first + (w + 1) * 7 && count < goals.pace; d++) {
        if (days.has(d)) count++;
      }
      if (count < goals.pace) {
        checked.set(first, false);
        return false;
      }
    }
    checked.set(first, true);
    return true;
  });
}

type Candidate = { slot: number; offset: number; score: number };
// At most 35 distinct three-day patterns. Favor equal spacing around the
// seven-day cycle, while preserving the learner's first choice and local hours.
function pickWeek(options: Candidate[], pace: number, lockFirst: boolean) {
  let winner: Candidate[] = [];
  let best = -Infinity;
  function search(picked: Candidate[], from: number) {
    if (picked.length === pace) {
      let score = 0;
      for (let i = 0; i < pace; i++) {
        const gap = (picked[(i + 1) % pace].offset - picked[i].offset + 7) % 7 || 7;
        score += picked[i].score - 0.1 * (gap - 7 / pace) ** 2;
      }
      if (score > best) {
        best = score;
        winner = picked;
      }
      return;
    }
    for (let i = from; i <= options.length - (pace - picked.length); i++)
      search([...picked, options[i]], i + 1);
  }
  if (lockFirst) search([options[0]], 1);
  else search([], 0);
  return winner;
}

// Construct only the requested itinerary, never hundreds of calendars while
// ranking the directory. Both checkout and the booking endpoint use this code.
export function courseDates(
  match: Pick<RankedTeacher, "teacher" | "slots" | "canCourse" | "courseSlots" | "sessionCount">,
  goals: Goals,
  now: number,
  first: number,
  busy: number[] = [],
): number[] {
  if (!match.canCourse || !match.courseSlots.includes(first)) return [];
  const { pace, zone } = goals;
  const weeks = match.sessionCount / pace;
  const days = calendar(match.teacher, goals, now, weeks, match.slots, busy);
  const anchor = localDay(first, zone);
  const at = clock(first, zone);
  const pattern = new Map<number, number>();
  const result: number[] = [];
  for (let w = 0; w < weeks; w++) {
    const options: Candidate[] = [];
    for (let d = 0; d < 7; d++) {
      const list = days.get(anchor + 7 * w + d);
      if (!list?.length) continue;
      if (w === 0 && d === 0) {
        options.push({ slot: first, offset: 0, score: 0 });
        continue;
      }
      const target = pattern.get(d) ?? at;
      let best: Candidate | undefined;
      for (const slot of list) {
        const local = clock(slot, zone);
        const consistent = pattern.has(d) && local === target;
        const score =
          4 * conveniences(local, goals) +
          (consistent ? 5 : pattern.has(d) ? 1 : 0) -
          Math.abs(local - target) / 720;
        if (!best || score > best.score) best = { slot, offset: d, score };
      }
      if (best) options.push(best);
    }
    const selected = pickWeek(options, pace, w === 0);
    if (selected.length !== pace) return [];
    for (const { slot, offset } of selected) {
      if (!w) pattern.set(offset, clock(slot, zone));
      result.push(slot);
    }
  }
  return result;
}

// The saved proposal remains unchanged. Only later dates can receive a
// suggestion, and each suggestion must preserve the order of the lessons.
// A null value is an actual conflict with no suitable replacement this week.
export function reviewDates(
  teacher: TeachingSchedule,
  goals: Goals,
  dates: number[],
  created: number,
  now: number,
  busy: number[] = [],
) {
  const issues = new Map<number, number | null>();
  const { zone, pace } = goals;
  if (dates.length < 2 || dates.length % pace !== 0) return issues;
  const anchor = localDay(dates[0], zone);
  for (let i = 1; i < dates.length; i++) {
    const time = dates[i];
    if (
      time > now &&
      (!inTeachingHours(teacher, time) || busy.some((b) => Math.abs(b - time) < lessonTime))
    )
      issues.set(time, null);
  }
  if (!issues.size) return issues;
  for (let index = 0; index < dates.length; index += pace) {
    const original = dates.slice(index, index + pace);
    if (!original.some((s) => issues.has(s))) continue;
    const start = anchor + (index / pace) * 7;
    const candidates: Calendar = new Map();
    // Widen the UTC bounds by a day, then check the learner's exact civil dates.
    const from = Math.max(now + bookingLead, (start - 1) * day);
    for (const time of openingsBetween(teacher, from, (start + 8) * day, busy)) {
      const d = localDay(time, zone);
      if (
        d < start ||
        d >= start + 7 ||
        !beforeDeadline(time, created, goals) ||
        !withinPreferences(time, goals)
      )
        continue;
      const row = candidates.get(d);
      if (row) row.push(time);
      else candidates.set(d, [time]);
    }

    // Up to three lessons in a week. Maximize the number rescued first,
    // then minimize changes of study day and local time. Keep unaffected
    // and unresolved lessons in their original position in the sequence.
    const options = original.map((time) => {
      const date = localDay(time, zone);
      const choices = [{ date, time, cost: 0 }];
      if (issues.has(time)) {
        for (const [d, row] of candidates) {
          const distance = (t: number) =>
            Math.abs(d - date) * 2 +
            Math.abs(clock(t, zone) - clock(time, zone)) / 720 +
            1 -
            conveniences(clock(t, zone), goals);
          const best = row.reduce((a, b) => (distance(a) <= distance(b) ? a : b));
          choices.push({ date: d, time: best, cost: distance(best) });
        }
      }
      return choices;
    });
    let best = { count: 0, cost: 0, times: original };
    const search = (previous: number, times: number[], count: number, cost: number) => {
      const i = times.length;
      if (i === pace) {
        if (count > best.count || (count === best.count && cost < best.cost))
          best = { count, cost, times };
        return;
      }
      for (const choice of options[i]) {
        if (choice.date <= previous) continue;
        search(
          choice.date,
          [...times, choice.time],
          count + Number(choice.time !== original[i]),
          cost + choice.cost,
        );
      }
    };
    search(start - 1, [], 0, 0);
    best.times.forEach((time, i) => {
      if (time !== original[i]) issues.set(original[i], time);
    });
  }
  return issues;
}
