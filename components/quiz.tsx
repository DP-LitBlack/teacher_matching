"use client";
import { useLanguage } from "./language";
import { LocalizedForm } from "./localized-form";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  Globe2,
  GraduationCap,
  Headphones,
  Lightbulb,
  Mic2,
  Pencil,
  Sparkles,
  X,
} from "lucide-react";
import { dayParts, exams, skills, preferredZone, type Goals, type Skill } from "@/lib/model";
import { Select, useMarket } from "./shared";
import {
  Overall,
  SectionEditor,
  Optional,
  Challenges,
  PracticeMinutes,
  Approach,
  StudyDays,
  SpokenLanguage,
  Caps,
} from "./preferences";
import { dimensions, topicFits } from "@/lib/learning";
import { styleName, type StylePreference } from "@/lib/teaching-samples";
import { coachingProfile } from "@/lib/coaching-profile";
import { goalSchema } from "@/lib/validation";
import { lowestPrice } from "@/lib/offers";
import { findMatches } from "@/lib/match";
import { quizSteps as names, type QuizDraft, type QuickRound } from "@/lib/quiz-draft";
import { SkillCheck } from "./skill-check";
import { AssessmentGuide } from "./assessment-guide";
import { QuickPractice, useQuickQuestion } from "./quick-round";

const headings = [
  ["Which IELTS test are you taking?", "This helps us tailor your reading and writing practice."],
  [
    "What’s your band goal?",
    "Use your most recent test or practice score. It’s fine if you haven’t taken one yet.",
  ],
  ["Which skills matter most?", "Pick up to two skills in priority order."],
  ["When is your test?", "Pick the closest timeline and a weekly pace you can keep up with."],
  ["What works for you?", "Choose your schedule and budget in USD."],
];
const types = [
  { name: exams[0], icon: GraduationCap, detail: "University studies or professional registration" },
  { name: exams[1], icon: BriefcaseBusiness, detail: "Migration, work, or training" },
  { name: "Undecided" as const, icon: CircleHelp, detail: "Start with skills shared by both tests" },
];
const skillInfo = {
  Speaking: [Mic2, "Fluency and pronunciation"],
  Writing: [Pencil, "Structure and clarity"],
  Reading: [BookOpen, "Timing and comprehension"],
  Listening: [Headphones, "Accuracy and key details"],
} as const;
const deadlines = [2, 4, 8, 12, 0] as const;
const rates = [25, 35, 45, 0] as const;
const windows = ["Flexible", ...dayParts, "Weekends"] as const;
export const windowLabel: Record<Goals["when"], string> = {
  Flexible: "Any time",
  Morning: "Morning (6 am – noon)",
  Afternoon: "Afternoon (noon – 5 pm)",
  Evening: "Evening (5 – 11 pm)",
  Weekends: "Weekends only",
};

export function TimeZone({
  value,
  onChange,
  label = "Time zone",
}: {
  value: string;
  onChange: (s: string) => void;
  label?: string;
}) {
  const { localeZone, tr, zh } = useLanguage();

  const [expanded, setExpanded] = useState(false);
  return (
    <div className="timezone">
      <Globe2 size={17} />
      {expanded ? (
        <Select
          value={preferredZone(value)}
          aria-label={tr(label)}
          onChange={(e) => {
            onChange(e.target.value);
            setExpanded(false);
          }}
        >
          {[
            ...new Set(
              [
                "UTC",
                "Asia/Shanghai",
                "Asia/Hong_Kong",
                "Asia/Taipei",
                "Asia/Singapore",
                value,
                ...(Intl.supportedValuesOf?.("timeZone") || [
                  "America/Chicago",
                  "America/New_York",
                  "Asia/Kolkata",
                  "Europe/London",
                  "Australia/Sydney",
                ]),
              ].map(preferredZone),
            ),
          ]
            .sort((a, b) =>
              zh
                ? a === b
                  ? 0
                  : a === "Asia/Shanghai"
                    ? -1
                    : b === "Asia/Shanghai"
                      ? 1
                      : localeZone(a).localeCompare(localeZone(b), "zh-CN")
                : a.localeCompare(b),
            )
            .map((z) => (
              <option key={z} value={z}>
                {localeZone(z)}
              </option>
            ))}
        </Select>
      ) : (
        <button
          type="button"
          className="text-link"
          aria-label={tr(label) + " · " + localeZone(value)}
          onClick={() => setExpanded(true)}
        >
          {localeZone(value)} <Pencil size={13} />
        </button>
      )}
    </div>
  );
}

