"use client";
import { useLanguage } from "./language";

import { useEffect, useRef, useState } from "react";
import { CircleCheck, Lightbulb, NotebookPen } from "lucide-react";
import { skills, type Goals } from "@/lib/model";
import { lessonWarmup } from "@/lib/warmup";
import { dimensions } from "@/lib/learning";
import { checkZh, exerciseZh } from "@/lib/i18n/assessment";
import { answerFeedback } from "@/lib/answer-feedback";
import { practiceFor } from "@/lib/practice";
import { Dialog } from "./shared";

export function Practice({ goals, lesson = false }: { goals: Goals; lesson?: boolean }) {
  const { tr, zh } = useLanguage();

  const warmup = lesson ? lessonWarmup(goals, zh) : null;
  const order = warmup ? [warmup.first.skill] : goals.focus.length ? goals.focus : skills;
  const [index, setIndex] = useState<number | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const feedback = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const skill = order[index ?? 0];
  const question = warmup?.question;
  const item = question
    ? {
        context: question.context,
        question: question.prompt,
        options: question.choices.map((text, i) => ({
          text,
          correct: question.answer === i,
          feedback: answerFeedback(question, i, false),
        })),
        next: warmup!.first.task,
      }
    : practiceFor(skill, goals.exam);
  const exercise = question
    ? {
        question: checkZh[question.id][0],
        feedback: question.choices.map((_, i) => answerFeedback(question, i, true)),
        next: warmup!.first.task,
      }
    : exerciseZh(skill, goals.exam);
  const choice = selected === null ? null : item.options[selected];
  const next = index !== null ? order[index + 1] : undefined;
  function open(at: number | null) {
    setIndex(at);
    setSelected(null);
  }
  useEffect(() => {
    if (index === null) return;
    const target = selected === null ? heading.current : feedback.current;
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "nearest" });
  }, [selected, index]);
  return (
    <>
      <button
        className={lesson ? "button secondary compact warm-up" : "text-link practice-link"}
        onClick={() => open(0)}
      >
        <NotebookPen size={17} />
        {lesson
          ? zh
            ? tr(skill) + "课前练习"
            : skill + " warm-up"
          : zh
            ? "试做一道 30 秒练习"
            : "Try a 30-second exercise"}
      </button>
      {index !== null && (
        <Dialog title={zh ? `${tr(skill)}练习` : skill + " practice"} onClose={() => open(null)}>
          <div className="practice">
            {warmup && (
              <strong className="small-label">{tr(dimensions[warmup.first.topic].label)}</strong>
            )}
            {warmup && !question ? (
              <>
                <h3 ref={heading} tabIndex={-1}>
                  {zh ? "首节课前试一试" : "Try this before your lesson"}
                </h3>
                <p>{warmup.first.task}</p>
                <div className="practice-feedback">
                  <strong>
                    <Lightbulb size={19} />
                    {zh ? "自查要点" : "Check your work"}
                  </strong>
                  <p>{warmup.check}</p>
                </div>
              </>
            ) : (
              <>
                <p lang="en" className="exercise-context">
                  {item.context}
                </p>
                <h3 tabIndex={-1} ref={heading}>
                  {zh ? exercise.question : item.question}
                </h3>
                <div
                  className="practice-options"
                  role="group"
                  aria-label={zh ? "答案选项" : "Possible answers"}
                >
                  {item.options.map((answer, i) => (
                    <button
                      key={answer.text}
                      aria-pressed={selected === i}
                      onClick={() => setSelected(i)}
                      className={choice && answer.correct ? "best-answer" : undefined}
                    >
                      <b aria-hidden="true">{String.fromCharCode(65 + i)}</b>
                      <span lang="en">{answer.text}</span>
                      {choice && answer.correct && (
                        <CircleCheck aria-label={zh ? "最佳答案" : "Best answer"} size={19} />
                      )}
                    </button>
                  ))}
                </div>
                {choice ? (
                  <div ref={feedback} tabIndex={-1} className="practice-feedback">
                    <strong>
                      <Lightbulb size={19} />
                      {zh
                        ? choice.correct
                          ? "答对了"
                          : "留意这条线索"
                        : choice.correct
                          ? "That’s right"
                          : "A clue to look for"}
                    </strong>
                    <p>{zh ? exercise.feedback[selected!] : choice.feedback}</p>
                    <p>{zh ? exercise.next : item.next}</p>
                  </div>
                ) : (
                  <p className="fine">
                    {zh
                      ? "选择一个答案，立即查看解析。练习不会改变你的学习计划。"
                      : "Pick an answer for instant feedback. Your study plan stays the same."}
                  </p>
                )}
              </>
            )}
          </div>
          <div className="dialog-bottom practice-bottom">
            {choice && next && (
              <button className="text-link" onClick={() => open(index + 1)}>
                {zh ? `试试${tr(next)}` : <>Try {next.toLowerCase()}</>}
              </button>
            )}
            <button className="button compact primary" onClick={() => open(null)}>
              {zh ? "返回计划" : "Back to plan"}
            </button>
          </div>
        </Dialog>
      )}
    </>
  );
}
