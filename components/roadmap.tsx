"use client";
import { useLanguage } from "./language";

import { useState } from "react";
import { CalendarDays, ChevronDown, NotebookPen, Target, ArrowRight } from "lucide-react";
import type { MatchReport } from "@/lib/match";
import { practiceZh } from "@/lib/i18n/training";
import { type Goals } from "@/lib/model";
import { dimensions, topicsFor } from "@/lib/learning";
import { Practice } from "./practice";
import type { PracticeProgress } from "@/lib/progress";
import { useMarket } from "./shared";

export function jumpToTask(number: number) {
  const task = document.getElementById("practice-" + number);
  const week = task?.closest("details");
  if (!task || !week) return;
  week.open = true;
  task.focus({ preventScroll: true });
  task.scrollIntoView({ block: "center" });
}

export function Roadmap({
  goals,
  report,
  progress,
  activeLesson,
  editScores,
}: {
  goals: Goals;
  report: MatchReport;
  progress: PracticeProgress;
  activeLesson: boolean;
  editScores: () => void;
}) {
  const { localeSlot, tr, zh } = useLanguage();

  const { demo, completed, savePractice } = useMarket();
  const [initialWeek] = useState(progress.nextWeek);
  const [reset, askReset] = useState(false);
  const { items, count, next } = progress;
  const toggle = (id: string, done: boolean) => {
    askReset(false);
    savePractice(done ? [...completed, id] : completed.filter((value) => value !== id));
  };
  const { plan, matches } = report;
  const top = matches[0];
  const unassigned = plan.needs.filter(
    (n) => !plan.distribution[n.skill] && (n.shortfall || n.gain || n.topics.length),
  );
  const order = plan.needs.filter((n) => plan.distribution[n.skill]).map((n) => n.skill);
  return (
    <section className="panel roadmap" id="weekly-plan">
      <div className="roadmap-title">
        <div>
          <div className="small-label">
            <CalendarDays size={17} /> {zh ? "每周安排" : "Week by week"}
          </div>
          <h2>{zh ? `你的 ${plan.weeks} 周学习计划` : <>Your {plan.weeks}-week study plan</>}</h2>
        </div>
        <div className="no-print">
          <Practice goals={{ ...goals, focus: order }} />
        </div>
      </div>
      <p>{plan.rationale}</p>
      {activeLesson ? (
        <p className="fine no-print">
          {zh
            ? "下方为自主练习建议，实际预约时间请看上方的课程详情。"
            : "Use these activities for practice. Your lesson time is in the booking above."}
        </p>
      ) : (
        top?.canCourse && (
          <p className="fine">
            {zh ? (
              `前两周列出了 ${top.teacher.name} 可授课的时间。线上只预约第一节课，其余时间请与老师直接确认。`
            ) : (
              <>
                The first two weeks show possible times with {top.teacher.name}. Only the first lesson is
                requested online. Confirm the remaining dates directly.
              </>
            )}
          </p>
        )
      )}
      <div className="practice-tracker no-print">
        <div className="practice-status">
          <strong role="status">
            {zh
              ? count === items.length
                ? "练习已全部完成"
                : "已完成 " + count + " / " + items.length + " 项练习"
              : count === items.length
                ? "Practice complete"
                : count + " of " + items.length + " activities practiced"}
          </strong>
          {next ? (
            <button className="text-link" onClick={() => jumpToTask(next.number)}>
              {zh ? `前往第 ${next.number} 节` : <>Go to lesson {next.number}</>}
              <ArrowRight size={15} />
            </button>
          ) : (
            <button className="text-link" onClick={editScores}>
              {zh ? "查看成绩" : "Review your scores"}
              <ArrowRight size={15} />
            </button>
          )}
        </div>
        <progress
          value={count}
          max={items.length}
          aria-label={zh ? "已完成练习" : "Practice completed"}
        />
        <div className="practice-status">
          <p className="fine">
            {zh
              ? demo
                ? "退出演示后，练习记录将重置。"
                : "仅在本设备保存。勾选只记录练习进度。"
              : demo
                ? "Practice marks reset when you exit the demo."
                : "Private to this device. Marks track practice only."}
          </p>
          {!!count &&
            (reset ? (
              <div className="practice-confirm">
                <span>{zh ? "清除此计划的练习记录？" : "Clear practice for this plan?"}</span>
                <button
                  className="text-link danger"
                  onClick={() => {
                    const ids = new Set(items.map((v) => v.id));
                    savePractice(completed.filter((id) => !ids.has(id)));
                    askReset(false);
                  }}
                >
                  {zh ? "清除记录" : "Clear practice"}
                </button>
                <button className="text-link" onClick={() => askReset(false)}>
                  {zh ? "保留记录" : "Keep marks"}
                </button>
              </div>
            ) : (
              <button className="text-link" onClick={() => askReset(true)}>
                {zh ? "重置练习" : "Reset practice"}
              </button>
            ))}
        </div>
      </div>
      <div className="week-list">
        {plan.curriculum.map((week, i) => {
          const times =
            !activeLesson && top?.canCourse
              ? i === 0
                ? top.routine.firstWeek
                : i === 1
                  ? top.routine.secondWeek
                  : []
              : [];
          const practiced = week.units.filter((unit) => items[unit.number - 1].done).length;
          return (
            <details key={i} className="week" open={week.number === initialWeek}>
              <summary>
                <span>{zh ? `第 ${week.number} 周` : <>Week {week.number}</>}</span>
                <strong>{tr(week.title)}</strong>
                {!!practiced && (
                  <small
                    className="week-done"
                    aria-label={
                      zh
                        ? `已练习 ${practiced} / ${week.units.length} 项`
                        : practiced + " of " + week.units.length + " practiced"
                    }
                  >
                    {zh
                      ? practiced === week.units.length
                        ? "完成"
                        : practiced + "/" + week.units.length
                      : practiced === week.units.length
                        ? "Done"
                        : practiced + "/" + week.units.length}
                  </small>
                )}
                <ChevronDown size={19} />
              </summary>
              <div className="week-content">
                <div className="week-units">
                  {week.units.map((u, j) => {
                    const mark = items[u.number - 1];
                    return (
                      <div
                        key={u.number}
                        tabIndex={-1}
                        id={"practice-" + u.number}
                        className={"unit" + (mark.done ? " practiced" : "")}
                      >
                        <span className="unit-label">
                          <NotebookPen size={15} />
                          {zh ? (
                            `第 ${u.number} 节 · ${tr(u.skill)}`
                          ) : (
                            <>
                              Lesson {u.number} · {u.skill}
                            </>
                          )}
                        </span>
                        <h4>{tr(dimensions[u.topic].label)}</h4>
                        {times[j] !== undefined && (
                          <span className="possible-time">{localeSlot(times[j], goals.zone)}</span>
                        )}
                        <p>
                          <strong>{zh ? `${tr(u.title)}。` : <>{u.title}.</>}</strong> {u.task}
                        </p>
                        <label className="mark-task no-print">
                          <input
                            type="checkbox"
                            checked={mark.done}
                            onChange={(e) => toggle(mark.id, e.target.checked)}
                          />
                          {zh
                            ? mark.done
                              ? "已练习"
                              : "标记已完成"
                            : mark.done
                              ? "Practiced"
                              : "Mark practice done"}
                          <span className="visually-hidden">
                            {" "}
                            {zh ? `第 ${u.number} 节课` : <>for lesson {u.number}</>}
                          </span>
                        </label>
                      </div>
                    );
                  })}
                </div>
                <div className="weekly-check">
                  <Target size={17} />
                  <p>
                    <b>{zh ? "阶段自查" : "Checkpoint"}</b> {week.check}
                  </p>
                </div>
              </div>
            </details>
          );
        })}
      </div>
      {unassigned.length > 0 && (
        <div className="independent">
          <h3>{zh ? "课外自学" : "Independent practice"}</h3>
          <p>
            {zh
              ? "这些单项需要你在课外练习。考前请与老师核对进度。"
              : "These skills need attention outside the scheduled lessons. Check progress with a teacher before the test."}
          </p>
          {unassigned.map((n) => (
            <p key={n.skill}>
              <strong>{zh ? `${tr(n.skill)}。` : <>{n.skill}.</>}</strong>
              {zh ? (
                practiceZh[n.topics[0]?.topic ?? topicsFor(n.skill, goals.exam)[0]].tasks[0]
              ) : (
                <> {dimensions[n.topics[0]?.topic ?? topicsFor(n.skill, goals.exam)[0]].task}</>
              )}
            </p>
          ))}
        </div>
      )}
      <button className="text-link update-checkpoint no-print" onClick={editScores}>
        {zh ? "练习后更新成绩" : "Update scores after practice"} <ArrowRight size={16} />
      </button>
      <p className="fine">
        {zh
          ? "这是初步安排，每个人的进度都不同。建议在每次阶段自查后，与老师重新评估成绩和学习节奏。"
          : "This is a starting plan. Progress varies. Revisit your scores and pace with your teacher after each checkpoint."}
      </p>
    </section>
  );
}
