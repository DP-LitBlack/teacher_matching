"use client";
import { useLanguage } from "./language";
import { LocalizedForm } from "./localized-form";

import { useMemo, useRef, useState } from "react";
import { Check, CalendarDays } from "lucide-react";
import { emphases, emphasisNames, type Emphasis } from "@/lib/learning";
import { coachingProfile, observations } from "@/lib/coaching-profile";
import { styleName, teachingStyles, type TeachingStyle } from "@/lib/teaching-samples";
import { goalSchema } from "@/lib/validation";
import { findMatches } from "@/lib/match";
import { scoreChanges, describeChange } from "@/lib/progress";
import { type Goals } from "@/lib/model";
import {
  Approach,
  Caps,
  Challenges,
  Overall,
  PracticeMinutes,
  SectionEditor,
  StudyDays,
  SpokenLanguage,
} from "./preferences";
import { Options, TimeZone, windowLabel } from "./quiz";
import { Dialog, Portrait, Select, useMarket } from "./shared";

export const emphasisDetails: Record<Emphasis, string> = {
  balanced: "Balance coaching strengths, price, level and routine.",
  specialist: "Give more weight to the skills and techniques you need.",
  routine: "Favor times that repeat on separate days each week.",
  value: "Give price more weight while keeping the course requirements.",
};

