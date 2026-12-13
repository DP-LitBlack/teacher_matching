"use client";
import { useLanguage } from "./language";

import { useMemo, useState } from "react";
import { CalendarClock, Check, Circle, CircleCheck, Clock3, GraduationCap } from "lucide-react";
import { compareCourses, duration, type Option } from "@/lib/alternatives";
import { emphasisNames } from "@/lib/learning";
import type { MatchReport } from "@/lib/match";
import type { Catalog, Goals } from "@/lib/model";
import { Dialog, Portrait } from "./shared";

function terms(o: Option) {
  return o.weeks + " weeks · " + o.lessons + " lessons · " + o.daily + " min daily";
}
export function CourseOptions({
  goals,
  report,
  catalog,
  now,
  choose,
  close,
  refine,
}: {
  goals: Goals;
  report: MatchReport;
  catalog: Catalog;
  now: number;
  choose: (g: Goals) => void;
  close: () => void;
  refine: () => void;
}) {
  const { tr, zh } = useLanguage();

  const { current, offers, patterns, feasible } = useMemo(
    () => compareCourses(goals, report, catalog, now, zh),
    [goals, report, catalog, now, zh],
  );
  // A refreshed shortlist can offer a different course under the same heading.
  const [selected, setSelected] = useState<Option | null>(null);
  const choice =
    selected &&
    offers.find(
      ({ option }) =>
        option.teacher.teacher.id === selected.teacher.teacher.id &&
        option.cost === selected.cost &&
        option.weeks === selected.weeks &&
        option.lessons === selected.lessons &&
        option.daily === selected.daily &&
        option.goals.pace === selected.goals.pace &&
        option.goals.emphasis === selected.goals.emphasis,
    )?.option;
  const teacher = choice?.teacher.teacher;
  const differentMode =
    choice && (goals.emphasis ?? "balanced") !== (choice.goals.emphasis ?? "balanced");
  const costDiff = choice && current ? choice.cost - current.cost : 0;
  return (
    <Dialog title={zh ? "对比课程方案" : "Compare course options"} onClose={close} wide>
      <div className="analysis-body course-options">
        {current && (
          <div className="original-plan">
            <span>
              <b>
                {zh ? (
                  `${current.limited ? "当前冲刺课" : "当前计划"} · ${current.teacher.teacher.name}`
                ) : (
                  <>
                    {current.limited ? "Current sprint" : "Current plan"} ·{" "}
                    {current.teacher.teacher.name}
                  </>
                )}
              </b>
              <small>
                {zh
                  ? `${current.weeks} 周 · ${current.lessons} 节课 · 每天自学 ${current.daily} 分钟`
                  : terms(current)}
              </small>
            </span>
            <strong>${current.cost}</strong>
          </div>
        )}
        <p>
          {zh ? (
            `共对比 ${patterns} 种课时与自学时间组合。${feasible === 0 ? "暂无方案" : feasible + " 种方案"}能同时满足预算、可上课日期和考前完成全部建议课时的要求。`
          ) : (
            <>
              We checked {patterns} combinations of lessons and daily practice.{" "}
              {feasible === 0 ? "None fits" : feasible === 1 ? "One fits" : feasible + " fit"} the full
              suggested block within your budget, available days and deadline.
            </>
          )}
        </p>
        {offers.length > 0 ? (
          <>
            <div
              className="course-choices"
              role="group"
              aria-label={zh ? "其他方案" : "Alternative plans"}
            >
              {offers.map(({ option: o, benefit, title }) => {
                const active = o === choice;
                const t = o.teacher.teacher;
                return (
                  <button
                    className="course-choice"
                    key={title}
                    aria-pressed={active}
                    onClick={() => setSelected(o)}
                  >
                    {active ? <CircleCheck size={20} /> : <Circle size={20} />}
                    <Portrait teacher={t} />
                    <span className="course-summary">
                      <strong>
                        {tr(title)} <em>{benefit}</em>
                      </strong>
                      <span>
                        {zh ? (
                          `${t.name} · ${o.weeks} 周共 ${o.lessons} 节课`
                        ) : (
                          <>
                            {t.name} · {o.lessons} lessons over {o.weeks} weeks
                          </>
                        )}
                      </span>
                      <small>
                        {zh ? (
                          `每周 ${o.goals.pace} 节课 · 每天自学 ${o.daily} 分钟`
                        ) : (
                          <>
                            {o.goals.pace} {o.goals.pace === 1 ? "lesson" : "lessons"} a week · {o.daily}{" "}
                            min daily practice
                          </>
                        )}
                      </small>
                    </span>
                    <b>${o.cost}</b>
                  </button>
                );
              })}
            </div>
            <div className="choice-preview" aria-live="polite">
              {choice && teacher ? (
                <>
                  <h3>
                    <CalendarClock size={19} />
                    {zh ? "新的每周学习安排" : "Your new weekly routine"}
                  </h3>
                  <p>
                    <strong>{duration(choice.weekly, zh)}</strong>{" "}
                    {zh ? (
                      `，包括 ${choice.goals.pace} 节各 50 分钟的课，以及每天 ${choice.daily} 分钟的练习。${costDiff === 0 && current ? "课程总价不变。" : costDiff ? "整期课程" + (costDiff < 0 ? "可省" : "需多付") + " $" + Math.abs(costDiff) + "。" : ""}`
                    ) : (
                      <>
                        including {choice.goals.pace} × 50-minute lessons and {choice.daily} minutes of
                        daily practice.{" "}
                        {costDiff === 0 && current
                          ? "The total price stays the same."
                          : costDiff
                            ? "The course costs $" +
                              Math.abs(costDiff) +
                              (costDiff < 0 ? " less." : " more.")
                            : ""}
                      </>
                    )}
                  </p>
                  {differentMode && (
                    <p>
                      {zh ? "此方案会将你的首要偏好调整为" : <>This sets your priority to </>}
                      <b>{tr(emphasisNames[choice.goals.emphasis ?? "balanced"])}</b>
                      {zh ? (
                        `。按此偏好，${teacher.name} 排在第一位。`
                      ) : (
                        <>. {teacher.name} ranks first with those preferences.</>
                      )}
                    </p>
                  )}
                  {choice.teacher.caveats[0] && <p className="fine">{choice.teacher.caveats[0]}</p>}
                </>
              ) : selected ? (
                <p>
                  {zh
                    ? "可约时间已变动。请核对老师、课时和价格，重新选择方案。"
                    : "Availability changed. Check the teacher, schedule and price before choosing again."}
                </p>
              ) : (
                <p>
                  <Clock3 size={17} />{" "}
                  {zh
                    ? "选择一种方案，查看投入的时间和匹配结果的变化。"
                    : "Choose an option to see the time commitment and any changes to your match."}
                </p>
              )}
            </div>
          </>
        ) : (
          <div className="no-other-course">
            <GraduationCap size={26} />
            <h3>
              {zh
                ? feasible
                  ? "当前计划已经很合适"
                  : "完整课程需要更宽松的条件"
                : feasible
                  ? "Your current plan already fits well"
                  : "A full block needs more room"}
            </h3>
            <p>
              {zh
                ? feasible
                  ? "按当前条件，其他安排没有明显优势。"
                  : "可以换个上课日、调整预算或推迟考试。如果有空位，也可以保留计划，先上一节课。"
                : feasible
                  ? "No other schedule offers a clearer benefit at these settings."
                  : "Try other days, a different budget or a later test date. You can keep your plan and start with an individual lesson if one is available."}
            </p>
          </div>
        )}
        <p className="fine">
          {zh
            ? "我们分别按你的偏好和较低价格比较首选老师，此处只显示能完成全部建议课时的方案。修改计划不会自动预约，也不保证考试成绩。"
            : "We compare the leading matches for your preferences and for lower cost. Shortened sprints are excluded. Changing a plan does not reserve lessons or guarantee a result."}
        </p>
      </div>
      <div className="dialog-bottom check-footer">
        <button className="text-link" onClick={close}>
          {zh ? "保留原计划" : "Keep my plan"}
        </button>
        {offers.length ? (
          <button
            className="button primary compact"
            disabled={!choice}
            onClick={() => choice && choose(choice.goals)}
          >
            <Check size={16} />
            {zh ? "采用此方案" : "Use this plan"}
          </button>
        ) : (
          <button className="button primary compact" onClick={refine}>
            {zh ? "修改偏好" : "Edit preferences"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
