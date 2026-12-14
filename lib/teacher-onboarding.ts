import { chinese } from "./i18n/labels";
import { dimensions, teacherMethods } from "./learning";
import type { Profile, Skill } from "./model";
import type { TeachingStyle } from "./teaching-samples";

export const demoTeacherId = "demo-applicant";

export function blankTeacher(zone: string, name = ""): Profile {
  return {
    name,
    country: "",
    languages: "English",
    years: NaN,
    qualification: "",
    exams: [],
    skills: [],
    bio: "",
    rate: NaN,
    zone,
    weekdays: [],
    hours: [],
  };
}

// Only offered inside the private, in-memory tour. Never invent a reply,
// a qualification, a rate or years of experience for a real applicant.
export function practiceTeacher(zone: string): Profile {
  return {
    ...blankTeacher(zone),
    name: "Alex Lin",
    country: "Singapore",
    languages: "English, Mandarin",
    years: 4,
    qualification: "CELTA",
    exams: ["Academic"],
    skills: ["Writing", "Speaking"],
    rate: 29,
    weekdays: [1, 3, 6],
    hours: [10, 15, 19],
  };
}

// Generate plain public text from the teacher's selections only. A style,
// sample, language, expertise tag or score is never inferred from a bio.
// Recalculate up to the moment the teacher takes over editing the text.
export function listingProfile(p: Profile): Profile {
  if (p.bio.trim() || !p.skills.length || !p.exams.length) return p;
  const list = new Intl.ListFormat("en", { type: "conjunction", style: "long" });
  const tests = list.format(p.exams);
  const areas = list.format(p.skills);
  const topics = (p.expertise ?? []).map((t) => dimensions[t].label);
  const formats = (p.methods ?? []).map((m) => teacherMethods[m]);
  const primary = p.skills[0];
  const en = [
    "I teach " + areas + " for IELTS " + tests + " in 50-minute, one-to-one lessons.",
    p.skills.length > 1 && "My main focus is " + primary + ".",
    topics.length > 0 && "We can work on " + list.format(topics).toLowerCase() + ".",
    formats.length > 0 && "I offer " + list.format(formats).toLowerCase() + ".",
  ]
    .filter(Boolean)
    .join(" ");
  const zh = [
    "我提供每节 50 分钟的雅思" +
      p.exams.map(chinese).join("和") +
      "一对一辅导，教授" +
      p.skills.map(chinese).join("、") +
      "。",
    p.skills.length > 1 && "我主教" + chinese(primary) + "。",
    topics.length > 0 && "可以一起练习" + topics.map(chinese).join("、") + "。",
    formats.length > 0 && "我可以提供" + formats.map(chinese).join("、") + "。",
  ]
    .filter(Boolean)
    .join("");
  return { ...p, bio: en, bioZh: p.bioZh?.trim() || zh };
}

// Updating an unedited template should follow a later change to the exam,
// primary skill or teaching methods. A single edit in either language keeps
// the teacher's full copy under their own control.
export function editableProfile(p: Profile): Profile {
  if (!p.bio || !p.bioZh) return p;
  const blank = { ...p, bio: "", bioZh: undefined };
  const template = listingProfile(blank);
  return p.bio === template.bio && p.bioZh === template.bioZh ? blank : p;
}

type Pair = [string, string];
// Scaffolding for the author, never pre-filled into the student's comparison.
export const replyPrompts: Record<Skill, Record<TeachingStyle, Pair>> = {
  Writing: {
    model: [
      "Rewrite “help people” with one specific benefit. Explain your change.",
      "把 “help people” 换成一个具体好处，并解释为什么这样改。",
    ],
    guide: [
      "Ask the writer to name who benefits and what changes for them.",
      "提问引导学生说出谁受益，以及具体有什么变化。",
    ],
    drill: [
      "Give two small steps to turn this vague reason into a specific one.",
      "设计两个小步骤，让学生把笼统的理由写具体。",
    ],
  },
  Speaking: {
    model: [
      "Model a short reply that replaces “nice” with a personal detail.",
      "示范怎样用一个个人细节替换 “nice”。",
    ],
    guide: [
      "Ask a follow-up that brings out a detail about the neighbourhood.",
      "追问一句，引导学生说出社区里的一个细节。",
    ],
    drill: [
      "Give a short speaking exercise to practise adding a personal detail.",
      "设计一个口头小练习，让学生补充个人细节。",
    ],
  },
  Reading: {
    model: [
      "Show the difference between evidence of a date and evidence of duration.",
      "示范怎样区分日期和时长的证据。",
    ],
    guide: [
      "Ask which dates would be needed to check the three months.",
      "引导学生思考，判断三个月的工期需要哪些日期。",
    ],
    drill: [
      "Give steps to check for a contradiction before choosing False.",
      "设计几个步骤，引导学生先找矛盾依据再选 False。",
    ],
  },
  Listening: {
    model: [
      "Show which words change the meeting place and why they matter.",
      "示范如何找出更改地点的词，并解释原因。",
    ],
    guide: [
      "Ask what changed after the speaker said “Actually”.",
      "引导学生找出 “Actually” 之后发生了什么变化。",
    ],
    drill: [
      "Give a short routine for updating a note when the speaker changes plans.",
      "设计一个短练习，训练学生在计划变化后修改笔记。",
    ],
  },
};
