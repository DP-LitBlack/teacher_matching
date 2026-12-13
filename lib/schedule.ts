import type { DayPart, Goals, Profile } from "./model";

export const minute = 60_000;
const hour = 60 * minute;
export const day = 24 * hour;
export const lessonTime = 50 * minute;
export const bookingLead = 12 * hour;
export const bookingWindow = 15 * day;

// All bookings are stored as UTC milliseconds. A teacher sets recurring hours
// in their own civil time. Convert each calendar day independently across DST.
const formats = new Map<string, Intl.DateTimeFormat>();
// Memoize only civil-time conversions. The same minute occurs across many
// teachers and what-if scenarios. Never cache a person's goals or availability.
const civilMinutes = new Map<string, number>();
export function wallClock(instant: number, zone: string) {
  const key = zone + "|" + Math.floor(instant / minute);
  const hit = civilMinutes.get(key);
  if (hit !== undefined) return hit;
  if (!formats.has(zone)) {
    if (formats.size >= 96) formats.clear();
    formats.set(
      zone,
      new Intl.DateTimeFormat("en-CA", {
        timeZone: zone,
        weekday: "short",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        hourCycle: "h23",
      }),
    );
  }
  const parts = formats.get(zone)!.formatToParts(instant);
  const values: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== "literal" && part.type !== "weekday") values[part.type] = Number(part.value);
  }
  const result = Date.UTC(values.year, values.month - 1, values.day, values.hour, values.minute);
  if (civilMinutes.size >= 8192) civilMinutes.clear();
  civilMinutes.set(key, result);
  return result;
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
  const earliest = now + bookingLead;
  const end = now + bookingWindow;
  const localStart = Math.floor(wallClock(earliest, profile.zone) / day) * day;
  const slots: number[] = [];
  for (let date = localStart; date <= localStart + 16 * day; date += day) {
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
