// Illustrative scenarios only. Every result uses the same public matching
// functions as a student's plan. No experiment is added to a teacher record.
import { chinese as cn } from "./i18n/labels";
import { switchGap, topicContrast } from "./advice";
import { examples } from "./examples";
import { summarize, signed } from "./feedback";
import { dimensions, type Signal } from "./learning";
import { findMatches } from "./match";
import { demoGoals, firstName, type Goals } from "./model";
import { concepts, nextItem } from "./needs";
import { dateKey, day, openingsBetween, wallClock } from "./schedule";
import { beforeDeadline, withinPreferences } from "./routine";

export const scenarios = [
  {
    title: "Section scores",
    short: "Same overall band",
    choice: "Maya’s lowest score",
    options: ["Writing 5.0", "Speaking 5.0", "Reading 5.0", "Listening 5.0"],
    default: 1,
  },
  {
    title: "Skill check",
    short: "Evidence from answers",
    choice: "Two misses on one technique",
    options: ["Essay development", "Fluency"],
    default: 1,
  },
  {
    title: "Course budget",
    short: "Hard spending limits",
    choice: "Maximum total price",
    options: ["$210", "$250", "$300", "$390"],
    default: 1,
  },
  {
    title: "Lesson feedback",
    short: "Learning from students",
    choice: "Simulated positive responses",
    options: ["4 students", "8 students", "25 students"],
    default: 2,
  },
  {
    title: "Weekly schedule",
    short: "Repeatable times",
    choice: "Schedule to test",
    options: ["One day", "Mon + Wed", "Weekends", "Any day", "Week 5 off"],
    default: 0,
  },
  {
    title: "Teaching style",
    short: "Feedback preferences",
    choice: "Preferred feedback",
    options: ["Written corrections", "Mock interviews", "Either"],
    default: 1,
  },
] as const;
export type LabChoice = { index: number; option: number };
export const firstCase: LabChoice = { index: 0, option: scenarios[0].default };

function simulateCheck(g: Goals, now: number, fluency: boolean) {
  const evidence: Signal[] = [];
  // Two complete four-question paths, including a re-check of the miss.
  for (const correct of fluency ? [true, true, false, false] : [false, false, true, true]) {
    const state = { ...g, evidence };
    const item = nextItem(state, topicContrast(findMatches(examples, state, now).matches));
    if (item) evidence.push({ item: item.q.id, correct });
  }
  return evidence;
}

