"use client";

import { useId, useMemo, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpenCheck,
  ChevronDown,
  CircleCheck,
  Compass,
  Layers3,
  Lightbulb,
  ScanSearch,
  Sparkle,
  Target,
} from "lucide-react";
import { followUps } from "@/lib/follow-ups";
import { AssessmentGuide } from "./assessment-guide";
import { StyleSources } from "./style-sources";
import { IndependentPractice } from "./independent-practice";
import { coachingProfile, finding, observations } from "@/lib/coaching-profile";
import { checkZh } from "@/lib/i18n/assessment";
import { dimensions, methodsText } from "@/lib/learning";
import { findMatches, type MatchReport } from "@/lib/match";
import { firstName, type Catalog, type Goals } from "@/lib/model";
import { itemById } from "@/lib/questions";
import { sampleFor, styleName, teachingTasks } from "@/lib/teaching-samples";
import { useLanguage } from "./language";
import { useMarket } from "./shared";

const marks = { model: BookOpenCheck, guide: Compass, drill: Layers3 };

export function CoachingProfile({
  goals,
  report,
  catalog,
  refine,
  compare,
}: {
  goals: Goals;
  report: MatchReport;
  catalog: Catalog;
  refine: () => void;
  compare: (id: string) => void;
}) {
  const { zh, tr } = useLanguage();
  const { now, demo } = useMarket();
  const [open, setOpen] = useState(false);
  const id = useId();
  const profile = coachingProfile(goals, zh);
  const seen = observations(goals);
  const priority = seen[0];
  const top = report.matches[0];
  // Isolate the effect of practice and stated coaching preferences on the
  // same pool at the same instant. Never compare with a stale saved ranking.
  const before = useMemo(
    () =>
      open
        ? findMatches(
            catalog.teachers,
            {
              ...goals,
              evidence: undefined,
              feedbackStyle: undefined,
              methods: undefined,
              methodPriority: undefined,
            },
            now,
            catalog.busy,
            zh,
          )
        : null,
    [open, goals, catalog, now, zh],
  );
  if (!profile && !priority) return null;
  const Icon = profile ? marks[profile.style] : ScanSearch;
  const index = zh ? 1 : 0;
  const result = priority && finding(priority, zh);
  const title = profile?.name ?? (zh ? "练习建议" : "Practice snapshot");
  const gap = report.plan.needs.find((n) => n.shortfall > 0);
  const technique = priority ? tr(dimensions[priority.topic].label) : "";
  const teacher = top && firstName(top.teacher.name);
  const sample = profile && top && sampleFor(top.teacher, profile.skill);
  const teaching = profile && teachingTasks[profile.skill];
  const activeStyle = profile && report.plan.distribution[profile.skill] > 0;
  const alternative =
    top && !top.styleMatch && activeStyle
      ? report.matches.find((m) => m.styleMatch && m.canCourse === top.canCourse)
      : undefined;
  const available =
    profile && activeStyle && top
      ? report.matches.filter(
          (m) => m.canCourse === top.canCourse && m.teacher.skills.includes(profile.skill),
        )
      : [];
  const matching = available.filter((m) => m.styleMatch).length;
  const missing = profile ? available.filter((m) => !sampleFor(m.teacher, profile.skill)).length : 0;
  const topicFit = priority && top?.relevantTopics.includes(priority.topic);
  const styleProof = () => {
    if (!profile || !top) return null;
    const skill = tr(profile.skill);
    if (!activeStyle)
      return zh
        ? `本期未安排${skill}，此教法偏好没有加分。`
        : `${skill} is outside this lesson block, so no style points were added.`;
    if (top.styleMatch) {
      const bonus =
        top.stylePoints > 0
          ? zh
            ? `（匹配度 +${top.stylePoints}）`
            : ` (+${top.stylePoints} fit ${top.stylePoints === 1 ? "point" : "points"})`
          : "";
      return zh
        ? `${teacher} 的${skill}示例符合你的教法偏好${bonus}。`
        : `${teacher}’s ${skill} sample matches your preferred style${bonus}.`;
    }
    return sample
      ? zh
        ? `你选了「${styleName(profile.style, true)}」。${teacher} 的${skill}示例采用「${styleName(sample.style, true)}」。`
        : `You picked “${styleName(profile.style, false)}”. ${teacher} shows a different style, “${styleName(sample.style, false)}”.`
      : zh
        ? `${teacher} 未提供${skill}讲解示例，教法偏好未加分。`
        : `${teacher} has no ${skill} sample to confirm this style.`;
  };
  const topicProof = () => {
    if (!priority || !top || priority.weight <= 0) return null;
    if (!report.plan.distribution[priority.skill])
      return zh
        ? `本期没有${tr(priority.skill)}课，可先自练。`
        : `Practise ${tr(priority.skill)} independently in this block.`;
    return topicFit
      ? zh
        ? `${teacher} 列出的专长包括${technique}。`
        : `${teacher} lists ${technique.toLowerCase()} as a specialty.`
      : zh
        ? `${teacher} 没有列出${technique}这项专长。`
        : `${teacher} doesn’t list ${technique.toLowerCase()} as a specialty.`;
  };
  const mainProof =
    [topicProof(), styleProof()].filter(Boolean).join(zh ? "" : " ") ||
    (top
      ? zh
        ? "答题结果没有提高任何专项权重，仍按你的目标选择老师。"
        : "Your answers added no extra technique weight. Your study goals still guide the match."
      : zh
        ? "目前没有符合所有条件的老师，练习建议仍然适用。"
        : "No teacher fits all your limits yet. You can still try the practice tip.");
  return (
    <section className="coaching-profile" aria-labelledby={id + "-title"}>
      <div className="profile-summary">
        <div className="profile-type">
          <div className="profile-emblem" aria-hidden="true">
            <Icon size={29} strokeWidth={1.8} />
            <Sparkle size={15} />
            <Sparkle size={9} />
          </div>
          <div>
            <span>
              {profile
                ? zh
                  ? demo
                    ? "Maya 的学习画像"
                    : "你的学习画像"
                  : demo
                    ? "Maya’s coaching profile"
                    : "Your coaching profile"
                : zh
                  ? "根据答题表现"
                  : "Based on your answers"}
            </span>
            <h2 id={id + "-title"}>{title}</h2>
          </div>
          {profile && <p>{profile.text}</p>}
          {!profile && (
            <p>
              {zh
                ? "仅根据答题表现建议练习，你还没有选择讲解方式。"
                : "These tips use your practice answers. You haven’t picked a coaching style."}
            </p>
          )}
        </div>
        <div className="profile-signal">
          <strong>
            <Target size={18} />
            {priority ? `${result.label} · ${technique}` : zh ? "根据你的目标" : "From your goals"}
          </strong>
          {priority ? (
            <p>
              {!priority.misses || priority.correct
                ? result.summary
                : priority.misses > 1
                  ? zh
                    ? "两次都在这里失分。"
                    : "You missed both examples."
                  : zh
                    ? "这道题答错了。"
                    : "One miss so far."}{" "}
              {zh ? "试着" : ""}
              {followUps[priority.item.anchor].aim[index]}
              {zh ? "。" : "."}
            </p>
          ) : (
            <p>
              {gap
                ? zh
                  ? `${tr(gap.skill)}还差 ${gap.shortfall.toFixed(1)} 分达到最低要求。`
                  : `${gap.skill} is ${gap.shortfall.toFixed(1)} below your required minimum.`
                : zh
                  ? "选择一项练习，和老师确认起点。"
                  : "Check your starting point with a teacher."}{" "}
              {zh
                ? "目前只使用了你填写的目标和教法偏好。"
                : "This profile uses your preferences. No practice answers yet."}
            </p>
          )}
          {priority && <IndependentPractice item={priority.item} exam={goals.exam} />}
        </div>
        <div className="profile-proof">
          <strong>
            <BadgeCheck size={18} />
            {zh ? "如何影响推荐" : "How this affects your match"}
          </strong>
          <p>{mainProof}</p>
          <button
            type="button"
            className="text-link profile-toggle no-print"
            aria-controls={id}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? (zh ? "收起依据" : "Hide evidence") : zh ? "查看匹配依据" : "See the evidence"}
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
      <div className="profile-evidence" id={id} hidden={!open}>
        {open && before && (
          <>
            <div>
              <h3>{zh ? "答题依据" : "What your answers showed"}</h3>
              {seen.length ? (
                seen.map((c) => {
                  const insight = finding(c, zh);
                  return (
                    <div key={c.topic} className="profile-observation">
                      <strong>
                        {tr(c.skill)} · {tr(dimensions[c.topic].label)}
                      </strong>
                      <AssessmentGuide item={c.item} exam={goals.exam} compact />
                      <p>
                        {insight.summary} {insight.impact}
                      </p>
                      {c !== priority && <IndependentPractice item={c.item} exam={goals.exam} />}
                      {goals.evidence?.map((signal) => {
                        const q = itemById(signal.item);
                        if (!q || q.topic !== c.topic || signal.correct === null) return null;
                        const Mark = signal.correct ? CircleCheck : Lightbulb;
                        return (
                          <details key={q.id}>
                            <summary>
                              <Mark size={16} />
                              {q.id !== q.anchor
                                ? zh
                                  ? "讲解后"
                                  : "After feedback"
                                : zh
                                  ? "首次作答"
                                  : "First try"}{" "}
                              · {signal.correct ? (zh ? "答对" : "Correct") : zh ? "回顾" : "Review"} ·{" "}
                              {zh ? checkZh[q.id][0] : q.prompt}
                            </summary>
                            <p lang="en">{q.context}</p>
                            <b>
                              {zh ? "最佳答案" : "Best answer"} ·{" "}
                              <span lang="en">{q.choices[q.answer]}</span>
                            </b>
                            <p>{zh ? checkZh[q.id][1] : q.explanation}</p>
                          </details>
                        );
                      })}
                    </div>
                  );
                })
              ) : (
                <p>{zh ? "还没有可分析的练习。" : "No practice responses to assess yet."}</p>
              )}
              <p className="fine">
                {zh
                  ? "这只是解题思路的短练习，不测发音、听辨能力或雅思分数。"
                  : "These short tasks check strategies. They can’t measure pronunciation, listening ability or your IELTS band."}
              </p>
              <AssessmentGuide />
            </div>
            <div>
              <h3>{zh ? "你的教法偏好" : "What you chose"}</h3>
              {profile && (
                <p>
                  <b>
                    {tr(profile.skill)} · {styleName(profile.style, zh)}
                  </b>
                </p>
              )}
              {!!goals.methods?.length && (
                <p>
                  {goals.methods
                    .map(
                      (m) =>
                        tr(methodsText[m]) +
                        (goals.methodPriority === m ? (zh ? "（优先）" : " (priority)") : ""),
                    )
                    .join(" · ")}
                </p>
              )}
              <p>
                {profile
                  ? zh
                    ? "画像来自你选的讲解和练习方式，可以随时修改。名称本身不会给老师加分。"
                    : "Your profile describes the coaching choices you made. You can change them. The name adds no fit points."
                  : zh
                    ? "未指定讲解方式，老师不会获得教法示例加分。"
                    : "You left the explanation style open. No points for a sample were added."}
              </p>
              <button type="button" className="text-link no-print" onClick={refine}>
                {zh ? "调整教法偏好" : "Adjust coaching preferences"}
                <ArrowRight size={15} />
              </button>

              {profile && available.length > 0 && (
                <p className="style-coverage">
                  <strong>
                    {top.canCourse
                      ? zh
                        ? "可约整期课程的老师"
                        : "Course options"
                      : zh
                        ? "可约单节课的老师"
                        : "Single-lesson options"}
                  </strong>
                  {zh
                    ? `符合条件的 ${available.length} 位${tr(profile.skill)}老师中，${matching} 位的讲解符合你的偏好。`
                    : `${matching} of ${available.length} eligible ${profile.skill} ${available.length === 1 ? "teacher" : "teachers"} ${matching === 1 ? "shows" : "show"} your preferred approach.`}
                  {missing > 0 &&
                    (zh
                      ? `${missing} 位暂无这项讲解。`
                      : ` ${missing} ${missing === 1 ? "has" : "have"} no ${profile.skill} reply yet.`)}
                  {!matching &&
                    (zh
                      ? "首课时可以请老师按你喜欢的方式讲一道题。"
                      : " Ask for this approach on one question in your first lesson.")}
                </p>
              )}
              {activeStyle && sample && teaching && top && (
                <details className="profile-sample">
                  <summary>{zh ? `查看 ${teacher} 的讲解示例` : `Read ${teacher}’s sample`}</summary>
                  <small>
                    {top.teacher.sample
                      ? zh
                        ? "演示讲解"
                        : "Demo reply"
                      : zh
                        ? "老师撰写 · 已审核"
                        : "Teacher-written · Reviewed"}{" "}
                    · {tr(sample.skill)} · {styleName(sample.style, zh)}
                  </small>
                  <p lang="en">
                    {teaching.prompt} {teaching.statement}
                  </p>
                  <p>
                    {zh ? "学生回答" : "Student"} · <span lang="en">{teaching.attempt}</span>
                  </p>
                  <b lang={zh && sample.replyZh ? "zh-CN" : "en"}>
                    {zh && sample.replyZh ? sample.replyZh : sample.reply}
                  </b>
                </details>
              )}
              <StyleSources />
            </div>
            <div>
              <h3>{zh ? "比较首选老师" : "Compare the top picks"}</h3>
              <p>
                {zh
                  ? "保留分数、目标、预算和时间等条件，只切换小测结果、讲解和练习偏好。"
                  : "Same scores, targets, budget and schedule. Only the practice results and coaching preferences change."}
              </p>
              {[before, report].map((r, i) => {
                const leader = r.matches[0];
                return (
                  <div className="profile-compare" key={i}>
                    <span>
                      {i
                        ? zh
                          ? "加入答题结果与偏好"
                          : "With your choices"
                        : zh
                          ? "不含小测与教法偏好"
                          : "Without these choices"}
                    </span>
                    <strong>
                      {leader
                        ? `${leader.teacher.name} · ${leader.score}/100`
                        : zh
                          ? "暂无匹配"
                          : "No match"}
                    </strong>
                    {leader && (
                      <span className="profile-price">
                        {leader.canCourse && goals.current !== null
                          ? zh
                            ? `${leader.sessionCount} 节课共 $${leader.courseTotal}`
                            : `$${leader.courseTotal} for ${leader.sessionCount} lessons`
                          : zh
                            ? `单节课 $${leader.teacher.rate}`
                            : `$${leader.teacher.rate} for one lesson`}
                      </span>
                    )}
                  </div>
                );
              })}
              {priority &&
                before.plan.distribution[priority.skill] !==
                  report.plan.distribution[priority.skill] && (
                  <p className="profile-shift">
                    <b>
                      {tr(priority.skill)} · {before.plan.distribution[priority.skill]} →{" "}
                      {report.plan.distribution[priority.skill]}
                    </b>{" "}
                    {zh
                      ? `总课时仍为 ${report.plan.lessons} 节。小测只调整各项的课时分配。`
                      : `of ${report.plan.lessons} lessons. The check changes the lesson mix. The total stays the same.`}
                  </p>
                )}
              {alternative && profile && (
                <div className="profile-alternative">
                  <p>
                    {zh
                      ? `${alternative.teacher.name} 的${tr(profile.skill)}示例采用你选择的「${styleName(profile.style, true)}」。`
                      : `${alternative.teacher.name} uses your preferred style in a ${profile.skill} sample.`}
                  </p>
                  <button
                    type="button"
                    className="text-link no-print"
                    onClick={() => compare(alternative.teacher.id)}
                  >
                    {zh
                      ? `对比 ${firstName(alternative.teacher.name)} · 每节 $${alternative.teacher.rate}`
                      : `Compare ${firstName(alternative.teacher.name)} · $${alternative.teacher.rate} per lesson`}
                    <ArrowRight size={15} />
                  </button>
                </div>
              )}
              {top && before.matches[0]?.teacher.id === top.teacher.id && (
                <p className="fine">
                  {zh ? "两种情况下，这位老师都排在第一。" : "The same teacher leads in both cases."}
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
