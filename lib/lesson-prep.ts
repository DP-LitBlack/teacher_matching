import { recommend, type Recommendation } from "./course";
import { dimensions, type Topic } from "./learning";
import type { Goals, Skill } from "./model";
import { practiceZh } from "./i18n/training";
import { styleName, type TeachingStyle } from "./teaching-samples";

// A student can choose a specialist from the single-lesson tier. Prepare that
// lesson around the highest-priority assigned skill this teacher actually offers.
// The learner's own multi-skill plan stays intact.
export function appointmentGoals(goals: Goals, skills: Skill[], plan?: Recommendation) {
  if (goals.lessonFocus) return goals;
  const course = plan ?? recommend(goals);
  if (skills.includes(course.curriculum[0].units[0].skill)) return goals;
  const offered = course.needs.filter(
    (n) => course.distribution[n.skill] > 0 && skills.includes(n.skill),
  );
  const first = offered.find((n) => goals.focus.includes(n.skill)) ?? offered[0];
  return first ? { ...goals, lessonFocus: first.skill } : goals;
}

type Pair = [en: string, zh: string];
const preparation: Record<Topic, { student: Pair; teacher: Pair }> = {
  argument: {
    student: [
      "Could we check whether my examples support the main point of each paragraph?",
      "能和我一起看看每段的例子是否能支撑这一段的观点吗？",
    ],
    teacher: [
      "Bring one essay paragraph and its question. Underline the example you chose to support your point.",
      "请带上作文题目和一个主体段，画出你用来支撑观点的例子。",
    ],
  },
  overview: {
    student: [
      "Can we practice choosing the two trends that belong in a chart overview?",
      "能练习一下如何选出图表中最值得写进概述的两个趋势吗？",
    ],
    teacher: [
      "Choose a chart and write a two-sentence overview. Bring both so we can compare your main trends with the data.",
      "请找一张图表，用两句话概述主要趋势。上课时我们会对照数据一起修改。",
    ],
  },
  tone: {
    student: [
      "Could we compare how I would make the same request to a friend and to a manager?",
      "想练习如何针对朋友和经理，用不同的语气表达同一个请求。",
    ],
    teacher: [
      "Write the same request to a friend and to a manager. Bring the two openings and closing lines.",
      "请分别向朋友和经理写出同一个请求，带上两封信的开头和结尾。",
    ],
  },
  accuracy: {
    student: [
      "I’d like to find one grammar issue I can learn to catch when I proofread.",
      "想找出一个常见的语法问题，学会在检查时自己改正。",
    ],
    teacher: [
      "Bring a short paragraph from a recent answer. Mark two sentences you would like to check for grammar.",
      "请带上最近写的一段话，标出两句想核对语法的句子。",
    ],
  },
  fluency: {
    student: [
      "Could we practice extending a short answer without pausing or starting over?",
      "想练习如何自然地展开简短回答，减少停顿和重说。",
    ],
    teacher: [
      "Choose a familiar topic and speak for one minute. Note where you ran out of ideas and bring the question to class.",
      "请选择一个熟悉的话题说一分钟，记下卡住的地方，上课时带上题目。",
    ],
  },
  pronunciation: {
    student: [
      "Could we work on the words I should stress so my main point is clear?",
      "想了解一句话里哪些词需要重读，才能让重点更清楚。",
    ],
    teacher: [
      "Prepare three sentences about your week. Underline the words you want a listener to notice, then read them aloud.",
      "请用三句话聊聊这周的经历，画出你希望听者注意的词，再朗读一遍。",
    ],
  },
  precision: {
    student: [
      "Can we practice describing something clearly when I can’t recall the exact word?",
      "想练习在一时想不起某个词时，换个说法把意思表达清楚。",
    ],
    teacher: [
      "Choose two objects you use every day. Try describing them without naming them and note the phrases you need.",
      "请选两件日常用品，试着不说名字来描述它们，记下你想用但不会说的短语。",
    ],
  },
  evidence: {
    student: [
      "Can we work on the difference between False and Not Given using lines from a passage?",
      "想结合原文，练习判断 False 和 Not Given 的区别。",
    ],
    teacher: [
      "Bring a short passage and one True, False or Not Given question. Mark the line that influenced your answer.",
      "请带一篇短文和一道判断题，标出影响你选择答案的原文。",
    ],
  },
  headings: {
    student: [
      "Could we compare two similar headings and work out which covers the whole paragraph?",
      "想练习比较两个相似的标题，判断哪个更能概括整段。",
    ],
    teacher: [
      "Bring one paragraph and two headings that both seem plausible. Write a five-word title of your own first.",
      "请带上一个段落和两个容易混淆的标题，先自己用五个英文单词拟一个标题。",
    ],
  },
  paraphrase: {
    student: [
      "I’d like to find evidence faster when the passage uses different words from the question.",
      "想练习在题目和原文用词不同时，更快定位答案依据。",
    ],
    teacher: [
      "Choose two reading questions. Pair one phrase in each question with the words that express it in the passage.",
      "请选两道阅读题，分别找出题目中的一个短语和原文中对应的同义表达。",
    ],
  },
  corrections: {
    student: [
      "Can we practice spotting when a speaker changes their mind and gives a different answer?",
      "想练习听出说话人改变主意时的提示，抓住最后的答案。",
    ],
    teacher: [
      "Listen to a short conversation. Write down an initial suggestion and the final decision, plus the words that signal the change.",
      "请听一段短对话，记下最初的建议、最终的决定以及提示变化的词。",
    ],
  },
  details: {
    student: [
      "Could we check why I miss small details such as spelling, numbers and plurals?",
      "能和我一起找出为什么容易漏掉拼写、数字和复数等细节吗？",
    ],
    teacher: [
      "Try one form-completion question. Bring your answer and mark any spelling, number or plural you were unsure of.",
      "请做一道听力填表题，带上答案，标出不确定的拼写、数字或复数形式。",
    ],
  },
  signposts: {
    student: [
      "Could we practice hearing when the speaker finishes one idea and moves to the next?",
      "想练习听出说话人何时结束一个观点并转向下一个观点。",
    ],
    teacher: [
      "Listen to a short talk and list three phrases that introduce a new point. Note where you lost the thread.",
      "请听一段短讲座，列出三个引出新观点的短语，记下没跟上的地方。",
    ],
  },
};

