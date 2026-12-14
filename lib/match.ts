import { chinese as cn, spokenKeys } from "./i18n/labels";
import { comparisonAuthors, sampleFor, styleName, type StylePreference } from "./teaching-samples";
import { relevantHistory, type History } from "./feedback";
import { firstLessonSkill, recommend, type Recommendation } from "./course";
import { appointmentGoals } from "./lesson-prep";
import {
  dimensions,
  stageAt,
  teacherMethods,
  relevantMethods,
  type Emphasis,
  type Topic,
} from "./learning";
import { firstName, type Catalog, type Goals, type Teacher, type Skill, type Profile } from "./model";
import { baseline, total, clamp } from "./needs";
import { feasibleStarts } from "./course-calendar";
import { suggestedSlot } from "./schedule";
import { matchingSlots, routineFor, type Routine } from "./routine";

export { recommend, type Recommendation } from "./course";

export const matchVersion = "2.5.1";
export const styleBonus = 6;
const criteria = ["skills", "topics", "methods", "level", "time", "cost"] as const;
export type Criterion = (typeof criteria)[number];
export type Measures = Record<Criterion, number>;
const labels: Record<Criterion, string> = {
  skills: "Skill coverage",
  topics: "Specific techniques",
  methods: "Teaching approach",
  level: "Starting level",
  time: "Weekly routine",
  cost: "Price",
};
export interface Factor {
  id: Criterion;
  label: string;
  value: number;
  weight: number;
  earned: number;
  detail: string;
  support?: number;
}

export interface RankedTeacher {
  teacher: Teacher;
  score: number;
  precise: number;
  beforeStyle: number;
  factors: Factor[];
  experience?: History;
  adjustment: number;
  stylePoints: number;
  styleMatch?: StylePreference;
  slots: number[];
  courseSlots: number[];
  routine: Routine;
  reasons: string[];
  overlap: Skill[];
  coverage: { skill: Skill; lessons: number; contribution: number }[];
  uncovered: Skill[];
  relevantTopics: Topic[];
  caveats: string[];
  canCourse: boolean;
  courseTotal: number;
  sessionCount: number;
  suggestedLessons: number;
}
export function packageLabel(match: RankedTeacher) {
  if (!match.canCourse) return "Single lesson";
  return match.sessionCount < match.suggestedLessons ? "Short sprint" : "Full course";
}
export type Exclusion = "exam" | "language" | "rate" | "course" | "skills" | "schedule";
export type MatchReport = {
  matches: RankedTeacher[];
  excluded: Record<Exclusion, number>;
  total: number;
  plan: Recommendation;
  reason: string;
};

const profiles: Record<Emphasis, Measures> = {
  balanced: { skills: 44, topics: 24, methods: 15, level: 9, time: 17, cost: 8 },
  specialist: { skills: 47, topics: 41, methods: 19, level: 11, time: 9, cost: 3 },
  routine: { skills: 31, topics: 14, methods: 10, level: 5, time: 45, cost: 5 },
  value: { skills: 29, topics: 15, methods: 10, level: 5, time: 12, cost: 36 },
};

// A single session targets a concrete task and needs no recurring time.
const singleProfile: Measures = { skills: 60, topics: 34, methods: 15, level: 9, time: 12, cost: 6 };

// Exclude unknown learner dimensions instead of treating silence as a
// mismatch. Apportion the active weights to exactly 100 visible points.
export function factorWeights(
  active: Criterion[],
  emphasis: Emphasis = "balanced",
  single = false,
  support = 1,
) {
  const base = single && emphasis === "balanced" ? singleProfile : profiles[emphasis];
  const weights = { ...base, topics: base.topics * support };
  const denom = total(active.map((k) => weights[k]));
  const parts = active.map((key) => ({ key, value: (weights[key] * 100) / denom }));
  const result = {} as Measures;
  let left = 100;
  for (const p of parts) {
    result[p.key] = Math.floor(p.value);
    left -= result[p.key];
  }
  parts.sort((a, b) => b.value - result[b.key] - (a.value - result[a.key]));
  for (const p of parts.slice(0, left)) result[p.key]++;
  return result;
}

