"use client";

import { Check, ChevronDown, MessageSquareText } from "lucide-react";
import { useState } from "react";
import { replyPrompts } from "@/lib/teacher-onboarding";
import type { Profile, Skill } from "@/lib/model";
import { teachingExample } from "@/lib/validation";
import { hasContact } from "@/lib/lesson-note";
import {
  exampleLimit,
  exampleMinimum,
  styleName,
  teachingStyles,
  translationMinimum,
  type TeachingExample,
} from "@/lib/teaching-samples";
import { useLanguage } from "./language";
import { TeachingPrompt } from "./teaching-task";

// The same field-level rules govern the step, the preview and server submission.
// Each disclosure can be reopened even after resuming an unfinished draft.
export function invalidExample(profile: Profile) {
  return profile.demonstrations?.find((e) => !teachingExample.safeParse(e).success);
}

export function showInvalidExample(item: TeachingExample) {
  const area = document.getElementById("example-editor") as HTMLDetailsElement | null;
  const section = document.getElementById("example-" + item.skill) as HTMLDetailsElement | null;
  if (area) area.open = true;
  if (section) section.open = true;
  const target =
    item.reply.trim().length < exampleMinimum || hasContact(item.reply) ? "reply-" : "translation-";
  return target + item.skill;
}

function Entry({
  skill,
  item: saved,
  save,
}: {
  skill: Skill;
  item?: TeachingExample;
  save: (item?: TeachingExample) => void;
}) {
  const { zh, tr } = useLanguage();
  // Exploring the choices is free. Only retain the selected approach after
  // the teacher writes something. No empty reply can block an application.
  const [explore, pick] = useState<TeachingExample["style"]>();
  const item =
    saved ?? (explore ? ({ skill, style: explore, reply: "" } as TeachingExample) : undefined);
  const valid = !!saved && teachingExample.safeParse(saved).success;
  function change(next: TeachingExample) {
    pick(next.style);
    save(next.reply.trim() || next.replyZh?.trim() ? next : undefined);
  }
  const contact = item && (hasContact(item.reply) || hasContact(item.replyZh ?? ""));
  return (
    <details className="example-entry" id={"example-" + skill} name="teaching-example">
      <summary>
        <b>{tr(skill)}</b>
        <span>
          {!saved ? (
            zh ? (
              "添加讲解"
            ) : (
              "Add reply"
            )
          ) : valid ? (
            <>
              <Check size={15} />
              {styleName(saved.style, zh)}
            </>
          ) : zh ? (
            "待完成"
          ) : (
            "In progress"
          )}
        </span>
        <ChevronDown size={17} />
      </summary>
      <div>
        <TeachingPrompt skill={skill} />
        <p className="example-instruction">{zh ? "你会先做哪一步？" : "What would you do first?"}</p>
        <div
          className="example-method"
          role="group"
          aria-label={zh ? tr(skill) + "讲解方式" : skill + " feedback style"}
        >
          {teachingStyles.map((style) => (
            <button
              type="button"
              key={style}
              aria-pressed={item?.style === style}
              onClick={() => change({ skill, reply: "", ...item, style })}
            >
              <b>{styleName(style, zh)}</b>
              <span>
                {style === "model"
                  ? zh
                    ? "示范更好的答案"
                    : "Show a better answer"
                  : style === "guide"
                    ? zh
                      ? "用问题点拨学生"
                      : "Ask for the missing clue"
                    : zh
                      ? "让学生分步尝试"
                      : "Set a short exercise"}
              </span>
            </button>
          ))}
        </div>
        {item && (
          <>
            <p className="author-cue" id={"author-cue-" + skill}>
              {replyPrompts[skill][item.style][zh ? 1 : 0]}
            </p>
            <label className="field" htmlFor={"reply-" + skill}>
              {zh ? "英文讲解" : "Reply in English"}
              <textarea
                id={"reply-" + skill}
                value={item.reply}
                maxLength={exampleLimit}
                rows={3}
                lang="en"
                aria-describedby={"author-cue-" + skill + " reply-limit-" + skill}
                placeholder={
                  zh
                    ? "给出一个学生马上可以试试的建议。"
                    : "Give the student one change they can try right away."
                }
                onChange={(e) => change({ ...item, reply: e.target.value })}
              />
              <small id={"reply-limit-" + skill}>
                {zh
                  ? "至少 " + exampleMinimum + " 个字符"
                  : "At least " + exampleMinimum + " characters"}{" "}
                · {item.reply.trim().length} / {exampleLimit}
              </small>
            </label>
            <label className="field" htmlFor={"translation-" + skill}>
              {zh ? "中文译文（选填）" : "Chinese translation (optional)"}
              <textarea
                id={"translation-" + skill}
                value={item.replyZh ?? ""}
                maxLength={exampleLimit}
                aria-describedby={"translation-limit-" + skill}
                rows={2}
                onChange={(e) => change({ ...item, replyZh: e.target.value || undefined })}
              />
              <small id={"translation-limit-" + skill}>
                {zh
                  ? "填写时至少 " + translationMinimum + " 个字符"
                  : "At least " + translationMinimum + " characters if included"}{" "}
                · {item.replyZh?.trim().length ?? 0} / {exampleLimit}
              </small>
            </label>
            {contact && (
              <p role="alert" className="error">
                {zh ? "请删除联系方式和链接。" : "Remove contact details and links."}
              </p>
            )}
            {valid && (
              <details className="anonymous-reply">
                <summary>{zh ? "预览匿名讲解" : "Preview anonymous reply"}</summary>
                <strong>{zh ? "老师的讲解" : "Teacher feedback"}</strong>
                <p lang={zh && item.replyZh ? "zh-CN" : "en"}>
                  {zh && item.replyZh ? item.replyZh : item.reply}
                </p>
                <small>
                  {zh
                    ? "学生先看到题目和回复，选择后才揭晓老师、教法和课价。"
                    : "Students see the task and replies first. Names, approaches and prices appear after their choice."}
                </small>
              </details>
            )}
            <div className="example-tools">
              <span>
                {!saved
                  ? zh
                    ? "可留空，跳过此项。"
                    : "Leave blank to skip."
                  : valid
                    ? zh
                      ? "可供审核"
                      : "Ready for review"
                    : zh
                      ? "请完成讲解或移除此项"
                      : "Complete this reply or remove it"}
              </span>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  pick(undefined);
                  save();
                }}
              >
                {saved ? (zh ? "移除讲解" : "Remove reply") : zh ? "取消选择" : "Clear choice"}
              </button>
            </div>
          </>
        )}
      </div>
    </details>
  );
}

