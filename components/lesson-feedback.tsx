"use client";
import { LessonOutline } from "./lesson-outline";
import { useLanguage } from "./language";

import { useState } from "react";
import { Check, ChevronDown, NotebookPen } from "lucide-react";
import { canRespond, responseLabels, type Usefulness } from "@/lib/feedback";
import { dimensions, teacherMethods } from "@/lib/learning";
import { observations } from "@/lib/coaching-profile";
import { FirstLessonCheck } from "./independent-practice";
import { lessonCue, styleName } from "@/lib/teaching-samples";
import { recommend } from "@/lib/course";
import { bandLabel, type Goals, type Reservation } from "@/lib/model";
import { Busy, requestJson, useMarket } from "./shared";

// A teacher sees the learning plan and the agreed quote, never the private
// spending limits or any student's individual post-lesson response.
export function LearningBrief({ goals, lessons }: { goals: Goals; lessons: number }) {
  const { localeBand, tr, zh } = useLanguage();

  const plan = recommend(goals, zh);
  const first = plan.curriculum[0].units[0];
  const needs = plan.needs.filter((n) => plan.distribution[n.skill] > 0);
  const signals = observations(goals).filter(
    (s) => plan.distribution[s.skill] > 0 && (!goals.lessonTopic || s.topic === goals.lessonTopic),
  );
  const probe = signals[0];
  return (
    <details className="learning-brief">
      <summary>
        <NotebookPen size={17} />
        {zh ? "查看学情摘要" : "View learning brief"}
        <ChevronDown size={16} />
      </summary>
      <div>
        <h3>{zh ? "首节课建议" : "Suggested first lesson"}</h3>
        <p>
          <b>{zh ? `${tr(dimensions[first.topic].label)}。` : <>{dimensions[first.topic].label}.</>}</b>{" "}
          {first.task}
        </p>
        {goals.feedbackStyle && plan.distribution[goals.feedbackStyle.skill] > 0 && (
          <div className="brief-style">
            <b>
              {zh ? "学生偏好的教法" : "Preferred teaching style"} · {tr(goals.feedbackStyle.skill)} ·{" "}
              {styleName(goals.feedbackStyle.style, zh)}
            </b>
            <p>{lessonCue(goals.feedbackStyle.style, zh)}</p>
          </div>
        )}
        <LessonOutline goals={goals} collapsible />
        <div className="brief-allocation">
          {needs.map((n) => (
            <div key={n.skill}>
              <b>{tr(n.skill)}</b>
              <span>
                {zh
                  ? n.current !== null
                    ? localeBand(n.current) +
                      (n.route !== null && !goals.lessonFocus
                        ? " → " + localeBand(n.route)
                        : "（学生自报）")
                    : "先评估当前分数"
                  : n.current !== null
                    ? bandLabel(n.current) +
                      (n.route !== null && !goals.lessonFocus ? " → " + bandLabel(n.route) : " reported")
                    : "Check starting band"}
              </span>
              {n.minimum > 0 && (
                <span>
                  {zh ? `最低要求 ${localeBand(n.minimum)}` : <>Minimum {bandLabel(n.minimum)}</>}
                </span>
              )}
              {lessons === plan.lessons && (
                <strong>
                  {zh ? (
                    `${plan.distribution[n.skill]} 节课`
                  ) : (
                    <>
                      {plan.distribution[n.skill]}{" "}
                      {plan.distribution[n.skill] === 1 ? "lesson" : "lessons"}
                    </>
                  )}
                </strong>
              )}
            </div>
          ))}
        </div>
        {goals.spoken && (
          <p>
            <b>{zh ? "学生要求老师会说" : "Requested language"}</b> · {tr(goals.spoken)}
          </p>
        )}
        {!!goals.methods?.length && (
          <p>
            <b>{zh ? "反馈偏好" : "Preferred feedback"}</b>{" "}
            {zh ? (
              `· ${goals.methods.map((m) => tr(teacherMethods[m]) + (goals.methodPriority === m ? "（优先）" : "")).join(" · ")}`
            ) : (
              <>
                ·{" "}
                {goals.methods
                  .map((m) => teacherMethods[m] + (goals.methodPriority === m ? " (priority)" : ""))
                  .join(" · ")}
              </>
            )}
          </p>
        )}
        {probe && (
          <div className="brief-style brief-practice">
            <b>
              {zh ? "小测后建议核实" : "Check together"} · {tr(dimensions[probe.topic].label)}
            </b>
            <p>
              {probe.recovered && probe.parallel
                ? zh
                  ? "学生第一题答错，看完讲解后答对了第二题。请换题确认能否独立完成。"
                  : "The student got the follow-up right after feedback. Check a fresh example without hints."
                : zh
                  ? `小测共 ${probe.correct + probe.misses} 题涉及此技巧，答对 ${probe.correct} 题。请通过实际作答核实。`
                  : `The student answered ${probe.correct} of ${probe.correct + probe.misses} items on this technique correctly. Verify it in a live task.`}
            </p>
            <FirstLessonCheck item={probe.item} exam={goals.exam} />
            {signals.slice(1).some((s) => s.misses > s.correct) && (
              <p>
                {zh ? "也请核实" : "Also check"} ·{" "}
                {signals
                  .slice(1)
                  .filter((s) => s.misses > s.correct)
                  .map((s) => tr(dimensions[s.topic].label))
                  .join(" · ")}
              </p>
            )}
          </div>
        )}
        <p className="fine">
          {zh
            ? "请在首节课后核实学生自报的分数，并相应调整学习计划。"
            : "Confirm the student’s self-reported scores and revise this plan after the first lesson."}
        </p>
      </div>
    </details>
  );
}