// Keep the unclipped pre-preference value when the final total reaches 100.
// Subtracting the displayed integer bonus would lose precision on a second choice.
function styleScore(beforeStyle: number, styleMatch?: StylePreference) {
  const precise = clamp(beforeStyle + (styleMatch ? styleBonus : 0), 0, 100);
  const score = Math.round(precise);
  return { beforeStyle, score, precise, styleMatch, stylePoints: score - Math.round(beforeStyle) };
}
function demonstrated(teacher: Teacher, plan: Recommendation, preference?: StylePreference) {
  // A focused lesson has a one-unit distribution in just its requested skill.
  return preference &&
    plan.distribution[preference.skill] > 0 &&
    sampleFor(teacher, preference.skill)?.style === preference.style
    ? preference
    : undefined;
}

export function reweight(
  input: Omit<Factor, "weight" | "earned">[],
  emphasis?: Emphasis,
  experience?: History,
  single = false,
  styleMatch?: StylePreference,
) {
  const weights = factorWeights(
    input.map((f) => f.id),
    emphasis,
    single,
    input.find((f) => f.id === "topics")?.support,
  );
  const factors = input.map((f) => ({
    ...f,
    weight: weights[f.id],
    earned: Math.floor(f.value * weights[f.id]),
  }));
  const precise = total(factors.map((f) => f.weight * f.value));
  const score = Math.round(precise);
  // Integer points in the explanation add to the exact displayed score.
  const left = score - total(factors.map((f) => f.earned));
  const rest = (f: Factor) => f.weight * f.value - f.earned;
  for (const f of [...factors].sort((a, b) => rest(b) - rest(a)).slice(0, left)) f.earned++;
  const adjusted = clamp(precise + (experience?.points ?? 0), 0, 100);
  const display = Math.round(adjusted);
  // Only reward an explicit preference backed by a published sample on this skill.
  // Allocate points after lesson history so every visible contribution reconciles.
  return {
    ...styleScore(adjusted, styleMatch),
    factors,
    experience,
    adjustment: display - score,
  };
}

const teachingDepth = [1, 0.76, 0.64, 0.57];
const skillDepth = (teacher: Profile, skill: Skill) => teachingDepth[teacher.skills.indexOf(skill)] ?? 0;
export const skillsToTeach = (plan: Recommendation) =>
  plan.needs.filter((n) => plan.distribution[n.skill] > 0).map((n) => n.skill);
// Compare within the highest available booking tier. A one-off alternative
// can never be shown as a substitute for the same multi-lesson quote.
export function comparisonRounds(report: MatchReport) {
  const tier = report.matches[0]?.canCourse;
  const teachers = report.matches.filter((m) => m.canCourse === tier).map((m) => m.teacher);
  return skillsToTeach(report.plan)
    .map((skill) => ({ skill, teachers: comparisonAuthors(teachers, skill) }))
    .filter((round) => round.teachers.length > 1);
}

const list = (items: string[]) => items.join(", ");
const noun = (n: number, singular: string, plural = singular + "s") =>
  n + " " + (n === 1 ? singular : plural);
const labelTopics = (ids: (keyof typeof dimensions)[], zh = false) =>
  zh
    ? ids.map((id) => cn(dimensions[id].label)).join("、")
    : list(ids.map((id) => dimensions[id].label.toLowerCase()));

