"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, BookOpen, ChevronRight, CircleHelp } from "lucide-react";
import { readings, scoringUrl, referenceFor } from "@/lib/assessment-guide";
import type { Goals } from "@/lib/model";
import type { Item } from "@/lib/questions";
import { useLanguage } from "./language";
import { Dialog } from "./shared";

function External({ url, text }: { url: string; text: string }) {
  return (
    <a href={url} target="_blank" rel="noreferrer noopener">
      {text}
      <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  );
}

type GuideProps = { item?: Item; exam?: Goals["exam"]; compact?: boolean };

export function AssessmentGuide({ item, exam = "Undecided", compact = false }: GuideProps) {
  const { zh, tr } = useLanguage();
  const i = zh ? 1 : 0;
  const [open, setOpen] = useState(false);
  const ref = item && referenceFor(item, exam, zh);
  const label = ref ? ref.reference : zh ? "小测原理与研究依据" : "How the check works & sources";

  return (
    <>
      <button
        type="button"
        className={"assessment-link no-print" + (compact ? " compact-reference" : "")}
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
      >
        {ref ? <BookOpen size={16} aria-hidden="true" /> : <CircleHelp size={16} aria-hidden="true" />}
        <span>{label}</span>
        {ref && <ChevronRight size={15} aria-hidden="true" />}
      </button>
      {open &&
        createPortal(
          <Dialog title={zh ? "小测原理与依据" : "About this check"} wide onClose={() => setOpen(false)}>
            <div className="assessment-guide">
              {ref && (
                <div className="criterion-card">
                  <span>
                    {tr(ref.area)} · {ref.applies}
                  </span>
                  <h3>{ref.target}</h3>
                  <p>
                    {ref.category} · <b>{ref.reference}</b>
                  </p>
                  <p>{ref.limit}</p>
                  <div className="criterion-sources">
                    <External
                      url={ref.url}
                      text={
                        ref.alternate
                          ? zh
                            ? "雅思学术类阅读"
                            : "IELTS Academic Reading"
                          : zh
                            ? "雅思官方说明"
                            : "Official IELTS guide"
                      }
                    />
                    {ref.alternate && (
                      <External
                        url={ref.alternate}
                        text={zh ? "雅思培训类阅读" : "IELTS General Training Reading"}
                      />
                    )}
                  </div>
                </div>
              )}
              <div className="method-block">
                <h3>{zh ? "我们怎样解读你的答案" : "How we read your answers"}</h3>
                <ol>
                  <li>
                    <b>{zh ? "先独立作答。" : "Try it on your own. "}</b>
                    {zh
                      ? "我们从你的目标和优先单项选题。几个方向都适合时，我们也会考虑哪些题能帮助你区分老师的专长。"
                      : "Your priorities and goals guide the questions. Where teachers’ specialties differ, we can check a technique that helps you choose between them."}
                  </li>
                  <li>
                    <b>{zh ? "换题再试。" : "Apply the feedback. "}</b>
                    {zh
                      ? "答对后换一项技巧。首次答错后，如还有题，会换个情境考查同一技巧。看过提示后答对，仍值得独立验证。"
                      : "A correct answer moves you on. If you miss the first example, we offer a second one when there’s a question left. A successful retry still needs an independent check."}
                  </li>
                  <li>
                    <b>{zh ? "再定练习重点。" : "Choose a practice focus. "}</b>
                    {zh
                      ? "一次失误是初步线索。两次都错会更重视相关专长。一对一错不额外加权。小测可能调整课时分配和首选老师，课时总数不变。"
                      : "One miss is a clue. Missing both examples gives that skill more weight. Getting one right and one wrong adds none. The teacher and lesson mix can change. The total lesson count stays the same."}
                  </li>
                </ol>
                <p>
                  {zh
                    ? "教法画像概括你选的讲解和练习方式，可随时修改。匹配分反映偏好与条件的契合程度，无法预测提分概率。"
                    : "Your coaching profile reflects preferences you can change. A fit score describes the match to your needs. It cannot predict the chance of a band gain."}
                </p>
              </div>
              <div className="method-limit">
                <strong>{zh ? "独立备考工具" : "Independent practice tool"}</strong>
                <p>
                  {zh
                    ? "Bandwise 原创练习仅供备考规划，未经雅思官方认证。题目用文字呈现，无法评估实际听力、发音或雅思分数。以下研究启发了设计，尚未验证本平台的题目和匹配算法。"
                    : "Bandwise wrote these text exercises for planning. They cannot measure listening, pronunciation or your band. IELTS has not endorsed this check. The studies below informed the design and did not validate our questions or ranking."}
                </p>
                <External
                  text={zh ? "雅思官方评分说明" : "How IELTS scores the test"}
                  url={scoringUrl}
                />
              </div>
              <div className="reading-list">
                <h3>{zh ? "研究如何影响设计" : "Research behind the design"}</h3>
                {readings.map((s) => (
                  <article key={s.url}>
                    <h4>{s.title[i]}</h4>
                    <p>{s.note[i]}</p>
                    <External url={s.url} text={s.label} />
                  </article>
                ))}
                <small>{zh ? "文献为英文，在新标签页打开。" : "Sources open in a new tab."}</small>
              </div>
            </div>
          </Dialog>,
          document.body,
        )}
    </>
  );
}
