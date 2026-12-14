"use client";

import { useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  BookOpenCheck,
  Check,
  Eye,
  Headphones,
  Mic2,
  PenLine,
  RotateCcw,
} from "lucide-react";
import { referenceFor } from "@/lib/assessment-guide";
import { trials } from "@/lib/independent-practice";
import type { Goals } from "@/lib/model";
import { skillOf, type Item } from "@/lib/questions";
import { useLanguage } from "./language";
import { Dialog } from "./shared";

type Context = { item: Item; exam: Goals["exam"] };
const icons = { Writing: PenLine, Speaking: Mic2, Listening: Headphones, Reading: BookOpenCheck };

export function IndependentPractice({ item, exam }: Context) {
  const { zh } = useLanguage();
  const [open, setOpen] = useState(false);
  const Icon = icons[skillOf(item)];
  return (
    <>
      <button
        type="button"
        className="text-link try-solo no-print"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon size={16} aria-hidden="true" />
        {zh ? "不看选项，自己试试" : "Try it without choices"}{" "}
        <ArrowRight size={15} aria-hidden="true" />
      </button>
      {open &&
        createPortal(
          <PracticeDialog key={item.anchor} item={item} exam={exam} close={() => setOpen(false)} />,
          document.body,
        )}
    </>
  );
}

// The draft and self-review live inside this dialog only. They cannot be
// mistaken for a scored answer or become part of a booking or local plan.
function PracticeDialog({ item, exam, close }: Context & { close: () => void }) {
  const { zh, tr } = useLanguage();
  const i = zh ? 1 : 0;
  const task = trials[item.anchor];
  const { area, reference, target } = referenceFor(item, exam, zh);
  const speak = area === "Speaking";
  const id = useId();
  const review = useRef<HTMLHeadingElement>(null);
  const entry = useRef<HTMLTextAreaElement>(null);
  const [revealed, setRevealed] = useState(false);
  const [checked, setChecked] = useState([false, false]);
  const [draft, setDraft] = useState("");
  const [explain, setExplain] = useState(false);
  const done = checked.every(Boolean);
  const Icon = icons[area];
  return (
    <Dialog title={zh ? "独立练习" : "Try it without choices"} wide onClose={close}>
      <div className="solo-exercise">
        <div className="solo-focus">
          <Icon size={17} />
          {tr(area)} · {reference}
        </div>
        <h3>{target}</h3>
        <div className="solo-prompt" lang="en">
          {task.source}
        </div>
        <p className="solo-instruction">{task.instruction[i]}</p>
        <label htmlFor={id}>
          {speak
            ? zh
              ? "口头作答，可选填笔记"
              : "Answer aloud, with optional notes"
            : zh
              ? "你的答案（选填）"
              : "Your answer (optional)"}
        </label>
        <textarea
          id={id}
          aria-describedby={id + "-private"}
          ref={entry}
          value={draft}
          rows={2}
          maxLength={600}
          spellCheck={false}
          autoCorrect="off"
          autoComplete="off"
          placeholder={zh ? "可以在这里用英文写下思路" : "Write your thoughts in English here"}
          onChange={(e) => setDraft(e.currentTarget.value)}
        />
        <small id={id + "-private"}>
          {speak ? (zh ? "不会开启麦克风。" : "No microphone is used. ") : null}
          {zh
            ? "关闭后文字消失。练习不评分，不影响匹配。"
            : "Text clears on close. This self-check is ungraded and leaves your match unchanged."}
        </small>
        {!revealed ? (
          <button
            type="button"
            className="button primary compact"
            onClick={() => {
              setRevealed(true);
              requestAnimationFrame(() => {
                review.current?.focus({ preventScroll: true });
                review.current?.scrollIntoView({ block: "start" });
              });
            }}
          >
            <Eye size={17} />
            {zh ? "对照示例" : "Compare with an example"}
          </button>
        ) : (
          <div className="solo-review">
            <h4 ref={review} tabIndex={-1}>
              {zh ? "参考示例" : "One possible answer"}
            </h4>
            <blockquote lang="en">{task.example}</blockquote>
            <fieldset>
              <legend>{zh ? "回看自己的回答，勾选做到的部分" : "Which of these did you do?"}</legend>
              {task.checks.map((point, n) => (
                <label key={n}>
                  <input
                    type="checkbox"
                    checked={checked[n]}
                    onChange={() => setChecked((old) => old.map((v, k) => (k === n ? !v : v)))}
                  />
                  <span>{point[i]}</span>
                </label>
              ))}
            </fieldset>
            <p role="status" className="solo-reflection">
              {done ? (
                <>
                  <Check size={18} />
                  {zh
                    ? "再换一道新题，试着不看示例独立完成。"
                    : "Next, ask your teacher for a fresh task and try it without a model."}
                </>
              ) : !checked.some(Boolean) ? (
                zh ? (
                  "如果还不确定，先找出示例中符合第一点的词句。"
                ) : (
                  "Unsure? Find the words in the example that meet the first check."
                )
              ) : zh ? (
                "再改一次，只关注还没勾选的那一点。"
              ) : (
                "Revise once, focusing on the unchecked point."
              )}
            </p>
            <button
              className="text-link solo-why"
              type="button"
              aria-expanded={explain}
              onClick={() => setExplain(!explain)}
            >
              {zh ? "我该怎样解释思路？" : "How can I explain my reasoning?"}
            </button>
            {explain && (
              <p>
                {zh
                  ? "试着补全这句话：“我选用……这个细节，因为它说明了……” 如果去掉这处细节，意思会怎样变化？"
                  : "Try finishing “I used this detail because it shows …” What would change if you took the detail out?"}
              </p>
            )}
            <button
              className="button secondary compact"
              type="button"
              onClick={() => {
                setRevealed(false);
                setChecked([false, false]);
                setExplain(false);
                entry.current?.focus({ preventScroll: true });
                entry.current?.closest("dialog")?.scrollTo({ top: 0 });
              }}
            >
              <RotateCcw size={16} />
              {zh ? "隐藏示例并修改" : "Hide example and revise"}
            </button>
          </div>
        )}
      </div>
    </Dialog>
  );
}

