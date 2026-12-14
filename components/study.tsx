"use client";
import { useLanguage } from "./language";

import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  ScanLine,
  ChartColumn,
  CircleCheck,
  Clock3,
  ClipboardList,
  Goal,
  GraduationCap,
  Pencil,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Wallet,
} from "lucide-react";
import { PlanNavigation } from "./plan-navigation";
import { PlanComparison } from "./feedback-choice";
import { Decide } from "./decision";
import { decisionOptions } from "@/lib/decision";
import { recoveries, switchGap } from "@/lib/advice";
import { bandLabel, examLabel, type Goals } from "@/lib/model";
import { baseline } from "@/lib/needs";
import { findMatches, type MatchReport } from "@/lib/match";
import { courseDates } from "@/lib/course-calendar";
import { Empty, Spot, StartLink, useMarket } from "./shared";
import { Quiz } from "./quiz";
import { Refine, type RefineTab } from "./refine";
import { CoachingProfile } from "./coaching-profile";
import { ScorePath } from "./score-path";
import { SkillCheck } from "./skill-check";
import { Shortlist, TopMatch, ExplainMatch } from "./teacher-fit";
import { FocusLesson } from "./focus-lesson";
import { CourseOptions } from "./course-options";
import { Roadmap, jumpToTask } from "./roadmap";
import { practiceProgress, describeChange, scoreChanges } from "@/lib/progress";

function planChange(before: Goals, after: Goals, previous: MatchReport, next: MatchReport) {
  const note = (zh: boolean) =>
    [...scoreChanges(before, after, zh), describeChange(previous, next, zh)].join(" · ");
  return { before, after, note: note(false), noteZh: note(true) };
}
type PlanChange = ReturnType<typeof planChange>;

