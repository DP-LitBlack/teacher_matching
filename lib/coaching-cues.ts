import type { Topic } from "./learning";
import type { TeachingStyle } from "./teaching-samples";

type Pair = [english: string, chinese: string];

// Short illustrations of the three approaches, written for the same problem.
// These are Bandwise prompts, separate from teachers' submitted samples.
type Cue = Record<TeachingStyle, Pair> & {
  scene: Pair;
};
export const coachingCues: Record<Topic, Cue> = {
  argument: {
    scene: ["An essay says “Free buses help families.”", "作文里写着 “Free buses help families.”"],
    model: [
      "Try “Parents save two fares a day on the school run.” Now we can see the benefit.",
      "改成“家长每天接送孩子能省下两次车费”，好处就具体了。",
    ],
    guide: [
      "Which family would notice the difference? What could they afford now?",
      "哪些家庭最能感到变化？省下的钱够他们买什么？",
    ],
    drill: [
      "Name a family. Add one daily trip. Finish the sentence with “so…”",
      "先写一户人家，再加一次日常出行，最后用 so 写出影响。",
    ],
  },
  overview: {
    scene: [
      "Bus use doubles. Rail use rises 10% and stays higher.",
      "公交出行量翻倍，铁路出行量增加 10%，仍高于公交。",
    ],
    model: [
      "I’d write “Bus use doubled, yet rail remained more popular.” That covers both trends.",
      "我会写“公交出行量翻倍，但铁路依然更受欢迎”，同时交代变化和排名。",
    ],
    guide: [
      "Which grew faster? Does that tell us which finished higher?",
      "哪项增长更快？只凭这一点能知道哪项最终更高吗？",
    ],
    drill: [
      "Circle the start and end values. Mark the leader. Combine both facts in one line.",
      "圈出起点和终点，标明谁领先，再用一句话概括两件事。",
    ],
  },
  tone: {
    scene: ["You need a neighbour to turn the music down.", "你想请邻居把音乐声调小。"],
    model: [
      "“Would you mind turning it down after ten?” gives a polite, specific request.",
      "“Would you mind turning it down after ten?” 语气礼貌，也给出了明确时间。",
    ],
    guide: [
      "How well do you know your neighbour? How would that change your opening?",
      "你跟这位邻居有多熟？这会怎么影响你的开头？",
    ],
    drill: [
      "Choose a greeting. State the problem. Ask for one change with a time.",
      "先选称呼，再陈述问题，最后写清希望对方在几点做什么。",
    ],
  },
  accuracy: {
    scene: [
      "A draft says “The cost of tickets have risen.”",
      "草稿写着 “The cost of tickets have risen.”",
    ],
    model: [
      "“The cost of tickets has risen.” The verb follows the singular noun “cost”.",
      "改成 “The cost of tickets has risen.” 动词跟着单数名词 cost 变化。",
    ],
    guide: [
      "What has risen here? Which noun actually controls the verb?",
      "上涨的是什么？哪个名词决定动词的形式？",
    ],
    drill: [
      "Cover “of tickets”. Match the verb to “cost”. Add the phrase back.",
      "遮住 of tickets，按 cost 选动词，再把短语放回去。",
    ],
  },
  fluency: {
    scene: ["Someone asks why you like your neighbourhood.", "有人问你为什么喜欢住在这里。"],
    model: [
      "“I love the park because I can run there before work.” Hear how the reason follows?",
      "“I love the park because I can run there before work.” 听听理由是怎么接上去的。",
    ],
    guide: [
      "Think of yesterday morning. What did you do nearby that you’d miss if you moved?",
      "想想昨天早上。假如搬家，你会怀念在附近做的哪件事？",
    ],
    drill: [
      "Give a direct answer. Add “because”. Say it again with one personal detail.",
      "先直接回答，再接上 because，最后加一个个人细节重说一遍。",
    ],
  },
  precision: {
    scene: ["You want to describe a crowded station.", "你想描述一座拥挤的车站。"],
    model: [
      "“There was barely room to turn my suitcase.” One action makes the crowd visible.",
      "“There was barely room to turn my suitcase.” 一个动作就能让人感受到有多挤。",
    ],
    guide: [
      "What couldn’t you do because of the crowd? Can you describe that moment?",
      "因为人多，你当时有什么事做不了？能描述那个瞬间吗？",
    ],
    drill: [
      "Pick an object, add an action, then describe the space around it.",
      "选一个物品，加一个动作，再描述周围有多少空间。",
    ],
  },
  pronunciation: {
    scene: ["A listener misses the word “Friday”.", "听者没听清你说的 Friday。"],
    model: [
      "Listen to how I stress “Friday” in the whole sentence. Then copy the rhythm.",
      "先听我在整句里怎么重读 Friday，再模仿节奏。",
    ],
    guide: [
      "Which word needs to stand out if you’re changing the date?",
      "如果你要改日期，哪个词需要突出？",
    ],
    drill: [
      "Tap the stress, say the phrase, then repeat the whole sentence.",
      "先打出重音节奏，再读短语，最后重说整句。",
    ],
  },
  evidence: {
    scene: [
      "A passage says “The pool reopened in June.” Did repairs take a month?",
      "原文只说“泳池六月重新开放”。维修用了一个月吗？",
    ],
    model: [
      "I’d choose Not Given. June tells us when it reopened. We still need the start date.",
      "我选 Not Given。六月是重开时间，还缺开始维修的日期。",
    ],
    guide: [
      "Could both a one-week repair and a one-month repair fit that sentence?",
      "如果维修用了一周，或者用了一个月，这句话都能成立吗？",
    ],
    drill: [
      "Underline the date. Circle the duration in the claim. Look for a second date.",
      "画出原文的日期，圈出题干的时长，再找另一个日期。",
    ],
  },
  headings: {
    scene: [
      "A town built sea walls and raised homes after a storm.",
      "暴风雨后，小镇修了海堤，还垫高了房屋。",
    ],
    model: [
      "“Protecting a coastal town” fits both actions. “Building walls” covers only one.",
      "“保护沿海小镇”能涵盖两项举措，“修筑海堤”只涵盖一项。",
    ],
    guide: [
      "What problem do both changes solve? Would your title cover the houses too?",
      "这两项改变解决了什么共同问题？你的标题也能涵盖房屋吗？",
    ],
    drill: [
      "List both actions. Write their shared purpose. Trim it to five words.",
      "列出两个行动，写出共同目的，再缩成五个英文单词。",
    ],
  },
  paraphrase: {
    scene: [
      "A notice says “Children under 12 travel free.”",
      "告示写着 “Children under 12 travel free.”",
    ],
    model: [
      "“Younger than twelve” keeps the boundary. A twelve-year-old needs a ticket.",
      "“Younger than twelve”保留了年龄界限。刚满十二岁就要买票。",
    ],
    guide: [
      "Would a child on their twelfth birthday still qualify? Which word decides?",
      "孩子过十二岁生日当天还能免费吗？哪个词决定答案？",
    ],
    drill: [
      "Circle “under”. Test ages eleven and twelve. Rewrite the rule in your own words.",
      "圈出 under，分别代入十一岁和十二岁，再用自己的话复述规定。",
    ],
  },
  corrections: {
    scene: [
      "“Meet at the gate. Actually, wait by the café.”",
      "原文节选 “Meet at the gate. Actually, wait by the café.”",
    ],
    model: [
      "I’d write “café”. Listen for “actually” before committing to the first place.",
      "我会填 café。留意 actually 引出的变化，先别急着写下第一个地点。",
    ],
    guide: [
      "Where would you stand if you wanted to be found? What changed your mind?",
      "如果希望对方找到你，你会站在哪儿？哪句话改变了你的判断？",
    ],
    drill: [
      "Note the first place. Mark the change. Cross out the old choice and repeat the final one.",
      "记下第一个地点，标出改口处，划掉旧选项，再重复最终地点。",
    ],
  },
  details: {
    scene: [
      "“It’s £24 per pair.” The form asks for one person.",
      "“It’s £24 per pair.” 表格要求填写单人费用。",
    ],
    model: [
      "I’d enter £12. “Per pair” means two people share the £24 charge.",
      "我会填 12 英镑。per pair 表示两个人合付 24 英镑。",
    ],
    guide: [
      "Who does the price cover? How many people does the form ask about?",
      "这个价格包含几个人？表格问的是几个人？",
    ],
    drill: [
      "Underline the unit. Write down the price. Convert it to the unit on the form.",
      "画出单位，记下价格，再换算成表格要求的单位。",
    ],
  },
  signposts: {
    scene: [
      "“We’ll return to costs later. For now, let’s look at access.”",
      "原文节选 “We’ll return to costs later. For now, let’s look at access.”",
    ],
    model: [
      "I’d note “access” because “for now” introduces the immediate topic.",
      "我会记下 access，因为 for now 引出了当前话题。",
    ],
    guide: [
      "Which topic is being put aside? What phrase tells you where to listen next?",
      "哪个话题被暂时搁置了？哪句话告诉你接下来要听什么？",
    ],
    drill: [
      "Label each topic “now” or “later”. Replay the transition and say the next topic.",
      "标出“现在”和“稍后”的话题，重听过渡句，再说出下一个话题。",
    ],
  },
};
