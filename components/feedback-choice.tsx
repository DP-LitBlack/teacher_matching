"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  Eye,
  MessageSquareText,
  Shuffle,
} from "lucide-react";
import { examples } from "@/lib/examples";
import {
  previewStyle,
  comparisonRounds,
  styleBonus,
  type MatchReport,
  type RankedTeacher,
} from "@/lib/match";
import { firstName, type Goals, type Skill, type Teacher } from "@/lib/model";
import {
  lessonCue,
  comparisonAuthors,
  styleName,
  teachingPair,
  teachingTasks,
  type StylePreference,
  type TeachingPair,
} from "@/lib/teaching-samples";
import { useLanguage } from "./language";
import { Dialog, Portrait, useMarket } from "./shared";
import { TeachingPrompt } from "./teaching-task";

const previewSkills: Skill[] = ["Writing", "Speaking", "Reading", "Listening"];
// Use the same opening Writing pair as the sample plan. Never add a sample
// profile to a live pair or to a personalized shortlist.
const sampleDirectory = [examples[0], examples[3], ...examples.filter((_, i) => i !== 0 && i !== 3)];

type PlanContext = { goals: Goals; report: MatchReport; dismiss?: () => void };
type Apply = (preference: StylePreference) => void;
// A focused lesson selects an individual author. A plan can instead learn a style.
type LessonChoice = { choose: (teacherId: string) => void; context: PlanContext };
type Action = { apply: Apply; context?: PlanContext } | LessonChoice;
type Round = { skill: Skill; teachers: Teacher[] };

function Practice({ skill }: { skill: Skill }) {
  const { zh } = useLanguage();
  const { practice: p } = teachingTasks[skill];
  const [answer, setAnswer] = useState<number>();
  const solved = answer === p.correct;
  return (
    <details className="try-transfer">
      <summary>
        <span>{zh ? "换道题试试" : "Try it on a new question"}</span> {zh ? "不计分" : "Unscored"}
        <ChevronDown size={16} />
      </summary>
      <p lang="en">{p.prompt}</p>
      <b>{p.instruction[zh ? 1 : 0]}</b>
      <div>
        {p.options.map((option, i) => (
          <button
            key={i}
            type="button"
            lang="en"
            aria-pressed={answer === i}
            onClick={() => setAnswer(i)}
          >
            {option}
            {solved && answer === i && <Check size={16} />}
          </button>
        ))}
      </div>
      <p role="status">
        {answer !== undefined && (
          <>
            <b>
              {solved
                ? zh
                  ? "答对了。"
                  : "That’s right. "
                : zh
                  ? "再看一下线索。"
                  : "Look at the clue. "}
            </b>
            {p.explanation[zh ? 1 : 0]}
          </>
        )}
      </p>
    </details>
  );
}

function planCost(m: Pick<RankedTeacher, "teacher" | "canCourse" | "courseTotal">, g: Goals) {
  return m.canCourse && g.current !== null ? m.courseTotal : m.teacher.rate;
}

