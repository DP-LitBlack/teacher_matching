"use client";
import { useLanguage } from "./language";

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, GraduationCap, MessageSquareText, Target } from "lucide-react";
import { dimensions, topicsFor, type Topic } from "@/lib/learning";
import { countryLabel, languagesZh, languagesEn } from "@/lib/i18n/labels";
import { lowestPrice } from "@/lib/offers";
import { comparisonRounds, findMatches } from "@/lib/match";
import { skills, slotLabel, firstName, type Goals, type Catalog, type Skill } from "@/lib/model";
import { Dialog, Portrait, Select, useMarket } from "./shared";
import { Comparison } from "./feedback-choice";

type Props = { goals: Goals; catalog: Catalog; primary: Skill; budgetFirst?: boolean };
export function FocusLesson({ goals, catalog, primary, budgetFirst = false }: Props) {
  const { localeSlot, teacherBio, tr, zh } = useLanguage();

  const { now, book, demo } = useMarket();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Skill | null>(null);
  const [topic, setTopic] = useState<Topic | undefined>();
  const [limit, setLimit] = useState(8);
  const [choice, setChoice] = useState("");
  const [comparing, setComparing] = useState(false);
  const compareButton = useRef<HTMLButtonElement>(null);
  const tutorHeading = useRef<HTMLHeadingElement>(null);
  const skill = open ? (selected ?? primary) : primary;
  const query = useMemo(
    () => ({ ...goals, lessonFocus: skill, lessonTopic: open ? topic : undefined }),
    [goals, skill, open, topic],
  );
  const report = useMemo(
    () => findMatches(catalog.teachers, query, now, catalog.busy, zh),
    [catalog, query, now, zh],
  );
  const first = report.matches[0];
  const lowest = budgetFirst ? lowestPrice(report.matches) : undefined;
  const m = choice ? report.matches.find((t) => t.teacher.id === choice) : first;
  const rounds = open ? comparisonRounds(report) : [];
  const compareTitle = zh ? "对比两位老师的讲解" : "Compare lesson feedback";
  function returnToLesson(id?: string) {
    if (id) setChoice(id);
    setComparing(false);
    requestAnimationFrame(() => {
      const target = id ? tutorHeading.current : compareButton.current;
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center" });
    });
  }
  const exercise = report.plan.curriculum[0].units[0];
  const visible = report.matches.slice(0, limit);
  if (m && !visible.includes(m)) visible.push(m);
  const close = () => {
    setOpen(false);
    setComparing(false);
    setSelected(null);
    setLimit(8);
    setChoice("");
    setTopic(undefined);
  };
  if (budgetFirst && !lowest && !open) return null;
  return (
    <>
      {lowest ? (
        <button
          type="button"
          className="try-focus low-price no-print"
          onClick={() => {
            setChoice(lowest.teacher.id);
            setOpen(true);
          }}
        >
          <Portrait teacher={lowest.teacher} />
          <span>
            <b>
              {zh ? (
                `${tr(primary)}单节课 · $${lowest.teacher.rate}`
              ) : (
                <>
                  One {primary} lesson · ${lowest.teacher.rate}
                </>
              )}
            </b>
            <small>
              {zh ? (
                `${lowest.teacher.name} · 50 分钟${lowest.teacher.sample ? " · 示例" : ""}`
              ) : (
                <>
                  {lowest.teacher.name} · 50 min{lowest.teacher.sample ? " · Sample" : ""}
                </>
              )}
            </small>
          </span>
          <ArrowRight size={18} />
        </button>
      ) : (
        <button type="button" className="try-focus no-print" onClick={() => setOpen(true)}>
          <Target size={19} />
          <span>
            <b>{zh ? "从一个单项开始" : "Start with one skill"}</b>
            <small>
              {zh
                ? first
                  ? firstName(first.teacher.name) +
                    " · " +
                    tr(primary) +
                    " · 50 分钟 $" +
                    first.teacher.rate
                  : "查看专项单节课价格"
                : first
                  ? primary +
                    " with " +
                    firstName(first.teacher.name) +
                    " · $" +
                    first.teacher.rate +
                    " for 50 min"
                  : "Check prices for one focused lesson"}
            </small>
          </span>
          <ArrowRight size={17} />
        </button>
      )}
      {open && comparing && (
        <Dialog title={compareTitle} onClose={() => returnToLesson()} wide>
          {rounds.length ? (
            <Comparison
              rounds={rounds}
              action={{ choose: returnToLesson, context: { goals: query, report } }}
            />
          ) : (
            <p className="analysis-body">
              {zh
                ? "可选老师已变更。请返回单节课重新选择。"
                : "Availability changed. Return to your lesson to see current options."}
            </p>
          )}
          <div className="dialog-bottom check-footer">
            <button className="text-link" type="button" onClick={() => returnToLesson()}>
              {zh ? "返回单节课" : "Back to lesson"}
            </button>
          </div>
        </Dialog>
      )}
      {open && !comparing && (
        <Dialog title={zh ? "单项练习课" : "One focused lesson"} onClose={close} wide>
          <div className="analysis-body focus-body">
            <p>
              {zh
                ? "选一个单项练习。我们会专门为这节课比较不同老师，即使他们无法教授整期课程的所有内容。"
                : "Choose one skill to work on. We’ll compare specialists for a single session, even if they can’t teach every part of your course."}
            </p>
            <div className="emphasis-picker" role="group" aria-label={zh ? "练习单项" : "Lesson focus"}>
              {skills.map((s) => (
                <button
                  type="button"
                  key={s}
                  aria-pressed={skill === s}
                  onClick={() => {
                    setSelected(s);
                    setLimit(8);
                    setChoice("");
                    setTopic(undefined);
                  }}
                >
                  {tr(s)}
                </button>
              ))}
            </div>
            <label className="lesson-topic">
              {zh ? "练习主题" : "Practice topic"}
              <Select
                value={topic ?? ""}
                onChange={(e) => {
                  setLimit(8);
                  setTopic(e.target.value ? (e.target.value as Topic) : undefined);
                  setChoice("");
                }}
              >
                <option value="">{zh ? "按我的计划" : "Use my plan"}</option>
                {topicsFor(skill, goals.exam).map((t) => (
                  <option key={t} value={t}>
                    {tr(dimensions[t].label)}
                  </option>
                ))}
              </Select>
            </label>
            {rounds.length > 0 && (
              <button
                className="text-link focus-compare"
                type="button"
                ref={compareButton}
                aria-haspopup="dialog"
                onClick={() => setComparing(true)}
              >
                <MessageSquareText size={18} />
                {compareTitle}
                <ArrowRight size={16} />
              </button>
            )}
            <div aria-live="polite">
              {m ? (
                <div className="focus-view">
                  <div className="focus-tutor">
                    <Portrait teacher={m.teacher} />
                    <div>
                      <small>
                        {zh ? (
                          `${m === first ? tr(skill) + "首选" : m === lowest ? tr(skill) + "最低价" : "你选择的老师"}${m.teacher.sample ? " · 示例老师" : ""}`
                        ) : (
                          <>
                            {m === first
                              ? "Top " + skill + " match"
                              : m === lowest
                                ? "Lowest price for " + skill
                                : "Your selection"}
                            {m.teacher.sample ? " · Sample teacher" : ""}
                          </>
                        )}
                      </small>
                      <h3 ref={tutorHeading} tabIndex={-1}>
                        {m.teacher.name}
                      </h3>
                      <p>
                        {zh ? (
                          `${tr(m.teacher.qualification)} · ${m.teacher.years} 年教龄`
                        ) : (
                          <>
                            {m.teacher.qualification} · {m.teacher.years}{" "}
                            {m.teacher.years === 1 ? "year" : "years"}
                          </>
                        )}
                      </p>
                    </div>
                    <strong>
                      {m.score}
                      <small>{zh ? "/100 分" : "/100 fit"}</small>
                    </strong>
                  </div>
                  <div className="focus-evidence">
                    {m.reasons.map((r) => (
                      <span key={r}>
                        <Check size={16} />
                        {r}
                      </span>
                    ))}
                    <span>
                      <Check size={16} />
                      {zh ? (
                        `建议时间 · ${localeSlot(m.routine.preferred, goals.zone)}`
                      ) : (
                        <>Suggested time · {slotLabel(m.routine.preferred, goals.zone)}</>
                      )}
                    </span>
                  </div>
                  <div className="focus-task">
                    <b>
                      <GraduationCap size={18} /> {tr(dimensions[exercise.topic].label)}
                    </b>
                    <p>{exercise.task}</p>
                  </div>
                  {m.caveats.length > 0 && <p className="fine">{m.caveats[0]}</p>}
                  <details className="focus-details">
                    <summary>
                      {zh ? "教师资料与匹配度" : "Profile and fit points"}
                      <ChevronDown size={16} />
                    </summary>
                    <p>{teacherBio(m.teacher)}</p>
                    <p className="fine">
                      {zh ? (
                        `${languagesZh(m.teacher.languages)} · ${countryLabel(m.teacher.country, zh)}`
                      ) : (
                        <>
                          {languagesEn(m.teacher.languages)} · {countryLabel(m.teacher.country, zh)}
                        </>
                      )}
                    </p>
                    {m.factors.map((f) => (
                      <div key={f.id}>
                        <span>{f.label}</span>
                        <b>
                          {f.earned} / {f.weight}
                        </b>
                      </div>
                    ))}
                    {m.styleMatch && (
                      <div>
                        <span>{zh ? "讲解方式符合偏好" : "Preferred feedback style"}</span>
                        <b>+{m.stylePoints}</b>
                      </div>
                    )}
                    {m.experience && (
                      <div>
                        <span>{zh ? "过往学生反馈" : "Past student feedback"}</span>
                        <b>
                          {m.adjustment > 0 ? "+" : ""}
                          {m.adjustment}
                        </b>
                      </div>
                    )}
                    {report.matches[1] && report.matches[0].score - report.matches[1].score <= 2 && (
                      <p className="fine">
                        {zh
                          ? "两位老师的匹配度接近。建议对比反馈方式与上课时间后再决定。"
                          : "It’s a close match. Compare the feedback styles and time options before choosing."}
                      </p>
                    )}
                    <p className="fine">
                      {zh ? (
                        `本次评分侧重${tr(skill)}、相关技巧、反馈方式以及最早可安排的时间。考试类别、当地上课时间与预算限制仍然有效。这里的总预算仅适用于一节课。`
                      ) : (
                        <>
                          The score emphasizes {skill}, the techniques and feedback relevant to this
                          skill, and how soon a lesson fits. Your test, local study times and price
                          limits still apply. The total cap covers one session here.
                        </>
                      )}
                    </p>
                  </details>
                </div>
              ) : choice && first ? (
                <p className="focus-none">
                  {zh
                    ? "这位老师已不可选，请选择其他老师。"
                    : "Your selected teacher is no longer available. Choose another teacher below."}
                </p>
              ) : (
                <p className="focus-none">
                  {zh ? (
                    `${report.reason} 可以换一个单项，或在计划中调整偏好。`
                  ) : (
                    <>{report.reason} Try another skill or adjust your preferences on the plan.</>
                  )}
                </p>
              )}
            </div>
            {(report.matches.length > 1 || (!m && first)) && (
              <div
                className="focus-list"
                role="group"
                aria-label={zh ? "对比单节课" : "Compare single lessons"}
              >
                {visible.map((other) => (
                  <button
                    type="button"
                    key={other.teacher.id}
                    aria-pressed={m === other}
                    onClick={() => setChoice(other.teacher.id)}
                  >
                    <Portrait teacher={other.teacher} />
                    <span>
                      {other.teacher.name}
                      <small>
                        {zh ? (
                          `匹配度 ${other.score}/100 · $${other.teacher.rate}`
                        ) : (
                          <>
                            {other.score}/100 fit · ${other.teacher.rate}
                          </>
                        )}
                      </small>
                    </span>
                  </button>
                ))}
              </div>
            )}
            {visible.length < report.matches.length && (
              <button
                className="text-link show-all-matches"
                type="button"
                onClick={() => setLimit(limit + 12)}
              >
                {zh ? (
                  `更多老师 · 已显示 ${visible.length}/${report.matches.length} 位`
                ) : (
                  <>
                    More teachers · {visible.length} of {report.matches.length} shown
                  </>
                )}
              </button>
            )}
          </div>
          <div className="dialog-bottom check-footer">
            <button type="button" className="text-link" onClick={close}>
              {zh ? "返回计划" : "Back to plan"}
            </button>
            {m && (
              <button
                className="button primary compact"
                onClick={() => {
                  close();
                  book(m.teacher, query);
                }}
              >
                {zh ? (
                  `${demo ? "体验单节课" : "查看时间"} · $${m.teacher.rate}`
                ) : (
                  <>
                    {demo ? "Try one lesson" : "See times"} · ${m.teacher.rate}
                  </>
                )}
                <ArrowRight size={16} />
              </button>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}
