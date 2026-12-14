"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Lightbulb,
  ListOrdered,
  MessagesSquare,
  NotebookPen,
} from "lucide-react";
import { answerFeedback } from "@/lib/answer-feedback";
import { topicContrast } from "@/lib/advice";
import { coachingCues } from "@/lib/coaching-cues";
import { observations, quickQuestion } from "@/lib/coaching-profile";
import { checkZh } from "@/lib/i18n/assessment";
import { dimensions, type Signal } from "@/lib/learning";
import { findMatches } from "@/lib/match";
import type { Goals } from "@/lib/model";
import { itemById, skillOf } from "@/lib/questions";
import type { QuickRound } from "@/lib/quiz-draft";
import { styleName, teachingStyles, type StylePreference } from "@/lib/teaching-samples";
import { useLanguage } from "./language";
import { AssessmentGuide } from "./assessment-guide";
import { StyleSources } from "./style-sources";
import { useMarket } from "./shared";

// Consult live availability when picking a new question, never while grading
// or rendering it. The most recent check replaces the prior one on acceptance.
export function useQuickQuestion() {
  const { teachers, account, now, busy } = useMarket();
  return (goals: Goals, evidence: Signal[]) => {
    const directory = teachers.filter((t) => t.id !== account?.application?.id);
    const contrast = now
      ? topicContrast(findMatches(directory, { ...goals, evidence }, now, busy).matches)
      : {};
    return { item: quickQuestion(goals, evidence, contrast)!.id };
  };
}

const icons = { model: NotebookPen, guide: MessagesSquare, drill: ListOrdered };