function Impact({ context, next }: { context: PlanContext; next: ReturnType<typeof previewStyle> }) {
  const { zh } = useLanguage();
  const { goals, report } = context;
  const current = report.matches[0];
  const leader = next.matches[0];
  if (!leader || !current) return null;
  const course = leader.canCourse && goals.current !== null;
  const price = planCost(leader, goals);
  const delta = price - planCost(current, goals);
  const winnerChanged = leader.teacher.id !== current.teacher.id;
  const costChange =
    delta === 0
      ? zh
        ? "费用不变"
        : "Same price"
      : zh
        ? (delta > 0 ? "多付 $" : "少付 $") + Math.abs(delta)
        : "$" + Math.abs(delta) + (delta > 0 ? " more" : " less");
  return (
    <div className="choice-impact">
      <div>
        <small>{zh ? "预计首选老师" : "Projected first match"}</small>
        <strong>
          {winnerChanged && (
            <>
              {firstName(current.teacher.name)}{" "}
              <ArrowRight size={16} aria-label={zh ? "变为" : "to"} />{" "}
            </>
          )}
          {leader.teacher.name}
        </strong>
      </div>
      <div>
        <small>{zh ? "首选老师匹配度" : "Top fit points"}</small>
        <strong>
          {current.score} <ArrowRight size={16} aria-label={zh ? "变为" : "to"} /> {leader.score}{" "}
          <span>/ 100</span>
        </strong>
      </div>
      <div>
        <small>
          {course
            ? zh
              ? next.plan.lessons + " 节 · " + next.plan.weeks + " 周"
              : next.plan.lessons + " lessons · " + next.plan.weeks + " weeks"
            : goals.current === null
              ? zh
                ? "首节水平评估"
                : "First level check"
              : zh
                ? "单节课"
                : "Single lesson"}
        </small>
        <strong>
          ${price}{" "}
          <span className={delta > 0 ? "cost-more" : delta < 0 ? "cost-less" : ""}>· {costChange}</span>
        </strong>
      </div>
      <p>
        {leader.styleMatch
          ? zh
            ? "首选老师的讲解符合你的偏好。其他限制和课时不变。"
            : "This teacher uses your preferred approach. Your limits and lesson count stay the same."
          : zh
            ? "有其他老师符合你选择的教法，综合评分决定首选老师。"
            : "Other teachers match this style. The first recommendation reflects overall fit."}
      </p>
    </div>
  );
}

function ChooseAuthor({
  choice,
  teacher,
  letter,
  preferred,
}: {
  choice: LessonChoice;
  teacher: Teacher;
  letter: string;
  preferred: boolean;
}) {
  const { zh, localeSlot } = useLanguage();
  const { goals, report } = choice.context;
  const match = report.matches.find((m) => m.teacher.id === teacher.id);
  if (!match) return null;
  return (
    <>
      <small>
        {zh ? "建议时间 · " : "Suggested · "}
        {localeSlot(match.routine.preferred, goals.zone)}
      </small>
      <button
        type="button"
        className={preferred ? "button primary compact" : "button secondary compact"}
        onClick={() => choice.choose(teacher.id)}
      >
        {zh ? "选择 " + letter + " 老师" : "Choose teacher " + letter}
        <span className="visually-hidden">{teacher.name}</span>
      </button>
    </>
  );
}

