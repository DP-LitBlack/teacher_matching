"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CalendarDays, ChevronRight, ChevronDown, Clock3, TriangleAlert } from "lucide-react";
import { recommend } from "@/lib/course";
import { type Teacher, type Goals } from "@/lib/model";
import { day, wallClock } from "@/lib/schedule";
import { Dialog, useMarket } from "./shared";
import { useLanguage } from "./language";

type ScheduleProps = {
  dates: number[];
  goals: Goals;
  zone: string;
  alternate?: string;
  context: "plan" | "booking" | "teacher" | "student";
  listing?: Teacher;
  startLabel?: ReactNode;
  conflicts?: Map<number, number | null>;
};

export function CourseDates({
  dates,
  goals,
  zone,
  alternate,
  context,
  listing,
  startLabel,
  conflicts,
}: ScheduleProps) {
  const { zh, localeZone, localeSlot, localeDate, tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [second, setSecond] = useState(false);
  const plan = context === "plan";
  const { book } = useMarket();
  const teacher = context === "teacher";
  const current = (second && alternate) || zone;
  const weeks = dates.length / goals.pace;
  const units = useMemo(
    () => (open ? recommend(goals, zh).curriculum.flatMap((w) => w.units) : []),
    [goals, zh, open],
  );
  if (dates.length < 2 || !Number.isInteger(weeks)) return null;
  const date = (slot: number) => localeDate(slot, current, { month: "short", day: "numeric" });
  const clock = (slot: number) =>
    localeDate(slot, current, { hour: zh ? "2-digit" : "numeric", minute: "2-digit" });
  const base = dates.slice(0, goals.pace).map((d) => wallClock(d, current) % (day * 7));
  const changed = dates.filter((d) => !base.includes(wallClock(d, current) % (day * 7)));
  const zoneLabel = teacher
    ? [zh ? "我的时间" : "My time", zh ? "学生时间" : "Student time"]
    : [zh ? "我的时间" : "My time", zh ? "老师时间" : "Teacher time"];
  const summary = zh ? "查看 " + dates.length + " 节课表" : "All " + dates.length + " dates";
  const count = conflicts?.size ?? 0;
  const warning = count > 0;
  const body = open && (
    <div className="dates-body">
      <div className="dates-tools">
        <b>
          <Clock3 size={15} />
          {localeZone(current)}
        </b>
        {alternate && alternate !== zone && (
          <div
            className="dates-zones"
            role="group"
            aria-label={zh ? "查看不同时区的课表" : "Schedule time zone"}
          >
            {zoneLabel.map((label, i) => (
              <button type="button" key={i} aria-pressed={second === !!i} onClick={() => setSecond(!!i)}>
                {label}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="dates-note">
        {teacher
          ? zh
            ? "接受预约只确认首节课。其余日期为学生提交的建议，请与学生商定。"
            : "Acceptance confirms only lesson one. Agree on the other proposed dates with the student."
          : context === "student"
            ? zh
              ? "这是你提交的建议课表。首课之后的上课时间请与老师另行确认。"
              : "These are the dates you proposed. Confirm the later lessons separately with your teacher."
            : zh
              ? "仅预约首节课。其余时间为建议，需与老师确认。"
              : "Only the first lesson is requested. Confirm the other dates with your teacher."}
      </p>
      {warning && (
        <p className="dates-alert">
          {zh
            ? "部分时间已不合适。原课表保持不变，请双方商定替代时间。"
            : "Some dates no longer fit. Your proposal is unchanged. Agree on any alternatives together."}
        </p>
      )}
      <div className="dates-overview" role="status">
        <b>
          {date(dates[0])} – {date(dates[dates.length - 1])}
        </b>
        <span>
          {warning
            ? zh
              ? count + " 节待核对"
              : count + " to check"
            : changed.length
              ? zh
                ? changed.length + " 节与首周时间不同"
                : changed.length +
                  (changed.length === 1 ? " time differs" : " times differ") +
                  " from week 1"
              : zh
                ? "每周同一时间"
                : "Same times each week"}
        </span>
      </div>
      <ol className="date-weeks">
        {Array.from({ length: weeks }, (_, i) => (
          <li key={i}>
            <span className="date-week">{zh ? "第 " + (i + 1) + " 周" : "Week " + (i + 1)}</span>
            <div>
              {dates.slice(i * goals.pace, (i + 1) * goals.pace).map((slot, j) => {
                const unit = units[i * goals.pace + j];
                const conflict = conflicts?.has(slot);
                const replacement = conflicts?.get(slot);
                return (
                  <div className="date-row" key={slot}>
                    <time
                      dateTime={new Date(slot).toISOString()}
                      aria-label={localeSlot(slot, current)}
                      title={localeSlot(slot, current)}
                    >
                      <b>
                        {localeDate(slot, current, { weekday: "short", day: "numeric", month: "short" })}
                      </b>{" "}
                      {clock(slot)}
                    </time>
                    {unit && <span className="date-skill">{tr(unit.skill)}</span>}
                    {conflict ? (
                      <span className="date-shift">{zh ? "待核对" : "Check time"}</span>
                    ) : (
                      changed.includes(slot) && (
                        <span className="date-shift">{zh ? "时间有变" : "Time change"}</span>
                      )
                    )}
                    {conflict && (
                      <span className="date-alternative" data-slot={replacement ?? undefined}>
                        {replacement ? (
                          <>
                            <b>{zh ? "建议改为" : "Possible alternative"}</b>{" "}
                            {localeSlot(replacement, current)}
                          </>
                        ) : zh ? (
                          "本周没有符合偏好的替代时段。"
                        ) : (
                          "No alternative fits this study week."
                        )}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
  if (plan && listing)
    return (
      <>
        <button
          className="next-opening plan-dates-link"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <CalendarDays size={18} aria-hidden="true" />
          <span>{startLabel}</span>
          <span className="open-all-dates">
            {summary} <ChevronRight size={16} aria-hidden="true" />
          </span>
          <strong>{localeSlot(dates[0], zone)}</strong>
        </button>
        {open && (
          <Dialog title={zh ? "建议课表" : "Proposed schedule"} onClose={() => setOpen(false)}>
            <div className="dialog-content dates-dialog">
              <p className="dates-person">
                <b>{listing.name}</b> ·{" "}
                {zh
                  ? dates.length + " 节 · " + weeks + " 周"
                  : dates.length + " lessons · " + weeks + " weeks"}
              </p>
              <div className="course-dates dates-window">{body}</div>
            </div>
            <div className="dialog-bottom booking-bottom dates-footer">
              <span className="price">
                <strong>${listing.rate * dates.length} USD</strong>
                <small>{zh ? "课程总价" : "Course total"}</small>
              </span>
              <button
                type="button"
                className="button primary"
                onClick={() => {
                  setOpen(false);
                  book(listing, goals, undefined, dates[0]);
                }}
              >
                {zh ? "选择此首课时间" : "Use this start time"}
              </button>
            </div>
          </Dialog>
        )}
      </>
    );
  return (
    <details
      className={"course-dates" + (warning ? " review-dates" : "")}
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary>
        {warning ? <TriangleAlert size={17} /> : <CalendarDays size={18} />}
        <span>{zh ? "建议课表" : "Proposed schedule"}</span>
        <span className="dates-toggle">
          {warning
            ? zh
              ? count + " 节待核对"
              : count + " to check"
            : zh
              ? dates.length + " 节 · " + weeks + " 周"
              : dates.length + " lessons · " + weeks + " weeks"}
        </span>
        <ChevronDown size={16} />
      </summary>
      {body}
    </details>
  );
}