export function QuickPractice({
  goals,
  round,
  setRound,
  back,
  skip,
  apply,
  fastTrack,
}: {
  goals: Goals;
  round: QuickRound;
  setRound: (next: QuickRound) => void;
  back: () => void;
  skip: () => void;
  apply: (evidence: Signal[], feedbackStyle?: StylePreference) => void;
  fastTrack: boolean;
}) {
  const { tr, zh } = useLanguage();
  const nextQuestion = useQuickQuestion();
  const { page, items } = round;
  const coaching = page === 2;
  const response = items[page];
  const question = response && itemById(response.item);
  const evidence = items.flatMap(({ item, correct }) =>
    correct === undefined ? [] : [{ item, correct }],
  );
  const answered = response?.correct !== undefined;
  const first = itemById(items[0].item)!;
  const follow = page === 1 && first.anchor === question?.anchor;
  const topic = observations({ ...goals, evidence })[0]?.topic ?? first.topic;
  const skill = dimensions[topic].area;
  const cue = coachingCues[topic];
  const old = goals.feedbackStyle;
  const selected = round.style ?? (old?.skill === skill ? old.style : undefined);
  // Keep the exact distractor in memory only. A resumed round still has the
  // original item, result, answer key and explanation after a refresh.
  const [picks, setPicks] = useState<Record<string, number>>({});
  const picked = question && picks[question.id];
  const index = zh ? 1 : 0;
  const head = useRef<HTMLHeadingElement>(null);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shell = head.current?.closest(".quiz-shell");
    if (shell) window.scrollTo(0, Math.max(0, shell.getBoundingClientRect().top + window.scrollY - 12));
    head.current?.focus({ preventScroll: true });
  }, [page]);
  useEffect(() => {
    if (answered) {
      feedback.current?.focus({ preventScroll: true });
      feedback.current?.scrollIntoView({ block: "nearest" });
    }
  }, [answered, page]);
  const advance = () => {
    if (coaching) {
      if (selected) apply(evidence, { skill, style: selected });
    } else if (answered) {
      const updated =
        page === 0 && items.length === 1 ? [...items, nextQuestion(goals, evidence)] : items;
      setRound({ ...round, page: page === 0 ? 1 : 2, items: updated });
    }
  };
  return (
    <div className="quiz-card quick-round">
      <div className="question prompt-step" key={page}>
        <div className="quick-meta">
          <span>
            {coaching ? <MessagesSquare size={16} /> : <NotebookPen size={16} />}
            {coaching
              ? zh
                ? "教法偏好"
                : "Coaching style"
              : zh
                ? `第 ${page + 1} / 2 题`
                : `Question ${page + 1} of 2`}
            {" · "}
            {tr(question ? skillOf(question) : skill)}
          </span>
          {!coaching && (
            <button type="button" className="subtle" onClick={skip}>
              {fastTrack ? (zh ? "返回演示" : "Back to demo") : zh ? "跳过练习" : "Skip practice"}
            </button>
          )}
        </div>
        {question && (
          <>
            <h1 tabIndex={-1} ref={head}>
              {zh ? checkZh[question.id][0] : question.prompt}
            </h1>
            <AssessmentGuide item={question} exam={goals.exam} compact />
            <div className="quick-source" lang="en">
              {question.context}
            </div>
            <div
              className="practice-options"
              role="group"
              aria-label={zh ? "请选择一个答案" : "Choose an answer"}
            >
              {question.choices.map((choice, i) => {
                const best = answered && i === question.answer;
                const chosen = picked === i || (picked === undefined && response.correct && best);
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={!!chosen}
                    aria-disabled={answered}
                    className={best ? "best-answer" : chosen ? "quick-miss" : ""}
                    onClick={() => {
                      if (answered) return;
                      setPicks({ ...picks, [question.id]: i });
                      setRound({
                        ...round,
                        items: items.map((s, k) =>
                          k === page ? { ...s, correct: question.answer === i } : s,
                        ),
                      });
                    }}
                  >
                    <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                    <span lang="en">{choice}</span>
                    {best && <CircleCheck size={18} aria-label={zh ? "最佳答案" : "Best answer"} />}
                  </button>
                );
              })}
            </div>
            {answered ? (
              <div
                ref={feedback}
                tabIndex={-1}
                className={"practice-feedback" + (response.correct ? " quick-right" : "")}
              >
                <strong>
                  {response.correct ? <CircleCheck size={18} /> : <Lightbulb size={18} />}
                  {response.correct
                    ? zh
                      ? follow
                        ? "换个例子，你答对了"
                        : "答对了"
                      : follow
                        ? "You got the follow-up"
                        : "That’s right"
                    : zh
                      ? "留意这个区别 · 答案 " + String.fromCharCode(65 + question.answer)
                      : "Spot the difference · Answer " + String.fromCharCode(65 + question.answer)}
                </strong>
                <p>{answerFeedback(question, picked ?? question.answer, zh)}</p>
              </div>
            ) : (
              <div className="quick-note">
                {page === 0
                  ? zh
                    ? "只看解题思路，不估算雅思分数。"
                    : "This checks one technique. It won’t estimate your band."
                  : follow
                    ? zh
                      ? "换个例子，试试刚才的思路。"
                      : "Try the same technique on a fresh example."
                    : zh
                      ? items[0].correct
                        ? "第一题答对了。再看看另一项技巧。"
                        : "再试试这一专项的另一道题。"
                      : items[0].correct
                        ? "You got the first one. Now try a different technique."
                        : "Try another example in this area."}
              </div>
            )}
          </>
        )}
        {coaching && (
          <>
            <h1 tabIndex={-1} ref={head}>
              {zh ? "哪种讲解最能帮到你？" : "Which reply would help you most?"}
            </h1>
            <div className="quick-scene">
              <span>
                {zh ? "Bandwise 编写的示例" : "Examples by Bandwise"} · {tr(dimensions[topic].label)}
              </span>
              <strong>{cue.scene[index]}</strong>
            </div>
            <div
              className="coach-picks"
              role="group"
              aria-label={zh ? "选择讲解方式" : "Choose a coaching style"}
            >
              {teachingStyles.map((style) => {
                const Icon = icons[style];
                return (
                  <button
                    type="button"
                    key={style}
                    aria-pressed={selected === style}
                    onClick={() => setRound({ ...round, style })}
                  >
                    <span className="cue-icon">
                      <Icon size={20} />
                    </span>
                    <span>
                      <strong>{styleName(style, zh)}</strong>
                      <span>{cue[style][index]}</span>
                    </span>
                    <span className="choice-check" aria-hidden="true">
                      {selected === style && <Check size={14} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="quick-note">
              {old && old.skill !== skill
                ? zh
                  ? `选择新教法会替换之前的${tr(old.skill)}偏好（${styleName(old.style, true)}）。`
                  : `A new choice replaces your ${old.skill} preference (${styleName(old.style, false)}).`
                : zh
                  ? `老师的${tr(skill)}讲解示例符合你的偏好时，匹配度会提高。`
                  : `We’ll look for this approach in teachers’ ${skill} samples.`}
            </div>
            <button
              type="button"
              className="text-link quick-neutral"
              onClick={() => apply(evidence, old)}
            >
              {old
                ? zh
                  ? "保留原有教法偏好"
                  : "Keep my earlier preference"
                : zh
                  ? "暂无偏好，只使用答题结果"
                  : "Use my answers without a style preference"}
            </button>
            <StyleSources />
          </>
        )}
      </div>
      <div className="quiz-actions">
        <div className="quiz-nav">
          <button
            type="button"
            className="subtle"
            onClick={() => {
              if (page === 0) back();
              else setRound({ ...round, page: page === 1 ? 0 : 1 });
            }}
          >
            {zh ? "上一步" : "Back"}
          </button>
          <button
            type="button"
            onClick={advance}
            className="button primary"
            disabled={coaching ? !selected : !answered}
          >
            {coaching
              ? fastTrack
                ? zh
                  ? "查看匹配结果"
                  : "See my matches"
                : zh
                  ? "采用此教法"
                  : "Use this style"
              : page === 0
                ? zh
                  ? "下一题"
                  : "Next question"
                : zh
                  ? "选择讲解方式"
                  : "Compare styles"}
            <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </div>
  );
}
