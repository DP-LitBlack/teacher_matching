import { availableSlots, bookingLead, day, minute, wallClock, lessonTime } from "./schedule";
import type { Goals } from "./model";

import type { TeachingSchedule as Hours } from "./schedule";
type Opening = { slot: number; minute: number; offset: number; quality: number };
export type Routine = {
  firstWeek: number[];
  secondWeek: number[];
  repeated: number;
  achieved: number;
  score: number;
  preferred: number;
  daysOpen: number;
  canKeepPace: boolean;
};
type CalendarChoice = {
  offset: number;
  time: Opening;
  repeat?: Opening;
};
const hours = { Morning: [6, 12], Afternoon: [12, 17], Evening: [17, 23] };
function allowed(local: number, g: Goals) {
  const d = new Date(local);
  const weekday = d.getUTCDay();
  if (g.studyDays?.length && !g.studyDays.includes(weekday)) return false;
  if (g.when === "Flexible") return true;
  if (g.when === "Weekends") return weekday === 6 || weekday === 0;
  const [start, end] = hours[g.when];
  return d.getUTCHours() >= start && d.getUTCHours() < end;
}
export const withinPreferences = (slot: number, g: Goals) =>
  (g.when === "Flexible" && !g.studyDays?.length) || allowed(wallClock(slot, g.zone), g);
export const beforeDeadline = (slot: number, now: number, g: Goals) =>
  !g.deadline || slot + lessonTime <= now + g.deadline * 7 * day;

export function matchingSlots(t: Hours, g: Goals, now: number, busy: number[] = []) {
  return availableSlots(t, now, busy).filter(
    (slot) => beforeDeadline(slot, now, g) && withinPreferences(slot, g),
  );
}

export function conveniences(clock: number, g: Goals) {
  if (g.when !== "Flexible" && g.when !== "Weekends") return 1;
  const hour = clock / 60;
  return hour >= 8 && hour < 21 ? 1 : hour >= 6 && hour < 23 ? 0.68 : 0.08;
}

// Solve a maximum-quality pattern of distinct student days. First maximize
// the number of usable days. Then prefer identical local times a week later,
// well-spaced lessons and daylight hours. There are at most 35 day sets.
function bestDays(candidates: CalendarChoice[], pace: number) {
  const length = Math.min(candidates.length, pace);
  let best: CalendarChoice[] = [];
  let quality = -Infinity;
  function choose(prefix: CalendarChoice[], index: number) {
    if (prefix.length === length) {
      if (!prefix.length) return;
      const repeats = prefix.filter((t) => t.repeat).length;
      const spacing = prefix.map((v, i) => {
        const next = prefix[(i + 1) % length];
        return (next.offset - v.offset + 7) % 7 || 7;
      });
      const minSpacing = Math.min(...spacing);
      const value =
        repeats * 6 +
        prefix.reduce((acc, x) => acc + x.time.quality, 0) +
        0.4 * minSpacing -
        0.015 * prefix[0].offset;
      if (value > quality) {
        quality = value;
        best = prefix;
      }
      return;
    }
    for (let i = index; i <= candidates.length - length + prefix.length; i++)
      choose([...prefix, candidates[i]], i + 1);
  }
  choose([], 0);
  return best;
}

// The first calendar day may be nearly over after the booking lead. If it
// has no usable opening, test the next two complete local weeks as well.
// Shift by one day only when it actually recovers the requested pace. The
// same filtered, sorted slots and study weeks are used for checkout.
function firstStudyDay(slots: number[], goals: Goals, now: number) {
  const start = Math.floor(wallClock(now + bookingLead, goals.zone) / day);
  let last = -1,
    first = 0,
    second = 0,
    bridge = false;
  for (const slot of slots) {
    const offset = Math.floor(wallClock(slot, goals.zone) / day) - start;
    if (offset === last) continue;
    last = offset;
    if (offset === 0) return start;
    if (offset < 7) {
      if (++first >= goals.pace) return start;
    } else if (offset === 7) {
      bridge = true;
    } else if (offset <= 14 && bridge && first + 1 === goals.pace) {
      if (++second >= goals.pace) return start + 1;
    } else break;
  }
  return start;
}

