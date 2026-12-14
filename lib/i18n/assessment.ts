import { followUps, retryId, type Anchor } from "../follow-ups";
import type { Goals, Skill } from "../model";

// Leave the source passage and response choices in English in both versions.
// Directions, strategy feedback and the next exercise follow the interface.
export const checkZh: Record<string, readonly [string, string]> = {
  ...Object.fromEntries(
    (Object.keys(followUps) as Anchor[]).map((anchor) => {
      const { prompt, reason } = followUps[anchor];
      return [retryId(anchor), [prompt[1], reason[1]] as const];
    }),
  ),
  park: [
    "哪句话最能支撑这个论点？",
    "树荫减少日晒，说明树木如何降低行人过热的风险。论证时要把措施和题目要求的具体结果连起来。",
  ],
  office: [
    "哪句中心论点明确比较了双方的获益？",
    "“as much as”要求权衡双方的获益。明确说出谁受益更多，立场才完整。",
  ],
  rail: [
    "哪句概述抓住了数据最重要的变化？",
    "铁路出行量从低于公交到超过公交。概述既要写总体趋势，也要指出排名的变化。",
  ],
  rent: ["哪项比较可以从数据中得出？", "30% 是 10% 的三倍。由于起始租金未知，只能比较涨幅。"],
  repair: [
    "哪种请求既符合双方关系，又完成了写信任务？",
    "礼貌地提出具体行动，并给出期限，房东就知道下一步该做什么。",
  ],
  friend: [
    "哪个开头既自然亲切，又符合题目要求？",
    "具体的帮忙细节加上自然的感谢，开头就交代清楚了写信目的和双方关系。",
  ],
  agreement: [
    "哪组词能正确补全句子？",
    "“who”指代复数 commuters，所以用 travel。主句的主语是单数 proportion，所以用 has。",
  ],
  despite: [
    "哪句改写正确表达了转折关系？",
    "“despite”后可接名词短语，如 the sharp rise。“although”后可接完整分句，如 fares rose sharply。",
  ],
  commute: [
    "哪个回答回应了两个问题，并说明了个人原因？",
    "把通勤习惯和个人受益联系起来，就能回答两个问题。上课时可以试着自然地连贯说出这句话。",
  ],
  library: [
    "哪句话最能接着展开这个开头？",
    "比较两个时间段的情况，解释了开头的“it depends”。把两部分连起来说一遍，练习衔接。",
  ],
  camera: [
    "哪个改述最能准确说明你指的是什么？",
    "说出独有特征和用途，就能让听者辨认出这个物品。即使一时想不起单词，也能继续表达。",
  ],
  noise: [
    "哪个细节最能让听者感受到店里的嘈杂？",
    "不得不大声重复点单，能让人感受到音量。选择和想表达的特征直接相关的细节。",
  ],
  museum: [
    "判断 “The museum opens later on Sundays than on weekdays.” 与原文是否相符。",
    "相差一小时的是导览开始时间。周日的开馆时间没有给出，无法证实或否定题干。",
  ],
  bikes: [
    "判断 “A member may have two bikes on loan at the same time.” 与原文是否相符。",
    "先还再取的规定排除了同时借用的可能。可以预约两辆，但同一时间只能借用一辆。",
  ],
  market: [
    "哪个标题最能概括整段内容？",
    "洪水引出了两项改进。合适的标题要同时涵盖垫高商品和改变排水方式。",
  ],
  seeds: [
    "请选择最合适的标题。",
    "变化的是人们寻找交换对象的方式。即使在线上结识，种子仍多通过邮寄送出。",
  ],
  ferry: ["哪条时刻表信息符合通知？", "先排除例外的四个月。黄昏末班船的规定适用于剩下的三月到十月。"],
  visits: [
    "在非节假日的周二，哪些人必须预约？",
    "“at least ten”包括刚好十人。普通工作日无需考虑节假日的规定。",
  ],
  hall: ["大家最后在哪里集合？", "“confirmed that change”确认了改在 D 厅。注意区分集合地点和签到地点。"],
  boat: ["现在几点开始办理登船手续？", "调整的是办理登船手续的时间。八点推迟半小时，就是八点半。"],
  address: [
    "信封上应该填写哪个地址？",
    "“my flat”对应 14 号，街道后缀由 Lane 改为 Road。门牌号和街道必须属于同一个地址。",
  ],
  fees: [
    "三人小组在“Materials per person”一栏应填多少？",
    "三个人的材料费为 15 英镑。除以三，才符合表格要求的每人费用。",
  ],
  lecture: [
    "讲师接下来马上要讲什么？",
    "“Before we break”引出了接下来要讲的内容。原定的噪声讨论被推迟了。",
  ],
  recycling: [
    "说话人认为最大的风险是什么？",
    "“threatens the scheme far more”比较了风险的严重性。说话人最担心的是人员不足。",
  ],
};

