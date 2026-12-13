"use client";
import { useLanguage } from "./language";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronRight, Scale, X } from "lucide-react";
import { languageList } from "@/lib/i18n/labels";
import { type Teacher, type Skill } from "@/lib/model";
import { sampleFor, styleName } from "@/lib/teaching-samples";
import { TeachingPrompt } from "./teaching-task";
import { dimensions, stageLabels, teacherMethods } from "@/lib/learning";
import { packageLabel } from "@/lib/match";
import { compareOffers, teacherOffer, type TeacherOffer } from "@/lib/offers";
import { Portrait, Select, useMarket } from "./shared";

type Props = { listing: Teacher[]; rank: Map<string, number>; close: () => void };
export function ComparePair({ listing, rank, close }: Props) {
  const { localeSlot, localeZone, tr, zh } = useLanguage();

  const { goals, zone, now, account, busy, view } = useMarket();
  const [selection, select] = useState([listing[0].id, listing[1].id]);
  const first = listing.find((t) => t.id === selection[0]) ?? listing[0];
  const rest = listing.filter((t) => t !== first);
  const second = rest.find((t) => t.id === selection[1]) ?? rest[0];
  const displayZone = goals?.zone ?? zone;
  const offers = useMemo(
    () =>
      [first, second].map((t) => teacherOffer(t, goals, now, busy, zone, account?.application?.id, zh)),
    [first, second, goals, now, busy, zone, account, zh],
  );
  const section = useRef<HTMLElement>(null);
  useEffect(() => {
    section.current?.focus({ preventScroll: true });
    section.current?.scrollIntoView({ block: "start" });
  }, []);
  const row = (label: string, value: (o: TeacherOffer) => ReactNode) => (
    <div className="pair-row">
      <dt>{tr(label)}</dt>
      {offers.map((o) => (
        <dd key={o.teacher.id}>
          <span className="visually-hidden">{o.teacher.name}. </span>
          {value(o) || (zh ? "未填写" : "Not listed")}
        </dd>
      ))}
    </div>
  );
  return (
    <section className="pair" tabIndex={-1} ref={section} aria-labelledby="pair-title">
      <div className="pair-top">
        <h2 id="pair-title">
          <Scale size={22} />
          {zh
            ? goals
              ? "按我的计划对比"
              : "对比老师"
            : goals
              ? "Compare for my plan"
              : "Compare teachers"}
        </h2>
        <button
          type="button"
          className="icon-button"
          aria-label={zh ? "关闭对比" : "Close comparison"}
          onClick={close}
        >
          <X size={19} />
        </button>
      </div>
      <div className="pair-people">
        {offers.map(({ teacher: t }, i) => (
          <div key={i}>
            <Portrait teacher={t} />
            <div>
              {listing.length > 2 ? (
                <Select
                  aria-label={
                    zh
                      ? i === 0
                        ? "第一位老师"
                        : "第二位老师"
                      : i === 0
                        ? "First teacher"
                        : "Second teacher"
                  }
                  value={t.id}
                  onChange={(e) =>
                    select(i === 0 ? [e.target.value, second.id] : [first.id, e.target.value])
                  }
                >
                  {listing.map((candidate) => (
                    <option
                      value={candidate.id}
                      key={candidate.id}
                      disabled={candidate === offers[1 - i].teacher}
                    >
                      {candidate.name}
                    </option>
                  ))}
                </Select>
              ) : (
                <strong>{t.name}</strong>
              )}
              <button
                type="button"
                className="text-link"
                aria-label={zh ? `查看资料 · ${t.name}` : "View profile for " + t.name}
                onClick={() => view(t)}
              >
                {zh ? "查看资料" : "View profile"} <ChevronRight size={15} />
              </button>
            </div>
          </div>
        ))}
      </div>
      <p role="status" className="pair-conclusion">
        {compareOffers(offers, goals, rank, zh)}
      </p>
      <PairExamples first={first} second={second} key={first.id + ":" + second.id} />
      <dl>
        {goals &&
          row("Fit for your plan", (o) => (
            <>
              <strong className={o.match ? "in-range" : "over-limit"}>
                {zh
                  ? o.match
                    ? o.match.canCourse
                      ? o.match.score + "/100 · " + tr(packageLabel(o.match))
                      : o.goals?.lessonFocus
                        ? "仅限" + tr(o.goals.lessonFocus) + "单节课"
                        : o.match.score + "/100 · 单节课"
                    : o.mine
                      ? "我的资料"
                      : "不符合计划"
                  : o.match
                    ? o.match.canCourse
                      ? o.match.score + "/100 · " + packageLabel(o.match)
                      : o.goals?.lessonFocus
                        ? o.goals.lessonFocus + " lesson only"
                        : o.match.score + "/100 · Single lesson"
                    : o.mine
                      ? "Your profile"
                      : "Outside your plan"}
              </strong>
              <span>{o.reason || o.match?.caveats[0] || o.match?.reasons[0]}</span>
            </>
          ))}
        {row("Cost in USD", (o) => (
          <>
            <strong>{zh ? `$${o.teacher.rate} / 50 分钟` : <>${o.teacher.rate} / 50 min</>}</strong>
            {o.match?.canCourse && (
              <span>
                {zh ? (
                  `${o.match.sessionCount} 节共 $${o.match.courseTotal}`
                ) : (
                  <>
                    ${o.match.courseTotal} for {o.match.sessionCount} lessons
                  </>
                )}
              </span>
            )}
          </>
        ))}
        {row("Suggested time", (o) =>
          o.suggestion
            ? localeSlot(o.suggestion, displayZone)
            : o.independent
              ? tr("Outside your plan")
              : tr("No openings"),
        )}
        {row("Skills in order", (o) => o.teacher.skills.map(tr).join(" · "))}
        {row("Specialties", (o) =>
          o.teacher.expertise?.map((k) => tr(dimensions[k].label)).join(zh ? "、" : ", "),
        )}
        {row("Feedback", (o) =>
          o.teacher.methods?.map((k) => tr(teacherMethods[k])).join(zh ? "、" : ", "),
        )}
        {row("Starting bands", (o) => o.teacher.levels?.map((k) => tr(stageLabels[k])).join(" · "))}
        {row("IELTS tests", (o) => o.teacher.exams.map(tr).join(zh ? "、" : ", "))}
        {row(
          "Experience",
          (o) =>
            tr(o.teacher.qualification) +
            " · " +
            o.teacher.years +
            (zh ? " 年教龄" : o.teacher.years === 1 ? " year" : " years"),
        )}
        {row("Languages", (o) => languageList(o.teacher.languages, zh))}
      </dl>
      <div className="pair-foot">
        <p className="fine">
          {zh ? (
            `${first.sample ? "示例资料 · " : ""}时间按${localeZone(displayZone)}时区显示。${goals ? "匹配度根据你的偏好计算。" : "完成问卷，查看个人匹配度和课程总价。"}`
          ) : (
            <>
              {first.sample ? "Sample profiles · " : ""}Times in {localeZone(displayZone)}.{" "}
              {goals
                ? "Fit points reflect your preferences."
                : "Take the quiz for a personal fit score and course price."}
            </>
          )}
        </p>
        <a href={goals ? "#plan" : "#quiz"} className="text-link">
          {zh ? (goals ? "我的计划" : "开始匹配") : goals ? "My plan" : "Get matched"}{" "}
          <ChevronRight size={16} />
        </a>
      </div>
    </section>
  );
}

