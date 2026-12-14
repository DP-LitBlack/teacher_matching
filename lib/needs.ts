import { skills, type Goals, type Skill } from "./model";
import { dimensions, topics, topicFits, type SectionBands, type Topic } from "./learning";
import { applicable, checkSize, itemById, starters, skillOf } from "./questions";
import { retryId } from "./follow-ups";

export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
export const total = (xs: number[]) => xs.reduce((sum, x) => sum + x, 0);
export function overallBand(sections?: SectionBands) {
  if (!sections || skills.some((s) => sections[s] === undefined)) return null;
  // Each section is a multiple of 0.5. Ties at .25 and .75 round upward.
  return Math.round(total(skills.map((s) => sections[s]!)) / 2) / 2;
}
export const baseline = (g: Goals) => overallBand(g.sections) ?? g.current;
export const minimumAt = (g: Goals, s: Skill) => g.minimums?.[s] ?? g.minimum ?? 0;
export const requiredSteps = (g: Goals, s: Skill) =>
  g.sections?.[s] === undefined ? 0 : Math.max(0, minimumAt(g, s) - g.sections[s]!) * 2;

export interface Route {
  bands: SectionBands;
  steps: number;
  sum: number;
  average: number;
  already: boolean;
  candidates: number;
}

// Optimize in integral half-bands. Keep the best route for each subtotal,
// so we can check every feasible allocation without a four-level grid search.
// This is an effort preference, never a predicted test score.
export function sectionRoute(goals: Goals): Route | null {
  if (overallBand(goals.sections) === null) return null;
  const start = goals.sections!;
  const sum = total(skills.map((s) => 2 * start[s]!));
  const minima = skills.map((s) => 2 * Math.max(start[s]!, minimumAt(goals, s)));
  const target = Math.max(total(minima), goals.target * 8 - 2);
  type State = { cost: number; bands: SectionBands; count: number };
  let states = new Map<number, State>([[0, { cost: 0, bands: {}, count: 1 }]]);
  skills.forEach((s, i) => {
    const next = new Map<number, State>();
    const focus = goals.focus.indexOf(s);
    const factor = focus === 0 ? 0.72 : focus === 1 ? 0.8 : goals.focus.length ? 1.22 : 1;
    const origin = start[s]! * 2;
    const other = total(minima.slice(i + 1));
    for (const [partial, state] of states) {
      let cost = state.cost;
      for (let value = origin; value <= Math.min(18, target - partial - other); value++) {
        if (value > origin)
          cost += factor * (1 + 0.18 * (value - origin - 1) + 0.09 * Math.max(0, value - 12));
        if (value < minima[i]) continue;
        const newTotal = value + partial;
        const old = next.get(newTotal);
        const count = (old?.count ?? 0) + state.count;
        if (!old || cost < old.cost - 1e-9)
          next.set(newTotal, { cost, bands: { ...state.bands, [s]: value / 2 }, count });
        else old.count = count;
      }
    }
    states = next;
  });
  const state = states.get(target)!;
  return {
    bands: state.bands,
    steps: target - sum,
    sum: target / 2,
    average: target / 8,
    already: target === sum,
    candidates: state.count,
  };
}

export interface ConceptNeed {
  topic: Topic;
  skill: Skill;
  selected: boolean;
  correct: number;
  misses: number;
  skipped: number;
  evidence: number;
  weight: number;
}
export function concepts(g: Goals): ConceptNeed[] {
  const counts = new Map<Topic, [number, number, number]>();
  for (const response of g.evidence ?? []) {
    const q = itemById(response.item);
    if (!q || !applicable(q, g)) continue;
    const c = counts.get(q.topic) ?? ([0, 0, 0] as [number, number, number]);
    c[response.correct === null ? 2 : response.correct ? 0 : 1]++;
    counts.set(q.topic, c);
  }
  return topics
    .filter((topic) => topicFits(topic, g.exam))
    .map((topic) => {
      const [correct, misses, skipped] = counts.get(topic) ?? [0, 0, 0];
      const selected = g.topics?.includes(topic) ?? false;
      // Positive deviation from a symmetric Beta(1,1) prior on errors.
      // One miss = 1/3, two = 1/2, a mixed pair = 0. Skips have zero influence.
      const evidence = (misses - correct) / (2 + correct + misses);
      const weight = (selected ? 1 : 0) + Math.max(0, 3 * evidence);
      return {
        topic,
        skill: dimensions[topic].area,
        correct,
        misses,
        skipped,
        selected,
        evidence,
        weight,
      };
    });
}

