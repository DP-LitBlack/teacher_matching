import { comparisonSearch, rankFor, type MatchReport, type RankedTeacher } from "./match";
import type { Catalog, Goals } from "./model";

export type Option = {
  goals: Goals;
  teacher: RankedTeacher;
  weeks: number;
  daily: number;
  weekly: number;
  cost: number;
  fit: number; // Same weighting for comparing alternatives, irrespective of the mode used to select a teacher.
  lessons: number;
  suggested: number;
  limited: boolean;
};
export type Offer = { title: string; option: Option; benefit: string };

const weeklyMinutes = (pace: number, daily: number) => pace * 50 + daily * 7;
function describe(g: Goals, report: MatchReport, winner: RankedTeacher, fit: number): Option {
  const daily = g.minutes ?? 30;
  return {
    goals: g,
    teacher: winner,
    weeks: report.plan.weeks,
    lessons: report.plan.lessons,
    suggested: report.plan.suggested,
    limited: report.plan.limited,
    daily,
    weekly: weeklyMinutes(g.pace, daily),
    cost: winner.courseTotal,
    fit,
  };
}

function dominates(a: Option, b: Option) {
  return (
    a.weeks <= b.weeks &&
    a.weekly <= b.weekly &&
    a.cost <= b.cost &&
    a.fit >= b.fit &&
    (a.weeks < b.weeks || a.weekly < b.weekly || a.cost < b.cost || a.fit > b.fit)
  );
}

export function shortlistOptions(options: Option[]) {
  return options.filter((option) => !options.some((other) => dominates(other, option)));
}

export const duration = (mins: number, zh = false) => {
  const hours = Math.floor(mins / 60);
  if (zh)
    return [hours ? hours + " 小时" : "", mins % 60 ? (mins % 60) + " 分钟" : ""]
      .filter(Boolean)
      .join(" ");
  return [hours ? hours + " hr" : "", mins % 60 ? (mins % 60) + " min" : ""].filter(Boolean).join(" ");
};

export function compareCourses(
  g: Goals,
  report: MatchReport,
  catalog: Catalog,
  now: number,
  zh = false,
) {
  const compare = comparisonSearch(catalog, now, zh);
  const source = report.matches[0];
  const current = source?.canCourse ? describe(g, report, source, source.precise) : undefined;
  const options: Option[] = [];
  let patterns = 0,
    feasible = 0,
    examined = 0;
  // Search full calendar patterns with the learner's original limits.
  // Only surface a different emphasis if it actually selects a different teacher.
  // A shortened sprint cannot be presented as a cost saving on a whole block.
  for (const pace of [1, 2, 3] as const) {
    for (const minutes of [15, 30, 45, 60] as const) {
      const goals = { ...g, pace, minutes };
      const same = g.pace === pace && (g.minutes ?? 30) === minutes;
      const assessment = same ? report : compare(goals);
      patterns++;
      examined += assessment.total;
      if (assessment.plan.limited || !assessment.matches[0]?.canCourse) continue;
      feasible++;
      const top = assessment.matches[0];
      options.push(describe(goals, assessment, top, top.precise));
      if (g.emphasis !== "value") {
        const other = rankFor(assessment.matches, "value")[0];
        if (
          other.teacher.id !== top.teacher.id &&
          other.canCourse &&
          other.courseTotal < top.courseTotal
        ) {
          const fit = assessment.matches.find((m) => m.teacher.id === other.teacher.id)!.precise;
          options.push(describe({ ...goals, emphasis: "value" }, assessment, other, fit));
        }
      }
    }
  }
  const frontier = shortlistOptions(options);
  const offers: Offer[] = [];
  const currentPace = g.pace,
    currentMinutes = g.minutes ?? 30;
  const effortChange = (v: Option) =>
    Math.abs(v.goals.pace - currentPace) * 50 + Math.abs(v.daily - currentMinutes) * 7;
  const nearest = (a: Option, b: Option) =>
    effortChange(a) - effortChange(b) || b.fit - a.fit || a.cost - b.cost;
  function add(
    title: string,
    compare: (a: Option, b: Option) => number,
    benefit: (o: Option) => string,
  ) {
    const option = [...frontier].sort((a, b) => compare(a, b) || nearest(a, b))[0];
    if (!option || offers.some((o) => o.option === option)) return;
    if (
      current &&
      option.teacher.teacher.id === current.teacher.teacher.id &&
      option.daily === current.daily &&
      option.goals.pace === current.goals.pace
    )
      return;
    const label = benefit(option);
    if (label) offers.push({ title, option, benefit: label });
  }
  const full = current && !current.limited ? current : undefined;
  if (!full)
    add("Closest to your routine", nearest, (o) =>
      zh ? "上完 " + o.lessons + " 节课后再评估" : o.lessons + " lessons before reassessment",
    );
  add(
    "Lower price",
    (a, b) => a.cost - b.cost || b.fit - a.fit,
    (o) =>
      !full
        ? zh
          ? "整期 $" + o.cost
          : "$" + o.cost + " for the course"
        : o.cost < full.cost
          ? (zh ? "节省 $" : "Save $") + (full.cost - o.cost)
          : "",
  );
  add(
    "Earlier finish",
    (a, b) => a.weeks - b.weeks || a.weekly - b.weekly,
    (o) => {
      if (!full) return zh ? o.weeks + " 周完成" : "Finish in " + o.weeks + " weeks";
      const delta = full.weeks - o.weeks;
      return delta > 0
        ? zh
          ? "提前 " + delta + " 周"
          : delta + " " + (delta === 1 ? "week" : "weeks") + " sooner"
        : "";
    },
  );
  add(
    "Lighter week",
    (a, b) => a.weekly - b.weekly || b.fit - a.fit,
    (o) =>
      !full
        ? zh
          ? "每周 " + duration(o.weekly, true)
          : duration(o.weekly) + " a week"
        : o.weekly < full.weekly
          ? zh
            ? "每周减少 " + duration(full.weekly - o.weekly, true)
            : duration(full.weekly - o.weekly) + " less per week"
          : "",
  );
  if (offers.length === 0 && full)
    add(
      "Closer fit",
      (a, b) => b.fit - a.fit,
      (o) =>
        Math.round(o.fit) > Math.round(full.fit)
          ? zh
            ? "匹配度提高 " + (Math.round(o.fit) - Math.round(full.fit)) + " 分"
            : "Gain " + (Math.round(o.fit) - Math.round(full.fit)) + " fit points"
          : "",
    );
  return { current, offers: offers.slice(0, 3), feasible, patterns, examined, frontier };
}