export function ReplyEditor({
  profile,
  change,
  expanded,
}: {
  profile: Profile;
  change: (items?: TeachingExample[]) => void;
  expanded?: boolean;
}) {
  const { zh } = useLanguage();
  const items = profile.demonstrations ?? [];
  const done = items.filter((e) => teachingExample.safeParse(e).success).length;
  if (!profile.skills.length) return null;
  return (
    <details className="example-editor" id="example-editor" open={expanded}>
      <summary>
        <MessageSquareText size={21} />
        <span>
          <b>{zh ? "让学生看看你的教法" : "Show how you teach"}</b>
          <small>
            {items.length > done
              ? zh
                ? "有未完成的讲解"
                : "Unfinished reply"
              : done
                ? zh
                  ? "选填 · 已完成 " + done + " 份"
                  : "Optional · " + done + (done === 1 ? " reply ready" : " replies ready")
                : zh
                  ? "选填 · 回复一道题即可"
                  : "Optional · One short reply is enough"}
          </small>
        </span>
        <ChevronDown size={19} />
      </summary>
      <p>
        {zh
          ? "选一个单项，用英文回复学生。审核员会核对教法和讲解，通过后仅对该单项的教法匹配有效。"
          : "Pick one skill and reply in English. A reviewer checks the approach against your words. An approved reply can improve a match for that skill only."}
      </p>
      <p>
        {zh
          ? "学生可以匿名对比讲解。请勿填写姓名、联系方式或链接。"
          : "Students can compare replies anonymously. Leave out names, contact details and links."}
      </p>
      {profile.skills.map((skill) => (
        <Entry
          key={skill}
          skill={skill}
          item={items.find((e) => e.skill === skill)}
          save={(item) => {
            const next = items.filter((e) => e.skill !== skill);
            if (item) next.push(item);
            change(next.length ? next : undefined);
          }}
        />
      ))}
    </details>
  );
}
