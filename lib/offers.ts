import { chinese as cn } from "./i18n/labels";
import { contrast, findMatches, skillsToTeach, type Recommendation, type RankedTeacher } from "./match";
import { firstName, type Goals, type Skill, type Teacher } from "./model";
import { availableSlots, bookingWindowDays, suggestedSlot } from "./schedule";

// Resolve equal prices in rank order, so the cheapest option has a stable identity.
export function lowestPrice(options: RankedTeacher[]) {
  return options.reduce<RankedTeacher | undefined>(
    (best, m) => (!best || m.teacher.rate < best.teacher.rate ? m : best),
    undefined,
  );
}
export interface TeacherOffer {
  teacher: Teacher;
  // A focused lesson is priced and checked against its own single-session goals.
  goals: Goals | null;
  match?: RankedTeacher;
  reason: string;
  suggestion?: number;
  independent?: number;
  mine: boolean;
}

function affordableFocus(teacher: Teacher, g: Goals, plan: Recommendation) {
  if (
    !g.courseBudget ||
    g.lessonFocus ||
    teacher.rate > g.courseBudget ||
    teacher.rate * plan.lessons <= g.courseBudget
  )
    return;
  return skillsToTeach(plan).find(
    (skill) => teacher.skills.includes(skill) && (!g.focus.length || g.focus.includes(skill)),
  );
}

// Match the directory badges to the offers available inside each profile.
// Evaluate one additional batch per skill when the total cap blocks courses.
export function directoryMatches(
  teachers: Teacher[],
  g: Goals,
  now: number,
  busy: Record<string, number[]>,
) {
  const report = findMatches(teachers, g, now, busy);
  if (!report.excluded.course) return report.matches;
  const groups = new Map<Skill, Teacher[]>();
  for (const t of teachers) {
    const skill = affordableFocus(t, g, report.plan);
    if (!skill) continue;
    const group = groups.get(skill) ?? [];
    group.push(t);
    groups.set(skill, group);
  }
  // Retain full-plan ranks. Compare focused sessions within the same skill,
  // in the order of the student's study needs.
  const ordered = skillsToTeach(report.plan);
  return report.matches.concat(
    ordered.flatMap((lessonFocus) => {
      const group = groups.get(lessonFocus);
      return group ? findMatches(group, { ...g, lessonFocus }, now, busy).matches : [];
    }),
  );
}

export function teacherOffer(
  teacher: Teacher,
  g: Goals | null,
  now: number,
  busy: Record<string, number[]>,
  zone: string,
  ownId?: string,
  zh = false,
): TeacherOffer {
  const blank = { teacher, goals: null, reason: "", mine: false };
  if (teacher.id === ownId)
    return {
      ...blank,
      reason: zh ? "这是你的教师主页。" : "This is your teaching profile.",
      mine: true,
    };
  const independent = suggestedSlot(availableSlots(teacher, now, busy[teacher.id]), g?.zone ?? zone);
  if (!g) return { ...blank, suggestion: independent };
  const {
    plan,
    excluded,
    matches: [match],
  } = findMatches([teacher], g, now, busy, zh);
  if (match) return { ...blank, goals: g, match, suggestion: match.routine.preferred };
  const message = zh
    ? excluded.exam
      ? "这位老师不教雅思" + cn(g.exam) + "课程。"
      : excluded.language
        ? "这位老师的资料未列出" + cn(g.spoken!) + "。"
        : excluded.rate
          ? "单节课 $" + teacher.rate + "，超过你设置的 $" + g.budget + " 上限。"
          : excluded.course
            ? plan.lessons +
              " 节课共 $" +
              teacher.rate * plan.lessons +
              "，超过你的 $" +
              g.courseBudget +
              " 总预算。"
            : excluded.skills
              ? "这位老师的专长与学习重点不符。"
              : `未来 ${bookingWindowDays} 天没有符合你计划的空位。`
    : excluded.exam
      ? "This teacher doesn’t offer IELTS " + g.exam + "."
      : excluded.language
        ? "This teacher doesn’t list " + g.spoken + " as a spoken language."
        : excluded.rate
          ? "$" + teacher.rate + " per lesson is above your $" + g.budget + " limit."
          : excluded.course
            ? plan.lessons +
              " lessons cost $" +
              teacher.rate * plan.lessons +
              ", above your $" +
              g.courseBudget +
              " course limit."
            : excluded.skills
              ? "This teacher’s skills don’t overlap with your study priorities."
              : `No openings in the next ${bookingWindowDays} days fit your plan.`;
  if (excluded.course) {
    const lessonFocus = affordableFocus(teacher, g, plan);
    if (lessonFocus) {
      const goals = { ...g, lessonFocus };
      const single = findMatches([teacher], goals, now, busy, zh).matches[0];
      if (single)
        return { ...blank, goals, match: single, reason: message, suggestion: single.routine.preferred };
    }
  }
  return { ...blank, reason: message, independent };
}