export function EmphasisPicker({
  selected,
  onChange,
}: {
  selected?: Emphasis;
  onChange: (v: Emphasis) => void;
}) {
  const { tr, zh } = useLanguage();

  return (
    <div className="emphasis-picker" role="group" aria-label={zh ? "最看重的因素" : "What matters most"}>
      {emphases.map((mode) => (
        <button
          key={mode}
          type="button"
          aria-pressed={mode === (selected ?? "balanced")}
          onClick={() => onChange(mode)}
        >
          {tr(emphasisNames[mode])}
        </button>
      ))}
    </div>
  );
}
const pages = ["Scores", "Coaching", "Schedule & price"] as const;
export type RefineTab = (typeof pages)[number];
export function Refine({
  initial,
  tab,
  apply,
  close,
}: {
  initial: Goals;
  tab: RefineTab;
  apply: (goals: Goals) => void;
  close: () => void;
}) {
  const { tr, zh } = useLanguage();

  const { account, busy, teachers, now } = useMarket();
  const [page, setPage] = useState<RefineTab>(tab);
  const [value, setValue] = useState(initial);
  const form = useRef<HTMLFormElement>(null);
  const change = (next: Partial<Goals>) => setValue((g) => ({ ...g, ...next }));
  const parsed = useMemo(() => goalSchema.safeParse(value), [value]);
  const report = useMemo(
    () =>
      parsed.success
        ? findMatches(
            teachers.filter((t) => t.id !== account?.application?.id),
            parsed.data,
            now,
            busy,
            zh,
          )
        : null,
    [parsed, account, busy, teachers, now, zh],
  );
  const first = report?.matches[0];
  const changes = parsed.success ? scoreChanges(initial, parsed.data, zh) : [];
  const baseline = useMemo(
    () =>
      findMatches(
        teachers.filter((t) => t.id !== account?.application?.id),
        initial,
        now,
        busy,
      ),
    [initial, teachers, account, now, busy],
  );
  const fields = { value, change };
  const profile = coachingProfile(value, zh);
  const sampleSkill = initial.feedbackStyle?.skill ?? observations(initial)[0]?.skill;
  return (
    <Dialog title={zh ? "调整匹配条件" : "Refine your match"} onClose={close} wide>
      <LocalizedForm
        ref={form}
        onSubmit={(e) => {
          e.preventDefault();
          if (parsed.success) apply(parsed.data);
        }}
      >
        <div className="refine-body">
          <div className="refine-tabs" role="group" aria-label={zh ? "匹配条件" : "Match inputs"}>
            {pages.map((label) => (
              <button
                type="button"
                aria-pressed={page === label}
                key={label}
                onClick={() => {
                  if (form.current?.reportValidity()) setPage(label);
                }}
              >
                {tr(label)}
              </button>
            ))}
          </div>
          {page === "Scores" ? (
            <>
              <Overall {...fields} />
              <SectionEditor {...fields} />
              {!!changes.length && report ? (
                <div className="score-checkpoint" role="status">
                  <strong>{changes.join(" · ")}</strong>
                  <p>{describeChange(baseline, report, zh)}</p>
                  <p>
                    {zh
                      ? "更新只影响学习建议。已有预约的价格和日期保持不变。"
                      : "This updates your study recommendation. Existing bookings keep their agreed price and dates."}
                  </p>
                </div>
              ) : (
                <p className="fine">
                  {zh
                    ? "填写最近的考试或老师评估结果。确认前，你会看到新分数对计划的影响。"
                    : "Use a recent test or teacher assessment. You’ll see how your scores affect the plan before you apply changes."}
                </p>
              )}
            </>
          ) : page === "Coaching" ? (
            <>
              <strong>{zh ? "你最看重什么？" : "What matters most?"}</strong>
              <EmphasisPicker selected={value.emphasis} onChange={(emphasis) => change({ emphasis })} />
              <p className="fine">{tr(emphasisDetails[value.emphasis ?? "balanced"])}</p>
              <SpokenLanguage {...fields} />
              {sampleSkill && (
                <div className="refine-field refine-style">
                  <label>
                    <strong>
                      {zh ? `${tr(sampleSkill)} · 讲解方式` : `${sampleSkill} · Explanation style`}
                    </strong>
                    <Select
                      value={value.feedbackStyle?.style ?? ""}
                      onChange={(e) =>
                        change({
                          feedbackStyle: e.target.value
                            ? { skill: sampleSkill, style: e.target.value as TeachingStyle }
                            : undefined,
                        })
                      }
                    >
                      <option value="">{zh ? "没有偏好" : "No preference"}</option>
                      {teachingStyles.map((s) => (
                        <option key={s} value={s}>
                          {styleName(s, zh)}
                        </option>
                      ))}
                    </Select>
                  </label>
                  {profile && (
                    <p className="fine" role="status">
                      <b>{profile.name}</b> · {profile.text}
                    </p>
                  )}
                </div>
              )}
              <Approach {...fields} />
              <h3>{zh ? "想提高的单项" : "Skills to work on"}</h3>
              <Challenges {...fields} />
              <PracticeMinutes {...fields} />
            </>
          ) : (
            <>
              <label className="quiz-group">
                {zh ? "偏好的上课时段" : "Preferred lesson time"}
                <Select
                  value={value.when}
                  onChange={(e) => {
                    const when = e.target.value as Goals["when"];
                    change({
                      when,
                      studyDays:
                        when === "Weekends"
                          ? value.studyDays?.filter((d) => d === 0 || d === 6)
                          : value.studyDays,
                    });
                  }}
                >
                  {Object.entries(windowLabel).map(([k, v]) => (
                    <option value={k} key={k}>
                      {tr(v)}
                    </option>
                  ))}
                </Select>
              </label>
              <TimeZone value={value.zone} onChange={(zone) => change({ zone })} />
              <StudyDays {...fields} />
              <div className="refine-field">
                <strong>{zh ? "每周课时" : "Lessons per week"}</strong>
                <Options
                  values={[1, 2, 3] as const}
                  value={value.pace}
                  choose={(pace) => change({ pace })}
                  group={zh ? "每周课时" : "Lessons per week"}
                  label={(n) => (zh ? n + " 节" : n + (n === 1 ? " lesson" : " lessons"))}
                />
              </div>
              <div className="refine-field">
                <strong>
                  <CalendarDays size={17} /> {zh ? "距离考试还有多久" : "Time until your test"}
                </strong>
                <Options
                  values={[2, 4, 8, 12, 0] as const}
                  value={value.deadline}
                  choose={(deadline) => change({ deadline })}
                  group={zh ? "距离考试还有多久" : "Time until test"}
                  label={(n) => (zh ? (n ? n + " 周" : "未确定") : n ? n + " weeks" : "No date yet")}
                />
              </div>
              <Caps {...fields} />
            </>
          )}
        </div>
        <div className="dialog-bottom refine-bottom">
          <div aria-live="polite">
            {!parsed.success ? (
              <p className="error">{zh ? "请检查输入的价格。" : "Check the prices you entered."}</p>
            ) : first ? (
              <div className="check-leader">
                <Portrait teacher={first.teacher} />
                <div>
                  <span className="fine">
                    {zh ? `预览 · 匹配度 ${first.score}/100` : <>Preview · {first.score}/100 fit</>}
                  </span>
                  <b>{first.teacher.name}</b>
                  <p>
                    {zh
                      ? first.canCourse
                        ? (report?.plan.limited ? "冲刺课 · " : "") +
                          first.sessionCount +
                          " 节共 $" +
                          first.courseTotal
                        : "单节课 · $" + first.teacher.rate
                      : first.canCourse
                        ? (report?.plan.limited ? "Sprint · " : "") +
                          "$" +
                          first.courseTotal +
                          " for " +
                          first.sessionCount +
                          " lessons"
                        : "Single lesson · $" + first.teacher.rate}
                  </p>
                </div>
              </div>
            ) : (
              <p className="fine">{report?.reason}</p>
            )}
          </div>
          <button type="submit" className="button primary compact" disabled={!parsed.success}>
            <Check size={17} />
            {zh ? "应用修改" : "Apply changes"}
          </button>
        </div>
      </LocalizedForm>
    </Dialog>
  );
}
