"use client";

import { Check, Pencil } from "lucide-react";
import { languageList } from "@/lib/i18n/labels";
import type { Teacher } from "@/lib/model";
import { sampleFor, styleName } from "@/lib/teaching-samples";
import { useLanguage } from "./language";

export function ApplicationSummary({
  teacher,
  compact,
  drafted,
  editIntro,
  editTeaching,
}: {
  teacher: Teacher;
  compact: boolean;
  drafted: boolean;
  editIntro: () => void;
  editTeaching: () => void;
}) {
  const { zh, tr, teacherBio } = useLanguage();
  const examples = teacher.skills.map((skill) => sampleFor(teacher, skill)).filter((s) => !!s);
  const summary = (
    <section className="application-summary">
      <h2 tabIndex={-1}>{zh ? "学生会看到什么" : "What students will see"}</h2>
      <strong>
        {teacher.name} · ${teacher.rate} {zh ? "/ 50 分钟" : "/ 50 min"}
      </strong>
      <p>
        {teacher.exams.map(tr).join(" · ")} · {teacher.skills.map(tr).join(" · ")}
      </p>
      <p>
        {zh ? "授课语言" : "Languages"} · {languageList(teacher.languages, zh)}
      </p>
      <div className="summary-intro">
        <b>
          {drafted
            ? zh
              ? "根据教学信息起草的简介"
              : "Draft from your teaching details"
            : zh
              ? "个人简介"
              : "Introduction"}
        </b>
        <p>{teacherBio(teacher)}</p>
        {teacher.bioZh && (
          <details>
            <summary>{zh ? "查看主要简介" : "Read the Chinese version"}</summary>
            <p lang={zh ? undefined : "zh-CN"}>{zh ? teacher.bio : teacher.bioZh}</p>
          </details>
        )}
        <button type="button" className="text-link" onClick={editIntro}>
          <Pencil size={14} />
          {zh ? "编辑简介" : "Edit introduction"}
        </button>
      </div>
      <div className="summary-examples">
        {examples.length ? (
          <>
            {examples.map((e) => (
              <span key={e.skill}>
                <Check size={16} />
                {tr(e.skill)} · {styleName(e.style, zh)}
              </span>
            ))}
            <p>
              {zh
                ? "每份讲解只参与对应单项的教法匹配。"
                : "Each reply counts toward style matching only in its own skill."}
            </p>
          </>
        ) : (
          <p>
            {zh
              ? "未添加讲解。学生仍可根据科目、课价和时间匹配到你。"
              : "No sample yet. Students can still match with you by skill, price and availability."}
          </p>
        )}
        <button type="button" className="text-link" onClick={editTeaching}>
          {zh ? "修改教学信息" : "Edit teaching details"}
        </button>
      </div>
    </section>
  );
  if (!compact) return summary;
  return (
    <details className="check-existing">
      <summary>{zh ? "核对简介和讲解示例" : "Check introduction and replies"}</summary>
      {summary}
    </details>
  );
}
