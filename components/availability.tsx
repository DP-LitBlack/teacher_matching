"use client";

import { useState } from "react";
import { CalendarDays, CalendarOff, ChevronDown, Clock3, RotateCcw } from "lucide-react";
import { days } from "@/lib/model";
import {
  dateKey,
  day,
  wallClock,
  bookingLead,
  bookingWindow,
  hoursForDay,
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

export function Availability({
  profile,
  update,
}: {
  profile: TeachingSchedule;
  update: (patch: Partial<TeachingSchedule>) => void;
}) {
  const { zh, tr } = useLanguage();
  const [editing, setEditing] = useState<number | null>(null);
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
          ? "按你的时区设置每周可约的首课。学生会看到换算后的当地时间。"
          : "Set weekly openings for first lessons in your time zone. Students see them in their own time."}
      </p>
      <TimeZone value={profile.zone} onChange={(zone) => update({ zone })} />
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
                {zh ? "某天时间不同？请在这里选择该天。" : "Different hours on one day? Select it here."}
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
        <div className="options teach-hours" role="group" aria-label={zh ? "上课时间" : "Start times"}>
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
            {!showLate && current.some((h) => h < 6) ? (zh ? "（含凌晨）" : " (incl. overnight)") : ""}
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
      <DaysOff profile={profile} update={update} />
    </>
  );
}

function DaysOff({
  profile,
  update,
}: {
  profile: TeachingSchedule;
  update: (hours: Partial<TeachingSchedule>) => void;
}) {
  const { now } = useMarket();
  const { zh, localeDate, localeZone } = useLanguage();
  const start = Math.floor(wallClock(now + bookingLead, profile.zone) / day) * day;
  const end = wallClock(now + bookingWindow, profile.zone);
  const choices: number[] = [];
  const off = (profile.closedDates ?? []).filter((v) => v >= dateKey(start));
  for (let d = start; d <= end; d += day) {
    if (hoursForDay(profile, new Date(d).getUTCDay()).length || off.includes(dateKey(d)))
      choices.push(d);
  }
  if (!choices.length) return null;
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
          ? "选择近期不接受新预约的日期，每周时间表保持不变。"
          : "Select dates to close to new requests without changing your weekly hours."}{" "}
        {localeZone(profile.zone)}
      </p>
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
              aria-pressed={closed}
              onClick={() => {
                const dates = closed ? off.filter((x) => x !== key) : [...off, key].sort();
                update({ closedDates: dates.length ? dates : undefined });
              }}
            >
              {localeDate(d, "UTC", { month: "short", day: "numeric", weekday: "short" })}
            </button>
          );
        })}
      </div>
    </details>
  );
}