export function LessonFeedback({ r }: { r: Reservation }) {
  const { problemText, tr, zh } = useLanguage();

  const { now, refresh, notify } = useMarket();
  const [editing, setEditing] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [response, setResponse] = useState<Usefulness | undefined>(r.response);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const eligible = canRespond(r, now) && r.feedbackSkill;
  if (!eligible && r.response === undefined) return null;
  const submit = async (remove = false) => {
    setPending(true);
    setError("");
    try {
      await requestJson(
        "/api/feedback",
        remove ? "DELETE" : "POST",
        remove ? { id: r.id } : { id: r.id, usefulness: response, attended: true },
      );
      await refresh();
      setRemoving(false);
      setEditing(false);
      if (remove) setResponse(undefined);
      notify(remove ? "Feedback removed" : "Thank you. Feedback saved.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  };
  return (
    <div className="lesson-feedback">
      {pending ? (
        <Busy label={zh ? "正在更新反馈" : "Updating your feedback"} />
      ) : removing ? (
        <div className="row">
          <button className="text-link danger" onClick={() => submit(true)}>
            {zh ? "确认删除反馈" : "Confirm removal of feedback"}
          </button>
          <button className="subtle" onClick={() => setRemoving(false)}>
            {zh ? "保留反馈" : "Keep feedback"}
          </button>
        </div>
      ) : editing && eligible ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (response !== undefined) void submit();
          }}
        >
          <strong>
            {zh ? (
              `上完这节课，你清楚下一步如何提高${tr(eligible)}了吗？`
            ) : (
              <>Did this lesson make it clear how to improve your {eligible}?</>
            )}
          </strong>
          <div
            role="group"
            aria-label={zh ? "下一步练什么是否清楚？" : "Was the next step clear?"}
            className="coach-chips compact-chips"
          >
            {responseLabels.map((label, i) => (
              <button
                type="button"
                key={label}
                aria-pressed={response === i - 1}
                onClick={() => setResponse((i - 1) as Usefulness)}
              >
                {tr(label)}
              </button>
            ))}
          </div>
          <p className="fine">
            {zh
              ? "收到至少 5 位学生的反馈后，汇总结果才可能影响匹配。老师看不到你的个人答案。"
              : "Only a group summary can influence matching, once five students have responded. The teacher cannot see your answer."}
          </p>
          <label>
            <input type="checkbox" required />{" "}
            {zh
              ? "我已参加本节课，并同意将反馈用于匹配。"
              : "I attended this lesson and agree to include my answer in matching."}
          </label>
          <div className="row">
            <button type="submit" className="button primary compact" disabled={response === undefined}>
              {zh ? "保存反馈" : "Save feedback"}
            </button>
            <button
              type="button"
              className="subtle"
              onClick={() => {
                setResponse(r.response);
                setEditing(false);
                setError("");
              }}
            >
              {zh ? "取消" : "Cancel"}
            </button>
          </div>
        </form>
      ) : (
        <div className="row">
          {r.response !== undefined && (
            <b>
              <Check size={16} />
              {zh ? (
                `你的反馈 · ${tr(responseLabels[r.response + 1])}`
              ) : (
                <>Your feedback · {responseLabels[r.response + 1]}</>
              )}
            </b>
          )}
          {!!eligible && (
            <button className="text-link" onClick={() => setEditing(true)}>
              {zh
                ? r.response === undefined
                  ? "提交课后反馈"
                  : "修改反馈"
                : r.response === undefined
                  ? "Give lesson feedback"
                  : "Edit feedback"}
            </button>
          )}
          {r.response !== undefined && (
            <button className="subtle" onClick={() => setRemoving(true)}>
              {zh ? "删除反馈" : "Remove feedback"}
            </button>
          )}
        </div>
      )}
      {error && (
        <p className="error" role="alert">
          {problemText(error)}
        </p>
      )}
    </div>
  );
}
