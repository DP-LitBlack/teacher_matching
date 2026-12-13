"use client";
import { useId, useState } from "react";
import { ChevronDown, MessageSquareText } from "lucide-react";
import { hasContact, noteLimit } from "@/lib/lesson-note";
import { useLanguage } from "./language";

export function LessonNote({
  teacher = false,
  value,
  change,
}: {
  teacher?: boolean;
  value: string;
  change: (value: string) => void;
}) {
  const { zh } = useLanguage();
  const id = useId();
  const [expanded, toggle] = useState(!!value);
  const invalid = hasContact(value);
  const label = zh
    ? teacher
      ? "首课准备建议"
      : "给老师的留言"
    : teacher
      ? "Preparation for the student"
      : "Note to your teacher";
  return (
    <div className="lesson-note">
      <button
        className="text-link"
        type="button"
        onClick={() => {
          if (!invalid) toggle(!expanded);
        }}
        aria-expanded={expanded || invalid}
        aria-disabled={invalid}
        aria-controls={id}
      >
        <MessageSquareText size={17} />
        {label}
        <span>{value.trim() ? (zh ? "已填写" : "Added") : zh ? "选填" : "Optional"}</span>
        <ChevronDown size={17} />
      </button>
      <div id={id} hidden={!expanded && !invalid}>
        <label>
          {zh
            ? teacher
              ? "学生课前可以准备什么？"
              : "你希望首节课解决什么问题？"
            : teacher
              ? "What should the student bring?"
              : "What would you like to work on first?"}
          <textarea
            rows={2}
            maxLength={noteLimit}
            value={value}
            aria-invalid={invalid}
            aria-describedby={id + "-hint"}
            onChange={(e) => change(e.target.value)}
            placeholder={
              zh
                ? teacher
                  ? "例如，请带一篇近期写的议论文。"
                  : "例如，我写作时很难用例子支撑观点。"
                : teacher
                  ? "For example, bring a recent essay for us to review."
                  : "For example, I struggle to support my ideas with examples."
            }
          />
        </label>
        <div className="note-hint" id={id + "-hint"}>
          <span>
            {zh
              ? (teacher ? "接受后学生可见。" : "随预约发给老师。") + "请勿填写联系方式或链接。"
              : (teacher ? "Shared on acceptance. " : "Shared with the teacher. ") +
                "Leave out contact details and links."}
          </span>
          <span>
            {value.length}/{noteLimit}
          </span>
        </div>
        {invalid && (
          <p className="error" role="alert">
            {zh ? "请删除留言中的联系方式和链接。" : "Remove contact details and links to continue."}
          </p>
        )}
      </div>
      {!expanded && !invalid && value.trim() && (
        <p className="note-content" dir="auto">
          {value.trim()}
        </p>
      )}
    </div>
  );
}