export function experiment(zone: string, now: number, index: number, option: number, zh = false) {
  const absence = index === 4 && option === 4;
  const before: Goals = { ...demoGoals, zone };
  // In this comparison the student's days are identical on both sides.
  // Only the leading teacher's local holiday changes.
  if (absence) before.studyDays = [1, 3];
  let weeklyDays: number[] | undefined;
  const original = findMatches(examples, before, now, {}, zh);
  const leader = original.matches[0];
  const rival = original.matches[1];
  const name = firstName(leader.teacher.name);
  let after: Goals = { ...before };
  let teachers = examples;
  let intro = "",
    lesson = "",
    title = "",
    emphasis = "";
  if (index === 0) {
    const skill = (["Writing", "Speaking", "Reading", "Listening"] as const)[option];
    after = switchGap(before, skill);
    intro = "Keep the overall band at 6.0 and the target at 7.0, with at least 6.5 in each section.";
    title = skill + " has the largest shortfall";
    lesson =
      "A 5.0 in " +
      skill +
      " is 1.5 bands below the required minimum. We allocate extra practice to that gap and look for a teacher whose strengths match the new lesson mix.";
    emphasis = "Same overall score";
    if (zh) {
      intro = "总分保持在 6.0，目标总分 7.0，单项不低于 6.5。";
      title = cn(skill) + "离目标最远";
      lesson =
        cn(skill) +
        "目前为 5.0，距单项最低要求还差 1.5 分。系统会为该项多分配课时，优先推荐擅长新课时组合的老师。";
      emphasis = "总分不变";
    }
  } else if (index === 1) {
    after.evidence = simulateCheck(before, now, option === 1);
    const missed = concepts(after).find((t) => t.misses > t.correct);
    const subject = missed ? dimensions[missed.topic].label.toLowerCase() : "a technique";
    intro = "The bands stay fixed. Simulate two correct answers and two misses on the same technique.";
    title = "The skill check points to " + subject;
    lesson =
      "Repeated difficulty makes " +
      subject +
      " a coaching priority. The teacher’s listed techniques now count in the ranking. Neither the reported band nor the number of lessons changes.";
    emphasis = "4 practice questions";
    if (zh) {
      const topic = missed ? cn(dimensions[missed.topic].label) : "一项技巧";
      intro = "保持各项分数不变。模拟四道练习，其中两道答对，另两道都在同一技巧上出错。";
      title = "小测建议加强" + topic;
      lesson =
        "反复出错说明" +
        topic +
        "值得重点辅导。排名会考虑老师是否擅长这一技巧。原先填写的分数和总课时都不会改变。";
      emphasis = "4 道练习题";
    }
  } else if (index === 2) {
    const amount = [210, 250, 300, 390][option];
    after.courseBudget = amount;
    intro =
      "Keep the same scores, teacher preferences and $35 lesson limit. Add a cap on the full course.";
    title =
      amount < leader.courseTotal
        ? name + "’s course exceeds the limit"
        : name + " fits both price limits";
    lesson =
      "At $" +
      leader.teacher.rate +
      " per lesson, " +
      original.plan.lessons +
      " lessons with " +
      name +
      " cost $" +
      leader.courseTotal +
      ". " +
      (amount < leader.courseTotal
        ? "Teachers above $" +
          amount +
          " are excluded before ranking. We only change a budget with the student’s agreement."
        : "The original top teacher still qualifies. Any teacher above the per-lesson limit stays excluded.");
    emphasis = "$" + amount + " maximum";
    if (zh) {
      intro = "成绩、教师偏好和每节课 $35 的上限都保持不变，再设置整期课程的预算。";
      title = name + (amount < leader.courseTotal ? " 的课程超出预算" : " 同时符合两项预算");
      lesson =
        `${name} 每节课 $${leader.teacher.rate}，${original.plan.lessons} 节课共 $${leader.courseTotal}。` +
        (amount < leader.courseTotal
          ? "系统会在排名前排除总价超过 $" + amount + " 的老师。只有学生同意，预算才会调整。"
          : "原先的首选老师依然符合要求。单节课超出预算的老师仍会被排除。");
      emphasis = "总价上限 $" + amount;
    }
  } else if (index === 3) {
    const n = [4, 8, 25][option];
    const skill = original.plan.curriculum[0].units[0].skill;
    const history = summarize(before.exam, skill, n, n);
    teachers = examples.map((t) =>
      t.id === rival.teacher.id ? { ...t, history: history ? [history] : undefined } : t,
    );
    const alt = firstName(rival.teacher.name);
    intro =
      "Imagine students with the same test and " +
      skill +
      " focus all say " +
      alt +
      " made their next practice step clear. These are hypothetical responses.";
    title = history
      ? alt + " receives " + signed(history.points) + " fit points"
      : "Four responses have no effect";
    lesson =
      "It takes five different students to count. Small groups have less influence. The latest response per learner in the past year counts once, with an adjustment capped at four points.";
    emphasis = "Simulation only";
    if (zh) {
      intro = `假设考试类型相同、也在主攻${cn(skill)}的学生都表示，${alt} 让他们清楚下一步该练什么。这些反馈均为模拟数据。`;
      title = history ? `${alt} 的匹配度 ${signed(history.points)} 分` : "只有 4 位学生反馈，排名不变";
      lesson =
        "至少要有 5 位不同学生的反馈才会计分。样本较小时，反馈的影响也较小。每位学生只计入过去一年中最近的一次反馈，最多调整 4 分。";
      emphasis = "模拟反馈";
    }
  } else if (absence) {
    const first = leader.routine.preferred;
    const home = wallClock(first, leader.teacher.zone);
    const holiday = Array.from({ length: 7 }, (_, i) => dateKey(home + (28 + i) * day));
    const closed = {
      ...leader.teacher,
      closedDates: [...(leader.teacher.closedDates ?? []), ...holiday],
    };
    teachers = examples.map((t) => (t.id === closed.id ? closed : t));
    const weeks = original.plan.weeks;
    const dates = Array.from({ length: weeks }, () => new Set<number>());
    const local = (s: number) => Math.floor(wallClock(s, zone) / day);
    for (const s of openingsBetween(closed, first, first + (weeks * 7 + 1) * day, [])) {
      if (!withinPreferences(s, before) || !beforeDeadline(s, now, before)) continue;
      const offset = local(s) - local(first);
      dates[Math.floor(offset / 7)]?.add(offset);
    }
    weeklyDays = dates.map((d) => d.size);
    intro = zh
      ? `Maya 仍在周一和周三上课。假设 ${name} 第五周休假，其他条件不变。`
      : `Maya studies on Mondays and Wednesdays. ${name} takes week 5 off.`;
    emphasis = zh ? "第五周休假" : "Week 5 off";
  } else if (index === 4) {
    after.studyDays = [[1], [1, 3], [6, 0], []][option];
    intro = "Maya needs two lessons on separate days each week. The times follow her local calendar.";
    emphasis =
      option === 0
        ? "Mondays only"
        : option === 1
          ? "Mondays and Wednesdays"
          : option === 2
            ? "Saturdays and Sundays"
            : "Any day";
  } else {
    after.methods = option === 0 ? ["marking"] : option === 1 ? ["mock"] : [];
    intro = "Keep the same test scores and timetable. Change how Maya likes to receive feedback.";
    emphasis = option === 0 ? "Writing feedback" : option === 1 ? "Interview practice" : "No preference";
  }
  const result = findMatches(teachers, after, now, {}, zh);
  const next = result.matches[0];
  if (absence) {
    const replacement = next?.canCourse ? firstName(next.teacher.name) : "";
    title = zh
      ? `${name} 的前两周合适，但第五周排不满`
      : `${name}’s first two weeks fit. Week 5 falls short.`;
    lesson = zh
      ? `${name} 仍可教单节课。${replacement ? replacement + " 能在六周内排满 12 节课，学习目标和预算都不变。" : "目前无法按计划排满六周。"}`
      : `${name} can still teach individual lessons. ${replacement ? replacement + " can teach all 12 lessons within Maya’s budget." : "No full six-week schedule fits."}`;
  } else if (index === 4) {
    title = next?.canCourse
      ? firstName(next.teacher.name) + " can keep this pace"
      : next
        ? "One lesson fits, but the course needs more days"
        : "No opening fits those days";
    lesson = next?.canCourse
      ? `We found two separate days in each of the ${result.plan.weeks} study weeks. Open the plan to see every proposed date.`
      : "Two lessons a week need two distinct days in every study week. Try one lesson or choose a lighter pace.";
    if (zh) {
      intro = "Maya 每周需要分两天上两节课。日期和时段按她所在的时区计算。";
      title = next?.canCourse
        ? firstName(next.teacher.name) + " 能按这个节奏授课"
        : next
          ? "只能约单节课，整期课程需要更多上课日"
          : "所选日期暂无空位";
      lesson = next?.canCourse
        ? `${result.plan.weeks} 周内每周都有两个不同的日期可排课。打开计划，即可查看所有建议日期。`
        : "每周两节课需要每周分两天上课。学生也可以先约单节课，或降低上课频率。";
      emphasis = cn(emphasis);
    }
  } else if (index === 5) {
    const factor = next?.factors.find((f) => f.id === "methods");
    title = factor
      ? firstName(next.teacher.name) +
        " earns " +
        factor.earned +
        " of " +
        factor.weight +
        " feedback points"
      : "The feedback preference is left open";
    lesson = factor
      ? factor.detail +
        " The skill gaps and course length stay fixed. Their importance is balanced against the type of feedback Maya wants."
      : "The points for teaching approach are shared across the remaining factors. A teacher gets no penalty for a preference Maya hasn’t expressed.";
    if (zh) {
      intro = "成绩和上课时间不变。试试调整 Maya 希望老师提供反馈的方式。";
      title = factor
        ? `${firstName(next.teacher.name)} 的反馈方式得分为 ${factor.earned} / ${factor.weight}`
        : "未指定反馈方式";
      lesson = factor
        ? factor.detail + "单项差距和课程时长不变。排名时也会考虑 Maya 偏好的反馈方式。"
        : "教学方式的权重会分配给其他匹配因素。Maya 没有指定偏好，老师不会因此被扣分。";
      emphasis = cn(emphasis);
    }
  }
  return { before, after, original, result, title, intro, lesson, emphasis, teachers, weeklyDays };
}
