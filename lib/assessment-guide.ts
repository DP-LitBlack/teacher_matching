import type { Goals, Skill } from "./model";
import type { Topic } from "./learning";
import { dimensions } from "./learning";
import { followUps } from "./follow-ups";
import type { Item } from "./questions";

type Copy = readonly [english: string, chinese: string];

// Writing and Speaking have marking criteria. Reading and Listening use
// question types and answer keys. These links deliberately keep them separate.
const references: Record<Topic, Copy> = {
  argument: ["Task 2 · Task response", "写作任务二 · 任务回应"],
  overview: ["Academic Task 1 · Task achievement", "学术类写作任务一 · 任务完成情况"],
  tone: ["General Training Task 1 · Task achievement", "培训类写作任务一 · 任务完成情况"],
  accuracy: ["Grammatical range and accuracy", "语法多样性及准确性"],
  fluency: ["Fluency and coherence", "流利性与连贯性"],
  precision: ["Lexical resource", "词汇多样性"],
  pronunciation: ["Pronunciation", "发音"],
  evidence: ["Identifying information", "判断信息正误"],
  headings: ["Matching headings", "匹配标题"],
  paraphrase: ["Reading for specific details", "定位具体信息"],
  corrections: ["Following changes in a conversation", "跟进对话中的变更"],
  details: ["Form completion · Specific details", "表格填空 · 具体信息"],
  signposts: ["Following the speaker’s main points", "理解讲话要点"],
};
const limits: Record<Skill, Copy> = {
  Writing: [
    "Choosing a sentence shows what you recognise. Your teacher needs a writing sample to check how you develop your own ideas.",
    "选句能反映你辨认表达的能力。老师还要看你独立写的内容，才能判断你怎样展开想法。",
  ],
  Speaking: [
    "You’re reading possible replies. Your teacher needs to hear you speak to assess pace, clarity and pronunciation.",
    "这里考查的是辨认回答的思路。语速、清晰度和发音需要老师听你实际说。",
  ],
  Reading: [
    "This is a short text. A longer passage under time pressure can reveal different difficulties.",
    "这里只用了一小段文字。限时阅读长文时可能遇到其他困难。",
  ],
  Listening: [
    "You’re working from a transcript. Your teacher can check what you hear by playing or reading a new example aloud once.",
    "这里使用文字稿。请老师只播放或朗读一次新材料，再核实你实际听到了什么。",
  ],
};
export const scoringUrl = "https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail";
export function referenceFor(q: Item, exam: Goals["exam"], zh: boolean) {
  const i = zh ? 1 : 0;
  const area = dimensions[q.topic].area;
  const shared = area === "Listening" || area === "Speaking";
  const general = !shared && exam === "General Training";
  const part = general ? "general-training" : "academic";
  const format = `https://ielts.org/take-a-test/test-types/ielts-${part}-test/ielts-${part}-format-${area.toLowerCase()}`;
  const applies =
    shared || exam === "Undecided"
      ? zh
        ? "两类考试通用"
        : "Both tests"
      : general
        ? zh
          ? "培训类"
          : "General Training"
        : zh
          ? "学术类"
          : "Academic";
  const rubric = area === "Writing" || area === "Speaking";
  return {
    area,
    target: followUps[q.anchor].aim[i],
    reference: references[q.topic][i],
    category: rubric
      ? zh
        ? "相关评分标准"
        : "Related marking criterion"
      : zh
        ? "相关题型与技能"
        : "Related test skill",
    limit: limits[area][i],
    applies,
    url: !shared && exam === "Undecided" && rubric ? scoringUrl : format,
    alternate:
      exam === "Undecided" && area === "Reading"
        ? "https://ielts.org/take-a-test/test-types/ielts-general-training-test/ielts-general-training-format-reading"
        : undefined,
  };
}

type Reading = { label: string; title: Copy; note: Copy; url: string };
export const readings: Reading[] = [
  {
    label: "Jang et al. · 2019",
    title: ["Describing specific reading skills", "具体描述阅读技能"],
    note: [
      "Readers in this IELTS study found skill descriptions useful for deciding what to practise. Our short questions give examples of strategies and cannot establish mastery.",
      "这项雅思研究发现，具体的技能描述有助于安排阅读练习。我们的短题只提供解题线索，无法认定你已掌握某项技能。",
    ],
    url: "https://ielts.org/researchers/our-research/research-reports/improving-ielts-reading-test-score-interpretations-and-utilisation-through-cognitive-diagnosis-model-based-skill-profiling",
  },
  {
    label: "Van der Kleij et al. · 2015",
    title: ["Explaining the answer", "解释答案的依据"],
    note: [
      "Across 40 studies, feedback that explained the answer helped more on average than simply marking it right or wrong. You see why each option fits or falls short.",
      "一项汇总 40 项研究的分析发现，平均而言，解释答案比只给对错更有帮助。因此每个选项都有相应的讲解。",
    ],
    url: "https://journals.sagepub.com/doi/10.3102/0034654314564881",
  },
  {
    label: "Harding, Alderson & Brunfaut · 2015",
    title: ["From a result to a lesson", "从小测结果到课堂练习"],
    note: [
      "These language assessment principles connect feedback with specific teaching. The lesson brief gives your teacher a new task to check what you can do unaided.",
      "这项语言测评研究强调从反馈走向具体教学。学情摘要为老师提供新任务，核实你能否独立完成。",
    ],
    url: "https://journals.sagepub.com/doi/10.1177/0265532214564505",
  },
  {
    label: "Bisra et al. · 2018",
    title: ["Explaining your reasoning", "用自己的话说明理由"],
    note: [
      "A review of 64 reports found benefits from prompting learners to explain connections. In the optional exercise, explain your reasoning before comparing examples.",
      "一项汇总 64 份研究报告的分析发现，引导学习者解释联系有助于学习。选做练习中，先说清理由，再对照示例。",
    ],
    url: "https://link.springer.com/article/10.1007/s10648-018-9434-x",
  },
  {
    label: "Clinton-Lisell & Litzinger · 2024",
    title: ["Choosing how you want feedback", "选择你希望得到的反馈"],
    note: [
      "Evidence for assigning instruction by fixed learning styles is limited. Your profile summarises editable preferences. This study did not test Bandwise’s coaching options.",
      "按固定学习类型安排教学的证据有限。画像只归纳你可以修改的偏好。这项研究并未测试 Bandwise 的教法选项。",
    ],
    url: "https://pubmed.ncbi.nlm.nih.gov/39055994/",
  },
  {
    label: "Kang et al. · 2021",
    title: ["Reviewing the length of a course", "复核课时安排"],
    note: [
      "Students in a three-month IELTS preparation study progressed at different rates. Review your starting plan with a teacher before relying on a deadline.",
      "在一项为期三个月的雅思备考研究中，学生进步速度各异。请与老师复核起始计划，再判断能否赶上考试。",
    ],
    url: "https://ielts.org/researchers/our-research/research-reports/investigation-of-relationships-between-learner-background-linguistic-progression-and-score-gain-on-ielts",
  },
];
