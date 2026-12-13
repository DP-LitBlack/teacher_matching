"use client";
import { useLanguage } from "./language";

import { useMemo, useState, type ReactNode } from "react";
import {
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Scale,
  Sparkles,
} from "lucide-react";
import { languageList } from "@/lib/i18n/labels";
import { styleName } from "@/lib/teaching-samples";
import { CourseDates } from "./course-dates";
import { signed } from "@/lib/feedback";
import { testSensitivity, whyFocus } from "@/lib/advice";
import { emphasisNames, type Emphasis } from "@/lib/learning";
import { contrast, packageLabel, rankFor, type MatchReport, type RankedTeacher } from "@/lib/match";
import { firstName, type Goals } from "@/lib/model";
import { Dialog, Favorite, Portrait, Select, useMarket } from "./shared";
import { EmphasisPicker, emphasisDetails } from "./refine";

function FitScore({ match: m }: { match: RankedTeacher }) {
  const { zh } = useLanguage();

  return (
    <span
      className="fit-ring"
      style={{ background: "conic-gradient(#2459ee " + m.score + "%, #e1eaff 0)" }}
    >
      <span>
        <b>{m.score}</b>
        <small>{zh ? "/100 分" : "/100 fit"}</small>
      </span>
    </span>
  );
}

export function TopMatch({
  match: m,
  itinerary,
  activeLesson,
  goals: g,
  report,
  explain,
  compare,
  decide,
  children,
}: {
  match: RankedTeacher;
  itinerary: number[];
  activeLesson: boolean;
  goals: Goals;
  report: MatchReport;
  explain: () => void;
  compare: () => void;
  decide?: () => void;
  children: ReactNode;
}) {
  const { localeSlot, tr, zh } = useLanguage();

  const { book, view, demo } = useMarket();
  const t = m.teacher;
  const startLabel = activeLesson
    ? zh
      ? "其他可约时间"
      : "Time for a new booking"
    : zh
      ? "首课建议时间"
      : "Suggested first lesson";
  const count = report.matches.filter((v) => v.canCourse).length;
  const primary = report.plan.curriculum[0].units[0].skill;
  const name = firstName(t.name);
  const sessions = report.plan.distribution[primary];
  const highlight = zh
    ? m.canCourse && t.skills[0] === primary
      ? m.sessionCount +
        " 节课中有 " +
        sessions +
        " 节主攻" +
        tr(primary) +
        "，正是 " +
        name +
        " 最擅长的单项。"
      : m.reasons[0] + "。"
    : m.canCourse && t.skills[0] === primary
      ? sessions +
        " of your " +
        m.sessionCount +
        " lessons focus on " +
        primary +
        ", " +
        name +
        "’s strongest listed skill."
      : m.reasons[0] + ".";
  const other = report.matches.find((v) => v.teacher.id !== t.id);
  return (
    <article id="top-match" className="panel match-card top-match">
      <div className="top-line">
        <div className="match-label">
          <Sparkles size={19} />
          {zh
            ? m.canCourse
              ? "首选老师"
              : "单节课推荐"
            : m.canCourse
              ? "Your top match"
              : "Single-lesson match"}
        </div>
        {!demo && <Favorite teacher={t} />}
        {demo && <span className="sample-tag">{zh ? "示例老师" : "Sample teacher"}</span>}
      </div>
      <div className="match-person">
        <button aria-label={zh ? `查看 ${t.name}` : "View " + t.name} onClick={() => view(t)}>
          <Portrait teacher={t} />
        </button>
        <div>
          <h3>{t.name}</h3>
          <p>
            {zh ? (
              `${tr(t.qualification)} · ${t.years} 年教龄`
            ) : (
              <>
                {t.qualification} · {t.years} {t.years === 1 ? "year" : "years"}
              </>
            )}
          </p>
          <p className="match-languages">{languageList(t.languages, zh)}</p>
          <button className="text-link" onClick={() => view(t)}>
            {zh ? "查看资料" : "View profile"}
          </button>
        </div>
        <button
          className="fit-score-button"
          title={zh ? "查看匹配度说明" : "Explain this fit score"}
          onClick={explain}
        >
          <FitScore match={m} />
        </button>
      </div>
      <div className="quote">
        <span>
          {g.current === null && <b className="level-cost">{zh ? "首课评估 " : "Level check "}</b>}
          <strong>${t.rate}</strong> {g.current !== null && (zh ? "/ 50 分钟" : "/ 50 min")}
        </span>
        {m.canCourse ? (
          <span>
            {g.current === null && <b className="course-estimate">{zh ? "整期预估 " : "Est. "}</b>}
            <strong>${m.courseTotal}</strong>{" "}
            {zh ? `共 ${m.sessionCount} 节` : <>for {m.sessionCount} lessons </>}
            <span>{zh ? `${report.plan.weeks} 周` : <>{report.plan.weeks} weeks</>}</span>
          </span>
        ) : (
          <span>{zh ? "仅限单节课" : "Single lesson only"}</span>
        )}
      </div>
      {m.canCourse && report.plan.limited && (
        <p className="start-level">
          <b>{zh ? "短期冲刺。" : "Short sprint."}</b>{" "}
          {zh ? (
            `建议的 ${m.suggestedLessons} 节课中，考前可上 ${m.sessionCount} 节。第一周结束后请重新评估。`
          ) : (
            <>
              {m.sessionCount} of {m.suggestedLessons} suggested lessons fit before your test. Reassess
              after week one.
            </>
          )}
        </p>
      )}
      {g.current === null && (
        <p className="start-level">
          <b>{zh ? "先评估水平。" : "Start with a level check."}</b>{" "}
          {zh ? "先上一节课，再决定是否继续。" : "Choose a longer course after your first lesson."}
        </p>
      )}
      {itinerary.length ? (
        <CourseDates
          dates={itinerary}
          context="plan"
          listing={t}
          startLabel={startLabel}
          goals={g}
          zone={g.zone}
          alternate={t.zone}
        />
      ) : (
        <div className="next-opening">
          <CalendarDays size={18} />
          <span>
            {startLabel}
            <br />
            <strong>{localeSlot(m.routine.preferred, g.zone)}</strong>
          </span>
        </div>
      )}
      <button className="button primary full" onClick={() => book(t, g)}>
        {zh ? (
          demo ? (
            "体验预约 " + name + " 的课"
          ) : g.current === null ? (
            "请 " + name + " 评估我的水平"
          ) : (
            "选择 " + name + " 的上课时间"
          )
        ) : (
          <>
            {demo
              ? "Try booking with "
              : g.current === null
                ? "Check my level with "
                : "Choose a time with "}
            {name}
          </>
        )}
      </button>
      <p className="fine">
        {zh
          ? t.sample
            ? (demo ? "仅供演示" : "示例老师") + " · 无需付款"
            : (count
                ? count + " 位老师可上" + (report.plan.limited ? "冲刺课" : "完整课程")
                : "仅限单节课") + " · 接受预约后付款"
          : t.sample
            ? (demo ? "Practice only" : "Sample teacher") + " · No payment required"
            : (count
                ? count +
                  (report.plan.limited ? " sprint " : " full course ") +
                  (count === 1 ? "match" : "matches")
                : "Single lesson only") + " · Pay after acceptance"}
      </p>
      <div className="match-reasons">
        <span>
          <Check size={17} />
          {highlight}
        </span>
        {m.reasons.slice(1).map((r) => (
          <span key={r}>
            <Check size={17} />
            {r}
          </span>
        ))}
      </div>
      {!!m.caveats.length && (
        <p className="fit-warning">
          <CircleHelp size={16} aria-hidden="true" /> {m.caveats[0]}
        </p>
      )}
      <div className="fit-actions no-print">
        <button className="text-link" onClick={explain}>
          <CircleHelp size={16} />
          {zh ? "推荐理由" : "Why this match?"}
        </button>
        {other && (
          <button className="text-link" onClick={compare}>
            <Scale size={16} />
            {zh ? "对比老师" : "Compare teachers"}
          </button>
        )}
        {decide && (
          <button type="button" className="text-link decide-link" onClick={decide}>
            <Sparkles size={16} />
            {zh ? "帮我选择" : "Help me choose"}
          </button>
        )}
      </div>
      {children}
    </article>
  );
}