export function StudyPlan({
  goals: g,
  edit,
  change,
  clear,
  activeLesson = false,
  initialChange = null,
  children,
}: {
  goals: Goals | null;
  edit: () => void;
  change: (goals: Goals) => void;
  clear?: () => void;
  activeLesson?: boolean;
  initialChange?: PlanChange | null;
  children?: ReactNode;
}) {
  const { courseLabel, localeExam, tr, zh } = useLanguage();

  const { teachers, now, busy, demo, account, resuming, completed } = useMarket();
  const [confirm, setConfirm] = useState(false);
  const [refine, setRefine] = useState<RefineTab | null>(null);
  const [comparing, setComparing] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [deciding, setDeciding] = useState(false);
  const [plans, setPlans] = useState(false);
  const [undo, setUndo] = useState<PlanChange | null>(initialChange);
  const mine = account?.application?.id;
  const catalog = useMemo(
    () => ({ teachers: teachers.filter((t) => t.id !== mine), busy }),
    [teachers, busy, mine],
  );
  const report = useMemo(
    () => (g && now ? findMatches(catalog.teachers, g, now, busy, zh) : null),
    [g, catalog, now, busy, zh],
  );
  const top = report?.matches[0];
  const itinerary = useMemo(
    () =>
      g && g.current !== null && top?.canCourse
        ? courseDates(top, g, now, top.routine.preferred, busy[top.teacher.id])
        : [],
    [top, g, now, busy],
  );
  const progress = useMemo(
    () => (g && report ? practiceProgress(g, report.plan, completed) : null),
    [g, report, completed],
  );
  const decision = useMemo(
    () => (g && report ? decisionOptions(g, report, catalog, now) : null),
    [g, report, catalog, now],
  );
  const fixes = useMemo(
    () => (g && report && !top?.canCourse ? recoveries(g, report, catalog, now, zh) : []),
    [g, top, report, catalog, now, zh],
  );
  const courseLimit = g?.courseBudget;
  const minimumPrice =
    courseLimit && report?.excluded.course
      ? fixes.find(({ goals }) => goals.budget === g.budget && (goals.courseBudget ?? 0) > courseLimit)
          ?.first.courseTotal
      : undefined;
  const apply = (goals: Goals) => {
    setRefine(null);
    setChecking(false);
    setDeciding(false);
    setComparing(null);
    setPlans(false);
    change(goals);
  };
  const update = (after: Goals) => {
    if (!g || !report) return;
    const next = findMatches(catalog.teachers, after, now, busy);
    setUndo(planChange(g, after, report, next));
    apply(after);
    window.scrollTo(0, 0);
  };
  const focused = g && report && (
    <FocusLesson
      goals={g}
      catalog={catalog}
      primary={report.plan.needs[0].skill}
      budgetFirst={!top && !!report.excluded.course}
    />
  );
  const current = g && baseline(g);
  const explain = (other?: string) => setComparing(other ?? "");
  return (
    <div className="study-background">
      <div className="wrap study-page report">
        {!g || !report || !progress ? (
          <>
            <h1>{zh ? "我的计划" : "My plan"}</h1>
            {children}
            <Empty
              title={zh ? "从了解自己开始" : "Find your starting point"}
              text={
                zh
                  ? "用约 2–3 分钟完成问卷，获取每周计划，对比老师并查看推荐理由。"
                  : "Take the short quiz to get your weekly plan, compare teachers and see how each match was chosen."
              }
            >
              <StartLink>{zh ? "开始匹配" : "Find my match"}</StartLink>
            </Empty>
          </>
        ) : (
          <>
            <div className="page-heading">
              <div>
                <h1>
                  {zh ? (
                    demo ? (
                      "Maya 的备考计划"
                    ) : (
                      "我的备考计划"
                    )
                  ) : (
                    <>{demo ? "Maya’s" : "Your"} plan for</>
                  )}{" "}
                  <span>{zh ? `目标 ${bandLabel(g.target)} 分` : <>band {bandLabel(g.target)}</>}</span>
                </h1>
                <p>
                  {zh ? (
                    `${localeExam(g)} · ${current === null ? "首课评估水平" : "起点 " + bandLabel(current) + " 分"} · ${g.deadline ? g.deadline + " 周后考试" : "考试日期未定"} · ${g.budget ? "每节不超过 $" + g.budget : "价格不限"}${g.courseBudget ? " · 总预算 $" + g.courseBudget : ""}`
                  ) : (
                    <>
                      {examLabel(g)} ·{" "}
                      {current === null
                        ? "First lesson level check"
                        : "Starting band " + bandLabel(current)}{" "}
                      · {g.deadline ? "Test in " + g.deadline + " weeks" : "Flexible date"} ·{" "}
                      {g.budget ? "Up to $" + g.budget + " per lesson" : "Any price"}
                      {g.courseBudget ? " · $" + g.courseBudget + " total limit" : ""}
                    </>
                  )}
                  {g.spoken && (zh ? " · 老师会说" + tr(g.spoken) : " · Teacher speaks " + tr(g.spoken))}
                </p>
              </div>
              <div className="row no-print report-tools">
                <button className="button compact secondary" onClick={() => setRefine("Coaching")}>
                  <SlidersHorizontal size={16} />
                  {zh ? "调整匹配" : "Refine match"}
                </button>
                <button className="subtle" onClick={edit}>
                  <Pencil size={15} />
                  {zh
                    ? resuming
                      ? "继续修改"
                      : "修改答案"
                    : resuming
                      ? "Resume edits"
                      : "Edit answers"}
                </button>
                <button
                  className="icon-button print-button"
                  aria-label={zh ? "打印或将计划另存为 PDF" : "Print or save plan as PDF"}
                  title={zh ? "打印或另存为 PDF" : "Print or save as PDF"}
                  onClick={() => window.print()}
                >
                  <Printer size={20} />
                </button>
              </div>
            </div>
            <PlanNavigation
              hasLessons={demo ? !!children : !!account?.bookings.length}
              matched={!!top}
            />
            {children}
            {progress.count > 0 && (
              <div className="practice-resume no-print">
                <span>
                  <CircleCheck size={17} />
                  {zh ? (
                    `已完成 ${progress.count} / ${report.plan.lessons} 项练习`
                  ) : (
                    <>
                      {progress.count} of {report.plan.lessons} activities practiced
                    </>
                  )}
                </span>
                {progress.next ? (
                  <button
                    type="button"
                    className="text-link"
                    onClick={() => jumpToTask(progress.next!.number)}
                  >
                    {zh ? (
                      `继续第 ${progress.nextWeek} 周 · ${tr(progress.next.skill)}`
                    ) : (
                      <>
                        Continue week {progress.nextWeek} · {progress.next.skill}
                      </>
                    )}
                  </button>
                ) : (
                  <button type="button" className="text-link" onClick={() => setRefine("Scores")}>
                    {zh ? "查看成绩" : "Review scores"}
                  </button>
                )}
              </div>
            )}
            <span role="status" className="visually-hidden">
              {zh
                ? top
                  ? top.teacher.name +
                    " 排名第一，匹配度 " +
                    top.score +
                    " 分。" +
                    courseLabel(report.plan.title) +
                    "，共 " +
                    report.plan.lessons +
                    " 节课。"
                  : report.reason
                : top
                  ? top.teacher.name +
                    " is first with " +
                    top.score +
                    " fit points. " +
                    report.plan.title +
                    ". " +
                    report.plan.lessons +
                    " lessons."
                  : report.reason}
            </span>
            {undo?.after === g && (
              <div className="undo-plan no-print">
                <span>
                  <CircleCheck size={17} /> {zh ? undo.noteZh : undo.note}
                </span>
                <button
                  className="text-link"
                  onClick={() => {
                    apply(undo.before);
                    setUndo(null);
                  }}
                >
                  {zh ? "撤销修改" : "Undo change"}
                </button>
              </div>
            )}
            {activeLesson && (
              <div className="other-options no-print">
                <div>
                  <h2>{zh ? "其他课程选择" : "Explore more lessons"}</h2>
                  <p>
                    {zh
                      ? "修改学习计划不会更改上方的预约。"
                      : "Changing your study plan won’t change the bookings above."}
                  </p>
                </div>
              </div>
            )}
            <CoachingProfile
              goals={g}
              report={report}
              catalog={catalog}
              refine={() => setRefine("Coaching")}
              compare={explain}
            />
            <div className="plan-grid">
              <ScorePath
                goals={g}
                report={report}
                compareCourses={() => setPlans(true)}
                edit={() => setRefine("Scores")}
                check={() => setChecking(true)}
                removeCheck={() => apply({ ...g, evidence: undefined })}
              />
              {top ? (
                <TopMatch
                  goals={g}
                  match={top}
                  itinerary={itinerary}
                  activeLesson={activeLesson}
                  report={report}
                  explain={() => explain()}
                  compare={() => explain(report.matches[1]?.teacher.id)}
                  decide={decision ? () => setDeciding(true) : undefined}
                >
                  {focused}
                </TopMatch>
              ) : (
                <div className="panel no-match" id="top-match">
                  <div className="outline-title">
                    <div>
                      <div className="small-label">
                        {zh ? (
                          `${report.plan.lessons} 节课 · ${report.plan.weeks} 周`
                        ) : (
                          <>
                            {report.plan.lessons} lessons · {report.plan.weeks} weeks
                          </>
                        )}
                      </div>
                      <h2>
                        {zh
                          ? minimumPrice
                            ? "超出课程总预算"
                            : report.excluded.course
                              ? "暂无符合预算的课程"
                              : "暂未找到合适的老师"
                          : minimumPrice
                            ? "Over your course budget"
                            : report.excluded.course
                              ? "No course within these limits"
                              : "No close match yet"}
                      </h2>
                    </div>
                    <Spot index={2} />
                  </div>
                  <p>
                    {!catalog.teachers.length && mine ? (
                      zh ? (
                        "目前只有你一位老师入驻。可在演示中体验匹配。"
                      ) : (
                        "You’re the only listed teacher. You can try a sample match in the demo."
                      )
                    ) : minimumPrice && g.courseBudget ? (
                      <>
                        {zh ? (
                          `按你的安排，${report.plan.lessons} 节课至少需要`
                        ) : (
                          <>With your schedule, {report.plan.lessons} lessons start at </>
                        )}
                        <strong>${minimumPrice}</strong>
                        {zh ? (
                          `，比你的 $${g.courseBudget} 预算高 $${minimumPrice - g.courseBudget}。`
                        ) : (
                          <>
                            . That’s ${minimumPrice - g.courseBudget} above your ${g.courseBudget} limit.
                          </>
                        )}
                      </>
                    ) : (
                      report.reason
                    )}
                  </p>
                  {!!catalog.teachers.length && focused}
                  <div className="no-match-actions no-print">
                    {fixes.length > 0 && (
                      <button
                        className="button primary compact"
                        onClick={() => {
                          const changes = document.getElementById("other-routines");
                          changes?.focus({ preventScroll: true });
                          changes?.scrollIntoView({ block: "center" });
                        }}
                      >
                        {zh ? "对比调整方案" : "Compare changes"}
                      </button>
                    )}
                    <button
                      className={fixes.length ? "text-link" : "button secondary compact"}
                      onClick={() => setRefine("Schedule & price")}
                    >
                      {zh ? "修改偏好" : "Change preferences"}
                    </button>
                  </div>
                </div>
              )}
            </div>
            {!top?.canCourse && fixes.length > 0 && (
              <section
                className="panel recover no-print"
                id="other-routines"
                tabIndex={-1}
                aria-label={zh ? "其他学习方案" : "Other ways to study"}
              >
                <h2>{zh ? "其他学习方案" : "Other ways to study"}</h2>
                <p>
                  {zh ? (
                    `在你确认调整前，所有限制保持不变。${fixes.some((f) => f.first.sessionCount < f.first.suggestedLessons) ? "短期冲刺课在考前能安排的课时更少。" : ""}`
                  ) : (
                    <>
                      Your limits stay in place until you choose a change.
                      {fixes.some(({ first }) => first.sessionCount < first.suggestedLessons) &&
                        " A short sprint covers fewer lessons before the test."}
                    </>
                  )}
                </p>
                <div>
                  {fixes.map((fix) => (
                    <button key={fix.label} onClick={() => update(fix.goals)}>
                      <b>{fix.label}</b>
                      <span>
                        {zh
                          ? fix.first.sessionCount < fix.first.suggestedLessons
                            ? "短期冲刺 · 建议 " +
                              fix.first.suggestedLessons +
                              " 节，可上 " +
                              fix.first.sessionCount +
                              " 节"
                            : "完整课程 · " + fix.first.sessionCount + " 节"
                          : fix.first.sessionCount < fix.first.suggestedLessons
                            ? "Short sprint · " +
                              fix.first.sessionCount +
                              " of " +
                              fix.first.suggestedLessons +
                              " suggested lessons"
                            : "Full course · " + fix.first.sessionCount + " lessons"}
                      </span>
                      <span>
                        {fix.first.teacher.name} · ${fix.first.courseTotal}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}
            <div id="compare">
              <PlanComparison context={{ goals: g, report }} change={update} />
              {top && (
                <Shortlist
                  report={report}
                  goals={g}
                  change={(emphasis) => apply({ ...g, emphasis })}
                  compare={explain}
                />
              )}
            </div>
            <Roadmap
              itinerary={itinerary}
              activeLesson={activeLesson}
              key={progress.items.map((v) => v.id).join() + g.pace}
              report={report}
              goals={g}
              progress={progress}
              editScores={() => setRefine("Scores")}
            />
            {!demo && (
              <div className="plan-foot no-print">
                <p>
                  {zh
                    ? "学习计划和练习进度保存在此设备上，价格均为美元。"
                    : "Your plan and practice stay on this device. Prices are in US dollars."}
                </p>
                {confirm ? (
                  <div className="row">
                    <span className="fine">
                      {zh ? "删除计划和全部练习记录？" : "Clear the plan and all practice marks?"}
                    </span>
                    <button className="text-link danger" onClick={clear}>
                      {zh ? "确认删除" : "Confirm removal"}
                    </button>
                    <button className="subtle" onClick={() => setConfirm(false)}>
                      {zh ? "保留计划" : "Keep plan"}
                    </button>
                  </div>
                ) : (
                  <button className="text-link" onClick={() => setConfirm(true)}>
                    {zh ? "删除计划" : "Remove plan"}
                  </button>
                )}
              </div>
            )}
            {deciding && (
              <Decide
                options={decision}
                original={top}
                close={() => setDeciding(false)}
                choose={update}
              />
            )}
            {plans && (
              <CourseOptions
                report={report}
                goals={g}
                catalog={catalog}
                now={now}
                close={() => setPlans(false)}
                refine={() => {
                  setPlans(false);
                  setRefine("Schedule & price");
                }}
                choose={update}
              />
            )}
            {refine && <Refine initial={g} tab={refine} apply={update} close={() => setRefine(null)} />}
            {top && comparing !== null && (
              <ExplainMatch
                report={report}
                goals={g}
                other={comparing}
                close={() => setComparing(null)}
                edit={() => {
                  setComparing(null);
                  setRefine("Coaching");
                }}
              />
            )}
            {checking && (
              <SkillCheck
                goals={g}
                onComplete={(evidence) => update({ ...g, evidence })}
                onClose={() => setChecking(false)}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

function GapSwitch({ goals, onChange }: { goals: Goals; onChange: (g: Goals) => void }) {
  const { tr, zh } = useLanguage();

  const active = (skill: "Writing" | "Speaking") =>
    goals.sections?.[skill] === 5 && goals.sections[skill === "Writing" ? "Speaking" : "Writing"] === 6;
  const sample =
    goals.sections?.Listening === 6.5 &&
    goals.sections?.Reading === 6.5 &&
    (active("Writing") || active("Speaking"));
  if (!sample)
    return (
      <button className="restore-demo" onClick={() => onChange(switchGap(goals, "Writing"))}>
        {zh ? "恢复示例成绩" : "Restore example scores"}
      </button>
    );
  return (
    <div
      className="case-picker"
      role="group"
      aria-label={zh ? "更改 Maya 最低分的单项" : "Change Maya’s lowest section"}
    >
      <span className="long-case-label">
        {zh ? "总分仍为 6.0。选择较低的单项。" : "Same 6.0 overall. Choose the lower score."}
      </span>
      <span className="short-case-label">{zh ? "最低分单项" : "Lowest section"}</span>
      <div>
        {(["Writing", "Speaking"] as const).map((skill) => (
          <button
            key={skill}
            aria-pressed={active(skill)}
            onClick={() => onChange(switchGap(goals, skill))}
          >
            {zh ? `${tr(skill)} 5.0` : <>{skill} 5.0</>}
          </button>
        ))}
      </div>
    </div>
  );
}
export function Demo({
  goals,
  onChange,
  startWithPlan,
  booked,
  activeLesson,
  children,
}: {
  booked: boolean;
  activeLesson: boolean;
  children?: ReactNode;
  startWithPlan: boolean;
  goals: Goals;
  onChange: (v: Goals) => void;
}) {
  const { localeBand, localeExam, localeFocus, tr, zh } = useLanguage();

  const [stage, setStage] = useState<"start" | "quiz" | "plan" | "quick">(
    startWithPlan ? "plan" : "start",
  );
  const [initialChange, setInitialChange] = useState<PlanChange | null>(null);
  const [from, setFrom] = useState<"start" | "plan">("start");
  const { teachers, now, busy } = useMarket();
  const initialReport = useMemo(
    () => (stage === "start" && now ? findMatches(teachers, goals, now, busy, zh) : null),
    [stage, teachers, goals, now, busy, zh],
  );
  const simulatedFeedback = teachers.some((t) => t.history?.length);
  const advance = (next: typeof stage) => {
    if ((next === "quiz" || next === "quick") && (stage === "start" || stage === "plan")) setFrom(stage);
    window.scrollTo(0, 0);
    setStage(next);
  };
  return (
    <>
      <div className={"demo-ribbon" + (stage === "plan" ? " demo-compare" : "")}>
        <div className="wrap">
          <strong>
            <Sparkles size={18} />
            {zh
              ? stage === "plan"
                ? booked
                  ? "Maya 的计划"
                  : "第 2/4 步 · 匹配"
                : "第 1/4 步 · 目标"
              : stage === "plan"
                ? booked
                  ? "Maya’s plan"
                  : "Step 2 of 4 · Match"
                : "Step 1 of 4 · Goals"}
          </strong>
          {stage === "plan" ? (
            <GapSwitch goals={goals} onChange={onChange} />
          ) : (
            <span>
              {zh
                ? stage === "quiz"
                  ? "体验匹配问卷"
                  : stage === "quick"
                    ? "两题小测与教法偏好"
                    : "了解学生的目标"
                : stage === "quiz"
                  ? "Try the matching quiz"
                  : stage === "quick"
                    ? "Two questions and a coaching choice"
                    : "Explore a student’s goals"}
            </span>
          )}
          {stage === "plan" && (
            <span className="tour-hint">
              {zh
                ? booked
                  ? "下方可查看演示预约"
                  : simulatedFeedback
                    ? "模拟学生反馈"
                    : "接下来试试预约"
                : booked
                  ? "Demo booking below"
                  : simulatedFeedback
                    ? "Simulated feedback"
                    : "Try a booking next"}
            </span>
          )}
        </div>
      </div>
      {stage === "quiz" || stage === "quick" ? (
        <Quiz
          fastTrack={stage === "quick"}
          walkthrough={from === "start"}
          initial={goals}
          onExit={() => advance(from)}
          onComplete={(v) => {
            onChange(v);
            advance("plan");
          }}
        />
      ) : stage === "plan" ? (
        <StudyPlan
          goals={goals}
          initialChange={initialChange}
          activeLesson={activeLesson}
          edit={() => advance("quiz")}
          change={onChange}
        >
          {children}
        </StudyPlan>
      ) : (
        <div className="demo-page">
          <section className="panel demo-intro">
            <div className="demo-title">
              <div>
                <span className="small-label">{zh ? "学生端演示" : "Student walkthrough"}</span>
                <h1>{zh ? "认识 Maya" : "Meet Maya"}</h1>
                <p>
                  {zh ? (
                    `Maya 的${localeExam(goals)}目标总分为 ${bandLabel(goals.target)}${goals.minimum ? "，单项不低于 " + bandLabel(goals.minimum) : ""}。试着替她做两道题，看看练习重点、教法偏好和首选老师。`
                  ) : (
                    <>
                      She needs {bandLabel(goals.target)} in {examLabel(goals)}
                      {goals.minimum
                        ? " with at least " + bandLabel(goals.minimum) + " in each section"
                        : ""}
                      . Try two questions as Maya to see her practice priorities, coaching style and top
                      match.
                    </>
                  )}
                </p>
              </div>
              <Spot index={0} />
            </div>
            {goals.sections && (
              <div className="demo-bands">
                {(["Writing", "Speaking", "Reading", "Listening"] as const).map((skill) => (
                  <div key={skill} className={goals.sections?.[skill] === 5 ? "focus" : undefined}>
                    <span>{tr(skill)}</span>
                    <b>{localeBand(goals.sections?.[skill] ?? null)}</b>
                  </div>
                ))}
              </div>
            )}
            <div className="demo-goals">
              {[
                [
                  Goal,
                  "Overall goal",
                  localeBand(goals.current) + (zh ? " → " : " to ") + bandLabel(goals.target),
                ],
                [GraduationCap, "Focus", localeFocus(goals)],
                [Clock3, "Weekly pace", goals.pace + (zh ? " 节课" : " lessons")],
                [
                  Wallet,
                  "Lesson budget",
                  goals.budget ? (zh ? "最高 $" : "Up to $") + goals.budget : zh ? "不限" : "Flexible",
                ],
              ].map(([Icon, label, value]) => (
                <div key={String(label)}>
                  <Icon size={19} />
                  <span>
                    {tr(String(label))}
                    <strong>{String(value)}</strong>
                  </span>
                </div>
              ))}
            </div>

            <button type="button" className="demo-quick" onClick={() => advance("quick")}>
              <span className="cue-icon">
                <ScanLine size={22} />
              </span>
              <span>
                <strong>{zh ? "体验 Maya 的两题小测" : "Try Maya’s two questions"}</strong>
                <small>
                  {zh
                    ? "选择讲解，查看学习画像 · 约 1 分钟"
                    : "Choose a reply and see her coaching profile · About 1 min"}
                </small>
              </span>
              <ArrowRight size={19} />
            </button>
            <div className="demo-options">
              {initialReport && (
                <PlanComparison
                  intro
                  context={{ goals, report: initialReport }}
                  change={(next) => {
                    setInitialChange(
                      planChange(goals, next, initialReport, findMatches(teachers, next, now, busy, zh)),
                    );
                    onChange(next);
                    advance("plan");
                  }}
                />
              )}
              <button
                className="button secondary"
                onClick={() => {
                  onChange(goals);
                  advance("plan");
                }}
              >
                <Sparkles size={19} />
                {zh ? "查看 Maya 的匹配结果" : "See Maya’s matches"}
              </button>
            </div>
            <div className="demo-reply-invite">
              <button className="text-link" onClick={() => advance("quiz")}>
                <ClipboardList size={17} />
                {zh ? "体验匹配问卷" : "Walk through the quiz"}
              </button>
              <a href="#lab" className="text-link demo-lab">
                <ChartColumn size={17} />
                {zh ? "进入匹配实验室" : "Explore the match lab"}
              </a>
            </div>
            <p className="fine">
              <CircleCheck size={16} />
              {zh
                ? "仅供体验，不会扣款、提交真实预约或更改你的个人计划。"
                : "Practice only. No charges, reservations, or changes to your own plan."}
            </p>
          </section>
        </div>
      )}
    </>
  );
}