function Choice({
  children,
  selected,
  onClick,
  disabled = false,
  priority,
}: {
  children: ReactNode;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
  priority?: number;
}) {
  const { zh } = useLanguage();

  return (
    <button
      type="button"
      className="choice"
      aria-pressed={selected}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
      {priority ? (
        <span className="visually-hidden">{zh ? `第 ${priority} 优先` : <>Priority {priority}</>}</span>
      ) : null}
      <span className="choice-check" aria-hidden="true">
        {priority || (selected && <Check size={14} strokeWidth={3} />)}
      </span>
    </button>
  );
}
export function Options<T extends string | number>({
  values,
  value,
  choose,
  label = String,
  group,
}: {
  values: readonly T[];
  value: T;
  choose: (v: T) => void;
  label?: (v: T) => string;
  group: string;
}) {
  return (
    <div role="group" className="options" aria-label={group}>
      {values.map((v) => (
        <button key={v} type="button" aria-pressed={value === v} onClick={() => choose(v)}>
          {label(v)}
        </button>
      ))}
    </div>
  );
}
export function FocusChooser({ value, set }: { value: Skill[]; set: (skills: Skill[]) => void }) {
  const { tr, zh } = useLanguage();

  return (
    <div className="focus-choices">
      {skills.map((s) => {
        const [Icon, caption] = skillInfo[s];
        const selected = value.includes(s);
        return (
          <Choice
            key={s}
            selected={selected}
            priority={selected ? value.indexOf(s) + 1 : undefined}
            disabled={!selected && value.length === 2}
            onClick={() => set(selected ? value.filter((f) => f !== s) : [...value, s])}
          >
            <Icon size={24} />
            <span>
              <strong>{tr(s)}</strong>
              <small>{tr(caption)}</small>
            </span>
          </Choice>
        );
      })}
      <Choice selected={!value.length} onClick={() => set([])}>
        <Sparkles size={23} />
        <span>
          <strong>{zh ? "四项均衡" : "All four skills"}</strong>
          <small>{zh ? "制定全科备考计划" : "Give me a balanced plan"}</small>
        </span>
      </Choice>
    </div>
  );
}

