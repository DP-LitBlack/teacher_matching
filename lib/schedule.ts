import type { DayPart, Goals, Profile } from "./model";

export const minute = 60_000;
const hour = 60 * minute;
export const day = 24 * hour;
export const lessonTime = 50 * minute;
// First lessons have a rolling booking window. This is separate from the
// two seven-day study weeks used to check whether a course fits.
export const bookingLeadHours = 12;
export const bookingWindowDays = 15;
export const bookingLead = bookingLeadHours * hour;
export const bookingWindow = bookingWindowDays * day;
export const maxDaysOff = 31;

// All bookings are stored as UTC milliseconds. A teacher sets recurring hours
// in their own civil time. Convert each calendar day independently across DST.
// Keep only date conversions in this bounded cache, never individual schedules.
// Numeric minute keys let recurring hours be reused across teachers without
// allocating a new string for every opening in a full-course comparison.
type ZoneClock = {
  format: Intl.DateTimeFormat;
  minutes: Map<number, number>;
};
const clocks = new Map<string, ZoneClock>();
let cachedMinutes = 0;
function zoneClock(zone: string) {
  let clock = clocks.get(zone);
  if (!clock) {
    if (clocks.size >= 96) {
      clocks.clear();
      cachedMinutes = 0;
    }
    clock = {
      minutes: new Map(),
      format: new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        hourCycle: "h23",
      }),
    };
    clocks.set(zone, clock);
  }
  return clock;
}
export function wallClock(instant: number, zone: string) {
  const key = Math.floor(instant / minute);
  const clock = zoneClock(zone);
  const hit = clock.minutes.get(key);
  if (hit !== undefined) return hit;
  const values: Record<string, number> = {};
  for (const part of clock.format.formatToParts(instant)) {
    if (part.type !== "literal") values[part.type] = Number(part.value);
  }
  const result = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute);
  if (cachedMinutes >= 8192) {
    for (const c of clocks.values()) c.minutes.clear();
    cachedMinutes = 0;
  }
  cachedMinutes++;
  clock.minutes.set(key, result);
  return result;
}
// A student's clock can show the same minute twice when clocks move back.
// Compare offsets on the adjacent days, then verify the exact local minute.
// The change can be less than an hour and either occurrence may be unavailable.
export function repeatedHour(instant: number, zone: string) {
  const local = wallClock(instant, zone);
  const earlier = wallClock(instant - day, zone) + day - local;
  if (earlier > 0 && wallClock(instant - earlier, zone) === local) return true;
  const later = local + day - wallClock(instant + day, zone);
  return later > 0 && wallClock(instant + later, zone) === local;
}

function toInstant(local: number, zone: string) {
  // Re-evaluate at the candidate instant for half-hour zones and DST.
  let candidate = local;
  for (let i = 0; i < 3; i++) {
    const delta = local - wallClock(candidate, zone);
    if (!delta) return candidate;
    candidate += delta;
  }
  return null; // The requested wall-clock hour does not exist that day.
}

export type TeachingSchedule = Pick<
  Profile,
  "weekdays" | "hours" | "customHours" | "closedDates" | "zone"
>;
export const weekdaysInOrder = [1, 2, 3, 4, 5, 6, 0];

export function hoursForDay(profile: TeachingSchedule, weekday: number) {
  if (!profile.weekdays.includes(weekday)) return [];
  return profile.customHours?.[weekday] ?? profile.hours;
}
export function weeklyStarts(profile: TeachingSchedule) {
  return profile.weekdays.reduce((total, day) => total + hoursForDay(profile, day).length, 0);
}
export function scheduleGroups(profile: TeachingSchedule) {
  const groups = new Map<string, { weekdays: number[]; hours: number[] }>();
  for (const day of weekdaysInOrder) {
    const hours = [...hoursForDay(profile, day)].sort((a, b) => a - b);
    if (!hours.length) continue;
    const key = hours.join(",");
    if (!groups.has(key)) groups.set(key, { weekdays: [], hours });
    groups.get(key)!.weekdays.push(day);
  }
  return [...groups.values()];
}

// Use the teacher's civil date, even when the student's calendar is a day ahead.
export function dateKey(local: number) {
  return new Date(local).toISOString().slice(0, 10);
}
export function scheduleOf({
  zone,
  weekdays,
  hours,
  customHours,
  closedDates,
}: TeachingSchedule): TeachingSchedule {
  return { zone, weekdays, hours, customHours, closedDates };
}
export function inTeachingHours(profile: TeachingSchedule, instant: number) {
  const local = wallClock(instant, profile.zone);
  const d = new Date(local);
  return (
    !profile.closedDates?.includes(dateKey(local)) &&
    d.getUTCMinutes() === 0 &&
    hoursForDay(profile, d.getUTCDay()).includes(d.getUTCHours())
  );
}
export function availableSlots(profile: TeachingSchedule, now: number, busy: number[] = []) {
  return openingsBetween(profile, now + bookingLead, now + bookingWindow, busy);
}

// Beyond the booking window these are estimates from recurring hours, never holds.
export function openingsBetween(
  profile: TeachingSchedule,
  earliest: number,
  end: number,
  busy: number[],
) {
  if (end <= earliest) return [];
  const localEnd = Math.floor(wallClock(end, profile.zone) / day) * day;
  const localStart = Math.floor(wallClock(earliest, profile.zone) / day) * day;
  const slots: number[] = [];
  for (let date = localStart; date <= localEnd; date += day) {
    if (profile.closedDates?.length && profile.closedDates.includes(dateKey(date))) continue;
    for (const h of hoursForDay(profile, new Date(date).getUTCDay())) {
      const slot = toInstant(date + h * hour, profile.zone);
      if (slot === null || slot < earliest || slot >= end) continue;
      if (!busy.some((t) => Math.abs(t - slot) < lessonTime)) slots.push(slot);
    }
  }
  return slots.sort((a, b) => a - b);
}

export function inWindow(slot: number, zone: string, when: Goals["when"]) {
  if (when === "Flexible") return true;
  const local = new Date(wallClock(slot, zone));
  if (when === "Weekends") return local.getUTCDay() === 6 || local.getUTCDay() === 0;
  const ranges: Record<DayPart, number[]> = { Morning: [6, 12], Afternoon: [12, 17], Evening: [17, 23] };
  const [from, to] = ranges[when];
  return local.getUTCHours() >= from && local.getUTCHours() < to;
}

export function groupSlots(slots: number[], zone: string) {
  const dates = new Map<number, number[]>();
  for (const slot of slots) {
    const date = Math.floor(wallClock(slot, zone) / day);
    if (!dates.has(date)) dates.set(date, []);
    dates.get(date)!.push(slot);
  }
  return Array.from(dates.values());
}

// Prefer a daytime suggestion even when the learner selected "Any time".
// Keep the full schedule available to night-shift students.
export function suggestedSlot(slots: number[], zone: string) {
  return (
    slots.find((s) => {
      const hour = new Date(wallClock(s, zone)).getUTCHours();
      return hour >= 8 && hour < 21;
    }) ?? slots[0]
  );
}