function evaluate(
  teacher: Teacher,
  goals: Goals,
  plan: Recommendation,
  slots: number[],
  routine: Routine,
  now: number,
  zh: boolean,
  busy?: number[],
  projections?: Map<string, number[]>,
): RankedTeacher {
  const { needs, lessons } = plan;
  const { skills: offered } = teacher;
  const first = firstName(teacher.name);
  const primary = firstLessonSkill(appointmentGoals(goals, offered, plan), plan);
  const assigned = skillsToTeach(plan);
  const uncovered = assigned.filter((s) => !offered.includes(s));
  const overlap = (goals.lessonFocus ? [goals.lessonFocus] : goals.focus).filter((s) =>
    offered.includes(s),
  );
  const strengths = assigned.filter((s) => offered.includes(s));
  const courseTotal = teacher.rate * lessons;
  const caveats: string[] = [];
  const reasons: string[] = [];
  const factors: Omit<Factor, "weight" | "earned">[] = [];
  function add(id: Criterion, value: number, detail: string) {
    factors.push({ id, label: zh ? cn(labels[id]) : labels[id], value: clamp(value), detail });
  }
  const coverage = needs.map((n) => ({
    skill: n.skill,
    lessons: plan.distribution[n.skill],
    contribution: n.share * skillDepth(teacher, n.skill),
  }));
  const skillScore = total(coverage.map((item) => item.contribution));
  const leads = teacher.skills[0] === primary;
  const specialist = zh
    ? first +
      (leads
        ? " 最擅长" + cn(primary)
        : offered.includes(primary)
          ? " 也教授" + cn(primary)
          : " 主攻" + cn(teacher.skills[0])) +
      "。"
    : leads
      ? primary + " is " + first + "’s first specialty."
      : offered.includes(primary)
        ? first + " also teaches " + primary + "."
        : first + " focuses on " + teacher.skills[0] + ".";
  add(
    "skills",
    skillScore,
    zh
      ? specialist +
          "计划涉及 " +
          assigned.length +
          " 个单项，其中 " +
          (assigned.length - uncovered.length) +
          " 项在老师的授课范围内。最需要练习的单项权重更高。"
      : specialist +
          " " +
          first +
          " covers " +
          (assigned.length - uncovered.length) +
          " of " +
          assigned.length +
          " course skills. We give more weight to the skills that need the most practice.",
  );
  if (leads)
    reasons.push(
      zh ? first + " 最擅长" + cn(primary) : primary + " is " + first + "’s strongest listed skill",
    );
  else if (strengths.length)
    reasons.push(
      zh ? "提供" + strengths.map(cn).join("、") + "辅导" : strengths.join(" and ") + " coaching",
    );
  if (uncovered.length)
    caveats.push(
      zh
        ? "资料中未列出" + uncovered.map(cn).join("、") + "辅导。"
        : "No listed " + uncovered.join(" or ") + " coaching.",
    );

  const topics = needs.flatMap((n) => n.topics);
  const relevantTopics = topics.filter((t) => teacher.expertise?.includes(t.topic)).map((t) => t.topic);
  if (topics.length) {
    const raw = (t: (typeof topics)[number]) =>
      t.weight * (0.5 + needs.find((n) => n.skill === t.skill)!.share);
    // A single miss without corroboration gets one-third of the topic
    // influence of a selected difficulty or a confirmed second miss.
    const weight = (t: (typeof topics)[number]) => raw(t) * (t.selected || t.misses >= 2 ? 1 : 1 / 3);
    const support = total(topics.map(weight)) / total(topics.map(raw));
    const exact = topics.filter((t) => relevantTopics.includes(t.topic));
    const unmatched = topics.filter((t) => !exact.includes(t));
    const coverage = total(exact.map(weight)) / total(topics.map(weight));
    const detail = exact.length ? "Specializes in " + labelTopics(exact.map((t) => t.topic)) + ". " : "";
    const missed = unmatched.length
      ? "Not listed for " + labelTopics(unmatched.map((t) => t.topic)) + "."
      : "";
    add(
      "topics",
      coverage,
      zh
        ? (exact.length
            ? "擅长" +
              labelTopics(
                exact.map((t) => t.topic),
                true,
              ) +
              "。"
            : "") +
            (unmatched.length
              ? "资料中未列出" +
                labelTopics(
                  unmatched.map((t) => t.topic),
                  true,
                ) +
                "。"
              : "") +
            (support < 0.999 ? "仅答错一次的题目在复测前权重较低。" : "")
        : (detail + missed).trim() +
            (support < 0.999 ? " One-off errors receive less weight until confirmed." : ""),
    );
    factors.at(-1)!.support = support;
    if (exact.length)
      reasons.push(
        (zh ? "可重点辅导" : "Targets ") +
          labelTopics(
            exact.slice(0, 2).map((t) => t.topic),
            zh,
          ),
      );
    if (unmatched.length)
      caveats.push(
        (zh ? "建议向老师确认能否辅导" : "Ask about ") +
          labelTopics(
            unmatched.slice(0, 2).map((t) => t.topic),
            zh,
          ) +
          (zh ? "。" : "."),
      );
  }
  const methods = relevantMethods(goals);
  if (methods.length) {
    const supported = methods.filter((m) => teacher.methods?.includes(m));
    const missing = methods.filter((m) => !teacher.methods?.includes(m));
    const requested = (arr: typeof supported) =>
      zh
        ? arr.map((m) => cn(teacherMethods[m])).join("、")
        : list(arr.map((m) => teacherMethods[m].toLowerCase()));
    const priority = methods.length > 1 ? goals.methodPriority : undefined;
    const chosen = priority && supported.includes(priority);
    add(
      "methods",
      (supported.length + (chosen ? 1 : 0)) / (methods.length + (priority ? 1 : 0)),
      zh
        ? (supported.length ? "提供" + requested(supported) + "。" : "") +
            (missing.length ? "资料中未列出" + requested(missing) + "。" : "") +
            (priority ? "你为“" + cn(teacherMethods[priority]) + "”设置了双倍权重。" : "")
        : (supported.length ? "Offers " + requested(supported) + ". " : "") +
            (missing.length ? "The profile does not list " + requested(missing) + ". " : "") +
            (priority
              ? "You gave " +
                teacherMethods[priority].toLowerCase() +
                " twice the weight of your other preference."
              : ""),
    );
    if (supported.length) reasons.push((zh ? "提供" : "Offers ") + requested(supported));
    if (missing.length)
      caveats.push(
        zh
          ? first + " 的资料中未提到" + requested(missing) + "。"
          : first + "’s profile doesn’t mention " + requested(missing) + ".",
      );
  }
  const known = needs.flatMap((n) => {
    const band = n.current ?? baseline(goals);
    return band === null || !n.share ? [] : [{ weight: n.share, band }];
  });
  if (known.length) {
    const values = known.map((n) =>
      teacher.levels?.includes(stageAt(n.band)) ? 1 : teacher.levels?.length ? 0 : 0.35,
    );
    const value = total(known.map((n, i) => n.weight * values[i])) / total(known.map((n) => n.weight));
    add(
      "level",
      value,
      zh
        ? !teacher.levels?.length
          ? "资料中未说明适合的起点分数，建议向老师了解相关教学经验。"
          : value > 0.999
            ? "你填写的起点分数在这位老师的常教范围内。"
            : "部分起点分数超出老师的常教范围，建议通过第一节课确认是否合适。"
        : !teacher.levels?.length
          ? "This profile has no preferred teaching levels. Ask about experience with your band."
          : value > 0.999
            ? "Your reported starting bands are within the range this teacher works with."
            : "Some starting scores fall outside this teacher’s usual range. Check the fit in a first lesson.",
    );
    if (teacher.levels?.length && value < 0.5)
      caveats.push(
        zh ? "建议先确认老师是否教过同等水平的学生。" : "Check experience with your starting level.",
      );
  }

  const perWeek = goals.pace;
  if (goals.lessonFocus) {
    add(
      "time",
      routine.score,
      zh
        ? "优先安排你所选时段内较早的空位。若时间不限，则优先推荐白天。"
        : "We prioritize an early opening within your selected time window, with a preference for daytime when you are flexible.",
    );
    factors.at(-1)!.label = zh ? "首次上课时间" : "First opening";
  } else if (!routine.achieved) {
    // A bookable start can fall just past both seven-day study weeks.
    // Explain why we can offer a single lesson but no regular timetable.
    add(
      "time",
      routine.score,
      zh
        ? "前两个学习周没有合适的时段。最早的空位在这之后，只能预约单节课。"
        : "Your first available time falls after the first two study weeks. You can book a single lesson at that time.",
    );
    caveats.push(zh ? "前两周无法按计划开课。" : "The course cannot start in the first two weeks.");
  } else {
    add(
      "time",
      routine.score,
      zh
        ? "接下来两周需要 " +
            perWeek * 2 +
            " 节课，其中 " +
            routine.achieved +
            " 节可以安排在不同日期，" +
            routine.repeated +
            " 个时段每周可在当地相同时间上课。" +
            (goals.when === "Flexible" || goals.when === "Weekends"
              ? "优先选择白天。"
              : "仅匹配所选时间段。")
        : "Over the next two weeks, " +
            routine.achieved +
            " of " +
            perWeek * 2 +
            " lessons fit on separate days. " +
            noun(routine.repeated, "time") +
            " repeat" +
            (routine.repeated === 1 ? "s" : "") +
            " at the same local hour. " +
            (goals.when === "Flexible" || goals.when === "Weekends"
              ? "Daytime openings get preference."
              : "Your selected time window is required."),
    );
    if (!routine.canKeepPace)
      caveats.push(
        zh
          ? "可上课的日期不足以支持每周 " + perWeek + " 节课。"
          : "Too few separate days to sustain " + perWeek + " lessons a week.",
      );
  }
  const cap = Math.min(
    goals.budget || Infinity,
    goals.courseBudget ? goals.courseBudget / lessons : Infinity,
  );
  // Anchor price utility to the learner's own ceiling. Adding an unrelated
  // expensive teacher cannot inflate the fit of anyone already in the list.
  const price = Number.isFinite(cap)
    ? 1 - 0.66 * (teacher.rate / cap) ** 2
    : 1 / (1 + (teacher.rate / 35) ** 2);
  add(
    "cost",
    price,
    zh
      ? "每节 $" +
          teacher.rate +
          (Number.isFinite(cap)
            ? "，按你的预算，每节上限为 $" + Number(cap.toFixed(2)) + "。"
            : "。未设预算时，以 $35 作为价格评分的中点。") +
          "价格越低，预算余量越大。"
      : "$" +
          teacher.rate +
          " per lesson" +
          (Number.isFinite(cap)
            ? " against a limit of $" + Number(cap.toFixed(2)) + "."
            : ". With no cap, $35 is the midpoint of the price scale.") +
          " Lower prices leave more room in your budget.",
  );
  const styleMatch = demonstrated(teacher, plan, goals.feedbackStyle);
  if (styleMatch) {
    const label = styleName(styleMatch.style, zh);
    reasons.splice(
      1,
      0,
      zh
        ? cn(styleMatch.skill) + "讲解采用你选的「" + label + "」方式"
        : styleMatch.skill + " sample uses your preferred approach · " + label,
    );
  }
  const canStart = !goals.lessonFocus && !uncovered.length && routine.canKeepPace;
  // Skill coverage is checked afresh for each plan. Only the time calculation
  // can be shared across score changes with the same pace and duration.
  const pattern = goals.pace + "/" + plan.weeks;
  let courseSlots: number[] = [];
  if (canStart) {
    const cached = projections?.get(pattern);
    courseSlots = cached ?? feasibleStarts(teacher, goals, now, plan.weeks, slots, busy);
    if (!cached) projections?.set(pattern, courseSlots);
  }
  if (courseSlots.length && goals.current !== null) {
    reasons.push(
      zh
        ? "按当前课表可连续上 " + plan.weeks + " 周，每周 " + perWeek + " 节"
        : "Timetable fits " + noun(perWeek, "lesson") + " a week for " + noun(plan.weeks, "week"),
    );
  } else if (!goals.lessonFocus && !routine.achieved) {
    reasons.push(zh ? "两周后有单节课可约" : "Single lesson available after the first two weeks");
  } else if (!goals.lessonFocus) {
    reasons.push(
      zh
        ? goals.when === "Flexible"
          ? "接下来两周有 " + routine.achieved + " 天可上课"
          : cn(goals.when) + "可上课"
        : goals.when === "Flexible"
          ? noun(routine.achieved, "available day") + " in the next two weeks"
          : goals.when === "Weekends"
            ? "Weekend availability"
            : goals.when + " availability",
    );
  }
  if (canStart && !courseSlots.length) {
    caveats.unshift(
      zh
        ? "前两周有空，后续无法按计划每周上课。可先预约单节课。"
        : "The first two weeks fit, but later weeks fall short. You can book a single lesson.",
    );
  }
  if (courseSlots.length && !courseSlots.includes(routine.preferred)) {
    routine = { ...routine, preferred: suggestedSlot(courseSlots, goals.zone)! };
  }
  return {
    teacher,
    slots,
    courseSlots,
    routine,
    reasons,
    overlap,
    coverage,
    uncovered,
    relevantTopics,
    caveats,
    courseTotal,
    sessionCount: lessons,
    suggestedLessons: plan.suggested,
    canCourse: courseSlots.length > 0,
    ...reweight(
      factors,
      goals.emphasis,
      relevantHistory(teacher, goals, primary),
      !!goals.lessonFocus,
      styleMatch,
    ),
  };
}