function ReplyRound({
  skill,
  pair,
  action,
  onMore,
}: {
  skill: Skill;
  pair: TeachingPair;
  action: Action;
  onMore?: () => void;
}) {
  const { zh, tr } = useLanguage();
  const { context } = action;
  const [revealed, reveal] = useState(false);
  const [selected, select] = useState<number>();
  const feedback = useRef<HTMLDivElement>(null);
  const [original, setOriginal] = useState(false);
  const translated = pair.every((c) => c.example.replyZh);
  const showZh = zh && translated && !original;
  const chosen = selected !== undefined ? pair[selected] : undefined;
  const pref = chosen ? { skill, style: chosen.example.style } : undefined;
  const { teachers, view } = useMarket();
  const report = context?.report;
  const style = "apply" in action ? pref?.style : undefined;
  const preview = useMemo(
    () => (style && report ? previewStyle(report, { skill, style }) : undefined),
    [report, style, skill],
  );
  const applied =
    pref &&
    context?.goals.feedbackStyle?.skill === skill &&
    context.goals.feedbackStyle.style === pref.style;
  const pick = (i?: number) => {
    select(i);
    reveal(true);
    requestAnimationFrame(() => {
      const node = feedback.current;
      if (!node) return;
      node.focus({ preventScroll: true });
      node.scrollIntoView({ block: "nearest" });
    });
  };
  return (
    <>
      <div className="reply-meta">
        <span>
          {pair[0].teacher.sample
            ? zh
              ? "虚构老师 · 示例讲解"
              : "Sample replies · fictional teachers"
            : context
              ? zh
                ? "来自你的候选老师"
                : "From your matches"
              : zh
                ? "入驻老师提供的讲解"
                : "Written by listed teachers"}
        </span>
        {zh &&
          (translated ? (
            <button type="button" className="text-link" onClick={() => setOriginal(!original)}>
              {original ? "查看中文译文" : "查看英文原文"}
            </button>
          ) : (
            <span>两份讲解均展示英文原文</span>
          ))}
        {onMore && (
          <button type="button" className="text-link" onClick={onMore}>
            <Shuffle size={15} />
            {zh ? "换一组" : "Another pair"}
          </button>
        )}
      </div>
      <div className="reply-grid">
        <TeachingPrompt skill={skill} />
        {pair.map(({ example }, i) => {
          const letter = i === 0 ? "A" : "B";
          return (
            <article className="teacher-reply" data-selected={selected === i} key={i}>
              <div>
                <span className="reply-letter">{letter}</span>
                {zh ? "老师的讲解" : "Teacher feedback"}
              </div>
              <p lang={showZh ? "zh-Hans" : "en"}>{showZh ? example.replyZh : example.reply}</p>
              <button type="button" aria-pressed={selected === i} onClick={() => pick(i)}>
                {selected === i && <Check size={17} />}
                {zh ? "我喜欢 " + letter + " 的讲解" : "I prefer " + letter}
              </button>
            </article>
          );
        })}
      </div>
      {!revealed ? (
        <div className="reply-skip">
          <button type="button" className="text-link" onClick={() => pick()}>
            <Eye size={17} />
            {zh ? "先不选，看看两位老师" : "Reveal both without choosing"}
          </button>
        </div>
      ) : (
        <div
          ref={feedback}
          className="reply-reveal"
          role="group"
          aria-label={zh ? "老师与价格" : "Teachers and prices"}
          tabIndex={-1}
        >
          <div className={"reply-teachers" + ("choose" in action ? " lesson-authors" : "")}>
            {pair.map(({ teacher, example }, i) => (
              <div key={i} data-selected={selected === i}>
                <Portrait teacher={teacher} />
                <div>
                  {"apply" in action &&
                  teachers.some((t) => t.id === teacher.id && !!t.sample === !!teacher.sample) ? (
                    <button
                      type="button"
                      className="reply-profile"
                      aria-haspopup="dialog"
                      onClick={() => {
                        context?.dismiss?.();
                        view(teacher);
                      }}
                    >
                      {i === 0 ? "A" : "B"} · {teacher.name}{" "}
                      <ArrowUpRight size={15} aria-hidden="true" />
                      <span className="visually-hidden">
                        {zh ? "查看资料与时间" : "Profile and times"}
                      </span>
                    </button>
                  ) : (
                    <b>
                      {i === 0 ? "A" : "B"} · {teacher.name}
                    </b>
                  )}
                  <span>{styleName(example.style, zh)}</span>
                  <span>
                    ${teacher.rate} {zh ? "/ 50 分钟" : "/ 50 min"}
                  </span>
                  {"choose" in action && (
                    <ChooseAuthor
                      choice={action}
                      teacher={teacher}
                      letter={i === 0 ? "A" : "B"}
                      preferred={selected === i}
                    />
                  )}
                  {context && preview && (
                    <div className="reply-score">
                      {zh ? "匹配度" : "Fit"}{" "}
                      {context.report.matches.find((m) => m.teacher.id === teacher.id)?.score}
                      {" → "}
                      {preview.matches.find((m) => m.teacher.id === teacher.id)?.score}
                    </div>
                  )}
                </div>
                {selected === i && <Check size={20} aria-label={zh ? "已选" : "Selected"} />}
              </div>
            ))}
          </div>
          {"choose" in action ? (
            <p className="reply-explain">
              {zh
                ? "选择老师仅用于这节课，不会更改学习计划或教法偏好。查看可选时间后再确认预约。"
                : "Choose either teacher for this lesson only. Your plan and style preference stay the same. You’ll review times before booking."}
            </p>
          ) : pref ? (
            <>
              {context && preview && <Impact context={context} next={preview} />}
              <div className="choice-action">
                <div>
                  <h3>
                    {tr(skill)} · {styleName(pref.style, zh)}
                  </h3>
                  <p>{lessonCue(pref.style, zh)}</p>
                </div>
                <div className="choice-confirm">
                  <button
                    type="button"
                    disabled={!!applied}
                    className="button primary compact"
                    onClick={() => action.apply(pref)}
                  >
                    {applied
                      ? zh
                        ? "已采用此偏好"
                        : "Already applied"
                      : context
                        ? zh
                          ? "应用偏好并更新匹配"
                          : "Apply to my matches"
                        : zh
                          ? "带着偏好开始匹配"
                          : "Match with this style"}
                    {!applied && <ArrowRight size={17} />}
                  </button>
                  {context?.dismiss && (
                    <button type="button" className="text-link" onClick={context.dismiss}>
                      {zh ? "保留当前结果" : "Keep current results"}
                    </button>
                  )}
                </div>
              </div>
              <p className="reply-explain">
                {zh
                  ? "确认后仅保存单项和教法。该单项在计划内时，提供该类讲解的老师最多加 " +
                    styleBonus +
                    " 分。尚未预约任何课程。"
                  : "Applying saves the skill and style. A matching example can add up to " +
                    styleBonus +
                    " fit points if your plan includes " +
                    skill +
                    ". No booking is made."}
              </p>
            </>
          ) : (
            <p className="reply-explain">
              {zh
                ? "尚未保存偏好。喜欢其中一种教法？可在上方选择。"
                : "No preference saved. Choose a reply above if one works better for you."}
            </p>
          )}
          <Practice skill={skill} />
        </div>
      )}
    </>
  );
}

