"use client";
import { useLanguage } from "./language";
import { AssessmentGuide } from "./assessment-guide";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, CircleCheck, Lightbulb, RotateCcw, Sparkles, Target } from "lucide-react";
import { checkZh } from "@/lib/i18n/assessment";
import { answerFeedback } from "@/lib/answer-feedback";
import { practiceZh } from "@/lib/i18n/training";
import { topicContrast } from "@/lib/advice";
import { dimensions, type Signal } from "@/lib/learning";
import { findMatches, type RankedTeacher } from "@/lib/match";
import { type Goals } from "@/lib/model";
import { nextItem } from "@/lib/needs";
import { observations } from "@/lib/coaching-profile";
import { checkSize, skillOf } from "@/lib/questions";
import { Dialog, Portrait, useMarket } from "./shared";

export function SkillCheck({
  goals,
  onComplete,
  onClose,
  planning = false,
}: {
  goals: Goals;
  onComplete: (evidence: Signal[]) => void;
  onClose: () => void;
  planning?: boolean;
}) {
  const { tr, zh } = useLanguage();

  const { teachers, account, busy, now } = useMarket();
  const [picked, setPicked] = useState<number | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const eligible = useMemo(
    () => teachers.filter((t) => t.id !== account?.application?.id),
    [teachers, account],
  );
  // A shortlist can change while the learner reads a question. Choose the
  // next item only on entry, advance or retry, and keep its answer key with it.
  const round = (answers: Signal[], previous = goals.evidence) => {
    if (answers.length >= checkSize) return { answers, previous, next: null };
    const query = { ...goals, evidence: answers };
    const { matches } = findMatches(eligible, query, now, busy);
    return { answers, previous, next: nextItem(query, topicContrast(matches), undefined, previous) };
  };
  const [{ answers, previous, next }, setRound] = useState(() => round([]));
  const results = useMemo(() => ({ ...goals, evidence: answers }), [answers, goals]);
  // Both sides of the final comparison use the same current availability.
  const { before, after } = useMemo(
    () =>
      next
        ? { before: null, after: null }
        : {
            before: findMatches(eligible, goals, now, busy),
            after: findMatches(eligible, results, now, busy),
          },
    [next, eligible, goals, results, now, busy],
  );
  const q = next?.q;
  const visited = observations(results);
  const progress = answers.length;
  useEffect(() => {
    if (picked === null) {
      head.current?.closest("dialog")?.scrollTo({ top: 0 });
      head.current?.focus({ preventScroll: true });
    } else {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "nearest" });
    }
  }, [progress, picked]);
  const advance = (choice: number | null) => {
    if (!q) return;
    setRound(
      round(
        [...answers, { item: q.id, correct: choice === null ? null : q.answer === choice }],
        previous,
      ),
    );
    setPicked(null);
  };
  const comparison = (m?: RankedTeacher) =>
    m ? (
      <div className="check-leader">
        <Portrait teacher={m.teacher} />
        <div>
          <b>{m.teacher.name}</b>
          <p>{zh ? `匹配度 ${m.score} / 100` : <>{m.score} / 100 fit</>}</p>
        </div>
      </div>
    ) : (
      <p>{zh ? "暂无合适的老师" : "No available match"}</p>
    );
  return (
    <Dialog title={zh ? "快速能力小测" : "Quick skill check"} onClose={onClose}>
      <div className="diagnostic">
        {q && next ? (
          <div key={q.id} className="prompt-step">
            <div className="check-heading">
              <span>
                {zh ? (
                  `${tr(skillOf(q))} · ${next.follow ? "巩固题" : "练习题"}`
                ) : (
                  <>
                    {skillOf(q)} · {next.follow ? "Follow-up" : "Practice"}
                  </>
                )}
              </span>
              <span>
                {zh ? (
                  `第 ${progress + 1} / ${checkSize} 题`
                ) : (
                  <>
                    {progress + 1} of {checkSize}
                  </>
                )}
              </span>
            </div>
            <div className="check-progress" aria-hidden="true">
              {Array.from({ length: checkSize }, (_, i) => (
                <span key={i} className={i <= progress ? "filled" : ""} />
              ))}
            </div>
            <h3 ref={head} tabIndex={-1}>
              {zh ? checkZh[q.id][0] : q.prompt}
            </h3>
            <AssessmentGuide item={q} exam={goals.exam} compact />
            <p lang="en" className="exercise-context">
              {q.context}
            </p>
            <div
              className="practice-options"
              role="group"
              aria-label={zh ? "请选择一个答案" : "Choose an answer"}
            >
              {q.choices.map((text, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={picked === i}
                  aria-disabled={picked !== null}
                  className={picked !== null && q.answer === i ? "best-answer" : ""}
                  onClick={() => {
                    if (picked === null) setPicked(i);
                  }}
                >
                  <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                  <span lang="en">{text}</span>
                  {picked !== null && q.answer === i && (
                    <CircleCheck aria-label={zh ? "最佳答案" : "Best answer"} size={18} />
                  )}
                </button>
              ))}
            </div>
            {picked !== null ? (
              <div ref={feedback} tabIndex={-1} className="practice-feedback">
                <strong>
                  <Lightbulb size={19} />
                  {zh
                    ? q.answer === picked
                      ? "答对了"
                      : "留意这条线索"
                    : q.answer === picked
                      ? "That’s right"
                      : "Look for this clue"}
                </strong>
                <p>{answerFeedback(q, picked, zh)}</p>
              </div>
            ) : (
              <p className="fine">
                {zh
                  ? next.follow
                    ? "再做一道同类型的题，看看你是否掌握了这个技巧。"
                    : "这道题考查解题技巧。雅思分数需要通过完整测评来判断。"
                  : next.follow
                    ? "A second example checks the same technique."
                    : "This checks a strategy. Only a full assessment can measure your band."}
              </p>
            )}
          </div>
        ) : (
          after && (
            <div className="check-result">
              <div className="small-label">
                <Sparkles size={16} /> {zh ? "小测分析" : "Your practice signals"}
              </div>
              <h3 ref={head} tabIndex={-1}>
                {zh
                  ? visited.some((c) => c.evidence > 0)
                    ? "下一步练什么"
                    : visited.length
                      ? "你的答题表现"
                      : "还没有可分析的答案"
                  : visited.some((c) => c.evidence > 0)
                    ? "What to work on next"
                    : visited.length
                      ? "What your answers show"
                      : "No responses to use"}
              </h3>
              <p>
                {zh
                  ? !visited.length
                    ? "跳过的题不会影响匹配。准备好后可以重试。"
                    : "我们会根据答题表现调整辅导重点。你填写的分数和总课时保持不变。"
                  : !visited.length
                    ? "Skipped questions have no effect. Try again when you’re ready."
                    : "We use patterns in your answers to choose coaching priorities. Your reported scores and lesson count stay the same."}
              </p>
              <div className="observations">
                {visited.map((c) => (
                  <div key={c.topic}>
                    {c.evidence > 0 ? <Target size={18} /> : <Check size={18} />}
                    <span>
                      <b>{tr(dimensions[c.topic].label)}</b>
                      <small>
                        {zh ? (
                          `${c.misses + c.correct} 题中答对 ${c.correct} 题${c.recovered && c.parallel ? " · 讲解后答对，建议独立验证" : c.evidence > 0 ? (c.misses > 1 ? " · 多次答错" : " · 建议巩固") : c.evidence === 0 ? " · 答题表现有差异" : ""}`
                        ) : (
                          <>
                            {c.correct} of {c.misses + c.correct} correct
                            {c.recovered && c.parallel
                              ? " · Correct after feedback. Try it unaided next."
                              : c.evidence > 0
                                ? c.misses > 1
                                  ? " · Repeated difficulty"
                                  : " · Worth checking"
                                : c.evidence === 0
                                  ? " · Mixed evidence"
                                  : ""}
                          </>
                        )}
                      </small>
                      {c.evidence > 0 && (
                        <p>{zh ? practiceZh[c.topic].tasks[0] : dimensions[c.topic].task}</p>
                      )}
                    </span>
                  </div>
                ))}
              </div>
              {!planning && visited.length > 0 && (
                <>
                  <div className="check-compare">
                    <div>
                      <span>{zh ? "小测前" : "Before"}</span>
                      {comparison(before.matches[0])}
                    </div>
                    <div>
                      <span>{zh ? "结合小测结果后" : "With this check"}</span>
                      {comparison(after.matches[0])}
                    </div>
                  </div>
                  <p className="fine">
                    {zh ? (
                      (after.plan.needs
                        .filter(
                          (n) => after.plan.distribution[n.skill] !== before.plan.distribution[n.skill],
                        )
                        .map(
                          (n) =>
                            tr(n.skill) +
                            "从 " +
                            before.plan.distribution[n.skill] +
                            " 节调整为 " +
                            after.plan.distribution[n.skill] +
                            " 节。",
                        )
                        .join("") || "各单项的课时分配不变。") + "预约前请先查看更新后的计划。"
                    ) : (
                      <>
                        {after.plan.needs
                          .filter(
                            (n) =>
                              after.plan.distribution[n.skill] !== before.plan.distribution[n.skill],
                          )
                          .map(
                            (n) =>
                              n.skill +
                              " changes from " +
                              before.plan.distribution[n.skill] +
                              " to " +
                              after.plan.distribution[n.skill] +
                              " lessons.",
                          )
                          .join(" ") || "Your lesson split stays the same."}{" "}
                        Review the updated plan before requesting a lesson.
                      </>
                    )}
                  </p>
                </>
              )}
              {planning && visited.length > 0 && (
                <p className="fine">
                  {zh
                    ? "完成问卷后，我们会结合你的答题表现、老师的专长和空闲时间为你匹配。"
                    : "Finish the quiz to match these results with a teacher’s specialties and availability."}
                </p>
              )}
            </div>
          )
        )}
      </div>
      <div className="dialog-bottom check-footer">
        {q ? (
          <>
            {picked === null ? (
              <button className="subtle" type="button" onClick={() => advance(null)}>
                {zh ? "跳过此题" : "Skip question"}
              </button>
            ) : (
              <span className="fine">{tr(dimensions[q.topic].label)}</span>
            )}
            <button
              type="button"
              className="button primary compact"
              disabled={picked === null}
              onClick={() => advance(picked)}
            >
              {zh
                ? progress === checkSize - 1
                  ? "查看结果"
                  : "下一题"
                : progress === checkSize - 1
                  ? "Review results"
                  : "Next question"}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="subtle" onClick={() => setRound(round([], answers))}>
              <RotateCcw size={16} />
              {zh ? "重新测试" : "Retry"}
            </button>
            <button
              type="button"
              className="button primary compact"
              onClick={() => (visited.length ? onComplete(answers) : onClose())}
            >
              {zh
                ? !visited.length
                  ? "保留原有答案"
                  : planning
                    ? "采用小测结果"
                    : "更新匹配结果"
                : !visited.length
                  ? "Keep my answers"
                  : planning
                    ? "Use these results"
                    : "Update my match"}
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}
