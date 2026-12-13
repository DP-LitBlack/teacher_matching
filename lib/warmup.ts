import type { Goals } from "./model";
import { recommend } from "./course";
import { dimensions } from "./learning";
import { practiceZh } from "./i18n/training";
import { questions, applicable } from "./questions";

// Start from the original request, the same source as the teacher's brief.
// A warm-up is private practice. It never becomes assessment evidence.
export function lessonWarmup(goals: Goals, zh = false) {
  const first = recommend(goals, zh).curriculum[0].units[0];
  const seen = new Set(goals.evidence?.map((s) => s.item));
  const question = questions.find(
    (q) => q.topic === first.topic && applicable(q, goals) && !seen.has(q.id),
  );
  const check = zh ? practiceZh[first.topic].check : dimensions[first.topic].checkpoint;
  return { first, question, check };
}