export interface Need {
  skill: Skill;
  current: number | null;
  route: number | null;
  minimum: number;
  shortfall: number;
  gain: number;
  demand: number;
  share: number;
  topics: ConceptNeed[];
}
export function learningNeeds(goals: Goals, route = sectionRoute(goals)): Need[] {
  const observations = concepts(goals);
  const draft = skills.map((skill) => {
    const current = goals.sections?.[skill] ?? null;
    const minimum = minimumAt(goals, skill);
    const shortfall = requiredSteps(goals, skill) / 2;
    const destination = route?.bands[skill] ?? (minimum ? Math.max(minimum, current ?? 0) : null);
    const gain = current !== null && destination !== null ? destination - current : 0;
    const rank = goals.focus.indexOf(skill);
    const focus = rank === 0 ? 2 : rank === 1 ? 1.25 : goals.focus.length ? 0 : 0.85;
    const topicNeeds = observations
      .filter((t) => t.skill === skill && t.weight > 0)
      .sort((a, b) => b.weight - a.weight);
    const topicWeight = Math.min(3, total(topicNeeds.map((t) => t.weight)));
    // An explicit floor has consequences beyond the overall average. Do not
    // dilute it when the student has also requested a different priority.
    const demand =
      focus +
      gain * 2.5 +
      shortfall * 3 +
      topicWeight * 1.65 +
      (current === null && minimum > 0 ? 0.3 : 0);
    return {
      skill,
      current,
      route: destination,
      minimum,
      shortfall,
      gain,
      demand,
      share: 0,
      topics: topicNeeds,
    };
  });
  const denom = total(draft.map((n) => n.demand));
  return draft
    .map((n) => ({ ...n, share: n.demand / denom }))
    .sort((a, b) => b.demand - a.demand || goals.focus.indexOf(a.skill) - goals.focus.indexOf(b.skill));
}

// Start with learner priorities. Once a topic has been sampled, its only
// second item can be the matching follow-up. All new topics have equal
// prior information, so a common variance multiplier would cancel out.
export function nextItem(
  goals: Goals,
  contrast: Partial<Record<Topic, number>> = {},
  skillScope?: Skill,
  previousRound: NonNullable<Goals["evidence"]> = [],
) {
  const history = goals.evidence ?? [];
  if (history.length >= checkSize) return null;
  const asked = history.map((r) => itemById(r.item)).filter((q) => q !== undefined);
  const last = asked.at(-1);
  // A coached follow-up must probe the exact same decision as the missed
  // item, even if the directory or relative topic priorities have changed.
  if (
    last &&
    last.id === last.anchor &&
    history.at(-1)?.correct === false &&
    (!skillScope || skillOf(last) === skillScope) &&
    applicable(last, goals) &&
    asked.filter((q) => q.topic === last.topic).length === 1
  ) {
    return { q: itemById(retryId(last.anchor))!, score: 1, follow: true };
  }
  const previous = new Set(previousRound.map((r) => itemById(r.item)?.anchor));
  const needs = learningNeeds(goals);
  const options = starters
    .filter(
      (q) =>
        applicable(q, goals) &&
        !asked.some((prev) => prev.topic === q.topic) &&
        (!skillScope || skillOf(q) === skillScope),
    )
    .map((q) => {
      const skill = skillOf(q);
      const n = needs.find((n) => n.skill === skill)!;
      const selected = goals.topics?.includes(q.topic);
      const distance = asked.filter((prev) => skillOf(prev) === skill).length;
      const coverage = distance === 0 ? 1 : distance === 1 ? 0.64 : 0.18;
      const relevance = 0.15 + 2 * n.share + (selected ? 1.2 : 0);
      const differentiation = 1 + 0.45 * (contrast[q.topic] ?? 0);
      const score = relevance * coverage * differentiation;
      return { q, score, follow: false };
    })
    // Only change which example is used on a retake, never the skill priority.
    .sort(
      (a, b) => b.score - a.score || Number(previous.has(a.q.anchor)) - Number(previous.has(b.q.anchor)),
    );
  return options[0] ?? null;
}
