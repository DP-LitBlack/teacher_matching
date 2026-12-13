"use client";
import { useId, useLayoutEffect, useRef, useState } from "react";
import { ChevronDown, MessageSquareText } from "lucide-react";
import { hasContact, noteLimit } from "@/lib/lesson-note";
import type { Goals } from "@/lib/model";
import { noteDraft } from "@/lib/lesson-prep";
import { useLanguage } from "./language";

export function LessonNote({
  teacher = false,
  goals,
  value,
  change,
}: {
  teacher?: boolean;
  goals?: Goals | null;
  value: string;
  change: (value: string) => void;
}) {
  const { zh } = useLanguage();
  const id = useId();
  const [expanded, toggle] = useState(!!value);
  const field = useRef<HTMLTextAreaElement>(null);
  const [inserted, setInserted] = useState("");
  const invalid = hasContact(value);
  const placingDraft = useRef(false);
  // Position the caret as soon as the draft is committed. A deferred frame
  // can overwrite a selection the user already made to replace the draft.
  useLayoutEffect(() => {
    if (!placingDraft.current) return;
    placingDraft.current = false;
    const text = field.current;
    if (!text) return;
    text.focus({ preventScroll: true });
    text.setSelectionRange(text.value.length, text.value.length);
    text.scrollIntoView({ block: "nearest" });
  }, [value]);
  const useDraft = (chinese: boolean) => {
    if (!goals || value.trim()) return;
    const suggestion = noteDraft(goals, teacher, chinese);
    placingDraft.current = true;
    change(suggestion);
    setInserted(suggestion);
  };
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
          if (invalid) return;
          toggle(!expanded);
          if (!expanded)
            requestAnimationFrame(() => {
              field.current?.closest(".lesson-note")?.scrollIntoView({ block: "nearest" });
            });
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
            ref={field}
            rows={2}
            maxLength={noteLimit}
            value={value}
            aria-invalid={invalid}
            aria-describedby={id + "-hint"}
            onChange={(e) => change(e.target.value)}
            placeholder={
              goals
                ? zh
                  ? teacher
                    ? "写一条课前准备建议，或使用下方草稿。"
                    : "写下想练的内容，或使用下方草稿。"
                  : teacher
                    ? "Write a preparation tip or use a draft below."
                    : "Share a goal or use a draft below."
                : zh
                  ? teacher
                    ? "例如，请准备一道最近做过的题和你的答案。"
                    : "例如，想请老师帮我找出最近练习中的一个难点。"
                  : teacher
                    ? "For example, bring a practice question and your answer."
                    : "For example, can we review a question I found difficult?"
            }
          />
        </label>
        {goals && !value.trim() && (
          <div
            className="draft-choices"
            role="group"
            aria-label={zh ? "从学习计划生成草稿" : "Start from the lesson plan"}
          >
            <span>{zh ? "参考计划起草" : "Draft from plan"}</span>
            <button type="button" onClick={() => useDraft(false)}>
              {zh ? "英文草稿" : "English draft"}
            </button>
            <button type="button" onClick={() => useDraft(true)}>
              {zh ? "中文草稿" : "Chinese draft"}
            </button>
          </div>
        )}
        {inserted && value === inserted && (
          <div className="draft-choices inserted">
            <span>{zh ? "发送前可编辑" : "Edit before sending"}</span>
            <button
              type="button"
              onClick={() => {
                change("");
                setInserted("");
                field.current?.focus();
              }}
            >
              {zh ? "移除草稿" : "Remove draft"}
            </button>
          </div>
        )}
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