type RankKey = Pick<RankedTeacher, "teacher" | "canCourse" | "precise">;
function order(a: RankKey, b: RankKey) {
  return (
    Number(b.canCourse) - Number(a.canCourse) ||
    b.precise - a.precise ||
    a.teacher.rate - b.teacher.rate ||
    (a.teacher.id < b.teacher.id ? -1 : a.teacher.id > b.teacher.id ? 1 : 0)
  );
}
// No clock, catalog or constraints can change within a preview. Reuse the
// evaluated offers and sort every eligible author. Return only the fields
// needed for the preview, never stale explanations or bookable slots.
export function previewStyle({ plan, matches }: MatchReport, preference?: StylePreference) {
  const projected = matches.map(({ teacher, canCourse, courseTotal, beforeStyle }) => ({
    teacher,
    canCourse,
    courseTotal,
    ...styleScore(beforeStyle, demonstrated(teacher, plan, preference)),
  }));
  return { plan, matches: projected.sort(order) };
}

export function rankFor(matches: RankedTeacher[], emphasis: Emphasis) {
  return matches
    .map((m) => ({
      ...m,
      ...reweight(m.factors, emphasis, m.experience, m.sessionCount === 1, m.styleMatch),
    }))
    .sort(order);
}

export function findMatches(
  teachers: Teacher[],
  goals: Goals,
  now: number,
  busy: Record<string, number[]> = {},
  zh = false,
): MatchReport {
  return search(teachers, goals, now, busy, zh);
}

