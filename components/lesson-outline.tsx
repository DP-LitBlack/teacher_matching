"use client";

import { useId, useState } from "react";
import { ChevronDown, Clock3 } from "lucide-react";
import type { Goals } from "@/lib/model";
import { lessonOutline } from "@/lib/lesson-prep";
import { useLanguage } from "./language";

export function LessonOutline({ goals, collapsible = false }: { goals: Goals; collapsible?: boolean }) {
  const { zh } = useLanguage();
  const [open, setOpen] = useState(!collapsible);
  const id = useId();
  const label = zh ? "50 分钟首课建议" : "Suggested 50-minute lesson";
  return (
    <div className="session-outline">
      {collapsible ? (
        <button
          type="button"
          className="text-link outline-toggle"
          aria-controls={id}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Clock3 size={16} />
          {label}
          <ChevronDown size={16} />
        </button>
      ) : (
        <div className="outline-label">
          <Clock3 size={16} />
          {label}
        </div>
      )}
      <ol id={id} hidden={!open}>
        {open &&
          lessonOutline(goals, zh).map((step, i) => (
            <li key={i}>
              <span>
                {step.minutes}
                {zh ? " 分钟" : " min"}
              </span>
              <div>
                <b>{step.title}</b>
                <p>{step.text}</p>
              </div>
            </li>
          ))}
      </ol>
    </div>
  );
}
