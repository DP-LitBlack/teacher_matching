"use client";
import { demoTeacherId } from "@/lib/teacher-onboarding";
import { useLanguage } from "./language";

import { useMemo } from "react";
import {
  ArrowRight,
  CalendarDays,
  GraduationCap,
  ChartColumn,
  Check,
  ChevronRight,
  Lightbulb,
  MessagesSquare,
  ScanLine,
  Wallet,
} from "lucide-react";
import { experiment, scenarios, type LabChoice } from "@/lib/experiment";
import type { MatchReport } from "@/lib/match";
import { firstName, type Goals, type Teacher } from "@/lib/model";
import { Portrait, useMarket } from "./shared";

function ExperimentResult({ report: r, original }: { report: MatchReport; original?: boolean }) {
  const { tr, zh } = useLanguage();

  const m = r.matches[0];
  const { plan: p } = r;
  return (
    <section className={"lab-result" + (original ? "" : " changed")}>
      <div className="lab-kicker">
        <span>
          {zh ? (original ? "原匹配结果" : "新匹配结果") : original ? "Original match" : "New result"}
        </span>
        <small>
          {zh ? (
            `${r.matches.filter((t) => t.canCourse).length} 位老师可带完整课程`
          ) : (
            <>
              {r.matches.filter((t) => t.canCourse).length} course{" "}
              {r.matches.filter((t) => t.canCourse).length === 1 ? "match" : "matches"}
            </>
          )}
        </small>
      </div>
      {m ? (
        <>
          <div className="lab-person">
            <Portrait teacher={m.teacher} />
            <div>
              <h3>{m.teacher.name}</h3>
              <p>
                {zh
                  ? m.teacher.skills[0] === p.needs[0].skill
                    ? tr(p.needs[0].skill) + "专项老师"
                    : m.canCourse
                      ? "可辅导全部 " + p.needs.filter((n) => p.distribution[n.skill]).length + " 个单项"
                      : "仅可约单节课"
                  : m.teacher.skills[0] === p.needs[0].skill
                    ? p.needs[0].skill + " specialist"
                    : m.canCourse
                      ? "Covers all " + p.needs.filter((n) => p.distribution[n.skill]).length + " skills"
                      : "Single lesson"}
              </p>
            </div>
            <strong>
              {m.score}
              <small>{zh ? "/100 匹配度" : "/100 fit"}</small>
            </strong>
          </div>
          {m.canCourse ? (
            <div className="lab-split">
              {(["Writing", "Speaking", "Reading", "Listening"] as const)
                .filter((s) => p.distribution[s])
                .map((s) => (
                  <div key={s} className={s.toLowerCase()}>
                    <span>{tr(s)}</span>
                    <span className="factor-track">
                      <i style={{ width: (100 * p.distribution[s]) / p.lessons + "%" }} />
                    </span>
                    <b>
                      {p.distribution[s]}{" "}
                      <span>{zh ? "节" : p.distribution[s] === 1 ? "lesson" : "lessons"}</span>
                    </b>
                  </div>
                ))}
            </div>
          ) : (
            <p className="lab-single">
              {zh
                ? "仅可预约单节课。老师的时间无法满足整期课程的要求。"
                : "Single lesson only. This schedule can’t sustain the course."}
            </p>
          )}
          <div className="lab-price">
            <span>
              {zh
                ? m.canCourse
                  ? p.weeks + " 周 · " + p.lessons + " 节课"
                  : "1 节课 · 50 分钟"
                : m.canCourse
                  ? p.weeks + " weeks · " + p.lessons + " lessons"
                  : "1 lesson · 50 min"}
            </span>
            <b>${m.canCourse ? m.courseTotal : m.teacher.rate}</b>
          </div>
        </>
      ) : (
        <div className="lab-empty">
          <Wallet size={28} />
          <h3>{zh ? "预算内暂无合适课程" : "No course fits this limit"}</h3>
          <p>{r.reason}</p>
        </div>
      )}
    </section>
  );
}
const icons = [ChartColumn, ScanLine, Wallet, MessagesSquare, CalendarDays, GraduationCap];
export function Lab({
  open,
  zone,
  selection,
  change,
}: {
  zone: string;
  open: (goals: Goals, teachers: Teacher[]) => void;
  selection: LabChoice;
  change: (v: LabChoice) => void;
}) {
  const { tr, zh } = useLanguage();

  const { now, teachers: tourTeachers } = useMarket();
  const { index, option } = selection;
  const current = scenarios[index];
  const choose = (choice: LabChoice) => {
    change(choice);
    requestAnimationFrame(() => {
      const weeks = document.querySelector(".lab-week-check");
      const board = document.querySelector(weeks ? ".lab-panel" : ".lab-board");
      const outcome = weeks ?? document.querySelector(".lab-price");
      if (
        board &&
        outcome &&
        outcome.getBoundingClientRect().bottom > window.innerHeight &&
        board.getBoundingClientRect().top > 10
      ) {
        board.scrollIntoView({ block: "start" });
      }
    });
  };
  const { after, original, result, intro, title, lesson, emphasis, teachers, weeklyDays } = useMemo(
    () => experiment(zone, now, index, option, zh),
    [zone, now, index, option, zh],
  );
  const old = original.matches[0],
    candidate = result.matches[0];
  const saving = candidate?.canCourse ? old.courseTotal - candidate.courseTotal : 0;
  const changeLabel = !candidate
    ? "No course within budget"
    : !candidate.canCourse
      ? "Single lesson only"
      : candidate.teacher.id !== old.teacher.id
        ? "New teacher" + (saving ? " · $" + Math.abs(saving) + (saving > 0 ? " less" : " more") : "")
        : "Same teacher" +
          (candidate.score !== old.score
            ? " · " +
              (candidate.score > old.score ? "+" : "") +
              (candidate.score - old.score) +
              " fit points"
            : "");
  return (
    <>
      <div className="lab-bg">
        <section className="wrap match-lab" aria-labelledby="lab-head">
          <div className="lab-header">
            <div>
              <h1 id="lab-head">
                {zh ? "哪些因素会改变" : "What changes a"}
                {zh ? "" : " "}
                <span>{zh ? "匹配结果？" : "match?"}</span>
              </h1>
              <p>
                {zh
                  ? "试着改变 Maya 雅思 7.0 分计划中的一个条件。"
                  : "Try one change to Maya’s band 7.0 plan."}
              </p>
            </div>
            <span className="tour-example">
              {zh ? "师生均为虚构人物" : "Fictional student and teachers"}
            </span>
          </div>
          <div className="lab-board">
            <div className="lab-cases" role="group" aria-label={zh ? "匹配实验" : "Experiments"}>
              {scenarios.map((s, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={i}
                    aria-pressed={index === i}
                    onClick={() => choose({ index: i, option: scenarios[i].default })}
                  >
                    <Icon size={21} />
                    <span>
                      <b>{tr(s.title)}</b>
                      <small>{tr(s.short)}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
              <p>
                {zh
                  ? "所有情景都采用与学生端相同的匹配规则。实验不会保存答案或预约。"
                  : "All scenarios use the same matching rules as the student plan. No responses or bookings are saved."}
              </p>
            </div>
            <section className="panel lab-panel">
              <div className="lab-controls">
                <h2>{tr(current.choice)}</h2>
                <div
                  className={"lab-options" + (index === 0 ? " all-skills" : "")}
                  role="group"
                  aria-label={tr(current.choice)}
                >
                  {current.options.map((c, i) => (
                    <button
                      key={c}
                      aria-pressed={option === i}
                      onClick={() => choose({ index, option: i })}
                    >
                      {option === i && <Check size={15} />}
                      {tr(c)}
                    </button>
                  ))}
                </div>
              </div>
              <p className="lab-intro">{intro}</p>
              <div className="lab-outcome" aria-live="polite">
                <div className="lab-pair">
                  <ExperimentResult report={original} original />
                  <ArrowRight size={22} aria-hidden="true" />
                  <ExperimentResult report={result} />
                </div>
                {weeklyDays && (
                  <div className="lab-week-check">
                    <p>
                      {zh
                        ? `${firstName(old.teacher.name)} 的可上课天数 · 每周需要 ${after.pace} 天`
                        : `${firstName(old.teacher.name)}’s days · ${after.pace} needed per week`}
                    </p>
                    <ol>
                      {weeklyDays.map((count, i) => (
                        <li className={count < after.pace ? "falls-short" : undefined} key={i}>
                          <span>{zh ? "第 " + (i + 1) + " 周" : "Week " + (i + 1)}</span>
                          <b>
                            {count}/{after.pace}
                          </b>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
                <div className="lab-find">
                  <Lightbulb size={22} />
                  <div>
                    <span className="lab-change">
                      {zh
                        ? !candidate
                          ? "预算内暂无课程"
                          : !candidate.canCourse
                            ? "仅可约单节课"
                            : candidate.teacher.id !== old.teacher.id
                              ? "首选老师变了" +
                                (saving
                                  ? " · " + (saving > 0 ? "节省" : "多花") + " $" + Math.abs(saving)
                                  : "")
                              : "首选老师不变" +
                                (candidate.score !== old.score
                                  ? " · 匹配度 " +
                                    (candidate.score > old.score ? "+" : "") +
                                    (candidate.score - old.score) +
                                    " 分"
                                  : "")
                        : changeLabel}
                    </span>
                    <strong>{title}</strong>
                    <p>
                      <span className="intro-small">{intro} </span>
                      {lesson}
                    </p>
                  </div>
                </div>
              </div>
              <div className="lab-next">
                <span>
                  {tourTeachers.some((t) => t.id === demoTeacherId) ? (
                    zh ? (
                      "实验使用固定示例。打开计划后，还会加入你模拟注册的老师。"
                    ) : (
                      "The lab uses a fixed sample. Opening this plan also includes your demo listing."
                    )
                  ) : zh ? (
                    `${emphasis} · 示例数据`
                  ) : (
                    <>{emphasis} · Sample data</>
                  )}
                </span>
                <button className="button primary compact" onClick={() => open(after, teachers)}>
                  {zh ? "查看这份学习计划" : "Explore this plan"}
                  <ArrowRight size={17} />
                </button>
              </div>
            </section>
          </div>
        </section>
      </div>
    </>
  );
}