type CalendarEntry = {
  slots: number[];
  routines: Map<number, Routine>;
  projections: Map<string, number[]>;
};

// A single synchronous comparison holds the same catalog, occupied times and
// clock throughout. Discard the calendar when the comparison ends. Checkout
// always calls findMatches directly against a fresh catalog.
export function comparisonSearch({ teachers, busy }: Catalog, now: number, zh = false) {
  const calendar = new Map<Teacher, CalendarEntry>();
  let lastWindow = "";
  return (goals: Goals) => {
    const windowKey = JSON.stringify([goals.zone, goals.studyDays, goals.when, goals.deadline]);
    if (windowKey !== lastWindow) {
      calendar.clear();
      lastWindow = windowKey;
    }
    return search(teachers, goals, now, busy, zh, calendar);
  };
}

function search(
  teachers: Teacher[],
  goals: Goals,
  now: number,
  busy: Record<string, number[]>,
  zh: boolean,
  calendar?: Map<Teacher, CalendarEntry>,
): MatchReport {
  const plan = recommend(goals, zh);
  const assigned = skillsToTeach(plan);
  const pace = goals.lessonFocus ? 0 : goals.pace;
  const excluded: Record<Exclusion, number> = {
    exam: 0,
    language: 0,
    rate: 0,
    course: 0,
    skills: 0,
    schedule: 0,
  };
  const matches: RankedTeacher[] = [];
  for (const teacher of teachers) {
    if (goals.exam !== "Undecided" && !teacher.exams.includes(goals.exam)) {
      excluded.exam++;
      continue;
    }
    if (goals.spoken && !spokenKeys(teacher.languages).includes(goals.spoken)) {
      excluded.language++;
      continue;
    }
    if (goals.budget && teacher.rate > goals.budget) {
      excluded.rate++;
      continue;
    }
    if (goals.courseBudget && teacher.rate * plan.lessons > goals.courseBudget) {
      excluded.course++;
      continue;
    }
    if (
      (!goals.lessonFocus &&
        goals.focus.length &&
        !goals.focus.some((s) => teacher.skills.includes(s))) ||
      !assigned.some((s) => teacher.skills.includes(s))
    ) {
      excluded.skills++;
      continue;
    }
    let entry = calendar?.get(teacher);
    const slots = entry?.slots ?? matchingSlots(teacher, goals, now, busy[teacher.id]);
    if (calendar && !entry) {
      entry = { slots, routines: new Map(), projections: new Map() };
      calendar.set(teacher, entry);
    }
    if (!slots.length) {
      excluded.schedule++;
      continue;
    }
    const routine = entry?.routines.get(pace) ?? routineFor(slots, goals, now);
    entry?.routines.set(pace, routine);
    matches.push(
      evaluate(teacher, goals, plan, slots, routine, now, zh, busy[teacher.id], entry?.projections),
    );
  }
  matches.sort(order);
  const reason = matches.length
    ? ""
    : excluded.schedule
      ? "No matching teacher has an opening in this schedule. Try another day or time."
      : excluded.skills
        ? "No teacher within your budget specializes in the skills in your plan."
        : excluded.course && goals.lessonFocus
          ? "No individual lesson fits your total spending limit."
          : excluded.course
            ? "No full course fits your total price limit. Try a shorter block or look at individual lessons."
            : excluded.rate
              ? "No teacher for this test fits your current price limit. You can change your budget or check back later."
              : excluded.language
                ? "No teacher for this test lists your chosen language. Change the language requirement or check back later."
                : "No teachers currently offer that test type. Check back as new teachers join.";
  return { plan, matches, excluded, total: teachers.length, reason: zh ? cn(reason) : reason };
}

