"use client";

import { useState } from "react";
import { CalendarDays, CalendarOff, ChevronDown, CircleAlert, Clock3, RotateCcw } from "lucide-react";
import { days } from "@/lib/model";
import { scheduleSchema } from "@/lib/validation";
import {
  dateKey,
  day,
  wallClock,
  bookingLead,
  bookingWindow,
  maxDaysOff,
  hoursForDay,
  inTeachingHours,
  scheduleGroups,
  weekdaysInOrder,
  type TeachingSchedule,
} from "@/lib/schedule";
import { useLanguage } from "./language";
import { Select, useMarket } from "./shared";
import { TimeZone } from "./quiz";

const hours = Array.from({ length: 24 }, (_, i) => (i + 6) % 24);
const hourLabel = (h: number, zh: boolean) =>
  zh ? String(h).padStart(2, "0") + ":00" : (h % 12 || 12) + (h >= 12 ? " pm" : " am");
const toggle = (xs: number[], value: number) =>
  xs.includes(value) ? xs.filter((v) => v !== value) : [...xs, value];

export function ScheduleSummary({ profile }: { profile: TeachingSchedule }) {
  const { zh, tr } = useLanguage();
  return (
    <span className="schedule-summary">
      {scheduleGroups(profile).map((group) => (
        <span key={group.weekdays[0]}>
          <b>{group.weekdays.map((day) => tr(days[day])).join(zh ? "、" : ", ")}</b>
          {group.hours.map((h) => hourLabel(h, zh)).join(zh ? "、" : ", ")}
        </span>
      ))}
    </span>
  );
}

export function ScheduleWarnings({
  schedule,
  initial,
  appointments,
  suggestions,
}: {
  schedule: TeachingSchedule;
  initial: TeachingSchedule;
  appointments: number[];
  suggestions: number[];
}) {
  const { zh, localeSlot } = useLanguage();
  const removed = (t: number) => !inTeachingHours(schedule, t) && inTeachingHours(initial, t);
  const affected = appointments.filter(removed).sort((a, b) => a - b);
  const affectedSuggestions = suggestions.filter(removed).sort((a, b) => a - b);
  if (!affected.length && !affectedSuggestions.length) return null;
  return (
    <div className="changed-hours" role="status">
      <CircleAlert size={16} />
      <div>
        {!!affected.length && (
          <p>
            {zh ? "仍需处理的原有预约" : "Existing commitments outside your new hours"} ·{" "}
            {localeSlot(affected[0], schedule.zone)}
            {affected.length > 1 &&
              (zh ? " 等 " + affected.length + " 次" : " + " + (affected.length - 1))}
          </p>
        )}
        {!!affectedSuggestions.length && (
          <p>
            {zh
              ? "需与学生协调的建议时间 · " + affectedSuggestions.length + " 节"
              : affectedSuggestions.length +
                (affectedSuggestions.length === 1
                  ? " proposed lesson to revisit"
                  : " proposed lessons to revisit")}
            {!affected.length && <> · {localeSlot(affectedSuggestions[0], schedule.zone)}</>}
          </p>
        )}
      </div>
    </div>
  );
}

