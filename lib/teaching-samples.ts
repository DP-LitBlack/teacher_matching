import type { Skill, Teacher } from "./model";

export const teachingStyles = ["model", "guide", "drill"] as const;
export type TeachingStyle = (typeof teachingStyles)[number];
export interface StylePreference {
  skill: Skill;
  style: TeachingStyle;
}
export interface TeachingExample extends StylePreference {
  reply: string;
  replyZh?: string;
}
export const returnReasons = ["approach", "content", "privacy", "translation"] as const;
export type ReplyReview = {
  id: string;
  submitted: number;
  replies: TeachingExample[];
  reason: (typeof returnReasons)[number] | null;
};
export function sameReplies(left: TeachingExample[] = [], right: TeachingExample[] = []) {
  return (
    left.length === right.length &&
    left.every((a) =>
      right.some(
        (b) =>
          a.skill === b.skill &&
          a.style === b.style &&
          a.reply.trim() === b.reply.trim() &&
          (a.replyZh?.trim() || "") === (b.replyZh?.trim() || ""),
      ),
    )
  );
}
export const exampleLimit = 220;
export const exampleMinimum = 20;
export const translationMinimum = 10;

export function styleName(style: TeachingStyle, zh: boolean) {
  return {
    model: zh ? "示范讲解" : "Worked example",
    guide: zh ? "提问引导" : "Guided questions",
    drill: zh ? "分步练习" : "Step-by-step practice",
  }[style];
}

export function lessonCue(style: TeachingStyle, zh: boolean) {
  return {
    model: zh
      ? "先示范一个更好的答案，讲清改动的原因，再让我自己试。"
      : "Show me a stronger answer, explain the change, then let me try.",
    guide: zh
      ? "先提一个问题，引导我自己发现问题并修改答案。"
      : "Start with a question that helps me spot and fix the problem myself.",
    drill: zh
      ? "把难点拆成几个小步骤，带我练一次，再换一道题。"
      : "Break the task into small steps. Practice once with me, then change the question.",
  }[style];
}

type Bilingual = [english: string, chinese: string];
type TeachingTask = {
  label: Bilingual;
  prompt: string;
  statement?: string;
  attempt: string;
  highlight: string;
  // A second, unscored item lets the learner try the idea on a new example.
  practice: {
    prompt: string;
    instruction: Bilingual;
    options: [string, string];
    correct: number;
    explanation: Bilingual;
  };
};
export const teachingTasks: Record<Skill, TeachingTask> = {
  Writing: {
    label: ["Writing · Task 2", "写作 · 大作文"],
    prompt: "Why should cities build more cycle lanes?",
    attempt: "Cycle lanes are good because they help people.",
    highlight: "help people",
    practice: {
      prompt: "Why should libraries stay open late?",
      instruction: ["Which reason gives a specific benefit?", "哪一句给出了具体的好处？"],
      options: [
        "Longer hours would improve people’s lives.",
        "Shift workers could borrow books after work.",
      ],
      correct: 1,
      explanation: [
        "“Shift workers” names who benefits, and “borrow books after work” explains how.",
        "“Shift workers” 点明谁受益，“borrow books after work” 说清了具体好处。",
      ],
    },
  },
  Speaking: {
    label: ["Speaking · Part 1", "口语 · 第一部分"],
    prompt: "Do you like your neighbourhood?",
    attempt: "Yes, it’s nice, very nice.",
    highlight: "nice, very nice",
    practice: {
      prompt: "Do you like cooking?",
      instruction: ["Which answer adds a personal detail?", "哪一句增加了个人细节？"],
      options: ["Yes. On Sundays I make dumplings with my dad.", "Yes, I really, really love cooking."],
      correct: 0,
      explanation: [
        "A day, a dish and a person turn “yes” into a short story. Say your own version aloud.",
        "时间、食物和人物让简单的肯定回答有了画面。试着说说你自己的经历。",
      ],
    },
  },
  Reading: {
    label: ["Reading · True / False / Not Given", "阅读 · 判断题"],
    prompt: "The museum reopened in May after repairs to the roof.",
    statement: "The repairs took three months.",
    attempt: "False",
    highlight: "False",
    practice: {
      prompt: "The pool closed in June for cleaning.",
      instruction: ["“Cleaning lasted two weeks.” Which is it?", "判断 “Cleaning lasted two weeks.”"],
      options: ["False", "Not Given"],
      correct: 1,
      explanation: [
        "June tells us when the pool closed. No end date or duration is given, so we can’t contradict the statement.",
        "六月是关闭时间。文章没给出结束日期或持续时间，无法判断两周的说法是否错误。",
      ],
    },
  },
  Listening: {
    label: ["Listening · Transcript", "听力 · 原文节选"],
    prompt: "Let’s meet at the main gate. Actually, the café would be quieter. See you there.",
    statement: "Where will they meet?",
    attempt: "The main gate",
    highlight: "main gate",
    practice: {
      prompt: "We booked room six. Sorry, they’ve moved us to room nine.",
      instruction: ["Which room should you write down?", "应该填哪间房？"],
      options: ["Room nine", "Room six"],
      correct: 0,
      explanation: [
        "“Sorry” signals a correction. “Moved us to” confirms the new room.",
        "“Sorry” 提示说话人要更正信息，“moved us to” 确认了新房间。",
      ],
    },
  },
};