export function Comparison({ rounds, action }: { rounds: Round[]; action: Action }) {
  const { zh, tr } = useLanguage();
  const { context } = action;
  const [selected, setSelected] = useState<Skill>();
  const [offset, setOffset] = useState(0);
  const [seed, setSeed] = useState(0);
  // Keep the walkthrough reproducible. Vary the starting teacher and side
  // in public comparisons and keep them stable as the clock updates.
  useEffect(() => {
    setSeed(Math.floor(Math.random() * 1_000_000));
  }, []);
  const round = rounds.find((r) => r.skill === selected) ?? rounds[0];
  if (!round) return null;
  const { skill, teachers } = round;
  const live = !teachers[0].sample;
  const startOffset = live && !context ? Math.floor(seed / 2) : 0;
  const pair = teachingPair(teachers, skill, startOffset + offset, live && !!(seed % 2));
  if (!pair) return null;
  const ids = pair.map((c) => c.teacher.id);
  // To rotate, start at the next author with a different sample. Choosing a
  // new pair discards any unconfirmed selection from the previous pair.
  let advance = 0;
  for (let i = 1; i < teachers.length; i++) {
    const next = teachers[(startOffset + offset + i) % teachers.length];
    if (!ids.includes(next.id)) {
      advance = i;
      break;
    }
  }
  return (
    <div className="teaching-comparison">
      <div className="reply-intro">
        <div>
          {!context && (
            <h2 id="feedback-title">{zh ? "同一个答案，两种教法" : "One answer. Two teachers."}</h2>
          )}
          <p>
            {zh
              ? "哪种讲解更有帮助？选好后再看老师和价格。"
              : "Which explanation helps you more? Choose before you see names and prices."}
          </p>
        </div>
        {rounds.length > 1 && (
          <div
            className="reply-skills"
            role="group"
            aria-label={zh ? "选择对比单项" : "Skill to compare"}
          >
            {rounds.map((r) => (
              <button
                key={r.skill}
                type="button"
                aria-pressed={skill === r.skill}
                onClick={() => {
                  setOffset(0);
                  setSelected(r.skill);
                }}
              >
                {tr(r.skill)}
              </button>
            ))}
          </div>
        )}
      </div>
      <ReplyRound
        key={skill + ids.join("/")}
        skill={skill}
        pair={pair}
        action={action}
        onMore={advance ? () => setOffset(offset + advance) : undefined}
      />
    </div>
  );
}