export function Availability({
  profile,
  update,
  quickStart = false,
  appointments = [],
  suggestions = [],
}: {
  profile: TeachingSchedule;
  update: (patch: Partial<TeachingSchedule>) => void;
  quickStart?: boolean;
  appointments?: number[];
  suggestions?: number[];
}) {
  const { zh, tr } = useLanguage();
  const [editing, setEditing] = useState<number | null>(null);
  // Keep a preset reversible. Once the teacher adjusts it, their selections
  // are ordinary custom hours and can no longer be cleared by a shortcut.
  const [preset, setPreset] = useState(false);
  const [compact, setCompact] = useState(
    () =>
      quickStart &&
      !profile.customHours &&
      scheduleSchema.safeParse({
        zone: profile.zone,
        weekdays: profile.weekdays,
        hours: profile.hours,
        customHours: profile.customHours,
        closedDates: profile.closedDates,
      }).success,
  );
  const focusControl = (selector: string) =>
    requestAnimationFrame(() => document.querySelector<HTMLElement>(selector)?.focus());
  const applySchedule = (weekdays: number[], hours: number[]) => {
    update({ weekdays, hours });
    setCompact(true);
    setPreset(true);
    focusControl(".chosen-hours button");
  };
  const [showLate, setShowLate] = useState(() =>
    [...profile.hours, ...Object.values(profile.customHours ?? {}).flat()].some(
      (h) => h !== undefined && h < 6,
    ),
  );
  const selected = editing !== null && profile.weekdays.includes(editing) ? editing : null;
  const current = selected === null ? profile.hours : hoursForDay(profile, selected);
  const custom = profile.customHours ?? {};
  const count = Object.keys(custom).length;
  const hasOverride = selected !== null && !!custom[selected];
  const setDays = (weekdays: number[]) => {
    const active = Object.fromEntries(Object.entries(custom).filter(([day]) => weekdays.includes(+day)));
    if (selected !== null && !weekdays.includes(selected)) setEditing(null);
    update({ weekdays, customHours: Object.keys(active).length ? active : undefined });
  };
  const useHours = (next?: number[]) => {
    if (selected === null) {
      update({ hours: next ?? [] });
      return;
    }
    const updated = { ...custom };
    if (next) updated[selected] = next;
    else delete updated[selected];
    update({ customHours: Object.keys(updated).length ? updated : undefined });
  };
  const scheduleLabel = selected === null ? (zh ? "常规时间" : "Regular hours") : tr(days[selected]);
  const empty = profile.weekdays.find((day) => custom[day]?.length === 0);
  return (
    <>
      <p className="form-intro">
        {zh
          ? "按你的时区设置每周授课时间。学生会看到换算后的当地时间。"
          : "Set your weekly teaching hours. Students see them in their own time zone."}
      </p>
      <TimeZone value={profile.zone} onChange={(zone) => update({ zone })} />
      {compact ? (
        <div className="chosen-hours">
          <div role="status">
            <ScheduleSummary profile={profile} />
          </div>
          <div className="row">
            <button
              type="button"
              className="text-link"
              onClick={() => {
                setCompact(false);
                setPreset(false);
                focusControl("#teaching-days button[aria-pressed='true']");
              }}
            >
              {zh ? "调整授课时间" : "Adjust hours"}
            </button>
            {preset && (
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  update({ weekdays: [], hours: [] });
                  setCompact(false);
                  setPreset(false);
                  focusControl(".weekly-presets button");
                }}
              >
                <RotateCcw size={15} />
                {zh ? "撤销" : "Undo"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {quickStart && !profile.weekdays.length && !profile.hours.length && (
            <div className="weekly-presets">
              <b>{zh ? "一键选择，或在下方自选" : "Start with a schedule or choose your own below"}</b>
              <div>
                <button type="button" onClick={() => applySchedule([1, 3], [18, 19])}>
                  <strong>{zh ? "周一、周三" : "Mon & Wed"}</strong>
                  {zh ? "18:00、19:00" : "6 pm & 7 pm"}
                </button>
                <button type="button" onClick={() => applySchedule([6, 0], [9, 10])}>
                  <strong>{zh ? "周六、周日" : "Sat & Sun"}</strong>
                  {zh ? "09:00、10:00" : "9 am & 10 am"}
                </button>
              </div>
            </div>
          )}
          <fieldset className="field day-field" id="teaching-days">
            <legend>
              <CalendarDays aria-hidden="true" size={17} />
              {zh ? "每周授课日" : "Teaching days"}
            </legend>
            <div
              className="options teach-days"
              role="group"
              aria-label={zh ? "每周授课日" : "Teaching days"}
            >
              {weekdaysInOrder.map((i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={profile.weekdays.includes(i)}
                  onClick={() => setDays(toggle(profile.weekdays, i))}
                >
                  {tr(days[i])}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset className="field hour-field" id="teaching-hours">
            <legend>
              <Clock3 aria-hidden="true" size={17} />
              {zh ? "上课开始时间" : "Lesson start times"}
            </legend>
            {!!profile.weekdays.length && (!!profile.hours.length || !!count) ? (
              <div className="hour-selector">
                <Select
                  value={selected ?? ""}
                  aria-label={zh ? "要设置的日期" : "Set hours for"}
                  onChange={(e) => {
                    const day = e.target.value === "" ? null : Number(e.target.value);
                    setEditing(day);
                    if ((day === null ? profile.hours : hoursForDay(profile, day)).some((h) => h < 6))
                      setShowLate(true);
                  }}
                >
                  <option value="">{zh ? "常规时间" : "Regular hours"}</option>
                  {weekdaysInOrder
                    .filter((day) => profile.weekdays.includes(day))
                    .map((day) => (
                      <option key={day} value={day}>
                        {tr(days[day])}
                        {custom[day] ? (zh ? " · 已单独设置" : " · Custom") : ""}
                      </option>
                    ))}
                </Select>
                {selected === null ? (
                  <span className="fine">
                    {zh
                      ? "某天时间不同？请在这里选择该天。"
                      : "Different hours on one day? Select it here."}
                  </span>
                ) : hasOverride ? (
                  <button type="button" className="text-link" onClick={() => useHours()}>
                    <RotateCcw size={15} />
                    {zh ? "恢复常规时间" : "Use regular hours"}
                  </button>
                ) : (
                  <span className="fine">
                    {zh
                      ? "当前使用常规时间。修改仅影响" + scheduleLabel + "。"
                      : "Using regular hours. Changes apply to " + scheduleLabel + " only."}
                  </span>
                )}
              </div>
            ) : (
              <p className="fine">
                {zh
                  ? "先选常规时间，再为不同的授课日单独设置。"
                  : "Choose your regular hours first. You can customize individual days."}
              </p>
            )}
            <div
              className="options teach-hours"
              role="group"
              aria-label={zh ? "上课时间" : "Start times"}
            >
              {hours
                .filter((h) => h >= 6 || showLate)
                .map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => useHours(toggle(current, h))}
                    aria-pressed={current.includes(h)}
                  >
                    {hourLabel(h, zh)}
                  </button>
                ))}
            </div>
            <div className="hours-footer">
              <button
                type="button"
                aria-expanded={showLate}
                className="text-link"
                onClick={() => setShowLate(!showLate)}
              >
                {zh ? "凌晨 0–5 点" : "Midnight to 5 am"} <ChevronDown size={16} />
              </button>
              <span className="fine">
                {zh ? current.length + " 个已选时段" : current.length + " selected"}
                {!showLate && current.some((h) => h < 6)
                  ? zh
                    ? "（含凌晨）"
                    : " (incl. overnight)"
                  : ""}
              </span>
            </div>
            {count > 0 && (
              <div className="week-summary">
                <div>
                  {zh ? "每周时间表" : "Weekly schedule"}
                  {selected !== null && (
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => {
                        setEditing(null);
                        if (profile.hours.some((h) => h < 6)) setShowLate(true);
                      }}
                    >
                      {zh ? "返回常规时间" : "Back to regular hours"}
                    </button>
                  )}
                </div>
                <ScheduleSummary profile={profile} />
                {empty !== undefined && (
                  <p className="error" role="alert">
                    {zh
                      ? "请为" + tr(days[empty]) + "选择时间，或取消该授课日。"
                      : "Choose a time for " + days[empty] + " or deselect that day."}
                  </p>
                )}
              </div>
            )}
          </fieldset>
        </>
      )}
      <DaysOff profile={profile} update={update} appointments={appointments} suggestions={suggestions} />
    </>
  );
}