type LessonCopy = { question: string; feedback: [string, string, string]; next: string };
const exercises: Record<Goals["exam"] | Exclude<Skill, "Writing">, LessonCopy> = {
  Academic: {
    question: "哪句概述最准确地描述了这两个趋势？",
    feedback: [
      "骑行比例增长很快，但最终的 24% 仍低于驾车的 50%。别忘了比较终点数值。",
      "从 12% 到 24% 正好翻倍。“while”把这一增长与驾车比例下降联系起来，一句话就概括了两种趋势。",
      "数据只能说明出行习惯有变化，没有提供油价方面的证据。描述变化时不要臆测原因。",
    ],
    next: "再写一句话，比较最终数值。老师可以帮你挑出最能支持概述的数据。",
  },
  "General Training": {
    question: "哪个开头清楚又有礼貌？",
    feedback: [
      "这个开头说明了写信目的和房间号，还礼貌地提出了请求，方便经理处理。",
      "“Hey”适合熟人。给从未见过的经理写信时，要礼貌地说明丢了什么，并提出请求。",
      "语气正式，但目的不明确。说清楚丢的是夹克，请经理检查房间。",
    ],
    next: "再写一句话描述夹克的特征，请老师检查后面的内容是否保持了相同的语气。",
  },
  Undecided: {
    question: "哪个例子最能支持这个观点？",
    feedback: [
      "年份只是背景。要支持论点，还需要把开放时间和上班族的日常安排联系起来。",
      "这只说明图书馆提供什么。请说明延长开放时间如何帮助人们利用这些资源。",
      "例子给出了具体人物、时间限制和好处，读者能看出多开放两小时有什么用。",
    ],
    next: "再写一句关于另一位上班族的话。老师可以帮你把两个例子和中心论点连起来。",
  },
  Reading: {
    question: "“Both libraries have the same opening hours.” 这一说法正确、错误，还是原文未提及？",
    feedback: [
      "统一的还书规定不能说明两馆开放时间一样。请寻找能直接支持陈述的证据。",
      "要判断为错误，原文就必须说开放时间不同。缺少信息不等于与原文矛盾。",
      "段落只说明可以在哪儿还书，没有提到开放时间。相同或不同都有可能。",
    ],
    next: "把陈述改成符合原文的说法。老师可以帮你找出原文中能证明答案的词。",
  },
  Listening: {
    question: "预约表上应该填星期几？",
    feedback: [
      "周二是原定日期。“Sorry”提示安排有变，留意后面提到的新日期。",
      "“We’ve moved it to Thursday”把日期更正为周四。时间仍是十点。",
      "“We’ve moved it”表明确实换了时间。最终日期是周四。",
    ],
    next: "下次听录音时，留意“actually”或“sorry”等改口信号。可以请老师陪你模拟预约电话。",
  },
  Speaking: {
    question: "哪个回答用具体细节展开了一个观点？",
    feedback: [
      "反复说“nice”没有解释你喜欢什么。可以说出一个地方，并描述你在那里做什么。",
      "你说了自己住了多久，还需要说明现在喜欢这里的什么。",
      "回答点明了地点、理由和一个日常生活细节，听起来更自然。",
    ],
    next: "大声说出自己的回答。老师可以听你的停顿，并帮助你自然地衔接观点。",
  },
};
export function exerciseZh(skill: Skill, exam: Goals["exam"]) {
  return exercises[skill === "Writing" ? exam : skill];
}