export function FirstLessonCheck({ item, exam }: Context) {
  const { zh } = useLanguage();
  const { area, reference, target } = referenceFor(item, exam, zh);
  return (
    <details className="first-lesson-check">
      <summary>{zh ? "课堂独立验证" : "Check independent work"}</summary>
      <div>
        <strong>
          {reference} · {target}
        </strong>
        <p>
          {area === "Listening"
            ? zh
              ? "只将引号内的内容朗读一遍，不展示文字稿。请学生复述决定答案的词句。"
              : "Read the quoted text aloud once without showing it. Ask which words decided the answer."
            : area === "Speaking"
              ? zh
                ? "先听学生独立口头回答，再追问一个细节。"
                : "Listen to an unaided spoken response, then ask about one detail."
              : area === "Writing"
                ? zh
                  ? "请学生独立写一句话，再请对方解释为什么这样写。"
                  : "Ask for one sentence without a model, then ask the student to explain their choices."
                : zh
                  ? "让学生独立阅读作答，再指出支持答案的原文。"
                  : "Have the student read, respond and point to the words that justify the answer."}
        </p>
        <blockquote lang="en">{trials[item.anchor].lesson}</blockquote>
        <p className="lesson-evidence">
          <b>{zh ? "核对要点" : "What to look for"}</b> · {trials[item.anchor].lookFor[zh ? 1 : 0]}
        </p>
        <p>
          {zh
            ? "记录能否独立完成。若需提示，指出一个关键线索，稍后换题再试。"
            : "Note what the student can do independently. If they need help, give one cue and check again later with new material."}
        </p>
      </div>
    </details>
  );
}