function PairExamples({ first, second }: { first: Teacher; second: Teacher }) {
  const { zh, tr } = useLanguage();
  const { view } = useMarket();
  const [selected, pick] = useState<Skill>();
  const shared = first.skills.filter((s) => sampleFor(first, s) && sampleFor(second, s));
  const skill = selected && shared.includes(selected) ? selected : shared[0];
  if (!skill) return null;
  const replies = [first, second].map((t) => ({ t, sample: sampleFor(t, skill)! }));
  const translated = zh && replies.every(({ sample }) => sample.replyZh);
  return (
    <details className="pair-examples">
      <summary>{zh ? "对比两位老师对同一道题的讲解" : "Read their feedback on the same answer"}</summary>
      {shared.length > 1 && (
        <div role="group" className="example-method" aria-label={zh ? "讲解示例单项" : "Example skill"}>
          {shared.map((s) => (
            <button type="button" key={s} aria-pressed={s === skill} onClick={() => pick(s)}>
              {tr(s)}
            </button>
          ))}
        </div>
      )}
      <div className="pair-explanations">
        <TeachingPrompt skill={skill} />
        {replies.map(({ t, sample }) => (
          <div key={t.id}>
            <b>{t.name}</b>
            <small>{styleName(sample.style, zh)}</small>
            <p lang={translated ? "zh-Hans" : "en"}>{translated ? sample.replyZh : sample.reply}</p>
            <button type="button" className="text-link" onClick={() => view(t)}>
              {zh ? "查看时间" : "See times"} · ${t.rate} {zh ? "/ 50 分钟" : "/ 50 min"}{" "}
              <ChevronRight size={15} aria-hidden="true" />
              <span className="visually-hidden">{t.name}</span>
            </button>
          </div>
        ))}
      </div>
    </details>
  );
}
