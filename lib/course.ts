import { chinese as cn } from "./i18n/labels";
import { practiceZh, phasesZh } from "./i18n/training";
import { exerciseFor, nextTopic } from "./tasks";
import { bandLabel, type Goals, type Skill } from "./model";
import { dimensions, topicsFor, type Topic } from "./learning";
import { baseline, concepts, learningNeeds, sectionRoute, total, type Need, type Route } from "./needs";

export type Unit = { number: number; skill: Skill; topic: Topic; title: string; task: string };
export interface CourseWeek {
  number: number;
  title: string;
  units: Unit[];
  check: string;
}
export type Recommendation = {
  title: string;
  weeks: number;
  lessons: number;
  practice: string;
  rationale: string;
  limited: boolean;
  suggested: number;
  curriculum: CourseWeek[];
  route: Route | null;
  needs: Need[];
  distribution: Record<Skill, number>;
  halfSteps: number | null;
};

// Section minimums can consume every slot in a short sprint. The highest
// learning need is not necessarily the skill taught at the first lesson.
export function firstLessonSkill(goals: Goals, plan?: Recommendation) {
  return goals.lessonFocus ?? (plan ?? recommend(goals)).curriculum[0].units[0].skill;
}

// Use highest averages (Sainte-Laguë), with an initial seat for each required
// minimum if the plan is long enough. Then interleave so the most urgent
// skill starts early, without front-loading the whole course with one skill.
export function allocate(needs: Need[], lessons: number) {
  const counts: Record<Skill, number> = { Writing: 0, Speaking: 0, Reading: 0, Listening: 0 };
  let remaining = lessons;
  for (const n of needs)
    if (n.shortfall > 0 && remaining > 0) {
      counts[n.skill]++;
      remaining--;
    }
  const score = (n: Need) => n.share / (2 * counts[n.skill] + 1);
  for (let i = 0; i < remaining; i++) {
    const best = needs.reduce((a, b) => (score(b) > score(a) ? b : a));
    counts[best.skill]++;
  }
  return counts;
}
function weeksFor(
  goals: Goals,
  needs: Need[],
  lessons: number,
  distribution: Record<Skill, number>,
  zh: boolean,
) {
  const used = { Writing: 0, Speaking: 0, Reading: 0, Listening: 0 };
  const curriculum: CourseWeek[] = [];
  const visits = new Map<Topic, number>();
  const phases = [
    [
      "Work through an example",
      "Compare your first attempt with a model response and explain one difference.",
    ],
    [
      "Try it with guidance",
      "Pause at the difficult step. Have your teacher demonstrate it, then repeat it independently.",
    ],
    ["Apply the feedback", "Redo the task from memory. Compare both versions and record what improved."],
    ["Work under time pressure", "Use a new prompt under a time limit. Mark where the time went."],
    [
      "Check consistency",
      "Try a fresh example without hints. Bring your two most frequent errors back to class.",
    ],
    [
      "Transfer the technique",
      "Apply the same technique to an unfamiliar topic. Explain the change to your teacher.",
    ],
  ];
  for (let i = 0; i < lessons; i++) {
    const n = needs
      .filter((n) => used[n.skill] < distribution[n.skill])
      .reduce((best, next) => {
        const due = (v: Need) => (distribution[v.skill] * (i + 1)) / lessons - used[v.skill];
        return due(next) > due(best) ? next : best;
      });
    const occurrence = used[n.skill]++;
    const specified = n.topics.map((t) => t.topic);
    const available = topicsFor(n.skill, goals.exam);
    const topic = nextTopic(specified, available, occurrence);
    const visit = visits.get(topic) ?? 0;
    visits.set(topic, visit + 1);
    const exercise = zh ? practiceZh[topic].tasks[visit % 4] : exerciseFor(topic, visit);
    const phase = phases[((visit % 4) + Math.floor(visit / 4)) % phases.length];
    const detail = dimensions[topic];
    const first = i === 0;
    const last = i === lessons - 1;
    const title = first
      ? baseline(goals) === null
        ? "Check your starting level"
        : "Set a baseline"
      : last
        ? "Timed rehearsal"
        : phase[0];
    const task = zh
      ? first
        ? (goals.exam === "Undecided" ? "先确认适合你的考试类别。" : "") +
          (baseline(goals) === null
            ? "请老师评估一次独立完成的练习。"
            : "带一份最近的答案来一起分析。") +
          exercise
        : last
          ? "限时完成一道新题，与最初的表现对比，并和老师商量考前需要复习的内容。"
          : exercise + phasesZh[((visit % 4) + Math.floor(visit / 4)) % phases.length]
      : first
        ? (goals.exam === "Undecided" ? "Confirm the right test type. " : "") +
          (baseline(goals) === null
            ? "Have your teacher assess an unassisted attempt. "
            : "Bring a recent answer for review. ") +
          exercise
        : last
          ? "Try a fresh timed task, compare it with your baseline and agree on what to repeat before test day."
          : exercise + " " + phase[1];
    if (i % goals.pace === 0)
      curriculum.push({
        number: curriculum.length + 1,
        title: "",
        units: [],
        check: zh ? practiceZh[topic].check : detail.checkpoint,
      });
    curriculum.at(-1)!.units.push({ number: i + 1, skill: n.skill, topic, title, task });
  }
  curriculum.forEach((week, i) => {
    week.title =
      i === 0
        ? "Check your starting point"
        : i === curriculum.length - 1
          ? "Rehearse the test"
          : [
              ...new Set(
                week.units.map((u) => (zh ? cn(dimensions[u.topic].label) : dimensions[u.topic].label)),
              ),
            ].join(" · ");
    if (i === curriculum.length - 1)
      week.check = zh
        ? "请老师批改一份新答案，并根据最新单项分数更新计划。"
        : "Review a fresh sample with your teacher. Update the plan using the new section results.";
  });
  return curriculum;
}

