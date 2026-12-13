"use client";

import { useLanguage } from "./language";
import { PenLine } from "lucide-react";
import type { Skill, Profile } from "@/lib/model";
import { sampleFor, styleName, teachingTasks } from "@/lib/teaching-samples";

export function TeachingPrompt({ skill }: { skill: Skill }) {
  const { zh } = useLanguage();
  const item = teachingTasks[skill];
  const [before, after] = item.attempt.split(item.highlight);
  return (
    <div className="teaching-prompt">
      <div className="prompt-caption">
        <PenLine size={16} />
        {item.label[zh ? 1 : 0]}
      </div>
      <p lang="en">{item.prompt}</p>
      {item.statement && (
        <p className="prompt-statement" lang="en">
          {item.statement}
        </p>
      )}
      <div className="prompt-answer">
        <small>{zh ? "学生作答" : "Student answer"}</small>
        <span lang="en">
          {before}
          <mark>{item.highlight}</mark>
          {after}
        </span>
      </div>
    </div>
  );
}

export function PublishedReplies({ profile, review = false }: { profile: Profile; review?: boolean }) {
  const { zh, tr } = useLanguage();
  const samples = profile.skills.map((skill) => sampleFor(profile, skill)).filter((v) => !!v);
  if (!samples.length) return null;
  return (
    <details className="published-replies" open={review || undefined}>
      <summary>
        {zh ? "看看这位老师怎么讲" : "See how this teacher explains it"} <span>{samples.length}</span>
      </summary>
      {samples.map(({ skill, style, reply, replyZh }) => (
        <div className="published-example" key={skill}>
          <TeachingPrompt skill={skill} />
          <div>
            <b>
              {tr(skill)} · {styleName(style, zh)}
            </b>
            {(review || !zh || !replyZh) && <p lang="en">{reply}</p>}
            {replyZh && (review || zh) && <p lang="zh-Hans">{replyZh}</p>}
            {zh && !review && replyZh && (
              <details>
                <summary>查看英文原文</summary>
                <p lang="en">{reply}</p>
              </details>
            )}
          </div>
        </div>
      ))}
    </details>
  );
}
