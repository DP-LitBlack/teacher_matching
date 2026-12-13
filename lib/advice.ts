import { chinese as cn } from "./i18n/labels";
import { topics, type Topic } from "./learning";
import { comparisonSearch, type MatchReport, type RankedTeacher } from "./match";
import { demoGoals, skills, type Goals, type Catalog, type Skill } from "./model";
import { baseline, overallBand, total } from "./needs";

// Use only the leading viable teachers. A topic on which they differ can be
// more informative than another topic of a similar priority. Never select
// items based on a name, commission, availability of payments or prestige.
export function topicContrast(matches: RankedTeacher[]) {
  const full = matches.filter((m) => m.canCourse);
  const shortlist = (full.length ? full : matches).slice(0, 4);
  if (shortlist.length < 2) return {};
  const weights = shortlist.map((m) => Math.exp((m.precise - shortlist[0].precise) / 8));
  return Object.fromEntries(
    topics.map((t) => {
      const probability =
        total(shortlist.map((m, i) => (m.teacher.expertise?.includes(t) ? weights[i] : 0))) /
        total(weights);
      return [t, 4 * probability * (1 - probability)];
    }),
  ) as Record<Topic, number>;
}

export function testSensitivity(
  g: Goals,
  report: MatchReport,
  { teachers, busy }: Catalog,
  now: number,
) {
  const leader = report.matches[0];
  if (!leader || !report.plan.route) return null;
  const compare = comparisonSearch({ teachers, busy }, now);
  const scenarios: { skill: Skill; band: number; winner: RankedTeacher | undefined }[] = [];
  for (const skill of skills) {
    for (const delta of [-0.5, 0.5]) {
      const band = g.sections![skill]! + delta;
      if (band < 1 || band > 9) continue;
      const sections = { ...g.sections, [skill]: band };
      const alt = compare({ ...g, sections, current: overallBand(sections) });
      scenarios.push({ skill, band, winner: alt.matches[0] });
    }
  }
  const changed = scenarios.filter((s) => s.winner?.teacher.id !== leader.teacher.id);
  return {
    tested: scenarios.length,
    stable: scenarios.length - changed.length,
    sample: changed.find((s) => s.winner) ?? changed[0],
  };
}

export function switchGap(goals: Goals, skill: Skill): Goals {
  const sections = { ...demoGoals.sections, Writing: demoGoals.sections![skill]!, [skill]: 5 };
  return { ...goals, current: overallBand(sections), sections };
}

export function whyFocus(g: Goals, report: MatchReport, zh = false) {
  const { needs, route, distribution, curriculum } = report.plan;
  const n = needs[0];
  if (!distribution[n.skill]) {
    const first = curriculum[0].units[0].skill;
    return zh
      ? `考前课时有限，先从${cn(first)}开始，优先补足单项最低分的差距。${cn(n.skill)}请安排自学练习。`
      : `The sprint starts with ${first} to address your section minimums. Practice ${n.skill} independently between lessons.`;
  }
  if (zh) {
    const skill = cn(n.skill);
    if (n.shortfall > 0)
      return skill + "比要求的 " + n.minimum.toFixed(1) + " 分低 " + n.shortfall.toFixed(1) + " 分。";
    if (n.topics.some((t) => t.misses > t.correct)) return "小测结果建议优先练习" + skill + "。";
    if (route?.already) return "你的成绩已达标。试试限时训练，看看能否稳定发挥。";
    if (n.gain > 0) return "按这个方案，" + skill + "需要提高 " + n.gain.toFixed(1) + " 分。";
    if (!baseline(g)) return "建议先评估水平，再决定是否预约长期课程。";
    return g.focus?.length
      ? "你的首要目标是提升" + skill + "。"
      : "在拿到详细成绩前，建议四项均衡练习。";
  }
  if (n.shortfall > 0)
    return (
      n.skill +
      " is " +
      n.shortfall.toFixed(1) +
      " " +
      (n.shortfall === 1 ? "band" : "bands") +
      " below your required " +
      n.minimum.toFixed(1) +
      "."
    );
  if (n.topics.some((t) => t.misses > t.correct))
    return "Your skill check points to " + n.skill.toLowerCase() + " practice.";
  if (route?.already)
    return "Your reported scores meet the target. Practice under time pressure to check consistency.";
  if (n.gain > 0)
    return (
      n.skill +
      " has room to contribute " +
      n.gain.toFixed(1) +
      " " +
      (n.gain === 1 ? "band" : "bands") +
      " on this route."
    );
  if (!baseline(g)) return "Start with a level check before committing to a longer course.";
  return g.focus?.length
    ? "Your first priority is " + n.skill + "."
    : "Practice across all four sections until you have more detailed results.";
}

export function recoveries(g: Goals, report: MatchReport, catalog: Catalog, now: number, zh = false) {
  if (report.matches[0]?.canCourse) return [];
  const compare = comparisonSearch(catalog, now);
  const changes: { label: string; patch: Partial<Goals> }[] = [];
  if (g.spoken) changes.push({ label: "Allow any language", patch: { spoken: undefined } });
  if (g.studyDays?.length) changes.push({ label: "Allow any day", patch: { studyDays: [] } });
  if (g.when !== "Flexible") changes.push({ label: "Allow any time", patch: { when: "Flexible" } });
  if (g.pace === 3) changes.push({ label: "Try two lessons a week", patch: { pace: 2 } });
  if (g.pace > 1) changes.push({ label: "Try one lesson a week", patch: { pace: 1 } });
  if (g.courseBudget || g.budget) {
    const higher = compare({ ...g, budget: 0, courseBudget: undefined });
    const byCost = higher.matches
      .filter((m) => m.canCourse)
      .sort((a, b) => a.teacher.rate - b.teacher.rate);
    const candidate = byCost[0];
    if (candidate) {
      const patch: Partial<Goals> = {};
      if (g.courseBudget && candidate.courseTotal > g.courseBudget)
        patch.courseBudget = candidate.courseTotal;
      if (g.budget && candidate.teacher.rate > g.budget) patch.budget = candidate.teacher.rate;
      if (Object.keys(patch).length)
        changes.push({
          label:
            "Allow " +
            [
              patch.budget ? "$" + patch.budget + " per lesson" : "",
              patch.courseBudget ? "$" + patch.courseBudget + " overall" : "",
            ]
              .filter(Boolean)
              .join(" and "),
          patch,
        });
    }
  }
  return changes.flatMap(({ patch, label }) => {
    const goals = { ...g, ...patch };
    const alternative = compare(goals);
    const first = alternative.matches[0];
    if (!first?.canCourse) return [];
    const localized = zh
      ? patch.budget || patch.courseBudget
        ? "预算调至" +
          [
            patch.budget ? "每节 $" + patch.budget : "",
            patch.courseBudget ? "整期 $" + patch.courseBudget : "",
          ]
            .filter(Boolean)
            .join("、")
        : cn(label)
      : label;
    return [{ goals, label: localized, first }];
  });
}
