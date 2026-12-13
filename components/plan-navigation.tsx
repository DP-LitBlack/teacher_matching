"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, CalendarCheck, ChartColumn, NotebookPen, Sparkles } from "lucide-react";
import { useLanguage } from "./language";

type Section = "lessons" | "top-match" | "course-path" | "compare" | "weekly-plan";
const ids: Section[] = ["lessons", "top-match", "course-path", "compare", "weekly-plan"];

// Keep hash routing for pages. A section jump moves keyboard focus as well as the viewport.
export function PlanNavigation({ hasLessons, matched }: { hasLessons: boolean; matched: boolean }) {
  const { zh } = useLanguage();
  const bar = useRef<HTMLElement>(null);
  const [active, setActive] = useState<Section>(hasLessons ? "lessons" : "top-match");
  useEffect(() => {
    const nav = bar.current;
    if (!nav) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const edge = nav.getBoundingClientRect().height + 28;
      let current: Section = hasLessons ? "lessons" : "top-match";
      for (const id of ids) {
        const target = document.getElementById(id);
        if (!target || !nav.querySelector<HTMLElement>('[data-section="' + id + '"]')?.offsetWidth)
          continue;
        if (target.getBoundingClientRect().top <= edge) current = id;
      }
      setActive(current);
    };
    const update = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const sizes = new ResizeObserver(update);
    sizes.observe(nav.parentElement!);
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      sizes.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [hasLessons, matched]);
  const jump = (id: Section) => {
    const el = document.getElementById(id);
    if (!el || !bar.current) return;
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    window.scrollBy({
      top: el.getBoundingClientRect().top - bar.current.offsetHeight - 12,
      behavior: "instant",
    });
    setActive(id);
  };
  const labels = {
    lessons: [CalendarCheck, zh ? "预约" : "Lessons"],
    "top-match": [Sparkles, zh ? (matched ? "匹配" : "建议") : matched ? "Match" : "Options"],
    "course-path": [BookOpen, zh ? "课程" : "Course"],
    compare: [ChartColumn, zh ? "对比" : "Compare"],
    "weekly-plan": [NotebookPen, zh ? "练习" : "Practice"],
  } as const;
  return (
    <nav
      ref={bar}
      className="plan-navigation no-print"
      aria-label={zh ? "学习计划导航" : "Study plan sections"}
    >
      {ids.map((id) => {
        if ((id === "lessons" && !hasLessons) || (id === "compare" && !matched)) return null;
        const [Icon, text] = labels[id];
        return (
          <button
            type="button"
            key={id}
            data-section={id}
            aria-controls={id}
            aria-current={active === id ? "location" : undefined}
            onClick={() => jump(id)}
          >
            <Icon size={17} aria-hidden="true" />
            <span>{text}</span>
            {id === "top-match" && <span className="also-course">{zh ? "与课程" : " & course"}</span>}
          </button>
        );
      })}
    </nav>
  );
}