export function compareOffers(
  [left, right]: TeacherOffer[],
  goals: Goals | null,
  rank: Map<string, number>,
  zh = false,
) {
  const a = left.teacher;
  const b = right.teacher;
  if (left.mine || right.mine)
    return zh
      ? "请另选两位老师进行个人对比。"
      : "Choose two other teachers to see a personal comparison.";
  if (goals) {
    if (left.match && right.match && !left.goals?.lessonFocus && !right.goals?.lessonFocus) {
      return (rank.get(a.id) ?? Infinity) < (rank.get(b.id) ?? Infinity)
        ? contrast(left.match, right.match, zh)
        : contrast(right.match, left.match, zh);
    }
    const viable = [left, right].filter((item) => item.match);
    if (viable.length === 0)
      return zh
        ? "两位老师目前均不符合你的计划。请核对下方限制条件，或选择其他老师。"
        : "Neither teacher fits your plan right now. Check the limits below or try another pair.";
    if (viable.length === 1)
      return zh
        ? firstName(viable[0].teacher.name) +
            (viable[0].match!.canCourse ? " 符合你的课程安排。" : " 可在你的条件内安排一节课。") +
            firstName((left.match ? b : a).name) +
            " 不符合计划。"
        : firstName(viable[0].teacher.name) +
            " fits " +
            (viable[0].match!.canCourse
              ? "your lesson schedule."
              : "a single lesson within your limits.") +
            " " +
            firstName((left.match ? b : a).name) +
            " is outside your plan.";
    const full = viable.find((item) => item.match?.canCourse);
    if (full)
      return zh
        ? firstName(full.teacher.name) + " 可教授计划内的全部课程，另一位仅可提供单节课。"
        : firstName(full.teacher.name) +
            " can cover all the lessons. The other option is a single lesson.";
    return zh
      ? "两位老师均可提供单节课，请对比专长和单节价格。"
      : "Both offer a single lesson. Compare their specialties and the price for one session.";
  }
  const lower = a.rate < b.rate ? a : b;
  const difference = Math.abs(a.rate - b.rate);
  if (zh)
    return (
      (difference
        ? firstName(lower.name) + " 每节课便宜 $" + difference + "。"
        : "两位老师每节均为 $" + a.rate + "。") +
      (a.skills[0] === b.skills[0]
        ? "两位老师都最擅长" + cn(a.skills[0]) + "。"
        : firstName(a.name) +
          " 主攻" +
          cn(a.skills[0]) +
          "，" +
          firstName(b.name) +
          " 主攻" +
          cn(b.skills[0]) +
          "。")
    );
  const price = difference
    ? firstName(lower.name) + " costs $" + difference + " less per lesson."
    : "Both charge $" + a.rate + " per lesson.";
  return (
    price +
    " " +
    (a.skills[0] === b.skills[0]
      ? "Both list " + a.skills[0] + " as their strongest skill."
      : firstName(a.name) +
        " leads with " +
        a.skills[0] +
        " and " +
        firstName(b.name) +
        " with " +
        b.skills[0] +
        ".")
  );
}