export function HomeComparison({ onApply }: { onApply: Apply }) {
  const { teachers, account, loading } = useMarket();
  const ownId = account?.application?.id;
  const rounds = useMemo(() => {
    const live = loading ? [] : teachers.filter((t) => !t.sample && t.id !== ownId);
    return previewSkills.map((skill) => {
      const authors = comparisonAuthors(live, skill);
      return {
        skill,
        teachers: authors.length >= 2 ? authors : comparisonAuthors(sampleDirectory, skill),
      };
    });
  }, [loading, teachers, ownId]);
  return (
    <section className="home-feedback" id="feedback" tabIndex={-1} aria-labelledby="feedback-title">
      <div className="wrap">
        <Comparison rounds={rounds} action={{ apply: onApply }} />
      </div>
    </section>
  );
}

export function PlanComparison({
  context,
  change,
  intro = false,
}: {
  context: PlanContext;
  change: (g: Goals) => void;
  intro?: boolean;
}) {
  const { zh, tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const { report, goals: g } = context;
  const top = report.matches[0];
  const rounds = comparisonRounds(report);
  const active = g.feedbackStyle;
  if ((!active || intro) && !rounds.length && !open) return null;
  const used = report.matches.some((m) => m.styleMatch);
  const apply = (feedbackStyle?: StylePreference) => {
    setOpen(false);
    change({ ...g, feedbackStyle });
  };
  const title = zh ? "对比老师的讲解" : "Compare teacher feedback";
  return (
    <>
      {intro ? (
        <button
          type="button"
          className="button primary"
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <MessageSquareText size={19} />
          {zh ? "体验讲解盲选" : "Try a blind comparison"}
        </button>
      ) : (
        <section className="plan-comparison no-print" aria-label={title}>
          <span className="reply-icon">
            <MessageSquareText size={22} />
          </span>
          <div>
            <h2>
              {active
                ? tr(active.skill) + " · " + styleName(active.style, zh)
                : zh
                  ? "哪位老师讲得更明白？"
                  : "Whose explanation clicks for you?"}
            </h2>
            <p>
              {active
                ? top?.styleMatch
                  ? zh
                    ? "首选老师的讲解符合你的偏好，匹配度增加 " + top.stylePoints + " 分。"
                    : firstName(top.teacher.name) +
                      " uses your preferred style. +" +
                      top.stylePoints +
                      " fit points."
                  : used
                    ? zh
                      ? "有候选老师的讲解符合偏好，首选老师的综合评分仍然更高。"
                      : "Other matches use your preferred style. Your first match leads on overall fit."
                    : zh
                      ? "当前计划没有可加分的讲解示例，保留偏好不会改变排名。"
                      : "No matching example in this plan. Your preference has no effect on ranking."
                : zh
                  ? "先看同一道题的两份讲解，再决定是否调整推荐。"
                  : "Read two replies to the same student. Preview how your choice affects your shortlist."}
            </p>
          </div>
          <div className="reply-tools">
            {rounds.length > 0 && (
              <button type="button" className="button secondary compact" onClick={() => setOpen(true)}>
                {active ? (zh ? "重新对比" : "Compare again") : title}
                <ArrowRight size={16} />
              </button>
            )}
            {active && (
              <button type="button" className="text-link" onClick={() => apply()}>
                {zh ? "清除教法偏好" : "Clear style preference"}
              </button>
            )}
          </div>
        </section>
      )}
      {open && (
        <Dialog title={title} wide onClose={() => setOpen(false)}>
          {rounds.length ? (
            <Comparison
              rounds={rounds}
              action={{ apply, context: { ...context, dismiss: () => setOpen(false) } }}
            />
          ) : (
            <p className="reply-explain">
              {zh
                ? "可对比的老师已变更。请关闭后重试。"
                : "Availability changed. Please close this comparison and try again."}
            </p>
          )}
        </Dialog>
      )}
    </>
  );
}
