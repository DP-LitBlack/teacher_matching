"use client";
import { useLanguage } from "./language";

import { useState } from "react";
import { CircleHelp, CircleCheck, Columns2, Pencil, ScanLine, Sparkles } from "lucide-react";
import { whyFocus } from "@/lib/advice";
import { dimensions } from "@/lib/learning";
import type { MatchReport } from "@/lib/match";
import { bandLabel, type Goals } from "@/lib/model";
import { baseline, concepts } from "@/lib/needs";
import { Dialog, Spot } from "./shared";

export function ScorePath({
  goals: g,
  report,
  edit,
  check,
  removeCheck,
  compareCourses,
}: {
  goals: Goals;
  report: MatchReport;
  edit: () => void;
  check: () => void;
  removeCheck: () => void;
  compareCourses: () => void;
}) {
  const { courseLabel, tr, zh } = useLanguage();

  const [explaining, setExplaining] = useState(false);
  const { plan } = report;
  const { distribution, needs, route } = plan;
  const priority = needs.find((n) => distribution[n.skill] > 0);
  const current = baseline(g);
  const count = Object.keys(g.sections ?? {}).length;
  const signals = concepts(g).filter((c) => c.misses + c.correct > 0);
  const answered = signals.reduce((n, t) => n + t.misses + t.correct, 0);
  const unassigned = needs.filter(
    (n) => !distribution[n.skill] && (n.shortfall || n.gain || n.topics.length),
  );
  const specific = needs.flatMap((n) => n.topics).filter((t) => t.weight > 0);
  const nowLabel = zh ? "目前" : "Now";
  const aimLabel = zh ? "目标" : "Aim";
  const lessonsLabel = zh ? "课时" : "Lessons";
  return (
    <article className="panel path-panel" id="course-path">
      <div className="outline-title">
        <div>
          <div className="small-label">
            {zh
              ? !report.matches[0]?.canCourse
                ? "建议学习安排"
                : plan.limited
                  ? "推荐冲刺课"
                  : "推荐课程"
              : !report.matches[0]?.canCourse
                ? "Suggested study routine"
                : plan.limited
                  ? "Recommended sprint"
                  : "Recommended course"}
          </div>
          <h2>{courseLabel(plan.title)}</h2>
        </div>
        <Spot index={1} />
      </div>
      <div className="plan-metrics">
        <div>
          <strong>{zh ? `${plan.weeks} 周` : <>{plan.weeks} weeks</>}</strong>
          <span>{zh ? "课程时长" : "Duration"}</span>
        </div>
        <div>
          <strong>{zh ? `${plan.lessons} 节` : <>{plan.lessons} lessons</>}</strong>
          <span>{zh ? `每周 ${g.pace} 节` : <>{g.pace} per week</>}</span>
        </div>
        <div>
          <strong>{plan.practice}</strong>
          <span>{zh ? "课外自学" : "Self-study"}</span>
        </div>
      </div>
      <div className="skill-title">
        <h3>
          {zh
            ? route
              ? "单项目标"
              : "学习重点"
            : route
              ? "Your section targets"
              : "Your study priorities"}
        </h3>
        <button type="button" className="text-link" onClick={edit}>
          <Pencil size={15} />
          {zh ? (count ? "修改成绩" : "补充单项成绩") : count ? "Edit scores" : "Add section scores"}
        </button>
      </div>
      <p className="skill-context">{whyFocus(g, report, zh)}</p>
      <table className={"path-table" + (route ? "" : " allocation-only")}>
        <thead>
          <tr>
            <th scope="col">{zh ? "单项" : "Skill"}</th>
            <th scope="col">
              {zh ? (route ? "提升路径" : "课时分配") : route ? "Score path" : "Lesson split"}
            </th>
            {route ? (
              <>
                <th scope="col">{nowLabel}</th>
                <th scope="col">{aimLabel}</th>
              </>
            ) : count ? (
              <th scope="col">{nowLabel}</th>
            ) : null}
            <th scope="col">{lessonsLabel}</th>
          </tr>
        </thead>
        <tbody>
          {needs.map((n) => {
            const active = distribution[n.skill];
            const start = route ? n.current! / 9 : 0;
            const end = route ? n.route! / 9 : active / plan.lessons;
            return (
              <tr
                key={n.skill}
                className={n === priority ? "priority-skill" : active ? "" : "maintain-skill"}
              >
                <th scope="row">{tr(n.skill)}</th>
                <td>
                  <div className={"skill-track" + (start < end ? " gain" : "")} aria-hidden="true">
                    {route && <span style={{ width: start * 100 + "%" }} />}
                    <i
                      style={{ left: start * 100 + "%", width: Math.max(0, end - start) * 100 + "%" }}
                    />
                    {route && n.minimum > 0 && <b style={{ left: (n.minimum / 9) * 100 + "%" }} />}
                  </div>
                </td>
                {route || count ? (
                  <td>
                    <span className="cell-label" aria-hidden="true" data-label={nowLabel} />
                    {n.current === null ? "–" : bandLabel(n.current)}
                  </td>
                ) : null}
                {route && (
                  <td>
                    <span className="cell-label" aria-hidden="true" data-label={aimLabel} />
                    <strong>{bandLabel(n.route)}</strong>
                  </td>
                )}
                <td>
                  <span className="cell-label" aria-hidden="true" data-label={lessonsLabel} />
                  <b>{active}</b>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {route && (
        <div className="path-key">
          <span>{zh ? "当前成绩" : "Current"}</span>
          <span>{zh ? "计划提升" : "Planned gain"}</span>
          {needs.some((n) => n.minimum > 0) && <span>{zh ? "最低要求" : "Minimum"}</span>}
        </div>
      )}
      {!route && (
        <p className="fine path-note">
          {zh
            ? count
              ? "再填写 " + (4 - count) + " 项成绩，就能看到每项的目标分数。"
              : "课时按你选择的重点分配。补充单项成绩后，可查看各项如何组合成目标总分。"
            : count
              ? "Set the other " +
                (4 - count) +
                " section " +
                (count === 3 ? "score" : "scores") +
                " to see a target for each skill."
              : "Your lesson split uses the priorities you gave us. Add section scores to see how they combine into an overall band."}
        </p>
      )}
      <div className="path-actions no-print">
        <button className="text-link calculation-link" onClick={() => setExplaining(true)}>
          <CircleHelp size={16} />
          {zh
            ? route
              ? "如何达到 " + bandLabel(g.target) + " 分"
              : "为什么建议这些课时？"
            : route
              ? "How this reaches band " + bandLabel(g.target)
              : "Why this many lessons?"}
        </button>
        <button className="text-link calculation-link" onClick={compareCourses}>
          <Columns2 size={16} />
          {zh ? "对比课程方案" : "Compare course options"}
        </button>
      </div>
      {!!specific.length && (
        <div className="focus-topics">
          {specific.slice(0, 3).map((c) => (
            <span key={c.topic}>{tr(dimensions[c.topic].label)}</span>
          ))}
        </div>
      )}
      {unassigned.length > 0 && (
        <p className="time-alert">
          {zh ? (
            `本阶段未安排${unassigned.map((n) => tr(n.skill)).join("、")}课。可以参考下方的自学任务，或调整每周课时。`
          ) : (
            <>
              No lesson time for {unassigned.map((n) => n.skill).join(" or ")} in this block. Use the
              independent practice below or adjust your pace.
            </>
          )}
        </p>
      )}
      {plan.limited && (
        <p className="time-alert">
          {zh ? (
            `按当前节奏，建议的 ${plan.suggested} 节课中只能安排 ${plan.lessons} 节。建议第一周后重新评估。`
          ) : (
            <>
              At this pace, {plan.lessons} of the suggested {plan.suggested} lessons fit. Reassess after
              your first week.
            </>
          )}
        </p>
      )}
      {answered ? (
        <div className="signals-applied">
          <strong>
            <CircleCheck size={17} /> {zh ? "已采纳能力小测结果" : "Skill check included"}
          </strong>
          <p>
            {signals
              .map(
                (c) =>
                  tr(dimensions[c.topic].label) + " (" + c.correct + "/" + (c.correct + c.misses) + ")",
              )
              .join(" · ")}
          </p>
          <div>
            <button className="text-link" onClick={check}>
              {zh ? "重做四题小测" : "Retake with four questions"}
            </button>
            <button className="subtle" onClick={removeCheck}>
              {zh ? "移除结果" : "Remove results"}
            </button>
          </div>
        </div>
      ) : (
        <button className="check-link no-print" onClick={check}>
          <ScanLine size={22} />
          <span>
            <strong>{zh ? "做四道题优化匹配" : "Try a four-question skill check"}</strong>
            <small>
              {zh
                ? "即时讲解，采用前可预览推荐变化"
                : "Get feedback and preview changes before applying them"}
            </small>
          </span>
        </button>
      )}
      {explaining && (
        <Dialog
          title={zh ? "计划是怎样制定的？" : "How we built your plan"}
          onClose={() => setExplaining(false)}
        >
          <div className="analysis-body">
            <h3>{zh ? "你的起点" : "Starting point"}</h3>
            <p>
              {zh
                ? current === null
                  ? "暂无近期成绩，建议先让老师评估你的水平。"
                  : "你的起点是 " + bandLabel(current) + " 分，目标是 " + bandLabel(g.target) + " 分。"
                : current === null
                  ? "No recent score supplied. Start with a teacher-led level check."
                  : "Your starting band is " +
                    bandLabel(current) +
                    ". Your goal is " +
                    bandLabel(g.target) +
                    "."}
            </p>
            {route ? (
              <>
                <div className="score-equation">
                  <strong>
                    {needs.map((n) => bandLabel(n.route)).join(" + ")} = {route.sum.toFixed(1)}
                  </strong>
                  <span>
                    {route.sum.toFixed(1)} ÷ 4 = {route.average}
                  </span>
                  <strong>
                    {zh ? (
                      `总分 ${bandLabel(Math.round(route.average * 2) / 2)}`
                    ) : (
                      <>Overall band {bandLabel(Math.round(route.average * 2) / 2)}</>
                    )}
                  </strong>
                </div>
                <p>
                  {zh ? (
                    `在合计提分最少且满足所有要求的方案中，我们对比了 ${route.candidates} 种组合。课程优先照顾你最想提高的单项，同时避免把过大的提分压力集中在一项上。`
                  ) : (
                    <>
                      We looked at {route.candidates}{" "}
                      {route.candidates === 1 ? "combination" : "combinations"} that meet your
                      requirements with the fewest total half-band steps. The course favors your
                      priorities while spreading large jumps across skills.
                    </>
                  )}
                </p>
                {needs.some((n) => n.minimum > 0) && (
                  <p>
                    {zh ? (
                      `单项最低要求为${needs
                        .filter((n) => n.minimum > 0)
                        .map((n) => tr(n.skill) + " " + bandLabel(n.minimum))
                        .join(" · ")}。`
                    ) : (
                      <>
                        Minimums apply separately.{" "}
                        {needs
                          .filter((n) => n.minimum > 0)
                          .map((n) => n.skill + " " + bandLabel(n.minimum))
                          .join(" · ")}
                        .
                      </>
                    )}
                  </p>
                )}
                <p className="fine">
                  {zh ? (
                    "雅思总分根据四项平均分按 0.5 分取整。详见"
                  ) : (
                    <>IELTS rounds the average to the nearest half band. See </>
                  )}
                  <a
                    href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {zh ? "官方评分说明" : "official scoring guidance"}
                  </a>
                  {zh ? "。这是多种可行组合中的一种。" : ". The route is one possible set of scores."}
                </p>
              </>
            ) : (
              <p>
                {zh
                  ? "填写全部四项成绩后，我们就能计算具体的达标方案。目前的计划依据已有成绩和你选择的学习重点制定。"
                  : "We can calculate an exact route after you add all four section scores. The plan currently uses your available scores and priorities."}
              </p>
            )}
            <h3>
              <Sparkles size={19} />{" "}
              {zh ? `为什么建议 ${plan.lessons} 节课？` : <>Why {plan.lessons} lessons?</>}
            </h3>
            <p>{plan.rationale}</p>
            <p>
              {zh
                ? "第一阶段包括水平评估、指导练习和限时复盘。分差较大、未达到单项要求或反复出错的内容会分到更多练习时间。总课时按你每周的上课频率向上取整到整周。"
                : "Our starting block includes a baseline, guided practice and a timed review. We reserve more practice for larger gaps, section minimums and repeated mistakes. We round up to whole weeks at your pace."}
            </p>
            <p className="fine">
              {zh
                ? "课时数是规划参考，无法保证特定成绩。上完第一节课后，请和老师一起核实。"
                : "The number of lessons is a planning estimate. It cannot guarantee a particular score. Confirm it with your teacher after the first session."}
            </p>
          </div>
          <div className="dialog-bottom">
            <button
              className="text-link"
              onClick={() => {
                setExplaining(false);
                edit();
              }}
            >
              {zh ? "调整分数" : "Adjust scores"}
            </button>
            <button className="button primary compact" onClick={() => setExplaining(false)}>
              {zh ? "返回计划" : "Back to plan"}
            </button>
          </div>
        </Dialog>
      )}
    </article>
  );
}