function DaysOff({
  profile,
  update,
  appointments,
  suggestions,
}: {
  profile: TeachingSchedule;
  update: (hours: Partial<TeachingSchedule>) => void;
  appointments: number[];
  suggestions: number[];
}) {
  const { now } = useMarket();
  const { zh, localeDate, localeZone } = useLanguage();
  const [view, setView] = useState("near");
  const localDate = (s: number) => Math.floor(wallClock(s, profile.zone) / day) * day;
  const today = localDate(now);
  const first = new Date(today);
  // This month plus seven more cover a 24-week course starting near
  // the end of the 15-day booking window, including over New Year.
  const months = Array.from({ length: 9 }, (_, i) =>
    Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + i, 1),
  );
  const held = new Set(appointments.map(localDate));
  const proposed = new Set(suggestions.map(localDate));
  const lessonDays = [...new Set([...held, ...proposed])]
    .filter((d) => d >= today)
    .sort((a, b) => a - b);
  const off = (profile.closedDates ?? []).filter((v) => v >= dateKey(today));
  const month = months.findIndex((d) => String(d) === view);
  const choices: number[] = [];
  if (view === "lessons") choices.push(...lessonDays);
  else if (view === "off") choices.push(...off.map((k) => Date.parse(k)).sort((a, b) => a - b));
  else {
    const start = month < 0 ? localDate(now + bookingLead) : Math.max(today, months[month]);
    const end = month < 0 ? localDate(now + bookingWindow) : months[month + 1] - day;
    for (let d = start; d <= end; d += day) {
      if (
        hoursForDay(profile, new Date(d).getUTCDay()).length ||
        off.includes(dateKey(d)) ||
        held.has(d) ||
        proposed.has(d)
      )
        choices.push(d);
    }
  }
  if (!profile.weekdays.length && !off.length && !lessonDays.length) return null;
  return (
    <details className="days-off">
      <summary>
        <CalendarOff size={17} />
        {zh ? "单独停课日期" : "Days off"}{" "}
        <span>
          {zh
            ? off.length
              ? "已选 " + off.length + " 天"
              : "选填"
            : off.length
              ? off.length + " selected"
              : "Optional"}
        </span>
        <ChevronDown size={17} />
      </summary>
      <p className="fine">
        {zh
          ? "停课日不接受新预约，也不会排入新的建议课表。现有预约不变。"
          : "Days off are excluded from new bookings and course plans. Existing bookings stay in place."}{" "}
        {localeZone(profile.zone)}
      </p>
      <label className="days-filter">
        {zh ? "查看日期" : "Show dates"}
        <Select value={view} onChange={(e) => setView(e.currentTarget.value)}>
          <option value="near">{zh ? "近期可约日期" : "Booking window"}</option>
          {!!lessonDays.length && (
            <option value="lessons">{zh ? "首课与建议日期" : "First and proposed lessons"}</option>
          )}
          <option value="off">
            {zh ? "已选停课日" : "Selected days off"} · {off.length}
          </option>
          {months.slice(0, -1).map((d) => {
            const count = off.filter((v) => v.startsWith(dateKey(d).slice(0, 7))).length;
            return (
              <option key={d} value={d}>
                {localeDate(d, "UTC", { month: "long", year: "numeric" })}
                {count ? (zh ? " · 已选 " + count + " 天" : " · " + count + " off") : ""}
              </option>
            );
          })}
        </Select>
      </label>
      {!choices.length && (
        <p className="fine" role="status">
          {view === "off"
            ? zh
              ? "还没有设置停课日。"
              : "No days off selected."
            : zh
              ? "此时间范围内没有授课日。"
              : "No teaching days in this range."}
        </p>
      )}
      {off.length >= maxDaysOff && (
        <p className="fine" role="status">
          {zh
            ? "最多可设置 31 个停课日。如需添加，请先取消一天。"
            : "You can close up to 31 dates. Reopen a day to add another."}
        </p>
      )}
      <div
        className="options"
        role="group"
        aria-label={zh ? "不接受预约的日期" : "Dates closed to new requests"}
      >
        {choices.map((d) => {
          const key = dateKey(d),
            closed = off.includes(key);
          return (
            <button
              key={key}
              type="button"
              data-date={key}
              disabled={!closed && off.length >= maxDaysOff}
              aria-pressed={closed}
              onClick={() => {
                const dates = closed ? off.filter((x) => x !== key) : [...off, key].sort();
                update({ closedDates: dates.length ? dates : undefined });
              }}
            >
              <time dateTime={key}>
                {localeDate(d, "UTC", { month: "short", day: "numeric", weekday: "short" })}
              </time>
              {held.has(d) && <small>{zh ? "首课预约" : "First lesson"}</small>}
              {proposed.has(d) && <small>{zh ? "建议上课日" : "Proposed"}</small>}
            </button>
          );
        })}
      </div>
    </details>
  );
}