// When the exam leaves no spare weeks, the selected first start must still
// leave enough separate study days to deliver the requested first week.
export function courseStarts(slots: number[], g: Goals, weeks: number, now: number) {
  if (!g.deadline || g.deadline - weeks >= 2) return slots;
  const start = firstStudyDay(slots, g, now);
  const lastStartWeek = Math.max(0, g.deadline - weeks);
  const limit = start + 7 * (lastStartWeek + 1);
  const dates = slots.map((slot) => Math.floor(wallClock(slot, g.zone) / day));
  const usable = [...new Set(dates.filter((d) => d < limit))];
  const latest = usable[usable.length - g.pace];
  return slots.filter((_, i) => dates[i] <= latest);
}

export function routineFor(slots: number[], goals: Goals, now: number): Routine {
  if (goals.lessonFocus && slots.length) {
    // For a single lesson, an early usable time matters more than recurrence.
    const quality = (t: number) => {
      const local = wallClock(t, goals.zone);
      const comfort = conveniences((local % day) / minute, goals);
      const speed = 1 - Math.min(1, Math.max(0, t - now - bookingLead) / (14 * day));
      return 0.74 * comfort + 0.26 * speed;
    };
    const preferred = slots.reduce((best, s) => (quality(s) > quality(best) ? s : best));
    return {
      firstWeek: [preferred],
      secondWeek: [],
      repeated: 0,
      achieved: 1,
      daysOpen: 1,
      score: quality(preferred),
      preferred,
      canKeepPace: false,
    };
  }
  const start = firstStudyDay(slots, goals, now);
  const calendar = Array.from({ length: 14 }, () => [] as Opening[]);
  for (const slot of slots) {
    const local = wallClock(slot, goals.zone);
    const offset = Math.floor(local / day) - start;
    if (offset < 0 || offset >= 14) continue;
    const clock = (((local % day) + day) % day) / minute;
    calendar[offset].push({ slot, minute: clock, offset, quality: conveniences(clock, goals) });
  }
  const best = (list: Opening[]) =>
    [...list].sort((a, b) => b.quality - a.quality || a.slot - b.slot)[0];
  const candidates = calendar.slice(0, 7).flatMap((options, offset): CalendarChoice[] => {
    if (!options.length) return [];
    const following = calendar[offset + 7];
    const same = options.filter((a) => following.some((b) => a.minute === b.minute));
    // A daytime slot is preferable to a rigid 2 am appointment.
    const repeatable = best(same);
    const convenient = best(options);
    const time = repeatable && repeatable.quality >= convenient.quality - 0.35 ? repeatable : convenient;
    return [{ time, offset, repeat: following.find((a) => a.minute === time.minute) }];
  });
  const first = bestDays(candidates, goals.pace);
  const locked = first.flatMap((d) => (d.repeat ? [d.repeat] : []));
  const rest = calendar.slice(7).flatMap((options, offset) => {
    if (!options.length || locked.some((d) => d.offset === offset + 7)) return [];
    return [{ time: best(options), offset }];
  });
  const second = [...locked, ...bestDays(rest, goals.pace - locked.length).map((d) => d.time)].sort(
    (a, b) => a.slot - b.slot,
  );
  const seats = [...first.map((d) => d.time), ...second];
  const coverage = seats.length / (2 * goals.pace);
  const stability = locked.length / goals.pace;
  const convenience = seats.reduce((acc, t) => acc + t.quality, 0) / (2 * goals.pace);
  const firstWeek = first.map((c) => c.time.slot);
  return {
    firstWeek,
    secondWeek: second.map((t) => t.slot),
    repeated: locked.length,
    achieved: seats.length,
    daysOpen: candidates.length,
    score: 0.5 * coverage + 0.3 * stability + 0.2 * convenience,
    preferred: firstWeek[0] ?? second[0]?.slot ?? slots[0],
    canKeepPace: seats.length === goals.pace * 2,
  };
}
