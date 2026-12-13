import type { Goals, Skill } from "./model";

export const topics = [
  "argument",
  "overview",
  "tone",
  "accuracy",
  "fluency",
  "pronunciation",
  "precision",
  "evidence",
  "headings",
  "paraphrase",
  "corrections",
  "details",
  "signposts",
] as const;
export type Topic = (typeof topics)[number];
export const methods = ["marking", "mock", "live", "homework", "timed", "conversation"] as const;
export type Method = (typeof methods)[number];
export const methodsText: Record<Method, string> = {
  marking: "Written corrections",
  mock: "Mock interviews",
  live: "Feedback as I go",
  homework: "Structured homework",
  timed: "Timed drills",
  conversation: "Guided conversation",
};
// A single workshop focuses on one skill. Avoid penalizing an essay coach
// for not offering the learner's separately requested speaking interview.
export function relevantMethods(g: Goals) {
  const methods = g.methods ?? [];
  if (!g.lessonFocus) return methods;
  const relevant = methods.filter((m) =>
    m === "mock" || m === "conversation"
      ? g.lessonFocus === "Speaking"
      : m === "marking"
        ? g.lessonFocus === "Writing"
        : true,
  );
  return relevant;
}
export const teacherMethods = { ...methodsText, live: "Live feedback" };
export const stages = ["foundation", "development", "advanced"] as const;
export type Stage = (typeof stages)[number];
export const stageLabels = {
  foundation: "Up to 5.0",
  development: "5.5 – 6.5",
  advanced: "7.0 and above",
};
export const stageAt = (band: number): Stage =>
  band < 5.5 ? "foundation" : band < 7 ? "development" : "advanced";

export const emphases = ["balanced", "specialist", "routine", "value"] as const;
export type Emphasis = (typeof emphases)[number];
export const emphasisNames: Record<Emphasis, string> = {
  balanced: "Best fit",
  specialist: "Specialist",
  routine: "Regular times",
  value: "Lower cost",
};

export const dimensions: Record<
  Topic,
  {
    area: Skill;
    label: string;
    issue: string;
    task: string;
    checkpoint: string;
  }
> = {
  argument: {
    area: "Writing",
    label: "Essay development",
    issue: "Developing my argument",
    task: "Turn one opinion into a claim, a reason and a concrete example. Rewrite it after feedback.",
    checkpoint: "Does each paragraph answer the exact question and support one main point?",
  },
  overview: {
    area: "Writing",
    label: "Chart overviews",
    issue: "Summarizing graphs",
    task: "Group the data into two main trends. Write an overview and support it with two comparisons.",
    checkpoint: "Can you describe the biggest change without inventing a cause?",
  },
  tone: {
    area: "Writing",
    label: "Letter tone",
    issue: "Choosing the right tone",
    task: "Write a request to a manager, then to a friend. Change the opening, requests and closing to fit each reader.",
    checkpoint: "Does your letter cover all the requested points in a consistent tone?",
  },
  accuracy: {
    area: "Writing",
    label: "Grammar & editing",
    issue: "Grammar mistakes",
    task: "Mark a recurring sentence error in an old answer. Rewrite five examples, then proofread a new paragraph for the same error.",
    checkpoint: "Which repeated errors did you correct unaided on your second draft?",
  },
  fluency: {
    area: "Speaking",
    label: "Fluency & structure",
    issue: "Getting stuck mid-answer",
    task: "Record a two-minute response. Replay it, note where ideas stop and repeat using one example to connect them.",
    checkpoint: "Can you extend an answer without restarting or repeating a memorized phrase?",
  },
  pronunciation: {
    area: "Speaking",
    label: "Pronunciation",
    issue: "Speaking clearly",
    task: "Record a short answer twice. Mark the stressed words and the places where your listener needed a repetition.",
    checkpoint: "Ask a listener to repeat your main point after hearing you once.",
  },
  precision: {
    area: "Speaking",
    label: "Spoken vocabulary",
    issue: "Finding the right words",
    task: "Describe the same event in two ways. Replace vague adjectives with a detail that lets the listener picture it.",
    checkpoint: "Can you explain an unfamiliar term in your own words without losing the thread?",
  },
  evidence: {
    area: "Reading",
    label: "True, false or not given",
    issue: "Telling false from not given",
    task: "Sort five statements into supported, contradicted and unstated. Underline the deciding phrase for each answer.",
    checkpoint: "Can you explain the difference between a contradiction and missing information?",
  },
  headings: {
    area: "Reading",
    label: "Headings & main ideas",
    issue: "Finding the main idea",
    task: "Give each paragraph a five-word title before looking at the headings. Check where an example distracted you from the main idea.",
    checkpoint: "Can you explain why the closest competing heading is too narrow?",
  },
  paraphrase: {
    area: "Reading",
    label: "Paraphrase & scanning",
    issue: "Reading under time pressure",
    task: "Time a passage. Pair the key phrases in each question with the wording that expresses the same meaning in the text.",
    checkpoint: "Can you locate evidence when neither sentence repeats the same keywords?",
  },
  corrections: {
    area: "Listening",
    label: "Corrections & distractors",
    issue: "Choosing the first detail I hear",
    task: "Listen to a booking conversation once. Note each change of mind, then check the final answer against the transcript.",
    checkpoint: "Can you separate an original suggestion from the speaker’s final decision?",
  },
  details: {
    area: "Listening",
    label: "Names, numbers & forms",
    issue: "Missing names and numbers",
    task: "Complete ten short form entries from a recording. Check spellings, units, plurals and the word limit.",
    checkpoint: "Which details were heard correctly but lost when you wrote them down?",
  },
  signposts: {
    area: "Listening",
    label: "Following a talk",
    issue: "Losing the thread of a talk",
    task: "Map the speaker’s main points and mark each change of topic. Listen again to identify the phrases that signal a new idea.",
    checkpoint: "Can you find your place again after missing one sentence?",
  },
};
export const topicFits = (topic: Topic, exam: Goals["exam"]) =>
  (topic !== "overview" || exam === "Academic") && (topic !== "tone" || exam === "General Training");
export const topicsFor = (skill: Skill, exam: Goals["exam"]) =>
  topics.filter((t) => dimensions[t].area === skill && topicFits(t, exam));
export function teacherTopics(skills: Skill[], exams: Goals["exam"][]) {
  return topics.filter(
    (t) => skills.includes(dimensions[t].area) && exams.some((exam) => topicFits(t, exam)),
  );
}
export type Signal = { item: string; correct: boolean | null };
export type SectionBands = Partial<Record<Skill, number>>;