export function Quiz({
  initial,
  draft,
  startStyle,
  fastTrack = false,
  walkthrough = false,
  persist,
  onComplete,
  onExit,
}: {
  initial: Goals | null;
  draft?: QuizDraft | null;
  startStyle?: StylePreference;
  fastTrack?: boolean;
  walkthrough?: boolean;
  persist?: (draft: QuizDraft | null) => boolean;
  onComplete: (goals: Goals) => void;
  onExit: () => void;
}) {
  const { problemText, tr, zh } = useLanguage();

  const { zone, demo } = useMarket();
  const [restored, setRestored] = useState(!!draft);
  const [stored, setStored] = useState(true);
  const [step, setStep] = useState(fastTrack ? 2 : (draft?.step ?? 0));
  const [reached, setReached] = useState(initial ? names.length - 1 : (draft?.reached ?? 0));
  const [dirty, setDirty] = useState(!!draft || !!startStyle);
  const selectStep = (next: number) => {
    if (next === step && !round) return;
    setRound(undefined);
    setStep(next);
    setReached((last) => Math.max(last, next));
    if (next !== step) setRestored(false);
    setProblem("");
    if (!initial) setDirty(true);
  };
  const [checking, setChecking] = useState(false);
  const [problem, setProblem] = useState("");
  const start: Goals = initial ?? {
    exam: "Undecided",
    current: null,
    target: 7,
    focus: [],
    deadline: 0,
    pace: 2,
    when: "Flexible",
    budget: 0,
    zone,
  };
  const [answers, setAnswers] = useState<Goals>(() => {
    const base = draft?.answers ?? start;
    return startStyle ? { ...base, feedbackStyle: startStyle } : base;
  });
  const [examSelected, setExamSelected] = useState(!!initial || !!draft);
  const nextQuestion = useQuickQuestion();
  const startRound = (): QuickRound => ({ page: 0, items: [nextQuestion(answers, [])] });
  const [round, setRound] = useState<QuickRound | undefined>(() =>
    fastTrack ? startRound() : draft?.round,
  );
  const [passedPractice, setPassedPractice] = useState(
    (!!initial && !walkthrough) || (draft?.reached ?? 0) > 2,
  );
  const includePractice = !passedPractice && !answers.evidence?.length;
  const begin = () => {
    setRestored(false);
    setDirty(true);
    setRound(startRound());
  };
  const discard = () => {
    setRound(undefined);
    setPassedPractice(!!initial);
    setAnswers(start);
    setStep(0);
    setExamSelected(!!initial);
    setProblem("");
    setReached(initial ? names.length - 1 : 0);
    setDirty(false);
    setRestored(false);
    persist?.(null);
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    if (!dirty || !persist || !examSelected) return;
    const valid = goalSchema.safeParse(answers);
    if (valid.success)
      setStored(persist({ original: initial, answers: valid.data, step, reached, round }));
    else setStored(false);
  }, [answers, dirty, persist, examSelected, initial, step, reached, round]);
  const heading = useRef<HTMLHeadingElement>(null);
  const change = (patch: Partial<Goals>) => {
    setProblem("");
    setDirty(true);
    setAnswers((old) => ({ ...old, ...patch }));
  };
  const end = step === names.length - 1;
  const profile = coachingProfile(answers, zh);
  const [title, subtitle] = headings[step];
  const practising = !!round;
  useEffect(() => {
    if (practising) return;
    const shell = heading.current?.closest(".quiz-shell");
    if (shell && (innerHeight < 620 || (step > 0 && (innerHeight < 850 || demo)))) {
      window.scrollTo(0, Math.max(0, shell.getBoundingClientRect().top + window.scrollY - 12));
    } else window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, demo, practising]);
  return (
    <div className="quiz-background">
      <div className="quiz-shell">
        {!fastTrack && (
          <>
            <div className="quiz-top">
              <span>
                <Clock3 size={17} />
                {zh ? (
                  `${demo ? "演示问卷" : "匹配问卷"} · ${step + 1}/${names.length}`
                ) : (
                  <>
                    {demo ? "Demo quiz" : "Matching quiz"} · {step + 1} of {names.length}
                  </>
                )}
              </span>
              <button className="subtle" onClick={onExit}>
                <X size={18} />
                {zh
                  ? demo
                    ? "返回演示"
                    : dirty && stored
                      ? "保存并退出"
                      : "退出问卷"
                  : demo
                    ? "Back to demo"
                    : dirty && stored
                      ? "Save & exit"
                      : "Exit quiz"}
              </button>
            </div>
            <nav aria-label={zh ? "问卷步骤" : "Quiz steps"} className="progress">
              {names.map((name, i) => (
                <button
                  type="button"
                  className={i <= step ? "filled" : ""}
                  key={name}
                  disabled={i > reached}
                  aria-current={step === i ? "step" : undefined}
                  aria-label={
                    zh
                      ? `第 ${i + 1} 步，共 ${names.length} 步，${tr(name)}`
                      : "Step " + (i + 1) + " of " + names.length + ", " + name
                  }
                  onClick={() => selectStep(i)}
                >
                  <span aria-hidden="true" />
                  {tr(name)}
                </button>
              ))}
            </nav>
          </>
        )}
        {restored && (
          <div className="quiz-resumed" role="status">
            <span>
              <Check size={16} /> {zh ? "已恢复问卷" : "Quiz resumed"}
            </span>
            <button type="button" className="text-link" onClick={discard}>
              {zh ? (initial ? "放弃修改" : "重新开始") : initial ? "Discard edits" : "Start over"}
            </button>
          </div>
        )}
        {answers.feedbackStyle && !round && (
          <div className={"quiz-style" + (profile && step >= 3 ? " has-profile" : "")}>
            <span>
              <Check size={16} />
              {profile && end
                ? profile.name
                : step >= 3
                  ? tr(answers.feedbackStyle.skill)
                  : (zh ? "教法偏好" : "Preferred feedback") +
                    " · " +
                    tr(answers.feedbackStyle.skill)}{" "}
              · {styleName(answers.feedbackStyle.style, zh)}
            </span>
            <button
              type="button"
              className="text-link"
              aria-label={zh ? "清除偏好" : "Clear preference"}
              onClick={() => change({ feedbackStyle: undefined })}
            >
              {step >= 3 ? (zh ? "清除" : "Clear") : zh ? "清除偏好" : "Clear preference"}
            </button>
          </div>
        )}
        {round ? (
          <QuickPractice
            goals={answers}
            round={round}
            setRound={setRound}
            fastTrack={fastTrack}
            back={() => (fastTrack ? onExit() : selectStep(2))}
            skip={() => {
              if (fastTrack) return onExit();
              setPassedPractice(true);
              selectStep(3);
            }}
            apply={(evidence, feedbackStyle) => {
              if (fastTrack) return onComplete({ ...answers, evidence, feedbackStyle });
              change({ evidence, feedbackStyle });
              setPassedPractice(true);
              selectStep(3);
            }}
          />
        ) : (
          <LocalizedForm
            className="quiz-card"
            onSubmit={(e) => {
              e.preventDefault();
              if (!examSelected) return;
              if (end) {
                const result = goalSchema.safeParse(answers);
                if (result.success) onComplete(result.data);
                else setProblem(result.error.issues[0].message);
              } else if (step === 2 && includePractice) begin();
              else selectStep(step + 1);
            }}
          >
            <div className="question" data-step={step + 1} key={step}>
              <h1 tabIndex={-1} ref={heading}>
                {tr(title)}
              </h1>
              <p>{tr(subtitle)}</p>
              {step === 0 && (
                <div className="exam-choices">
                  {types.map(({ name, detail, icon: Icon }) => (
                    <Choice
                      key={name}
                      selected={examSelected && answers.exam === name}
                      onClick={() => {
                        if (name !== answers.exam)
                          change({
                            exam: name,
                            topics: answers.topics?.filter((t) => topicFits(t, name)),
                            evidence: undefined,
                          });
                        if (name !== answers.exam) setPassedPractice(false);
                        setDirty(true);
                        setExamSelected(true);
                      }}
                    >
                      <span className="choice-art">
                        <Icon size={26} />
                      </span>
                      <span>
                        <strong>
                          {zh
                            ? name === "Undecided"
                              ? "还没决定"
                              : "雅思" + tr(name) + (name === "Academic" ? "（A 类）" : "（G 类）")
                            : name === "Undecided"
                              ? "I’m still deciding"
                              : "IELTS " + name}
                        </strong>
                        <small>{tr(detail)}</small>
                      </span>
                    </Choice>
                  ))}
                </div>
              )}
              {step === 1 && (
                <>
                  <Overall value={answers} change={change} />
                  <Optional
                    title={zh ? "补充单项成绩与最低分要求" : "Add section scores & minimums"}
                    subtitle={
                      zh ? "看看哪个单项最影响你的目标。" : "Find out which band is holding you back."
                    }
                    icon="scores"
                    open={!!(answers.sections || answers.minimum || answers.minimums)}
                  >
                    <SectionEditor value={answers} change={change} />
                  </Optional>
                  <div className="hint">
                    <Lightbulb />
                    {zh
                      ? answers.current === null
                        ? "第一节课会先评估你的水平。获得分数后，就可以更新计划。"
                        : answers.current >= answers.target
                          ? "我们会重点练习如何在考场上稳定发挥。"
                          : "我们将根据你的基础和目标建议课时数，你也可以和老师一起调整。"
                      : answers.current === null
                        ? "Your first lesson will include a level check. You can update your plan after you have a score."
                        : answers.current >= answers.target
                          ? "We’ll focus on staying consistent under exam conditions."
                          : "We’ll use your starting point and target to suggest a block of lessons. Your teacher can refine it with you."}
                  </div>
                </>
              )}
              {step === 2 && (
                <>
                  <FocusChooser
                    value={answers.focus}
                    set={(focus) =>
                      change({
                        focus,
                        topics: answers.topics?.filter(
                          (t) => !focus.length || focus.includes(dimensions[t].area),
                        ),
                      })
                    }
                  />
                  {includePractice ? (
                    <div className="quick-intro">
                      <Clock3 size={19} />
                      <span>
                        <strong>{zh ? "接下来 · 约 1 分钟" : "Up next · About 1 minute"}</strong>
                        {zh
                          ? "做两道题，看看哪里容易失分，再选喜欢的讲解方式。"
                          : "Try two questions, see what to work on and pick a coaching style."}
                        <AssessmentGuide />
                      </span>
                    </div>
                  ) : (
                    <button type="button" className="check-link" onClick={begin}>
                      <Lightbulb size={20} />
                      <span>
                        <strong>
                          {answers.evidence?.length
                            ? zh
                              ? "重做两题小测"
                              : "Retake the two-question check"
                            : zh
                              ? "试试两题小测"
                              : "Try two practice questions"}
                        </strong>
                        <small>
                          {answers.evidence?.length
                            ? zh
                              ? "已采纳结果 · 再次完成后替换本次结果"
                              : "Results included · A new round will replace them"
                            : zh
                              ? "查看练习建议，选择适合的教法"
                              : "Find a practice priority and choose a coaching style"}
                        </small>
                      </span>
                    </button>
                  )}
                  {!!answers.evidence?.length && (
                    <button
                      type="button"
                      className="text-link drop-evidence"
                      onClick={() => change({ evidence: undefined })}
                    >
                      {zh ? "移除小测结果" : "Remove check results"}
                    </button>
                  )}
                  <Optional
                    title={zh ? "你遇到了哪些困难？" : "What’s getting in your way?"}
                    subtitle={
                      zh
                        ? "根据具体难点，匹配擅长相关技巧的老师。"
                        : "Match specific difficulties to specialist coaching."
                    }
                    open={!!answers.topics?.length}
                  >
                    <Challenges value={answers} change={change} />
                    <button
                      type="button"
                      className="text-link extra-check"
                      onClick={() => setChecking(true)}
                    >
                      <Lightbulb size={17} />
                      {zh ? "改做四题能力小测" : "Take the longer four-question check instead"}
                    </button>
                  </Optional>
                </>
              )}
              {step === 3 && (
                <>
                  <section className="quiz-group">
                    <h2>
                      <CalendarDays size={20} />
                      {zh ? "距离考试还有多久" : "Time until your test"}
                    </h2>
                    <Options
                      values={deadlines}
                      value={answers.deadline}
                      choose={(deadline) => change({ deadline })}
                      label={(n) => (zh ? (n ? n + " 周" : "未确定") : n ? n + " weeks" : "No date yet")}
                      group={zh ? "距离考试还有多久" : "Time until your test"}
                    />
                  </section>
                  <section className="quiz-group">
                    <h2>
                      <Clock3 size={20} />
                      {zh ? "每周上几节课" : "Lessons per week"}
                    </h2>
                    <Options
                      values={[1, 2, 3] as const}
                      value={answers.pace}
                      choose={(pace) => change({ pace })}
                      label={(n) => (zh ? n + " 节" : n + (n === 1 ? " lesson" : " lessons"))}
                      group={zh ? "每周上几节课" : "Lessons per week"}
                    />
                    <p>{zh ? "每节在线课程 50 分钟。" : "Each online lesson lasts 50 minutes."}</p>
                  </section>
                  <Approach value={answers} change={change} quiz />
                  <Optional
                    title={zh ? "设置每天的自学时间" : "Set my independent study time"}
                    open={!!answers.minutes}
                  >
                    <PracticeMinutes value={answers} change={change} />
                  </Optional>
                </>
              )}
              {step === 4 && (
                <>
                  <div className="match-limits">
                    <label className="quiz-group">
                      {zh ? "偏好的上课时段" : "Preferred lesson time"}
                      <Select
                        value={answers.when}
                        onChange={(e) => {
                          const when = e.target.value as Goals["when"];
                          change({
                            when,
                            studyDays:
                              when === "Weekends"
                                ? answers.studyDays?.filter((d) => d === 0 || d === 6)
                                : answers.studyDays,
                          });
                        }}
                      >
                        {windows.map((t) => (
                          <option value={t} key={t}>
                            {tr(windowLabel[t])}
                          </option>
                        ))}
                      </Select>
                    </label>
                    <TimeZone value={answers.zone} onChange={(zone) => change({ zone })} />
                    <SpokenLanguage value={answers} change={change} />
                  </div>
                  <section className="quiz-group">
                    <h2>{zh ? "每节课的预算（50 分钟）" : "Budget per 50-minute lesson"}</h2>
                    <Options
                      values={rates}
                      value={answers.budget}
                      choose={(budget) => change({ budget })}
                      label={(n) => (zh ? (n ? "≤ $" + n : "不限") : n ? "Up to $" + n : "Any price")}
                      group={zh ? "每节课预算" : "Budget per lesson"}
                    />
                  </section>
                  <StudyDays value={answers} change={change} />
                  <Optional
                    title={zh ? "设置具体预算上限" : "Set exact price limits"}
                    subtitle={
                      zh
                        ? "可分别设置单节课和整期课程的最高费用。"
                        : "Choose a custom lesson price or cap the whole course."
                    }
                    open={
                      !!answers.courseBudget ||
                      (!!answers.budget && !rates.some((v) => v === answers.budget))
                    }
                  >
                    <Caps value={answers} change={change} />
                  </Optional>
                </>
              )}
            </div>
            {problem && (
              <p className="error" role="alert">
                {problemText(problem)}
              </p>
            )}
            <div className="quiz-actions">
              {end && <QuizOutlook answers={answers} />}
              <div className="quiz-nav">
                {step > 0 && (
                  <button type="button" className="subtle" onClick={() => selectStep(step - 1)}>
                    {zh ? "上一步" : "Back"}
                  </button>
                )}
                <button className="button primary" type="submit" disabled={!examSelected}>
                  {end ? (
                    <>
                      <Sparkles size={19} />
                      {zh ? "查看匹配结果" : "See my matches"}
                    </>
                  ) : zh ? (
                    "下一步"
                  ) : (
                    "Continue"
                  )}
                </button>
              </div>
            </div>
          </LocalizedForm>
        )}
        {checking && (
          <SkillCheck
            planning
            goals={answers}
            onComplete={(evidence) => {
              change({ evidence });
              setChecking(false);
            }}
            onClose={() => setChecking(false)}
          />
        )}
        {!demo && (
          <p className="quiz-note">
            {zh
              ? stored
                ? "可在当前标签页继续填写。预约前，答案只保存在你的设备上。"
                : "此浏览器无法保存答案，请在刷新或离开前完成问卷。"
              : stored
                ? "You can resume in this tab. Your answers stay on this device until you request a lesson."
                : "This browser can’t save your answers. Finish before you refresh or leave."}
          </p>
        )}
      </div>
    </div>
  );
}
function QuizOutlook({ answers }: { answers: Goals }) {
  const { tr, zh } = useLanguage();

  const { teachers, busy, now, account, loading, demo } = useMarket();
  const projection = useMemo(() => {
    const valid = goalSchema.safeParse(answers);
    if (!valid.success || !now || (loading && !demo)) return null;
    const directory = teachers.filter((t) => t.id !== account?.application?.id);
    const report = findMatches(directory, valid.data, now, busy);
    const full = report.matches.filter((m) => m.canCourse);
    const choices = full.length ? full : report.matches;
    const count = choices.length;
    const rate = choices.reduce((n, m) => Math.min(n, m.teacher.rate), Infinity);
    const lessons = report.plan.lessons;
    const prefix = teachers[0]?.sample ? "sample " : "";
    if (!count && report.excluded.course) {
      const lessonFocus = report.plan.needs[0].skill;
      const single = lowestPrice(
        findMatches(directory, { ...valid.data, lessonFocus }, now, busy).matches,
      );
      if (single)
        return {
          count,
          label: zh ? "暂无合适的整期课程" : "No course fits yet",
          detail: zh
            ? (prefix ? "示例 · " : "") + tr(lessonFocus) + "单节课 $" + single.teacher.rate + " 起"
            : (prefix ? "Sample " : "") + lessonFocus + " lesson from $" + single.teacher.rate,
        };
    }
    if (!count)
      return {
        count,
        label: zh ? "暂未匹配到老师" : "No matches yet",
        detail: zh ? "查看计划中的其他选择。" : "See your plan for other options.",
      };
    if (zh)
      return {
        count,
        label:
          (prefix ? "示例 · " : "") +
          count +
          " 位老师可上" +
          (full.length ? (report.plan.limited ? "冲刺课" : "整期课") : "单节课"),
        detail:
          "$" +
          rate +
          " / 节" +
          (count > 1 ? "起" : "") +
          (full.length
            ? " · " + lessons + " 节共 $" + rate * lessons + (count > 1 ? " 起" : "")
            : " · 仅限单节课"),
      };
    return {
      count,
      label:
        count +
        " " +
        prefix +
        (full.length ? (report.plan.limited ? "sprint" : "course") : "lesson") +
        (count === 1 ? " match" : " matches"),
      detail:
        (count > 1 ? "From " : "") +
        "$" +
        rate +
        " / lesson" +
        (full.length
          ? " · $" + rate * lessons + " for " + lessons + " lessons"
          : " · Single lessons only"),
    };
  }, [answers, teachers, now, busy, account, loading, demo, zh, tr]);
  return (
    <div role="status" className={"quiz-outlook" + (projection && !projection.count ? " limited" : "")}>
      {projection && (
        <>
          <strong>{projection.label}</strong>
          <span>{projection.detail}</span>
        </>
      )}
    </div>
  );
}
