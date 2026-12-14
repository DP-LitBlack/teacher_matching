import { relevantMethods, type Method, type Signal, type Topic } from "./learning";
import { concepts, nextItem, type ConceptNeed } from "./needs";
import { itemById, skillOf, type Item } from "./questions";
import type { Goals } from "./model";
import type { TeachingStyle } from "./teaching-samples";
import { trials } from "./independent-practice";

// In a two-item round the first priority gets a guaranteed turn. A miss
// earns a fresh example. A hit opens the second priority or a new technique.
// With no declared focus the existing needs/contrast model chooses the area.
export function quickQuestion(
  goals: Goals,
  evidence: Signal[],
  contrast: Partial<Record<Topic, number>>,
) {
  const last = evidence[0];
  const previous = last && itemById(last.item);
  const skill =
    previous && last.correct === false
      ? skillOf(previous)
      : (goals.focus[evidence.length] ?? goals.focus[0]);
  return nextItem({ ...goals, evidence }, contrast, skill, goals.evidence)?.q;
}

type Mode = "review" | "live" | "rehearsal" | "open";
const practiceMode: Record<Method, Mode> = {
  homework: "review",
  marking: "review",
  conversation: "live",
  live: "live",
  timed: "rehearsal",
  mock: "rehearsal",
};
type Description = [name: string, nameZh: string, approach: string, approachZh: string];
const types: Record<TeachingStyle, Record<Mode, Description>> = {
  model: {
    open: [
      "The Observer",
      "示范观察型",
      "See a stronger answer, then borrow one technique for your own.",
      "先看更好的答案，再挑一个技巧用到自己的回答里。",
    ],
    review: [
      "The Editor",
      "对照精修型",
      "Compare your work with a model and revise it in your own time.",
      "对照范例，在课后按自己的节奏修改答案。",
    ],
    live: [
      "The Practitioner",
      "示范跟练型",
      "Watch a teacher work through one example, then try it together.",
      "先看老师示范，再和老师一起练一个新例子。",
    ],
    rehearsal: [
      "The Strategist",
      "示范实战型",
      "Study a model answer, then put its structure to work under exam conditions.",
      "看懂范例的结构，再到模拟考试中试用。",
    ],
  },
  guide: {
    open: [
      "The Investigator",
      "提问探索型",
      "A well-placed question lets you find the clue and explain the fix yourself.",
      "老师用一个问题点拨，你自己找线索，讲清怎么改。",
    ],
    review: [
      "The Analyst",
      "反思推理型",
      "Take a teacher’s question away, find the evidence and revise your answer.",
      "带着老师的问题独立找依据，再修改自己的答案。",
    ],
    live: [
      "The Explorer",
      "对话探索型",
      "Think aloud with a teacher who asks a follow-up at the right moment.",
      "边说边梳理思路，让老师在关键处追问。",
    ],
    rehearsal: [
      "The Tactician",
      "临场推理型",
      "Use a guiding question to build a mental cue for your next mock task.",
      "把老师的追问变成下一次模拟练习时的自我提示。",
    ],
  },
  drill: {
    open: [
      "The Builder",
      "分步练习型",
      "Break the task into small moves and practise each one on a new example.",
      "把任务拆成小步骤，再换例子逐步练习。",
    ],
    review: [
      "The Planner",
      "分步巩固型",
      "Work through a short checklist and revisit each step after feedback.",
      "按清单逐项练习，收到反馈后再逐步复盘。",
    ],
    live: [
      "The Collaborator",
      "互动跟练型",
      "Practise one step at a time with a teacher checking each attempt.",
      "和老师一小步一小步地练，每次尝试后都一起核对。",
    ],
    rehearsal: [
      "The Competitor",
      "分步实战型",
      "Rehearse one move at a time, then put the sequence together in a mock task.",
      "先分步练熟，再在模拟任务中把步骤串起来。",
    ],
  },
};

// The profile describes explicit preferences. It never feeds back into the
// score. A tie between practice modes stays open unless the learner broke it.
export function coachingProfile(goals: Goals, zh: boolean) {
  if (!goals.feedbackStyle) return null;
  const { style, skill } = goals.feedbackStyle;
  const methods = relevantMethods(goals);
  const modes = new Set(methods.map((m) => practiceMode[m]));
  const mode: Mode =
    goals.methodPriority && methods.includes(goals.methodPriority)
      ? practiceMode[goals.methodPriority]
      : modes.size === 1
        ? practiceMode[methods[0]]
        : "open";
  const [name, nameZh, text, textZh] = types[style][mode];
  return { style, skill, mode, name: zh ? nameZh : name, text: zh ? textZh : text, methods };
}

export function observations(goals: Goals) {
  // Prefer repeated misses, then a single miss, then mixed evidence.
  // Preserve answer order for ties, even when a learner chose a second skill.
  const position = (t: Topic) => goals.evidence?.findIndex((r) => itemById(r.item)?.topic === t) ?? -1;
  return concepts(goals)
    .filter((t) => t.misses + t.correct > 0)
    .sort((a, b) => b.evidence - a.evidence || position(a.topic) - position(b.topic))
    .map((t) => {
      const attempts = (goals.evidence ?? []).filter(
        (r) => r.correct !== null && itemById(r.item)?.topic === t.topic,
      );
      const focus = attempts.find((s) => s.correct === false) ?? attempts[0];
      const item = itemById(focus.item)!;
      const second = attempts[1] && itemById(attempts[1].item);
      return {
        ...t,
        item,
        parallel: !!second && second.anchor === item.anchor && second.id !== second.anchor,
        recovered: attempts[0]?.correct === false && attempts[1]?.correct === true,
      };
    });
}

export function finding(
  c: ConceptNeed & { item: Item; recovered: boolean; parallel: boolean },
  zh: boolean,
) {
  const i = zh ? 1 : 0;
  if (!c.misses)
    return {
      label: zh ? "这次做对了" : "What you spotted",
      summary: trials[c.item.anchor].recognised[i],
      impact: zh
        ? "这道题答对了，不会因此增加练习权重。"
        : "This answer adds no extra weight for this technique.",
    };
  if (c.correct >= c.misses)
    return {
      label: zh ? "再验证一次" : "Worth another try",
      summary:
        c.recovered && c.parallel
          ? zh
            ? "第一题答错了，读完讲解后，你在新题里找到了线索。"
            : "After missing the first clue, you got the follow-up right."
          : zh
            ? "这一专项一对一错。下次试试不看提示独立完成。"
            : "One right, one missed in this area. Try it once without a hint.",
      impact: zh
        ? "两次结果相抵，小测不会增加这项技巧的权重。"
        : "The two results balance out. No extra weight from the check.",
    };
  if (c.misses > 1)
    return {
      label: zh ? "优先练习" : "Practise first",
      summary: !c.parallel
        ? zh
          ? "这一专项有两题没答对。"
          : "You missed two questions in this area."
        : zh
          ? "换了一个例子，同一技巧两次都没答对。"
          : "Two different examples caught you on the same technique.",
      impact: zh
        ? "两次都答错，匹配会更看重老师是否擅长这项技巧。"
        : "Two misses increase the weight of a teacher’s experience with this technique.",
    };
  return {
    label: zh ? "有待确认" : "Possible gap",
    summary: zh
      ? "这次答错了一题。请老师用新例子再确认。"
      : "You missed one example. Ask your teacher to check it with a fresh one.",
    impact: zh
      ? "单次失误只提供初步线索。"
      : "One miss gives this technique a small, provisional weight.",
  };
}
