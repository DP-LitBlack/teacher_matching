"use client";
import { useLanguage } from "./language";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Check, ChevronDown, Eye, CalendarDays } from "lucide-react";
import { demoGoals, skills, slotLabel, type Goals, type Skill, type Teacher } from "@/lib/model";
import { switchGap } from "@/lib/advice";
import { availableSlots, bookingLeadHours, bookingWindowDays, weeklyStarts } from "@/lib/schedule";
import { packageLabel } from "@/lib/match";
import { sampleFor, styleName } from "@/lib/teaching-samples";
import { teacherOffer } from "@/lib/offers";
import { Select, useMarket } from "./shared";
import { TimeZone } from "./quiz";

export function TeachingOrder({ order, change }: { order: Skill[]; change: (order: Skill[]) => void }) {
  const { tr, zh } = useLanguage();

  function move(i: number, delta: number) {
    const next = [...order];
    next.splice(i + delta, 0, ...next.splice(i, 1));
    change(next);
  }
  return (
    <div role="group" aria-label={zh ? "教学单项" : "Skills"} className="order-skills">
      <div className="options">
        {skills.map((skill) => {
          const i = order.indexOf(skill);
          return (
            <button
              type="button"
              key={skill}
              aria-pressed={i >= 0}
              onClick={() => change(i < 0 ? [...order, skill] : order.filter((s) => s !== skill))}
            >
              {i >= 0 && <Check size={15} />}
              {tr(skill)}
            </button>
          );
        })}
      </div>
      {!!order.length && (
        <ol aria-label={zh ? "教学专长顺序" : "Teaching priority"}>
          {order.map((skill, i) => (
            <li key={skill}>
              <b>{i + 1}</b>
              <strong>{tr(skill)}</strong>
              {!i && <small>{zh ? "主项" : "Primary"}</small>}
              {order.length > 1 && (
                <div>
                  <button
                    type="button"
                    aria-label={zh ? `上移${tr(skill)}` : "Move " + skill + " up"}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    aria-label={zh ? `下移${tr(skill)}` : "Move " + skill + " down"}
                    disabled={i === order.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      )}
      <span role="status" className="visually-hidden">
        {zh
          ? order.length
            ? "优先顺序为" + order.map(tr).join("、")
            : "暂未选择单项"
          : order.length
            ? "Priority order. " + order.join(", ")
            : "No skills selected"}
      </span>
    </div>
  );
}

const cases: { label: string; goals: Goals }[] = [
  { label: "Academic · Writing 5.0", goals: demoGoals },
  { label: "Academic · Speaking 5.0", goals: switchGap(demoGoals, "Speaking") },
  {
    label: "General Training · Writing 5.0",
    goals: {
      ...demoGoals,
      exam: "General Training",
      budget: 45,
      pace: 1,
      focus: ["Writing"],
      topics: ["tone"],
      methods: ["marking"],
      sections: { Writing: 5, Speaking: 7, Reading: 7, Listening: 7 },
      current: 6.5,
    },
  },
  {
    label: "Academic · Listening 5.0",
    goals: {
      ...demoGoals,
      budget: 30,
      pace: 2,
      focus: ["Listening", "Reading"],
      topics: ["details"],
      methods: ["timed"],
      sections: { Listening: 5, Reading: 6, Speaking: 6.5, Writing: 6.5 },
      current: 6,
    },
  },
];

function SampleFit({ teacher }: { teacher: Teacher }) {
  const { localeSlot, tr, zh } = useLanguage();

  const { zone, now } = useMarket();
  const [index, select] = useState(0);
  const [studentZone, setStudentZone] = useState(zone);
  const goals = useMemo(() => ({ ...cases[index].goals, zone: studentZone }), [index, studentZone]);
  const { match, reason, suggestion } = useMemo(
    () => teacherOffer(teacher, goals, now, {}, studentZone, undefined, zh),
    [goals, teacher, now, studentZone, zh],
  );
  const preview = useMemo(() => {
    const example = match?.coverage
      .filter((v) => v.lessons > 0)
      .map((v) => sampleFor(teacher, v.skill))
      .find((v) => !!v);
    if (!example || !match) return;
    const { skill, style } = example;
    const chosen = teacherOffer(
      teacher,
      { ...goals, feedbackStyle: { skill, style } },
      now,
      {},
      studentZone,
      undefined,
      zh,
    ).match;
    if (!chosen?.styleMatch) return;
    return { skill, style, score: chosen.score };
  }, [teacher, match, goals, now, studentZone, zh]);
  return (
    <div className="sample-fit">
      <label className="field">
        {zh ? "学生示例" : "Student example"}
        <Select value={index} onChange={(e) => select(Number(e.target.value))}>
          {cases.map(({ label }, i) => (
            <option key={label} value={i}>
              {tr(label)}
            </option>
          ))}
        </Select>
      </label>
      <p className="fine">
        {zh ? (
          `目标 ${goals.target.toFixed(1)} · 单项不低于 ${goals.minimum?.toFixed(1)} · 每周 ${goals.pace} 节 · 每节最多 $${goals.budget}`
        ) : (
          <>
            Goal {goals.target.toFixed(1)} · {goals.minimum?.toFixed(1)} in each section · {goals.pace}{" "}
            {goals.pace === 1 ? "lesson" : "lessons"} a week · Up to ${goals.budget} per lesson
          </>
        )}
      </p>
      <strong>{zh ? "学生时区" : "Student time zone"}</strong>
      <TimeZone
        label={zh ? "学生时区" : "Student time zone"}
        value={studentZone}
        onChange={setStudentZone}
      />
      <div className="test-result" role="status">
        <b>
          {zh
            ? match
              ? "匹配度 " + match.score + "/100 · " + tr(packageLabel(match))
              : "不符合该学生的计划"
            : match
              ? match.score + "/100 fit · " + packageLabel(match)
              : "Outside this student’s plan"}
        </b>
        {reason && <p>{reason}</p>}
        {match && (
          <>
            <p>
              {zh ? (
                match.factors[0].detail.split("。").slice(0, 2).join("。") + "。"
              ) : (
                <>{match.factors[0].detail.split(". ").slice(0, 2).join(". ")}.</>
              )}
            </p>
            <p>{match.caveats[0] ?? match.reasons.slice(1, 3).join(" · ")}</p>
            {preview && (
              <p className="sample-style-preview">
                <b>
                  {zh ? "讲解示例的影响" : "Effect of your example"} · {match.score} → {preview.score}
                </b>
                <br />
                {zh
                  ? "如果这名学生偏好你的" +
                    tr(preview.skill) +
                    "「" +
                    styleName(preview.style, true) +
                    "」教法，匹配度会这样变化。"
                  : "If this learner prefers your " +
                    preview.skill +
                    " approach · " +
                    styleName(preview.style, false) +
                    "."}
              </p>
            )}
            {suggestion && (
              <p>
                {zh ? (
                  `${localeSlot(suggestion, studentZone)} · ${match.canCourse ? match.sessionCount + " 节共" : "单节"} $${match.canCourse ? match.courseTotal : teacher.rate}`
                ) : (
                  <>
                    {slotLabel(suggestion, studentZone)} · $
                    {match.canCourse ? match.courseTotal : teacher.rate} for{" "}
                    {match.canCourse ? match.sessionCount + " lessons" : "one lesson"}
                  </>
                )}
              </p>
            )}
          </>
        )}
      </div>
      <p className="fine">
        {zh
          ? "仅使用你的草稿和虚构的学生信息进行测试，结果不会公开，也不会影响你的正式资料。"
          : "This example uses your draft and a fictional learner. It won’t be published or affect your listing."}
      </p>
    </div>
  );
}

export function ListingReview({ teacher, open }: { teacher: Teacher; open: () => void }) {
  const { zh } = useLanguage();

  const { now } = useMarket();
  const [testing, setTesting] = useState(false);
  const slots = weeklyStarts(teacher);
  const upcoming = useMemo(() => (slots ? availableSlots(teacher, now) : []), [slots, teacher, now]);
  return (
    <div className="listing-review">
      <div className="listing-header">
        <CalendarDays size={20} />
        <div role="status">
          <strong>
            {zh
              ? slots
                ? "每周 " + teacher.weekdays.length + " 天，共 " + slots + " 个上课时段"
                : "选择日期和上课时间"
              : slots
                ? slots +
                  " weekly " +
                  (slots === 1 ? "start" : "starts") +
                  " across " +
                  teacher.weekdays.length +
                  " " +
                  (teacher.weekdays.length === 1 ? "day" : "days")
                : "Choose days and start times"}
          </strong>
          <p className="fine">
            {zh
              ? slots
                ? `未来 ${bookingWindowDays} 天有 ${upcoming.length} 个首课时段，未扣除已有预约。学生需至少提前 ${bookingLeadHours} 小时预约。`
                : "至少选择一天和一个上课时间，即可预览。"
              : slots
                ? `${upcoming.length} possible ${upcoming.length === 1 ? "start" : "starts"} in the next ${bookingWindowDays} days, before other bookings. Students book at least ${bookingLeadHours} hours ahead.`
                : "Select at least one day and one start time to preview your listing."}
          </p>
        </div>
      </div>
      {slots > 0 && (
        <>
          <div className="listing-actions">
            <button type="button" className="text-link" onClick={open}>
              <Eye size={17} />
              {zh ? "预览资料" : "Preview profile"}
            </button>
            <button
              type="button"
              className="text-link"
              aria-expanded={testing}
              onClick={() => setTesting(!testing)}
            >
              {zh ? "测试匹配" : "Test a match"} <ChevronDown size={16} />
            </button>
          </div>
          {testing && <SampleFit teacher={teacher} />}
        </>
      )}
    </div>
  );
}