export function sampleFor(teacher: Pick<Teacher, "skills" | "demonstrations">, skill: Skill) {
  if (!teacher.skills.includes(skill)) return undefined;
  return teacher.demonstrations?.find(
    (item) => item.skill === skill && item.reply.trim().length >= exampleMinimum,
  );
}

export type TeachingCard = { teacher: Teacher; example: TeachingExample };
export type TeachingPair = [TeachingCard, TeachingCard];

const textKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

// A learner can rotate to any author in the pool. Remove authors with no
// contrasting partner even when two teachers submitted the same explanation.
// Count overlaps once per approach so a large directory needs no all-pairs scan.
export function comparisonAuthors(teachers: Teacher[], skill: Skill): Teacher[] {
  const seen = new Set<string>();
  const groups = new Map<TeachingStyle, Map<string, number>>();
  const cards = [];
  for (const teacher of teachers) {
    const example = sampleFor(teacher, skill);
    if (!example || seen.has(teacher.id)) continue;
    seen.add(teacher.id);
    const english = textKey(example.reply);
    const chinese = example.replyZh ? textKey(example.replyZh) : "";
    const keys = ["en:" + english];
    if (chinese) keys.push("zh:" + chinese, JSON.stringify([english, chinese]));
    const counts = groups.get(example.style) ?? new Map<string, number>();
    groups.set(example.style, counts);
    for (const key of ["total", ...keys]) counts.set(key, (counts.get(key) ?? 0) + 1);
    cards.push({ teacher, style: example.style, keys });
  }
  return cards
    .filter(({ style, keys }) => {
      for (const [other, counts] of groups) {
        if (style === other) continue;
        // A reply repeated in both languages was subtracted twice.
        const [sameEn, sameZh = 0, both = 0] = keys.map((key) => counts.get(key) ?? 0);
        if (counts.get("total")! > sameEn + sameZh - both) return true;
      }
      return false;
    })
    .map(({ teacher }) => teacher);
}

// Rotate the starting point without creating a quadratic list of pairs.
// The caller supplies either one eligible booking tier, or one public directory.
export function teachingPair(
  teachers: Teacher[],
  skill: Skill,
  offset = 0,
  reverse = false,
): TeachingPair | undefined {
  let first: TeachingCard | undefined;
  for (let i = 0; i < teachers.length; i++) {
    const teacher = teachers[(i + offset) % teachers.length];
    const example = sampleFor(teacher, skill);
    if (!example) continue;
    if (!first) {
      first = { teacher, example };
      continue;
    }
    if (
      teacher.id === first.teacher.id ||
      example.style === first.example.style ||
      textKey(example.reply) === textKey(first.example.reply) ||
      (example.replyZh &&
        first.example.replyZh &&
        textKey(example.replyZh) === textKey(first.example.replyZh))
    )
      continue;
    const second = { teacher, example };
    return reverse ? [second, first] : [first, second];
  }
}
