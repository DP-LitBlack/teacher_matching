"use client";
import { useLanguage } from "./language";

import { useState, useRef, useEffect } from "react";
import { Check, ArrowRight } from "lucide-react";
import { decisionQuestion, type DecisionOption } from "@/lib/decision";
import { teacherMethods } from "@/lib/learning";
import { firstName, type Goals } from "@/lib/model";
import type { RankedTeacher } from "@/lib/match";
import { Dialog, Portrait } from "./shared";

export function Decide({
  options,
  original,
  choose,
  close,
}: {
  options: DecisionOption[];
  original: RankedTeacher;
  choose: (g: Goals) => void;
  close: () => void;
}) {
  const { tr, zh } = useLanguage();

  const [choice, setChoice] = useState<number | null>(null);
  const result = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (choice !== null) result.current?.scrollIntoView({ block: "nearest" });
  }, [choice]);
  const selected = choice !== null ? options[choice] : null;
  const next = selected?.winner;
  const priority = !!options[0].goals.methodPriority;
  const gap = next ? original.courseTotal - next.courseTotal : 0;
  const same = next?.teacher.id === original.teacher.id;
  return (
    <Dialog title={zh ? "帮我选择" : "Help me choose"} onClose={close} wide>
      <div className="analysis-body decision">
        <span className="small-label">{zh ? "一道选答题" : "One optional question"}</span>
        <h3>{zh ? "上课时，哪种帮助对你更有用？" : "What would help you most in a lesson?"}</h3>
        <p>
          {zh ? (
            `排名前两位的老师匹配度接近。${priority ? "我们会保留两种反馈偏好，将你选中的这一项按双倍权重计算。" : "请选择希望加入计划的反馈方式。"}成绩、时间和预算上限均保持不变。`
          ) : (
            <>
              Your two leading teachers are close.{" "}
              {priority
                ? "We’ll keep both feedback preferences and count your choice twice."
                : "Choose the kind of feedback you’d like to add to your plan."}{" "}
              Your scores, schedule and price limits stay the same.
            </>
          )}
        </p>
        <div
          role="group"
          aria-label={zh ? "更看重的反馈方式" : "Feedback priority"}
          className="decision-answers"
        >
          {options.map(({ method }, i) => (
            <button key={method} type="button" aria-pressed={choice === i} onClick={() => setChoice(i)}>
              <span>
                <strong>{tr(teacherMethods[method])}</strong>
                {tr(decisionQuestion[method])}
              </span>
              <i>{choice === i && <Check size={15} strokeWidth={3} />}</i>
            </button>
          ))}
        </div>
        <div role="status" ref={result} className="decision-result">
          {next && selected ? (
            <>
              <div className="decision-pair">
                {[original, next].map((match, i) => (
                  <div key={i}>
                    <small>
                      {zh ? (i === 0 ? "当前推荐" : "采用后") : i === 0 ? "Current" : "If you apply"}
                    </small>
                    <div>
                      <Portrait teacher={match.teacher} />
                      <strong>{match.teacher.name}</strong>
                    </div>
                    <span>
                      {zh ? (
                        `匹配度 ${match.score}/100 · $${match.courseTotal}`
                      ) : (
                        <>
                          {match.score}/100 fit · ${match.courseTotal}
                        </>
                      )}
                    </span>
                  </div>
                ))}
                <ArrowRight size={18} />
              </div>
              <p>
                {zh ? (
                  `${firstName(next.teacher.name)} ${same ? "仍排第一" : "升至第一"}，这位老师提供${tr(teacherMethods[selected.method])}。${gap ? "同样是 " + next.sessionCount + " 节课，" + (gap > 0 ? "可省" : "需多付") + " $" + Math.abs(gap) + "。" : "课程总价不变。"}`
                ) : (
                  <>
                    {firstName(next.teacher.name)} {same ? "stays first" : "moves into first place"}.
                    This profile lists {teacherMethods[selected.method].toLowerCase()}.{" "}
                    {gap
                      ? "The same " +
                        next.sessionCount +
                        " lessons cost $" +
                        Math.abs(gap) +
                        (gap > 0 ? " less." : " more.")
                      : "The course price stays the same."}
                  </>
                )}
              </p>
            </>
          ) : (
            <p>
              {zh
                ? "选择一个答案，预览老师、匹配度和课程总价。"
                : "Choose an answer to preview the teacher, fit points and total price."}
            </p>
          )}
        </div>
      </div>
      <div className="dialog-bottom decision-foot">
        <button className="subtle" onClick={close}>
          {zh ? "保留原推荐" : "Keep my match"}
        </button>
        <button
          className="button primary compact"
          disabled={!selected}
          onClick={() => {
            if (selected) choose(selected.goals);
          }}
        >
          {zh ? "采用此选择" : "Use my answer"}
        </button>
      </div>
    </Dialog>
  );
}