export function contrast(winner: RankedTeacher, other: RankedTeacher, zh = false) {
  const diffs = winner.factors
    .map((a) => {
      const b = other.factors.find((f) => f.id === a.id)!;
      return { id: a.id, label: a.label, delta: a.value * a.weight - b.value * b.weight };
    })
    .sort((a, b) => b.delta - a.delta);
  const edge = diffs[0];
  const gap = diffs.at(-1)!;
  const pick = firstName(winner.teacher.name);
  const alternative = firstName(other.teacher.name);
  if (winner.canCourse && !other.canCourse)
    return zh
      ? pick + " 可以教授计划内的全部课程，" + alternative + " 只适合单节课。"
      : pick +
          " can teach all the planned lessons. " +
          alternative +
          " is an option for a single lesson only.";
  const difference = winner.teacher.rate - other.teacher.rate;
  const cost = Math.abs(difference) * (winner.canCourse ? winner.sessionCount : 1);
  const detail = () => {
    if (
      winner.styleMatch &&
      winner.stylePoints > other.stylePoints &&
      winner.beforeStyle <= other.beforeStyle
    ) {
      const skill = winner.styleMatch.skill;
      return zh
        ? pick + " 的" + cn(skill) + "讲解符合你的偏好，让这位老师排在前面。"
        : pick + " takes the lead because the " + skill + " sample uses the teaching style you chose.";
    }
    if (winner.adjustment - other.adjustment > edge.delta && winner.adjustment !== other.adjustment)
      return zh
        ? "同类课程的学生反馈让 " + pick + " 排名更高。"
        : "Student feedback on similar lessons helps " + pick + " rank higher.";
    if (edge.delta < 0.01)
      return zh
        ? "两位老师与你偏好的匹配程度相近。"
        : "Both teachers are equally close on your priorities.";
    if (edge.id === "skills") {
      const lead = winner.coverage
        .map((item) => ({
          ...item,
          margin:
            item.contribution - (other.coverage.find((v) => v.skill === item.skill)?.contribution ?? 0),
        }))
        .sort((a, b) => b.margin - a.margin)[0];
      if (lead?.margin > 0) {
        const { skill, lessons } = lead;
        const ordinal = ["first", "second", "third", "fourth"];
        const position = ordinal[winner.teacher.skills.indexOf(skill)];
        const otherPosition = ordinal[other.teacher.skills.indexOf(skill)];
        const context =
          lessons && winner.canCourse
            ? noun(lessons, "lesson") + (lessons === 1 ? " targets " : " target ") + skill + ". "
            : "";
        if (zh)
          return (
            (context ? "计划中有 " + lessons + " 节" + cn(skill) + "课。" : "") +
            pick +
            " 将" +
            cn(skill) +
            "列为第 " +
            (winner.teacher.skills.indexOf(skill) + 1) +
            " 专长，" +
            alternative +
            (otherPosition
              ? " 将其列为第 " + (other.teacher.skills.indexOf(skill) + 1) + " 专长。"
              : " 未列出这一项。")
          );
        return (
          context +
          pick +
          " lists " +
          (context ? "it" : skill) +
          " " +
          position +
          (otherPosition
            ? " and " + alternative + " lists it " + otherPosition + "."
            : ". " + alternative + " doesn’t list this skill.")
        );
      }
    }
    if (edge.id === "time")
      return zh
        ? pick + " 更符合你的每周时间安排。"
        : pick + " has a better fit for your weekly schedule.";
    if (edge.id === "level")
      return zh
        ? pick + " 的常教范围涵盖更多你的起点分数。"
        : pick + " works with more of your starting bands.";
    if (edge.id === "cost")
      return zh ? pick + " 的课价更符合预算。" : pick + " is the stronger match at this price.";
    if (edge.id === "topics") {
      const advantage = winner.relevantTopics.filter((t) => !other.relevantTopics.includes(t));
      if (advantage.length)
        return zh
          ? pick + " 明确列出了" + labelTopics(advantage.slice(0, 2), true) + "这项专长。"
          : pick + " specifically lists " + labelTopics(advantage.slice(0, 2)) + ".";
    }
    return zh
      ? pick + " 在“" + cn(edge.label) + "”方面更有优势。"
      : pick + " leads on " + edge.label.toLowerCase() + ".";
  };
  const reason = detail();
  if (zh)
    return (
      reason +
      (difference !== 0
        ? "选择 " +
          (difference > 0 ? alternative : pick) +
          (winner.canCourse ? "，整期课程" : "，每节课") +
          "可省 $" +
          cost +
          "。"
        : gap.delta < -0.05
          ? alternative + " 的“" + cn(gap.label) + "”得分更高。"
          : "两位老师的课价相同。")
    );
  return (
    reason +
    (difference !== 0
      ? " " +
        (difference > 0 ? alternative : pick) +
        " saves you $" +
        cost +
        " " +
        (winner.canCourse ? "over the course." : "per lesson.")
      : gap.delta < -0.05
        ? " " + alternative + " scores higher on " + gap.label.toLowerCase() + "."
        : " Both charge the same rate.")
  );
}
