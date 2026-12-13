"use client";

import { Check, ChevronDown, MessageSquareText } from "lucide-react";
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
  item,
  save,
}: {
  skill: Skill;
  item?: TeachingExample;
  save: (item?: TeachingExample) => void;
}) {
  const { zh, tr } = useLanguage();
  const valid = item && teachingExample.safeParse(item).success;
  const contact = item && (hasContact(item.reply) || hasContact(item.replyZh ?? ""));
  return (
    <details className="example-entry" id={"example-" + skill} name="teaching-example">
      <summary>
        <b>{tr(skill)}</b>
        <span>
          {!item ? (
            zh ? (
              "添加讲解"
            ) : (
              "Add reply"
            )
          ) : valid ? (
            <>
              <Check size={15} />
              {styleName(item.style, zh)}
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
        <p className="example-instruction">
          {zh ? "你会怎么讲解这道题？" : "How would you teach this?"}
        </p>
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
              onClick={() => save({ skill, reply: "", ...item, style })}
            >
              {styleName(style, zh)}
            </button>
          ))}
        </div>
        {item && (
          <>
            <label className="field" htmlFor={"reply-" + skill}>
              {zh ? "英文讲解" : "Reply in English"}
              <textarea
                id={"reply-" + skill}
                value={item.reply}
                maxLength={exampleLimit}
                rows={3}
                aria-describedby={"reply-limit-" + skill}
                placeholder={
                  zh
                    ? "给出一个学生马上可以试试的建议。"
                    : "Give the student one change they can try right away."
                }
                onChange={(e) => save({ ...item, reply: e.target.value })}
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
                onChange={(e) => save({ ...item, replyZh: e.target.value || undefined })}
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
            <div className="example-tools">
              <span>
                {valid
                  ? zh
                    ? "可供审核"
                    : "Ready for review"
                  : zh
                    ? "请完成讲解或移除此项"
                    : "Complete this reply or remove it"}
              </span>
              <button type="button" className="text-link" onClick={() => save()}>
                {zh ? "移除讲解" : "Remove reply"}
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
}: {
  profile: Profile;
  change: (items?: TeachingExample[]) => void;
}) {
  const { zh } = useLanguage();
  const items = profile.demonstrations ?? [];
  const done = items.filter((e) => teachingExample.safeParse(e).success).length;
  if (!profile.skills.length) return null;
  return (
    <details className="example-editor" id="example-editor">
      <summary>
        <MessageSquareText size={21} />
        <span>
          <b>{zh ? "让学生看看你的教法" : "Show how you teach"}</b>
          <small>
            {zh
              ? "选填 · 已完成 " + done + " / " + profile.skills.length + " 项"
              : "Optional · " + done + " of " + profile.skills.length + " replies ready"}
          </small>
        </span>
        <ChevronDown size={19} />
      </summary>
      <p>
        {zh
          ? "每个单项可写一份讲解。学生可先匿名对比，再看老师和价格。获批后，偏好该教法的学生可能会优先匹配到你。"
          : "Write one reply per skill. Students can compare explanations before seeing names and prices. After approval, you can rank higher for learners who prefer your approach."}
      </p>
      <p>
        {zh
          ? "请用自己的话回答，勿填姓名、联系方式或链接。中文译文不会更改授课语言。"
          : "Use your own words. Leave out names, contact details and links. Adding a translation won’t change your teaching languages."}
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
