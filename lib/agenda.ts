import type { Reservation } from "./model";
import { expiresAt } from "./reservations";
import { lessonTime } from "./schedule";

export type AgendaFilter = "waiting" | "upcoming" | "history";
export function currentBooking(r: Reservation, now: number): Reservation {
  if (r.status === "requested" && now >= expiresAt(r.starts, r.created))
    return { ...r, status: "expired" };
  return r;
}
export function agendaGroup(item: Reservation, now: number): AgendaFilter {
  const r = currentBooking(item, now);
  if (r.status === "requested") return "waiting";
  if (["accepted", "paid", "checkout"].includes(r.status) && r.starts + lessonTime > now)
    return "upcoming";
  return "history";
}

// A course may still have proposals to coordinate after the first lesson.
// Keep proposals apart from appointments so they do not block new bookings.
export function teachingDates(items: Reservation[], now: number) {
  const appointments: number[] = [];
  const suggestions: number[] = [];
  for (const item of items) {
    const r = currentBooking(item, now);
    if (!["requested", "accepted", "paid", "checkout"].includes(r.status)) continue;
    if (r.starts + lessonTime > now) appointments.push(r.starts);
    for (const time of r.proposedStarts?.slice(1) ?? []) if (time > now) suggestions.push(time);
  }
  return { appointments, suggestions };
}

// The inbox is ordered by the next job, even when the latest request is not the most urgent.
export function agendaFor(items: Reservation[], now: number, teaching: boolean) {
  const waiting: Reservation[] = [],
    upcoming: Reservation[] = [],
    history: Reservation[] = [];
  const groups = { waiting, upcoming, history };
  for (const item of items) {
    const r = currentBooking(item, now);
    groups[agendaGroup(r, now)].push(r);
  }
  const due = (r: Reservation) => expiresAt(r.starts, r.created);
  waiting.sort((a, b) => (teaching ? due(a) - due(b) : a.starts - b.starts));
  upcoming.sort((a, b) => a.starts - b.starts);
  // Future proposals are useful for planning but are never held lessons.
  // Keep these courses at the front of History, nearest proposal first.
  const nextProposal = (r: Reservation) =>
    (["accepted", "paid", "checkout"].includes(r.status) && r.proposedStarts?.find((t) => t > now)) ||
    Infinity;
  history.sort((a, b) => nextProposal(a) - nextProposal(b) || b.starts - a.starts);
  return {
    ...groups,
    all: teaching ? [...waiting, ...upcoming, ...history] : [...upcoming, ...waiting, ...history],
  };
}
