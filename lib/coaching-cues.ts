import type { Topic } from "./learning";
import type { TeachingStyle } from "./teaching-samples";

type Pair = [english: string, chinese: string];

// Short illustrations of the three approaches, written for the same problem.
// These are Bandwise prompts, separate from teachers' submitted samples.
type Cue = Record<TeachingStyle, Pair> & {
  scene: Pair;
  practice: Pair;
  strength: Pair;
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
    strength: [
      "You spotted the link between a claim and its support.",
      "你找到了论点和支撑理由之间的联系。",
    ],
    practice: [
      "Underline the exact claim, then add a sentence explaining how or why it happens.",
      "画出要证明的观点，再用一句话说清为什么或怎么发生。",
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
    strength: ["You kept the comparison within the data.", "你的比较有数据支持。"],
    practice: [
      "Compare the start and end values, then check which series actually finished higher.",
      "比较起点和终点，再核对最终哪组数值更高。",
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
    strength: ["You matched the request to the reader and purpose.", "你根据收信人和目的选对了表达。"],
    practice: [
      "Write the same request to a friend and to a manager. Change the tone while keeping the action clear.",
      "给朋友和经理各写一次同样的请求，调整语气，同时说清要对方做什么。",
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
    strength: ["You identified the structure of a complex sentence.", "你辨认出了复杂句子的结构。"],
    practice: [
      "Strip a sentence back to its subject and verb, then restore each extra phrase.",
      "把句子简化到只剩主语和谓语，再逐一加回其他短语。",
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
    strength: [
      "You recognised an answer that develops one idea.",
      "你能找出围绕一个观点自然展开的回答。",
    ],
    practice: [
      "Say a two-sentence answer aloud. Link one personal detail back to the question.",
      "大声说两句话，用一个亲身经历回应问题。",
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
    strength: ["You found a detail that makes the meaning precise.", "你找到了让意思更准确的细节。"],
    practice: [
      "Replace a vague adjective with an action that a listener can picture. Say the new version aloud.",
      "把模糊的形容词换成听者能想象的动作，再开口说一遍。",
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
    strength: ["Ask your teacher to check this in a live answer.", "请老师在现场作答时核实。"],
    practice: [
      "Record one answer and ask a listener to repeat the key detail.",
      "录一段回答，请听者复述关键信息。",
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
    strength: ["You used the passage to judge the exact claim.", "你能根据原文判断题干的具体说法。"],
    practice: [
      "For each False answer, underline the words that prove the opposite. If both outcomes are possible, try Not Given.",
      "每次选 False 都画出能证明相反结论的原文。如果两种情况都可能成立，考虑 Not Given。",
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
    strength: [
      "You distinguished the main idea from a supporting detail.",
      "你分清了段落主旨和支撑细节。",
    ],
    practice: [
      "Write a five-word heading and test whether it covers both the first and last examples.",
      "用五个英文词写一个标题，检查它能否涵盖首尾两个例子。",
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
    strength: [
      "You kept the original condition intact when the wording changed.",
      "你看出了改写后仍然成立的原文条件。",
    ],
    practice: [
      "Circle exceptions and limits, then test a case right on the boundary.",
      "圈出例外和限制条件，再用恰好处于界限的例子检验。",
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
    strength: [
      "You tracked the change to the final arrangement in the transcript.",
      "你从听力原文中找到了变动后的最终安排。",
    ],
    practice: [
      "Listen once to a booking change. Cross out the old detail and repeat the final decision.",
      "听一遍改签对话，划掉原来的信息，复述最终决定。",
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
    strength: [
      "You matched the detail to the field in the transcript exercise.",
      "你在听力原文练习中找到了对应表格要求的信息。",
    ],
    practice: [
      "Predict the unit or address field before listening. Check every part against the recording.",
      "听之前先预判单位或地址栏的要求，再对照录音核对每个细节。",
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
    strength: [
      "You used the speaker’s cues to pick out the main point in the transcript.",
      "你根据听力原文中的提示找到了说话人的重点。",
    ],
    practice: [
      "On a short recording, note the phrases that signal a change of topic or priority.",
      "听一小段录音，记下表示转换话题或强调重点的短语。",
    ],
  },
};
