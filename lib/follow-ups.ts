// Different situations for the same decision. Array order in distractors skips the key.
// These are original Bandwise examples. The follow-up is shown after feedback.
type Pair = readonly [english: string, chinese: string];
type Parallel = {
  aim: Pair;
  context: string;
  prompt: Pair;
  choices: [string, string, string];
  answer: 0 | 1 | 2;
  reason: Pair;
  distractors: [Pair, Pair];
};

export const followUps = {
  park: {
    aim: ["Explain how an action leads to a result", "解释一项措施怎样带来具体结果"],
    context:
      "An essay argues that extending library hours would help shift workers study for qualifications.",
    prompt: ["Which sentence best supports the argument?", "哪句话最能支撑这个论点？"],
    choices: [
      "Staff finishing at eight could now use the library to revise until ten.",
      "Libraries with longer opening hours tend to offer more courses for adults.",
      "Libraries already have training manuals for people in many different occupations.",
    ],
    answer: 0,
    reason: [
      "The later closing time removes a specific barrier. Someone finishing at eight now has time to study.",
      "延长开放时间解决了一个具体困难。八点下班的人现在还有时间去图书馆学习。",
    ],
    distractors: [
      [
        "More courses may be useful. How does a change in hours help someone working shifts?",
        "课程多也许有帮助，但延长开放时间怎样帮助轮班工人呢？",
      ],
      [
        "The manuals were available before the change. The claim is about opening hours.",
        "延时开放之前就有这些书了。论点的关键在于开放时间。",
      ],
    ],
  },
  office: {
    aim: ["Make a comparative position explicit", "明确写出比较双方后的立场"],
    context:
      "“Do new parks benefit local businesses as much as residents?” You think residents benefit more.",
    prompt: ["Which thesis makes your judgement clear?", "哪句中心论点明确表达了你的判断？"],
    choices: [
      "New parks give residents places to walk and bring more customers to local shops.",
      "Parks attract customers to shops, but daily access to free exercise matters more to residents.",
      "Residents benefit more from a park near home than from one across the city.",
    ],
    answer: 1,
    reason: [
      "The question asks you to weigh two groups’ gains. Give a benefit for each and say which matters more.",
      "题目要求权衡两类人的获益。各举一个好处，再说明哪一方获益更大。",
    ],
    distractors: [
      [
        "Both groups appear, but the reader still has to weigh the benefits.",
        "两类人都提到了，谁获益更多还要读者自己判断。",
      ],
      [
        "The comparison is between locations. The question asks about two groups.",
        "这句话比较了地点。题目要比较两类人。",
      ],
    ],
  },
  rail: {
    aim: ["Summarise trends and a change of leader", "概括总体趋势和领先者的变化"],
    context:
      "Over three years, online orders (thousands) rose from 12 to 22 to 38. Phone orders were 30, 31 and 29.",
    prompt: ["Which overview captures both trends?", "哪句概述准确归纳了两种趋势？"],
    choices: [
      "Online orders rose sharply and stayed ahead of phone orders throughout.",
      "Online orders overtook phone orders, which remained broadly stable.",
      "Online orders rose steadily as phone orders fell each year.",
    ],
    answer: 1,
    reason: [
      "Online orders started below phone orders and finished higher. Phone orders stayed close to 30 thousand.",
      "网络订单起初低于电话订单，最后反超。电话订单始终在三万左右。",
    ],
    distractors: [
      [
        "At the start there were 12 thousand online orders and 30 thousand phone orders.",
        "起初网络订单是 1.2 万，电话订单是 3 万。",
      ],
      [
        "The phone figure first rose from 30 to 31. It did not fall every year.",
        "电话订单先从 3 万升至 3.1 万，并非逐年下降。",
      ],
    ],
  },
  rent: {
    aim: ["Distinguish a growth rate from an amount", "区分增长率与实际增量"],
    context:
      "Sales rose 24% at a north branch and 12% at a south branch. Starting figures are unavailable.",
    prompt: ["Which comparison does the evidence support?", "数据支持哪项比较？"],
    choices: [
      "The north branch gained twice as much revenue as the south branch.",
      "Final sales at the north branch were double those at the south branch.",
      "Sales growth was 24% in the north, twice the southern rate.",
    ],
    answer: 2,
    reason: [
      "The rates are 24% and 12%. To compare money earned you would need the initial sales figures.",
      "增长率分别为 24% 和 12%。要比较销售金额，还需要知道初始销售额。",
    ],
    distractors: [
      [
        "A percentage increase depends on the starting amount.",
        "增长率相同，基数不同，实际增量也会不同。",
      ],
      [
        "The figures describe change over time. They do not give either branch’s final sales.",
        "这些数字描述了变化，没有给出两家分店最终的销售额。",
      ],
    ],
  },
  repair: {
    aim: ["Make a polite request with a deadline", "礼貌地提出请求并写明期限"],
    context:
      "You are writing to a course administrator you have never met. Ask for a replacement ID card before Monday’s exam.",
    prompt: ["Which request fits the situation?", "哪种请求符合写信情境？"],
    choices: [
      "Could you please issue a replacement card in time for my exam on Monday?",
      "I would appreciate an explanation of why my card stopped working before the exam.",
      "Could you let me know by Monday where the card office is located?",
    ],
    answer: 0,
    reason: [
      "The request gives the administrator both the action and the deadline in a courteous tone.",
      "礼貌地写明需要补办证件，也说明了必须在何时办好。",
    ],
    distractors: [
      ["An explanation would leave you without a replacement.", "即使得到解释，仍然没有补办证件。"],
      ["The date is clear. The request is for directions.", "日期很明确，但请求的内容是问路。"],
    ],
  },
  friend: {
    aim: ["Thank a friend for a specific favour", "用亲切的语气感谢朋友的具体帮助"],
    context:
      "A close friend looked after your dog while you were away. Start a thank-you letter by naming something your friend did.",
    prompt: ["Which opening works best?", "哪个开头最合适？"],
    choices: [
      "I’m so happy to be home with Max. Let’s take him out together soon!",
      "I wish to express my gratitude for your provision of daily dog-walking services.",
      "Thanks for walking Max each morning! I knew he was in good hands.",
    ],
    answer: 2,
    reason: [
      "A warm thank-you and a concrete detail make the purpose clear and suit a close friend.",
      "亲切地道谢并提到具体帮忙的事情，既说明了来意，也符合朋友之间的关系。",
    ],
    distractors: [
      [
        "The tone fits a friend. What exactly are you thanking them for?",
        "语气适合朋友，但还没有具体说要感谢什么。",
      ],
      [
        "The detail is there, but “provision of services” sounds like a business letter.",
        "写出了具体帮助，但“provision of services”更像商务信函。",
      ],
    ],
  },
  agreement: {
    aim: ["Match each verb to its own subject", "找准每个动词对应的主语"],
    context: "The number of students who ___ evening classes ___ risen this year.",
    prompt: ["Which pair completes the sentence?", "哪组词能正确补全句子？"],
    choices: ["attends / has", "attend / have", "attend / has"],
    answer: 2,
    reason: [
      "The students attend classes. The number has risen. Separate the two clauses to check each verb.",
      "上课的是复数 students，增加的是单数 the number。把两层句子拆开检查动词。",
    ],
    distractors: [
      ["“Who” refers to students. Check the verb beside it.", "“who”指代 students，留意它后面的动词。"],
      [
        "The nearest plural noun is inside the relative clause. Find the main subject.",
        "离动词最近的复数名词在定语从句中，请另找主句主语。",
      ],
    ],
  },
  despite: {
    aim: ["Choose the right structure for a contrast", "选择正确的转折句式"],
    context: "“The journey was long. Most passengers arrived feeling rested.”",
    prompt: ["Which sentence expresses the contrast correctly?", "哪句正确表达了转折关系？"],
    choices: [
      "Although the long journey, most passengers arrived feeling rested.",
      "Despite the long journey, most passengers arrived feeling rested.",
      "Despite the journey was long, most passengers arrived feeling rested.",
    ],
    answer: 1,
    reason: [
      "“The long journey” is a noun phrase and can follow “despite”. A complete clause can follow “although”.",
      "“the long journey”是名词短语，可以接在 despite 后。although 后可接完整分句。",
    ],
    distractors: [
      [
        "After “although”, try “the journey was long”.",
        "用 although 时可改写为“the journey was long”。",
      ],
      [
        "“The journey was long” has a subject and a verb. It needs a different connector here.",
        "“the journey was long”有主语和谓语，这里要换连接词。",
      ],
    ],
  },
  commute: {
    aim: ["Connect a personal choice to a reason", "说明个人选择并给出理由"],
    context: "“Where do you usually have lunch, and why?”",
    prompt: ["Which reply gives your own answer to both parts?", "哪句从个人角度回答了两个问题？"],
    choices: [
      "I eat in the courtyard because the fresh air helps me concentrate later.",
      "There are plenty of cafés nearby because the area is full of offices.",
      "I usually eat in the courtyard and sometimes take a sandwich to my desk.",
    ],
    answer: 0,
    reason: [
      "The speaker names a place and explains what they get from eating there. Try saying both ideas together.",
      "先说地点，再说在那里吃饭对自己有什么好处。试着把两层意思连起来说。",
    ],
    distractors: [
      [
        "This explains why cafés are common. Where do you personally eat?",
        "这句话解释了咖啡馆多的原因。你自己通常在哪里吃饭呢？",
      ],
      [
        "Both places are clear. The personal reason is missing.",
        "两个地点都很明确，还需要给出自己的理由。",
      ],
    ],
  },
  library: {
    aim: ["Develop an answer by contrasting two situations", "对比两种情境来展开回答"],
    context: "“Do you enjoy shopping at the market?” You begin, “It depends on the weather.”",
    prompt: ["Which continuation develops that answer?", "接下来哪句话最能展开这个回答？"],
    choices: [
      "The fruit stalls are outside and the baker has a shop just across the road.",
      "I love browsing on sunny days, but when it rains I just rush home.",
      "I usually go early on Saturday because the bread sells out by ten.",
    ],
    answer: 1,
    reason: [
      "The contrast shows how your answer changes with the weather. Give a reaction for each situation.",
      "用对比说明天气不同，你的感受如何变化。两种情况分别说出自己的反应。",
    ],
    distractors: [
      [
        "The stalls are described clearly. Your reaction to different weather is missing.",
        "摊位描述得很清楚，还没说明不同天气怎样影响你的感受。",
      ],
      [
        "Going early explains the timing. How does the weather affect your visit?",
        "这句话解释了早去的原因，还没有说天气怎样影响逛市场的体验。",
      ],
    ],
  },
  camera: {
    aim: ["Describe an object by feature and purpose", "通过特征和用途描述物品"],
    context: "You forget the word “thermos” while describing a camping trip.",
    prompt: [
      "Which phrase helps a listener identify it most precisely?",
      "哪句最能让听者准确判断你在说什么？",
    ],
    choices: [
      "I filled a container with tea just before we left.",
      "My insulated bottle kept the tea hot throughout the hike.",
      "I packed something that would be useful when the temperature dropped.",
    ],
    answer: 1,
    reason: [
      "Insulation and its effect distinguish this bottle from an ordinary one.",
      "保温特征及其作用让听者能把它与普通水瓶区分开。",
    ],
    distractors: [
      [
        "Many containers can hold tea. What makes this one distinctive?",
        "很多容器都能盛茶。这个容器有什么特别之处？",
      ],
      [
        "Cold weather gives context, but it could suggest a coat or a blanket.",
        "天冷提供了背景，但听者也可能想到外套或毯子。",
      ],
    ],
  },
  noise: {
    aim: ["Show a quality through a concrete detail", "用具体细节传达一种感受"],
    context: "You want a listener to picture how crowded the bus was without using the word “crowded”.",
    prompt: ["Which detail best communicates this?", "哪个细节最能传达这种感受？"],
    choices: [
      "I couldn’t turn round without bumping into another passenger.",
      "The bus stopped at nearly every stop along the route.",
      "I could hear several conversations behind me.",
    ],
    answer: 0,
    reason: [
      "Having no room to turn shows how little space there was between people.",
      "连转身的空间都没有，听者就能想象出人与人之间有多近。",
    ],
    distractors: [
      [
        "Frequent stops reveal little about the space inside the bus.",
        "停车频繁并不能说明车内还有多少空间。",
      ],
      [
        "Several conversations suggest noise. They could happen on a half-empty bus.",
        "好几个人交谈说明有声音。车上空位多时也可能如此。",
      ],
    ],
  },
  museum: {
    aim: ["Separate missing information from contradiction", "区分信息缺失和原文矛盾"],
    context:
      "The sports centre closes at 8 pm every day. On Saturdays, the last swimming lesson ends two hours earlier than on weekdays.",
    prompt: [
      "“The sports centre closes earlier on Saturdays than on weekdays.”",
      "判断 “The sports centre closes earlier on Saturdays than on weekdays.” 与原文是否相符。",
    ],
    choices: ["True", "False", "Not given"],
    answer: 1,
    reason: [
      "“Every day” fixes the same closing time for Saturdays. This directly contradicts the claim.",
      "“every day”表明周六的闭馆时间与其他日子相同，明确否定了题干的说法。",
    ],
    distractors: [
      [
        "The earlier time belongs to a lesson. The claim refers to the whole centre.",
        "提前的是下课时间，题目说的是整个体育中心。",
      ],
      [
        "The centre’s hours cover all seven days, even though Saturday is mentioned separately for lessons.",
        "周六的课程另有安排，但体育中心的营业时间适用于整周。",
      ],
    ],
  },
  bikes: {
    aim: ["Check if a rule supports or rules out a claim", "判断一项规定能否证实或否定陈述"],
    context:
      "Readers can queue for several e-books. A current digital loan must expire before the next book can be downloaded.",
    prompt: [
      "“A reader can have several books waiting but only one on loan.”",
      "判断 “A reader can have several books waiting but only one on loan.” 与原文是否相符。",
    ],
    choices: ["True", "False", "Not given"],
    answer: 0,
    reason: [
      "The queue can contain several books. One loan must end before the next starts, so both parts of the claim hold.",
      "可以排队等多本书，但上一本到期才能借下一本。陈述的两部分都有依据。",
    ],
    distractors: [
      [
        "Separate the limit on active loans from the number of books in the queue.",
        "先把实际借阅的限制和排队等书的数量分开。",
      ],
      [
        "The word “before” gives a definite order. Check whether two loans can overlap.",
        "“before”明确了先后顺序。检查两次借阅能否重叠。",
      ],
    ],
  },
  market: {
    aim: ["Choose a heading that covers the whole passage", "选择能概括整段内容的标题"],
    context:
      "After several hot summers, the school planted trees around the playground. It also moved sports lessons to the morning and installed water fountains in each building.",
    prompt: ["Which heading covers all the changes?", "哪个标题能概括所有变化？"],
    choices: [
      "Moving the school sports programme indoors",
      "The benefits of trees in the playground",
      "How a school adapted to hotter weather",
    ],
    answer: 2,
    reason: [
      "Shade, timetable changes and drinking water are all responses to heat. A heading should account for all three.",
      "遮阴、调整时间和饮水设施都在应对高温。合适的标题要能涵盖这三点。",
    ],
    distractors: [
      [
        "Sports moved to a different time. The text says nothing about moving indoors.",
        "体育课调整的是时间。原文没有提到改到室内。",
      ],
      [
        "Trees are just one measure. What also explains the lessons and fountains?",
        "种树只是一个措施。什么也能解释调整上课时间和增设饮水设施？",
      ],
    ],
  },
  seeds: {
    aim: ["Identify what changed and what stayed the same", "区分发生变化和保持不变的内容"],
    context:
      "Neighbours first used a noticeboard to arrange tool loans. They later used a phone list, then a website. Borrowers still collect the tools in person.",
    prompt: ["Which heading best captures the main idea?", "哪个标题最能概括主旨？"],
    choices: [
      "How neighbours changed the way they arrange loans",
      "The switch from collecting tools to home delivery",
      "Why phone lists proved more useful than websites",
    ],
    answer: 0,
    reason: [
      "The organising method changes across three stages. Collection stays the same.",
      "安排借用的方式经历了三个阶段，取工具的方式一直没变。",
    ],
    distractors: [
      [
        "The last sentence confirms that people still collect the tools themselves.",
        "最后一句明确写出，人们仍亲自取工具。",
      ],
      [
        "The text describes a sequence of methods without ranking them.",
        "原文按顺序介绍多种方式，没有评价哪种更好。",
      ],
    ],
  },
  ferry: {
    aim: ["Preserve the exception when restating a rule", "改写规则时保留例外条件"],
    context:
      "“The terrace is open every evening except from June through August, when it closes at noon.”",
    prompt: ["Which notice matches the rule?", "哪条通知与规定一致？"],
    choices: [
      "June to August · Open every evening",
      "September to May · Open every evening",
      "September to May · Closes at noon",
    ],
    answer: 1,
    reason: [
      "June, July and August are the exception. Evening opening applies to the other nine months.",
      "六、七、八月属于例外。其余九个月晚上开放。",
    ],
    distractors: [
      ["These are exactly the three months covered by the exception.", "这三个月恰好是例外时段。"],
      [
        "The months are outside the exception. Which opening hours apply then?",
        "这些月份在例外时段之外。此时适用哪种开放时间？",
      ],
    ],
  },
  visits: {
    aim: ["Keep the boundary value in a paraphrase", "改写条件时保留临界值"],
    context: "“Orders of £40 or more travel free. Smaller orders qualify only on Fridays.”",
    prompt: ["Which orders qualify on a Monday?", "星期一哪些订单免运费？"],
    choices: ["Orders over £40 only", "Orders of any total value", "Orders of at least £40"],
    answer: 2,
    reason: [
      "Exactly £40 qualifies. “At least” includes the threshold and all larger amounts.",
      "正好 40 英镑也符合要求。“at least”包括临界值和更高金额。",
    ],
    distractors: [
      ["“Over” excludes an order worth exactly £40.", "“over”排除了刚好 40 英镑的订单。"],
      [
        "The exception for smaller orders applies only on Fridays.",
        "低于门槛也能免运费的例外仅适用于星期五。",
      ],
    ],
  },
  hall: {
    aim: ["Track which location was confirmed", "跟进变更，找出最终确定的地点"],
    context:
      "Transcript · “We originally booked Studio One for rehearsal. The director suggested Studio Three and that’s now agreed. Costumes are still in Studio Two.”",
    prompt: ["Where will the rehearsal take place?", "排练最终在哪里进行？"],
    choices: ["Studio Three", "Studio Two", "Studio One"],
    answer: 0,
    reason: [
      "“That’s now agreed” confirms Studio Three. Track the decision about the rehearsal.",
      "“that’s now agreed”确认了三号工作室。要跟进的是排练地点的决定。",
    ],
    distractors: [
      ["Studio Two is where the costumes are stored.", "二号工作室是存放服装的地点。"],
      [
        "Studio One was the original booking. There is a later decision.",
        "一号工作室是原来的预订，后面又有新的决定。",
      ],
    ],
  },
  boat: {
    aim: ["Apply a time change to the correct event", "把时间变动对应到正确的活动"],
    context:
      "Transcript · “The talk still starts at eleven. Your ticket says doors open at ten. We’ll open them a quarter of an hour earlier to avoid queues.”",
    prompt: ["When can people enter now?", "现在几点可以入场？"],
    choices: ["10 am", "11 am", "9.45 am"],
    answer: 2,
    reason: [
      "Doors open fifteen minutes before ten, at 9.45. The talk time is unchanged.",
      "开门时间比十点提前十五分钟，即九点四十五分。讲座时间不变。",
    ],
    distractors: [
      ["Ten was printed on the ticket before the change.", "十点是调整前印在票上的时间。"],
      [
        "Eleven refers to the talk, while the question asks about entry.",
        "十一点是讲座时间，题目问的是入场时间。",
      ],
    ],
  },
  address: {
    aim: ["Combine the right number and street type", "核对门牌号和街道类型"],
    context:
      "Transcript · “The shop is at sixty Green Street. Deliver to my house, number sixteen. It’s Green Avenue, just round the corner from the shop.”",
    prompt: ["Which delivery address is correct?", "哪个送货地址正确？"],
    choices: ["16 Green Street", "60 Green Avenue", "16 Green Avenue"],
    answer: 2,
    reason: [
      "The destination is the house. Pair sixteen with Avenue to get the complete address.",
      "目的地是住宅。把 sixteen 和 Avenue 对应起来才是完整地址。",
    ],
    distractors: [
      [
        "The number is right for the house. Street belongs to the shop.",
        "门牌号选对了，但 Street 是商店地址的一部分。",
      ],
      ["Avenue is right, but sixty is the shop number.", "Avenue 选对了，但 sixty 是商店的门牌号。"],
    ],
  },
  fees: {
    aim: ["Match a quoted cost to the requested unit", "按要求的计价单位换算费用"],
    context:
      "Transcript · “Booking costs six pounds per team. Lunch is a separate thirty-two pounds for a table of four. Each table seats exactly four players.”",
    prompt: ["What goes in the field “Lunch per player”?", "“每位选手的午餐费”一栏应填多少？"],
    choices: ["£6", "£8", "£32"],
    answer: 1,
    reason: [
      "Use the lunch total and split it equally between four players. £32 divided by four is £8.",
      "选出午餐总价，再按四人平均分摊。32 英镑除以四是 8 英镑。",
    ],
    distractors: [
      ["Six pounds is the booking fee for a team.", "6 英镑是每队的预订费。"],
      [
        "That covers a whole table. The field asks for just one player.",
        "这是整桌的价格，表格只问一名选手的费用。",
      ],
    ],
  },
  lecture: {
    aim: ["Distinguish the next topic from a postponed one", "分清即将讲解和推迟讲解的内容"],
    context:
      "Transcript · “We’ve looked at building costs. I was going to discuss insulation now, but we’ll save that for tomorrow. For the rest of today, consider the way light enters the rooms.”",
    prompt: ["What is the speaker moving on to now?", "说话者接下来要讲什么？"],
    choices: ["Insulation", "Building costs", "Natural lighting"],
    answer: 2,
    reason: [
      "“For the rest of today” introduces the immediate topic. The talk about insulation is postponed.",
      "“for the rest of today”引出了马上要讲的内容。隔热部分推迟了。",
    ],
    distractors: [
      ["That topic was planned, then moved to tomorrow.", "这部分原本计划现在讲，后来推迟到了明天。"],
      ["“We’ve looked at” signals that this part is complete.", "“we’ve looked at”说明这部分已经讲完。"],
    ],
  },
  recycling: {
    aim: ["Identify the speaker’s strongest concern", "辨别说话者最看重的问题"],
    context:
      "Transcript · “Most visitors complain about the queues. I’m far more worried about damaged paths. New signs are arriving late, though we can manage without them for now.”",
    prompt: ["What concerns the speaker most?", "说话者最担心什么？"],
    choices: ["Damaged paths", "Long queues", "Delayed signs"],
    answer: 0,
    reason: [
      "“I’m far more worried” marks the speaker’s own priority. It introduces the condition of the paths.",
      "“I’m far more worried”引出说话者自己的首要担忧，即道路受损。",
    ],
    distractors: [
      [
        "The complaints belong to visitors. Listen for the speaker’s view.",
        "排队是游客抱怨的问题。要找的是说话者的看法。",
      ],
      [
        "The delay is mentioned last, but the speaker says they can manage.",
        "标牌延误最后才提到，但说话者认为暂时能应付。",
      ],
    ],
  },
} satisfies Record<string, Parallel>;
export type Anchor = keyof typeof followUps;
export const retryId = (anchor: Anchor) => anchor + "-retry";
