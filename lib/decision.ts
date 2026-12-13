import { methods, type Method } from "./learning";
import { comparisonSearch, type MatchReport, type RankedTeacher } from "./match";
import type { Goals, Catalog } from "./model";

export interface DecisionOption {
  method: Method;
  goals: Goals;
  winner: RankedTeacher;
}
export const decisionQuestion: Record<Method, string> = {
  marking: "Show me exactly how to improve a paragraph I wrote.",
  mock: "Run a mock interview and tell me where I lose fluency.",
  live: "Pause during a task and correct me as I go.",
  homework: "Give me a practice task to complete between lessons.",
  timed: "Coach me through a timed exercise under exam conditions.",
  conversation: "Get me speaking naturally with guided conversation.",
};

// Ask only when two alternate answers can demonstrably change the course
// teacher. Never relax hard limits or discard a learner's stated preference.
export function decisionOptions(
  goals: Goals,
  report: MatchReport,
  catalog: Catalog,
  now: number,
): DecisionOption[] | null {
  const [first, second] = report.matches;
  if (
    !first?.canCourse ||
    !second?.canCourse ||
    first.precise - second.precise > 5 ||
    goals.lessonFocus ||
    goals.methodPriority ||
    goals.methods?.length === 1
  )
    return null;
  const existing = goals.methods?.length === 2;
  const { Writing, Speaking } = report.plan.distribution;
  const viable = (existing ? goals.methods! : methods).filter((method) => {
    if (method === "mock" || method === "conversation") return Speaking > 0;
    if (method === "marking") return Writing > 0;
    return true;
  });
  const uniqueTo = (a: RankedTeacher, b: RankedTeacher) =>
    viable.filter((m) => a.teacher.methods?.includes(m) && !b.teacher.methods?.includes(m));
  const a = uniqueTo(first, second);
  const b = uniqueTo(second, first);
  if (!a.length || !b.length) return null;
  const compare = comparisonSearch(catalog, now);
  const evaluate = (method: Method): DecisionOption => {
    const next = existing ? { ...goals, methodPriority: method } : { ...goals, methods: [method] };
    const updated = compare(next);
    return { method, goals: next, winner: updated.matches[0] };
  };
  const leadFor = (choices: readonly Method[], teacher: RankedTeacher) => {
    for (const choice of choices) {
      const result = evaluate(choice);
      if (result.winner?.canCourse && result.winner.teacher.id === teacher.teacher.id) return result;
    }
  };
  const left = leadFor(a, first);
  if (!left) return null;
  const right = leadFor(b, second);
  if (!right) return null;
  return [left, right].sort((p, q) => methods.indexOf(p.method) - methods.indexOf(q.method));
}