const method: Record<TeachingStyle, { student: Pair; teacher: Pair }> = {
  guide: {
    student: [
      "Please ask questions so I can find the next step myself.",
      "希望您用提问引导我自己找到下一步。",
    ],
    teacher: [
      "I’ll ask questions to help you work out the next step.",
      "课上我会通过提问，引导你自己找到下一步。",
    ],
  },
  model: {
    student: ["Please show me a worked example before I try.", "希望您先示范一遍，再让我试试。"],
    teacher: [
      "I’ll show you a worked example, then give you a turn.",
      "课上我会先做示范，再请你试一次。",
    ],
  },
  drill: {
    student: [
      "Please break it into steps and let me try a new question.",
      "希望您把任务拆成小步骤，再让我换一道题试试。",
    ],
    teacher: [
      "We’ll practice one step at a time, then try a new question.",
      "我们会分步练习，再换一道新题试试。",
    ],
  },
};
const level = {
  student: [
    "Could we start with a short task and decide which skill I should work on first?",
    "能先做一个小练习，帮我确定最需要提高的单项吗？",
  ],
  teacher: [
    "Bring a recent practice answer if you have one. Otherwise we’ll try a short task together to decide where to begin.",
    "如果有近期练习，请带上答案。没有也没关系，我们会一起做一个小练习，确定从哪里开始。",
  ],
};

// A draft is always deliberately inserted and editable. It contains no names,
// personal scores, contact information, prices or past student responses.
export function noteDraft(goals: Goals, teacher: boolean, zh: boolean) {
  const first = recommend(goals).curriculum[0].units[0];
  const role = teacher ? "teacher" : "student";
  const preference = goals.feedbackStyle;
  const item = goals.current === null && !goals.lessonFocus ? level : preparation[first.topic];
  const i = zh ? 1 : 0;
  const cue = preference?.skill === first.skill ? method[preference.style][role][i] : "";
  return [item[role][i], cue].filter(Boolean).join(zh ? "" : " ");
}

export function lessonOutline(goals: Goals, zh: boolean) {
  const first = recommend(goals, zh).curriculum[0].units[0];
  const detail = dimensions[first.topic];
  const preference = goals.feedbackStyle;
  const style = preference?.skill === first.skill ? preference.style : undefined;
  const initial = goals.current === null && !goals.lessonFocus;
  const approach: Record<TeachingStyle, Pair> = {
    guide: [
      "Use one question to find the weak point. Decide what to change before the teacher gives the answer.",
      "跟着老师的问题找出薄弱点，先自己想想怎么改，再听讲解。",
    ],
    model: [
      "Compare a worked example with the first attempt. Identify the one change that helped most.",
      "对照示范和第一次作答，找出最有用的一处改动。",
    ],
    drill: [
      "Break the task into steps. Practice the hardest step together before trying a new question.",
      "把任务拆成小步骤，先一起练习最难的一步，再尝试新题。",
    ],
  };
  return [
    {
      minutes: 5,
      title: initial ? (zh ? "评估起点" : "Starting level") : zh ? "确定目标" : "Set a goal",
      text: initial
        ? zh
          ? "先独立试做一道题，请老师评估起点。"
          : "Try a short task independently so the teacher can check your starting level."
        : zh
          ? "一起看近期的练习或现场做一道题，确定一个改进目标。"
          : "Share a recent answer or try a short task. Agree on one goal for the lesson.",
    },
    {
      minutes: 10,
      title: style ? styleName(style, zh) : zh ? "一起分析" : "Look closer",
      text: style
        ? approach[style][zh ? 1 : 0]
        : zh
          ? "一起看一份答案，找出最值得改进的一处。"
          : "Review a sample answer together and choose one thing to improve.",
    },
    {
      minutes: 25,
      title: zh ? "独立练习" : "Your turn",
      text: zh ? practiceZh[first.topic].tasks[0] : detail.task,
    },
    {
      minutes: 10,
      title: zh ? "课后自查" : "Check your work",
      text: zh ? practiceZh[first.topic].check : detail.checkpoint,
    },
  ];
}