function Evidence({ goals: g, report }: { goals: Goals; report: MatchReport }) {
  const { tr, zh } = useLanguage();

  const { account, teachers, busy, now } = useMarket();
  const top = report.matches[0];
  const stability = useMemo(
    () =>
      testSensitivity(
        g,
        report,
        { teachers: teachers.filter((t) => t.id !== account?.application?.id), busy },
        now,
      ),
    [g, report, teachers, busy, account, now],
  );
  const changes = stability?.sample;
  const e = report.excluded;
  const exclusions = zh
    ? [
        e.language && "语言 " + e.language + " 位",
        e.exam && "考试类别 " + e.exam + " 位",
        e.rate && "单节价格 " + e.rate + " 位",
        e.course && "总预算 " + e.course + " 位",
        e.skills && "教学专长 " + e.skills + " 位",
        e.schedule && "上课时间 " + e.schedule + " 位",
      ].filter(Boolean)
    : [
        e.language && e.language + " spoken language",
        e.exam && e.exam + " test type",
        e.rate && e.rate + " lesson price",
        e.course && e.course + " course limit",
        e.skills && e.skills + " skills",
        e.schedule && e.schedule + " availability",
      ].filter(Boolean);
  const full = report.matches.filter((m) => m.canCourse).length;
  return (
    <div className="fit-evidence">
      <h3>{zh ? "哪些老师入选了？" : "Who made the shortlist?"}</h3>
      <div className="review-counts">
        <span>
          <b>{report.total}</b>
          {zh ? "已筛选" : "Reviewed"}
        </span>
        <span>
          <b>{report.matches.length}</b>
          {zh ? "符合条件" : "Within limits"}
        </span>
        <span>
          <b>{full}</b>
          {zh
            ? report.plan.limited
              ? "短期冲刺"
              : "完整课程"
            : report.plan.limited
              ? "Short sprint"
              : "Full course"}
        </span>
      </div>
      {exclusions.length > 0 && (
        <p>
          {zh ? (
            `未入选的原因包括${exclusions.join(" · ")}。每位老师只计入首个不符合的条件。`
          ) : (
            <>
              Filtered out by {exclusions.join(" · ")}. Each teacher appears under the first limit they
              missed.
            </>
          )}
        </p>
      )}
      <p>
        {zh
          ? "优先推荐能教授计划中所有单项，且按当前课表每周可分天排满课时的老师。后续日期为建议时间，需与老师确认。其他老师可以提供单节课。"
          : "Course matches cover every planned skill and have enough separate days for every week on their current calendar. Later dates need confirmation. Other teachers can offer a single lesson."}
      </p>
      {stability && (
        <div className="sensitivity">
          <h3>{zh ? "分数稍有变化，推荐会变吗？" : "Would a small score change matter?"}</h3>
          <p>
            <strong>
              {zh ? (
                `在 ${stability.tested} 次模拟中，${firstName(top.teacher.name)} 有 ${stability.stable} 次仍排第一。`
              ) : (
                <>
                  {firstName(top.teacher.name)} stayed first in {stability.stable} of {stability.tested}{" "}
                  trials.
                </>
              )}
            </strong>
            {zh ? (
              "每次只调整一个单项的分数，幅度为 0.5 分，其余条件不变。"
            ) : (
              <> We moved one section at a time by half a band, keeping all your other inputs fixed.</>
            )}
          </p>
          {changes && (
            <p>
              {zh ? (
                `例如，若${tr(changes.skill)}为 ${changes.band.toFixed(1)} 分，${changes.winner ? changes.winner.teacher.name + " 将排在第一位。" : "就没有老师符合当前要求了。"}`
              ) : (
                <>
                  For example, with {changes.skill} at {changes.band.toFixed(1)},{" "}
                  {changes.winner
                    ? changes.winner.teacher.name + " would rank first."
                    : "no teacher would fit these limits."}
                </>
              )}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

type CompareProps = {
  report: MatchReport;
  goals: Goals;
  other?: string;
  close: () => void;
  edit: () => void;
};
export function ExplainMatch({ report, goals: g, other, close, edit }: CompareProps) {
  const { tr, zh } = useLanguage();

  const { view } = useMarket();
  const [rival, setRival] = useState(other ?? "");
  const m = report.matches[0];
  const second = report.matches.find((candidate) => candidate.teacher.id === rival && candidate !== m);
  const price = (a: RankedTeacher) =>
    zh
      ? a.canCourse
        ? "整期 $" + a.courseTotal
        : "单节 $" + a.teacher.rate
      : a.canCourse
        ? "$" + a.courseTotal + " course"
        : "$" + a.teacher.rate + " lesson";
  const name = firstName(m.teacher.name);
  return (
    <Dialog
      title={zh ? (second ? "对比老师" : "推荐理由") : second ? "Compare teachers" : "Why this match?"}
      onClose={close}
      wide
    >
      <div className="analysis-body match-breakdown">
        <div className="compare-selector">
          <span>
            <b>{tr(emphasisNames[g.emphasis ?? "balanced"])}</b>{" "}
            {zh ? `· ${report.matches.length} 位符合条件` : <>· {report.matches.length} eligible</>}
          </span>
          {report.matches.length > 1 && (
            <Select
              value={second?.teacher.id ?? ""}
              aria-label={zh ? "选择对比老师" : "Compare against"}
              onChange={(e) => setRival(e.target.value)}
            >
              <option value="">{zh ? "评分明细" : "Score breakdown"}</option>
              {report.matches.slice(1).map((competitor) => (
                <option value={competitor.teacher.id} key={competitor.teacher.id}>
                  {zh ? `对比 ${competitor.teacher.name}` : <>vs {competitor.teacher.name}</>}
                </option>
              ))}
            </Select>
          )}
        </div>
        <div className={"compare-head" + (second ? " is-pair" : "")}>
          {[m, ...(second ? [second] : [])].map((t) => (
            <div key={t.teacher.id}>
              <Portrait teacher={t.teacher} />
              <div>
                <b>{t.teacher.name}</b>
                <p>{price(t)}</p>
              </div>
              <FitScore match={t} />
            </div>
          ))}
        </div>
        {second ? (
          <p className="comparison-reason">{contrast(m, second, zh)}</p>
        ) : (
          <p className="comparison-reason">
            {zh ? (
              `${whyFocus(g, report, true)}${m.factors[0].detail.split("。")[0]}。`
            ) : (
              <>
                {whyFocus(g, report)} {m.factors[0].detail.split(". ")[0]}.
              </>
            )}
          </p>
        )}
        <h3>{zh ? "匹配度是怎样算的？" : "Where the points come from"}</h3>
        <p className="fine">
          {zh
            ? "匹配度反映老师与你需求的契合程度，无法预测考试成绩。点开每一项可查看评分依据。"
            : "These are fit points for your preferences. They do not predict your exam result. Choose a row for the evidence."}
        </p>
        <div className="score-factors">
          {m.factors.map((factor, i) => {
            const otherFactor = second?.factors.find((f) => f.id === factor.id);
            return (
              <details key={factor.id} open={i === 0}>
                <summary>
                  <span className="factor-title">
                    {factor.label}
                    <small>{zh ? `满分 ${factor.weight} 分` : <>Up to {factor.weight} points</>}</small>
                  </span>
                  <span className="factor-bars">
                    {[factor, ...(otherFactor ? [otherFactor] : [])].map((f, k) => (
                      <span key={k}>
                        {second && (
                          <span className="bar-label">
                            {k === 0 ? name : firstName(second.teacher.name)}
                          </span>
                        )}
                        <span className="factor-track">
                          <i style={{ width: (f.earned / f.weight) * 100 + "%" }} />
                        </span>
                        <b>{f.earned}</b>
                      </span>
                    ))}
                  </span>
                  <ChevronDown size={17} />
                </summary>
                <p>
                  {second && <b>{name} · </b>}
                  {factor.detail}
                </p>
                {second && otherFactor && (
                  <p>
                    <b>{firstName(second.teacher.name)} · </b>
                    {otherFactor.detail}
                  </p>
                )}
              </details>
            );
          })}
        </div>
        {g.feedbackStyle && (
          <div className="history-adjustment style-adjustment">
            <h3>
              {zh ? "你选择的讲解方式" : "Your feedback choice"} · {tr(g.feedbackStyle.skill)} ·{" "}
              {styleName(g.feedbackStyle.style, zh)}
            </h3>
            {[m, ...(second ? [second] : [])].map((v) => (
              <p key={v.teacher.id}>
                <b>
                  {firstName(v.teacher.name)} · {signed(v.stylePoints)} {zh ? "分" : "fit points"}
                </b>{" "}
                {v.styleMatch
                  ? zh
                    ? "该单项的讲解示例符合你的偏好。"
                    : "This teacher’s example matches your preference."
                  : zh
                    ? "当前计划中没有符合此偏好的示例。"
                    : "No matching example for this plan."}
              </p>
            ))}
            <p className="fine">
              {zh
                ? "只对计划中的单项加分，最多 6 分。未提供示例不扣分。最终匹配度上限为 100 分。"
                : "A matching sample for a planned skill can add up to six points. Missing examples have no penalty. The final score is capped at 100."}
            </p>
          </div>
        )}
        {(m.experience || second?.experience) && (
          <div className="history-adjustment">
            <h3>{zh ? "过往学生反馈" : "Feedback from past students"}</h3>
            {[m, ...(second ? [second] : [])].map((v) => (
              <p key={v.teacher.id}>
                <b>
                  {zh ? (
                    `${firstName(v.teacher.name)} · 匹配度 ${signed(v.adjustment)} 分`
                  ) : (
                    <>
                      {firstName(v.teacher.name)} · {signed(v.adjustment)} fit points
                    </>
                  )}
                </b>
                {zh ? (
                  v.experience ? (
                    v.experience.group +
                    " 名考试类别相同、首课学习" +
                    tr(v.experience.skill) +
                    "的学生。"
                  ) : (
                    "暂无符合要求的反馈。"
                  )
                ) : (
                  <>
                    {" "}
                    {v.experience
                      ? v.experience.group +
                        " students who studied " +
                        v.experience.skill +
                        " in their first lesson for the same test type."
                      : "No qualifying group yet."}
                  </>
                )}
              </p>
            ))}
            <p className="fine">
              {zh
                ? "我们询问学生上完课后是否清楚下一步怎么练习。过去一年内每位学生只计最近一次反馈。相同条件下，至少五人反馈才会影响匹配度，最多上下调整 4 分。人数越少，影响越小。"
                : "We ask if the lesson made the next practice step clear. The most recent response per student over the last year counts. Groups of five or more can move the total by up to four points. Small groups have less influence."}
            </p>
          </div>
        )}
        <p className="fine">
          {zh
            ? "各项权重合计 100 分，未指定的偏好不参与评分。老师的专长来自个人资料。分数接近时先比较未取整的分数，仍相同则优先推荐课价较低的老师。"
            : "The weights total 100. Unspecified preferences are left out. Teaching strengths come from profiles. Scores use unrounded points for close calls, then the lower lesson price."}
        </p>
        {second && (
          <button
            className="text-link"
            onClick={() => {
              close();
              view(second.teacher);
            }}
          >
            {zh ? (
              `查看 ${firstName(second.teacher.name)} 的资料`
            ) : (
              <>View {firstName(second.teacher.name)}’s profile</>
            )}
          </button>
        )}
        <Evidence goals={g} report={report} />
        {!m.experience && !second?.experience && (
          <p className="fine">
            {zh
              ? "本次没有基于学生反馈调整分数。至少五名考试类别与首课单项相同的学生在课后提供反馈，调整才会生效。"
              : "No student feedback adjustment applies here. It starts after five different students with the same test and first lesson skill have responded after their scheduled lessons."}
          </p>
        )}
        <p className="fine">
          {zh
            ? "排名只考虑你的学习需求和老师提供的课程。姓名、照片、国籍和付费推广均不计分。"
            : "Ranking uses your study needs and teacher offerings. We exclude names, photos, nationality and paid placement from fit scores."}
        </p>
      </div>
      <div className="dialog-bottom check-footer">
        <button className="text-link" onClick={edit}>
          {zh ? "调整匹配" : "Refine match"}
        </button>
        <button className="button primary compact" onClick={close}>
          {zh ? "返回计划" : "Back to plan"}
        </button>
      </div>
    </Dialog>
  );
}

export function Shortlist({
  report,
  goals,
  change,
  compare,
}: {
  report: MatchReport;
  goals: Goals;
  change: (e: Emphasis) => void;
  compare: (other?: string) => void;
}) {
  const { tr, zh } = useLanguage();

  const [limit, setLimit] = useState(3);
  const { view } = useMarket();
  const matches = report.matches;
  const mode = goals.emphasis ?? "balanced";
  const top = matches[0];
  const cheaper = useMemo(() => {
    if (mode === "value" || !top.canCourse || matches.length === 1) return;
    const best = rankFor(matches, "value")[0];
    return best.teacher.rate < top.teacher.rate ? best : undefined;
  }, [matches, mode, top]);
  return (
    <section className="panel shortlist no-print">
      <div className="shortlist-title">
        <h2>
          <ChartNoAxesColumn size={24} />
          {zh ? "对比匹配结果" : "Compare your matches"}
        </h2>
        <EmphasisPicker selected={mode} onChange={change} />
      </div>
      <p>
        {zh ? (
          `${tr(emphasisDetails[mode])}${cheaper ? "如果优先考虑价格，" + firstName(cheaper.teacher.name) + " 会排在第一位，整期可省 $" + (top.courseTotal - cheaper.courseTotal) + "。" : ""}`
        ) : (
          <>
            {emphasisDetails[mode]}{" "}
            {cheaper &&
              "Prioritizing cost would put " +
                firstName(cheaper.teacher.name) +
                " first and save $" +
                (top.courseTotal - cheaper.courseTotal) +
                "."}
          </>
        )}
      </p>
      <div className="match-list">
        {matches.slice(0, limit).map((m, i) => (
          <div key={m.teacher.id} className="match-row">
            <button
              className="list-person"
              onClick={() => view(m.teacher)}
              title={zh ? `查看 ${m.teacher.name} 的资料` : "Open profile for " + m.teacher.name}
            >
              <Portrait teacher={m.teacher} />
              <span>
                <b>{m.teacher.name}</b>
                <small>
                  {zh ? (
                    `${tr(m.teacher.skills[0])} · 每节 $${m.teacher.rate}`
                  ) : (
                    <>
                      {m.teacher.skills[0]} · ${m.teacher.rate} per lesson
                    </>
                  )}
                </small>
              </span>
            </button>
            <div className="list-fit">
              <b>
                {m.score}
                <small>/100</small>
              </b>
              <span className="factor-track">
                <i style={{ width: m.score + "%" }} />
              </span>
            </div>
            <div className="why-list">
              <p>{i === 0 ? m.reasons[0] : contrast(top, m, zh)}</p>
            </div>
            <div className="row-price">
              <b>${m.canCourse ? m.courseTotal : m.teacher.rate}</b>
              <small>
                {zh
                  ? m.canCourse
                    ? tr(packageLabel(m))
                    : "仅限单节课"
                  : m.canCourse
                    ? packageLabel(m)
                    : "Single only"}
              </small>
            </div>
            <button
              className="text-link"
              onClick={() => compare(i ? m.teacher.id : undefined)}
              aria-label={
                zh
                  ? i
                    ? "对比 " + m.teacher.name
                    : "查看评分 · " + m.teacher.name
                  : i
                    ? "Compare with " + m.teacher.name
                    : "See points for " + m.teacher.name
              }
            >
              {zh ? (i ? "对比" : "查看评分") : i ? "Compare" : "See points"}
              <ChevronRight size={16} />
            </button>
          </div>
        ))}
      </div>
      {matches.length > 3 && (
        <button
          className="text-link show-all-matches"
          onClick={() => setLimit(limit >= matches.length ? 3 : limit + 12)}
        >
          {zh
            ? limit >= matches.length
              ? "仅显示前三位"
              : matches.length <= 15
                ? "查看全部 " + matches.length + " 位老师"
                : "再显示 " +
                  Math.min(12, matches.length - limit) +
                  " 位 · 已显示 " +
                  limit +
                  "/" +
                  matches.length +
                  " 位"
            : limit >= matches.length
              ? "Show top three"
              : matches.length <= 15
                ? "See all " + matches.length + " matches"
                : "Show " +
                  Math.min(12, matches.length - limit) +
                  " more · " +
                  limit +
                  " of " +
                  matches.length +
                  " shown"}
        </button>
      )}
    </section>
  );
}
