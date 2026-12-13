import { chinese as cn } from "./i18n/labels";
import { bandLabel, skills, type Goals } from "./model";
import type { Recommendation } from "./course";
import type { MatchReport } from "./match";

// Completion belongs to a particular activity. Changing a price, teacher or
// weekly pace can move the same exercise without invalidating practice.
export function practiceProgress(goals: Goals, plan: Recommendation, completed: string[]) {
  const units = plan.curriculum.flatMap((week) => week.units);
  const visits = new Map<string, number>();
  const done = new Set(completed);
  const items = units.map((unit) => {
    const visit = visits.get(unit.topic) ?? 0;
    visits.set(unit.topic, visit + 1);
    const id = JSON.stringify([1, goals.exam, unit.topic, visit, unit.title]);
    return { id, unit, done: done.has(id) };
  });
  const count = items.filter((v) => v.done).length;
  const next = items.find((v) => !v.done)?.unit;
  const nextWeek = next ? Math.ceil(next.number / goals.pace) : plan.weeks;
  return { items, count, next, nextWeek };
}
export type PracticeProgress = ReturnType<typeof practiceProgress>;

export function scoreChanges(original: Goals, updated: Goals, zh = false) {
  const band = (n: number | null) => (zh ? cn(bandLabel(n)) : bandLabel(n));
  const diffs = skills.flatMap((skill) => {
    const from = original.sections?.[skill],
      to = updated.sections?.[skill];
    if (from === to) return [];
    return [(zh ? cn(skill) : skill) + " " + band(from ?? null) + " → " + band(to ?? null)];
  });
  if (original.current !== updated.current)
    diffs.unshift((zh ? "总分 " : "Overall ") + band(original.current) + " → " + band(updated.current));
  return diffs;
}

export function describeChange(before: MatchReport, after: MatchReport, zh = false) {
  const a = before.matches[0],
    b = after.matches[0];
  const changes: string[] = [];
  const none = zh ? "暂无匹配" : "No match";
  if (a?.teacher.id !== b?.teacher.id)
    changes.push((a?.teacher.name ?? none) + " → " + (b?.teacher.name ?? none));
  if (a && b && a.teacher.id === b.teacher.id && a.score !== b.score)
    changes.push(a.teacher.name + (zh ? " 匹配度 " : " · Fit ") + a.score + " → " + b.score);
  if (before.plan.lessons !== after.plan.lessons)
    changes.push(before.plan.lessons + " → " + after.plan.lessons + (zh ? " 节课" : " lessons"));
  if (before.plan.weeks !== after.plan.weeks)
    changes.push(before.plan.weeks + " → " + after.plan.weeks + (zh ? " 周" : " weeks"));
  if (a?.canCourse && b?.canCourse && a.courseTotal !== b.courseTotal)
    changes.push((zh ? "总价 $" : "$") + a.courseTotal + " → $" + b.courseTotal + (zh ? "" : " total"));
  if (a && b && !a.canCourse && !b.canCourse && a.teacher.rate !== b.teacher.rate)
    changes.push(
      (zh ? "每节 $" : "$") + a.teacher.rate + " → $" + b.teacher.rate + (zh ? "" : " per lesson"),
    );
  if (a && b && a.canCourse !== b.canCourse)
    changes.push(
      zh
        ? b.canCourse
          ? after.plan.limited
            ? "可预约短期冲刺"
            : "可预约完整课程"
          : "仅可预约单节课"
        : b.canCourse
          ? after.plan.limited
            ? "Short sprint available"
            : "Full course available"
          : "Only a single lesson fits",
    );
  return changes.join(" · ") || (zh ? "你的学习计划已更新。" : "Your plan has been updated.");
}