export function recommend(goals: Goals, zh = false): Recommendation {
  const route = sectionRoute(goals);
  const needs = learningNeeds(goals, route);
  if (goals.lessonFocus) {
    const skill = goals.lessonFocus;
    const primary = { ...needs.find((n) => n.skill === skill)! };
    if (goals.lessonTopic)
      primary.topics = concepts({ ...goals, topics: [goals.lessonTopic] }).filter(
        (t) => t.topic === goals.lessonTopic,
      );
    const topic = primary.topics[0]?.topic ?? topicsFor(skill, goals.exam)[0];
    const focus = dimensions[topic];
    const unit = {
      number: 1,
      skill,
      topic,
      title: "Focused practice",
      task: zh ? practiceZh[topic].tasks[0] : focus.task,
    };
    const distribution = { Writing: 0, Speaking: 0, Reading: 0, Listening: 0 };
    distribution[skill] = 1;
    return {
      title: skill + " focus lesson",
      weeks: 1,
      lessons: 1,
      suggested: 1,
      limited: false,
      route: null,
      practice: zh ? "50 分钟" : "50 min",
      halfSteps: null,
      needs: [{ ...primary, share: 1 }],
      distribution,
      rationale: zh
        ? "从“" + cn(focus.label) + "”开始，确认下一步怎么练，再决定是否预约更多课。"
        : "Start with " +
          focus.label.toLowerCase() +
          ". Check the next step before committing to a course.",
      curriculum: [
        {
          number: 1,
          title: focus.label,
          units: [unit],
          check: zh ? practiceZh[topic].check : focus.checkpoint,
        },
      ],
    };
  }
  const current = baseline(goals);
  const { target, deadline, pace, focus } = goals;
  const minimumSteps = total(needs.map((n) => n.shortfall * 2));
  // Overall bands hide the raw average. With an overall score only, use its
  // midpoint strictly for the size of the block. Never fabricate section bands.
  const halfSteps =
    route?.steps ?? (current === null ? null : Math.max(minimumSteps, (target - current) * 8 - 2, 0));
  const concentrated = Math.max(0, ...needs.map((n) => n.shortfall * 2 - 2));
  const practiceFactor =
    goals.minutes === 15 ? 1.18 : goals.minutes === 45 ? 0.94 : goals.minutes === 60 ? 0.87 : 1;
  const units =
    halfSteps === null
      ? Math.max(8, minimumSteps * 1.5 + 2)
      : halfSteps === 0
        ? 4
        : Math.max(4, 2 + 1.5 * halfSteps + concentrated);
  const ideal = Math.max(4, Math.ceil(units * (halfSteps ? practiceFactor : 1)));
  const suggested = Math.min(24, ideal);
  const weeks = Math.min(deadline || Infinity, Math.ceil(suggested / pace));
  const lessons = weeks * pace;
  const limited = lessons < suggested;
  const distribution = allocate(needs, lessons);
  const primary = needs.find((n) => distribution[n.skill] > 0)!;
  const heading = primary.topics[0] ? dimensions[primary.topics[0].topic].label : primary.skill;
  const title = limited
    ? deadline <= 2
      ? "Exam sprint"
      : heading + " sprint"
    : current === null
      ? "IELTS foundations"
      : halfSteps === 0
        ? "Exam rehearsal"
        : ideal > 24
          ? "Core skills builder"
          : primary.topics.length
            ? heading + " practice"
            : focus.length === 0 && !route
              ? "Complete IELTS preparation"
              : primary.skill + " intensive";
  const curriculum = weeksFor(goals, needs, lessons, distribution, zh);
  let rationale = zh
    ? current === null
      ? "先请老师在第一节课评估你的水平，再一起调整后续安排。"
      : halfSteps === 0
        ? !route && needs.some((n) => n.current === null && n.minimum)
          ? "你的总分已达标。接下来核对单项最低分要求，再通过限时训练确认能否稳定发挥。"
          : "你已经达到或超过目标。建议用一轮限时练习检验发挥是否稳定。"
        : current >= target && minimumSteps > 0
          ? "总分已达标，本阶段重点补足未达标的单项。"
          : route
            ? "要达到总分 " +
              bandLabel(target) +
              "，这个方案需要各单项合计提高 " +
              (route.steps / 2).toFixed(1) +
              " 分。计划为" +
              cn(primary.skill) +
              "安排了 " +
              distribution[primary.skill] +
              " 节课。"
            : "从 " +
              bandLabel(current) +
              " 分到 " +
              bandLabel(target) +
              " 分，建议先上 " +
              suggested +
              " 节课，包括水平评估和限时模考。"
    : current === null
      ? "Start with a teacher-led level check. Use the first lesson to set a baseline and revise the remaining sessions."
      : halfSteps === 0
        ? !route && needs.some((n) => n.current === null && n.minimum)
          ? "Your overall band meets the target. Check each section minimum and use timed practice to confirm consistency."
          : "You’re at or above the stated goal. Use a short block of timed practice to check consistency."
        : current >= target && minimumSteps > 0
          ? "Your overall score meets the target. This block works on the remaining section minimums."
          : route
            ? "A route to band " +
              bandLabel(target) +
              " needs " +
              route.steps +
              " half-band " +
              (route.steps === 1 ? "step" : "steps") +
              " in total. The plan gives " +
              distribution[primary.skill] +
              (distribution[primary.skill] === 1 ? " lesson to " : " lessons to ") +
              primary.skill +
              "."
            : "From band " +
              bandLabel(current) +
              " to " +
              bandLabel(target) +
              ", we suggest a block of " +
              suggested +
              " lessons including a baseline and a timed rehearsal.";
  if (lessons > suggested)
    rationale += zh
      ? "按每周 " + pace + " 节课排满整周，共 " + lessons + " 节。"
      : " At " + pace + " lessons a week, the estimate rounds up to " + lessons + " lessons.";
  if (limited)
    rationale += zh
      ? "按这个频率，考前只能安排 " + lessons + " 节课。第一次阶段评估后，建议再确认考试日期是否合适。"
      : " Your deadline allows " +
        lessons +
        " lessons at this pace. Revisit your test date after the first checkpoint.";
  else if (ideal > 24)
    rationale += zh
      ? "这是第一阶段。确定考试日期前请重新评估。"
      : " This is a first phase. Reassess before setting a final test date.";
  else if (current !== null && halfSteps && goals.minutes !== undefined && goals.minutes !== 30)
    rationale += zh
      ? "计划按每天自学 " + goals.minutes + " 分钟估算。"
      : " The block allows for " + goals.minutes + " minutes of daily practice.";
  return {
    title,
    weeks,
    lessons,
    practice: zh ? "每天 " + (goals.minutes ?? 30) + " 分钟" : (goals.minutes ?? 30) + " min daily",
    rationale,
    limited,
    suggested,
    route,
    needs,
    distribution,
    halfSteps,
    curriculum,
  };
}
