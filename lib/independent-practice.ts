import type { Anchor } from "./follow-ups";

type Pair = [english: string, chinese: string];
type Trial = {
  recognised: Pair;
  lookFor: Pair;
  source: string;
  instruction: Pair;
  example: string;
  checks: [Pair, Pair];
  lesson: string;
};

// Original prompts without choices. A private self-check is separate from the
// teacher's unseen task and neither changes the algorithm's evidence.
export const trials: Record<Anchor, Trial> = {
  park: {
    recognised: [
      "You picked the reason shade makes walking safer in the heat.",
      "你选出了树荫能降低高温步行风险的原因。",
    ],
    lookFor: [
      "A late bus gives learners a way home after class, making attendance possible.",
      "晚班车让学生下课后能回家，因而有条件参加晚课。",
    ],
    source: "Keeping school gyms open at weekends can help teenagers exercise more.",
    instruction: [
      "Add one sentence that explains why this would work.",
      "补写一句，解释这项措施为什么有效。",
    ],
    example:
      "Teenagers who have no safe space to play near home could now meet their friends for indoor games on Saturdays.",
    checks: [
      ["Name a barrier teenagers face.", "指出青少年锻炼时遇到的一个障碍。"],
      ["Explain how weekend access removes it.", "说明周末开放怎样消除这个障碍。"],
    ],
    lesson: "Later buses can improve access to evening classes. Add one sentence explaining how.",
  },
  office: {
    recognised: [
      "You identified who benefits more from working at home.",
      "你看出了居家办公的比较中哪一方获益更多。",
    ],
    lookFor: [
      "Accept either position if both groups are compared and the judgement is clear.",
      "立场不限，需比较两个群体的获益并明确表态。",
    ],
    source:
      "Does flexible working benefit new parents as much as employers? You think parents benefit more.",
    instruction: [
      "Write a one-sentence position that weighs both sides.",
      "用一句话权衡双方并表明立场。",
    ],
    example:
      "Flexible hours help firms retain staff, but the ability to collect children from school makes a bigger difference to new parents.",
    checks: [
      ["Give a distinct benefit for each group.", "分别说出两类人各自得到的好处。"],
      ["Make clear which group gains more.", "明确说明哪类人获益更大。"],
    ],
    lesson:
      "Do sports centres help adults as much as children? Write a sentence comparing the benefits and take a position.",
  },
  rail: {
    recognised: [
      "You noticed that rail journeys overtook bus journeys.",
      "你注意到了铁路出行量反超公交。",
    ],
    lookFor: [
      "Bike trips overtook car trips, while car trips were nearly flat.",
      "自行车出行量后来居上，汽车出行量基本稳定。",
    ],
    source:
      "Library loans in three successive years (thousands)\nDigital   12   →   27   →   53\nPrint      44   →   43   →   42",
    instruction: ["Write an overview in one sentence.", "用一句话概括主要趋势。"],
    example: "Digital loans rose sharply and overtook print loans, which fell slightly.",
    checks: [
      ["Describe the size and direction of both changes.", "说明两类借阅量的变化方向和幅度。"],
      ["Mention the change in which format led.", "写出哪一类后来居上。"],
    ],
    lesson:
      "Trips by year in thousands. Bikes 8, 19, 29. Cars 25, 24, 24. Give a one-sentence overview.",
  },
  rent: {
    recognised: [
      "You compared rent increases without assuming the starting prices.",
      "你比较了租金涨幅，没有臆测起始租金。",
    ],
    lookFor: [
      "The second rate is twice the first. Cash amounts cannot be compared.",
      "第二个增幅是第一个的两倍。无法比较具体金额。",
    ],
    source:
      "Visitor numbers rose by 18% at Museum A and by 6% at Museum B. Initial visitor numbers are unknown.",
    instruction: ["Compare the growth figures in one sentence.", "用一句话比较两家博物馆的增长情况。"],
    example: "The percentage increase in visitors at Museum A was three times that at Museum B.",
    checks: [
      ["Compare percentage increases.", "比较的是百分比增幅。"],
      ["Avoid assumptions about totals or people added.", "避免推断最终人数或新增人数。"],
    ],
    lesson: "Without starting values, compare growth in two towns where rents rose by 8% and 16%.",
  },
  repair: {
    recognised: [
      "You chose a polite request with an action and a deadline.",
      "你选出了既礼貌又写明行动和期限的请求。",
    ],
    lookFor: [
      "A polite request for written confirmation before Tuesday includes all three requirements.",
      "需要礼貌地提出请求，要求书面确认，并写明周二之前。",
    ],
    source:
      "Your student portal is locked. Ask a university administrator you have never met to restore access before Friday.",
    instruction: ["Write just the request.", "只写提出请求的那一句。"],
    example: "Would you be able to restore my access to the student portal before Friday?",
    checks: [
      ["Use a courteous tone for an unfamiliar reader.", "语气礼貌，适合不熟悉的收信人。"],
      ["Include both the action and the deadline.", "既说明希望对方做什么，也写明期限。"],
    ],
    lesson:
      "Ask a hotel manager to confirm a room change in writing before Tuesday. Write one polite request.",
  },
  friend: {
    recognised: [
      "You chose a personal thank-you that names the favour.",
      "你选出了亲切又提及具体帮助的感谢语。",
    ],
    lookFor: [
      "Look for natural thanks that refer to the loan during exams.",
      "看措辞是否自然，并明确感谢朋友考试时借出电脑。",
    ],
    source: "A close friend watered your plants during a heatwave while you were away.",
    instruction: ["Open a thank-you note with one personal sentence.", "用亲切的一句话为感谢信开头。"],
    example: "Thanks for keeping my tomatoes alive through that scorching week!",
    checks: [
      ["Sound like you are writing to a close friend.", "措辞符合亲密朋友之间的关系。"],
      ["Thank them for a specific action.", "明确感谢对方做的具体事情。"],
    ],
    lesson: "Thank a close friend for lending you a laptop during exams. Write the opening sentence.",
  },
  agreement: {
    recognised: [
      "You matched the two verbs to different subjects.",
      "你为两个动词分别找到了对应的主语。",
    ],
    lookFor: [
      "Schools order the books. The price has fallen.",
      "从句是 schools order，主句是 the price has fallen。",
    ],
    source: "The cost of the meals that students buys on campus have increased.",
    instruction: [
      "Fix the two verb errors, then name the subject of each verb.",
      "改正两处动词错误，并找出各自的主语。",
    ],
    example:
      "The cost of the meals that students buy on campus has increased. Students buy. The cost has increased.",
    checks: [
      ["Match the verb inside the clause to “students”.", "从句动词与 students 一致。"],
      ["Match the main verb to the singular “cost”.", "主句动词与单数 cost 一致。"],
    ],
    lesson: "Correct both verbs and explain why. The price of books that schools orders have fallen.",
  },
  despite: {
    recognised: [
      "You recognised the noun phrase that follows “despite”.",
      "你辨认出了可以接在 despite 后的名词短语。",
    ],
    lookFor: [
      "“Despite the poor forecast” and “Although the forecast was poor” both work.",
      "可用 Despite the poor forecast 或 Although the forecast was poor。",
    ],
    source: "The path was steep. The children finished the walk.",
    instruction: [
      "Join these ideas in one sentence beginning with “Despite”.",
      "用 Despite 开头，把两句话合并为一句。",
    ],
    example: "Despite the steep path, the children finished the walk.",
    checks: [
      [
        "Use a noun phrase, an -ing form or “the fact that” after “despite”.",
        "despite 后接名词短语、动名词或 the fact that 从句。",
      ],
      ["Keep a complete main clause and the original contrast.", "保留完整主句和原来的转折关系。"],
    ],
    lesson: "Combine “The forecast was poor” and “We set off” using despite, then although.",
  },
  commute: {
    recognised: [
      "You recognised a reply that links travel to a personal reason.",
      "你看出了哪个回答将出行方式和个人理由联系了起来。",
    ],
    lookFor: [
      "Look for a place and a reason tied to the student’s own study routine.",
      "回答需有地点，并说明与个人学习习惯有关的理由。",
    ],
    source: "What do you usually do after dinner, and why?",
    instruction: [
      "Answer aloud in your own words. Explain one reason.",
      "用自己的话口头回答，并给出一个理由。",
    ],
    example: "I go for a short walk after dinner because it helps me switch off after work.",
    checks: [
      ["Name something you do regularly.", "说出自己经常做的事情。"],
      ["Connect the activity to a personal reason.", "把这件事和自己的理由联系起来。"],
    ],
    lesson: "Where do you usually study, and why? Give a personal reason.",
  },
  library: {
    recognised: [
      "You spotted how the time of day changes the answer.",
      "你注意到回答会随一天中的时段变化。",
    ],
    lookFor: [
      "The two different audiences should explain why the answer changes.",
      "面对两种不同的用餐对象，回答要能解释感受为什么变化。",
    ],
    source: "Do you like travelling by train? Start with “It depends on how far I’m going.”",
    instruction: ["Continue aloud with two contrasting situations.", "口头续答，对比两种情境。"],
    example:
      "I prefer the train for long journeys because I can read, but for a short trip it’s often quicker to cycle.",
    checks: [
      ["Connect both situations to distance.", "两种情况都与距离有关。"],
      ["Explain why your preference changes.", "解释偏好变化的原因。"],
    ],
    lesson: "Do you enjoy cooking? Start with “It depends who I’m cooking for” and contrast two cases.",
  },
  camera: {
    recognised: [
      "You recognised the tripod from its shape and purpose.",
      "你通过外形和用途辨认出了三脚架。",
    ],
    lookFor: [
      "A spout or handle plus boiling water should identify the object.",
      "说出壶嘴或把手等特征，再结合烧水的用途，让人辨认出水壶。",
    ],
    source: "You lent someone an umbrella. Describe what you need back without saying “umbrella”.",
    instruction: ["Say it aloud to an imaginary listener.", "想象在和对方交谈，直接说出你的描述。"],
    example:
      "Could I have that folding cover with the curved handle back? I hold it over my head to keep the rain off.",
    checks: [
      ["Give a feature that distinguishes the object.", "说出能区分这件物品的特征。"],
      ["Explain what it does without naming it.", "不说名称，说明物品的用途。"],
    ],
    lesson: "Describe a kettle to a listener without naming it. Include its appearance and purpose.",
  },
  noise: {
    recognised: [
      "You picked a detail that conveys how loud the café was.",
      "你选出了能让人感受到咖啡馆有多嘈杂的细节。",
    ],
    lookFor: [
      "An observable effect such as being unable to see the door is enough.",
      "能说出可观察的现象即可，例如看不见门在哪里。",
    ],
    source:
      "Describe a room so a listener can tell how cold it was. Avoid the words “cold” and “freezing”.",
    instruction: ["Say one concrete detail aloud.", "口头说出一个具体细节。"],
    example: "I kept my gloves on indoors and could see my breath as I spoke.",
    checks: [
      ["Choose something a listener could picture.", "选择能让听者想象出画面的细节。"],
      ["Make the temperature clear through its effect.", "通过具体影响让人感受到温度。"],
    ],
    lesson: "Describe how dark a room was without saying “dark”. Give a concrete detail.",
  },
  museum: {
    recognised: [
      "You kept the museum’s opening hours separate from tour times.",
      "你区分了博物馆的开馆时间和导览时间。",
    ],
    lookFor: [
      "Not given. The text gives a Monday price and omits the Friday charge.",
      "未提及。原文只给出周一的价格，没有说明周五费用。",
    ],
    source:
      "Weekend classes begin at noon. On weekdays, the college reception opens at nine.\nClaim: Reception opens at noon on Saturdays.",
    instruction: [
      "Decide whether the claim is true, false or not given. Explain why.",
      "判断是正确、错误还是未提及，并解释理由。",
    ],
    example: "Not given. Noon is the start time for classes. Saturday reception hours are missing.",
    checks: [
      ["Match the claim to the correct service.", "把陈述对应到正确的服务。"],
      ["Point out which fact is missing.", "明确指出缺少哪条信息。"],
    ],
    lesson:
      "A shop delivers on Fridays. Deliveries cost £3 on Mondays. Claim: Friday deliveries are free. Judge and justify.",
  },
  bikes: {
    recognised: [
      "You spotted why two reservations cannot become simultaneous loans.",
      "你找到了为什么预订两辆车也不能同时借走的依据。",
    ],
    lookFor: [
      "False. “Before collecting” makes simultaneous use impossible.",
      "错误。before collecting 说明两个耳机不能同时保留。",
    ],
    source:
      "Members can reserve several rooms. They must release the current room before entering another.\nClaim: A member may use two rooms at the same time.",
    instruction: [
      "Give a verdict and quote the words that decide it.",
      "给出判断，并引用能决定答案的词句。",
    ],
    example:
      "False. “Must release the current room before entering another” makes simultaneous use impossible.",
    checks: [
      ["Separate a reservation from actual use.", "区分预订和实际使用。"],
      ["Cite the rule that prevents an overlap.", "引用排除时间重叠的规定。"],
    ],
    lesson:
      "A visitor must return one headset before collecting a second. Claim: A visitor can keep two at once. Give evidence.",
  },
  market: {
    recognised: [
      "You picked a heading that covers both changes to the market.",
      "你选出了能概括市场两项变化的标题。",
    ],
    lookFor: [
      "A heading about reducing food waste should cover all three actions.",
      "能概括减少食物浪费的标题应涵盖三项措施。",
    ],
    source:
      "When storms became common, the harbour raised its walkways. Engineers added extra mooring points and the town created a flood warning service.",
    instruction: [
      "Write a short heading. Explain how it covers two details.",
      "写一个简短标题，并说明它能涵盖哪两个细节。",
    ],
    example:
      "Preparing the harbour for storms. Both the higher paths and the warnings help people cope with bad weather.",
    checks: [
      ["Name the shared reason for the changes.", "说出多项改变背后的共同原因。"],
      ["Check the heading against at least two measures.", "用至少两项措施核对标题的覆盖范围。"],
    ],
    lesson:
      "A café offers smaller portions, donates leftover bread and composts peelings. Give one heading covering all three.",
  },
  seeds: {
    recognised: [
      "You noticed what changed about seed exchanges and what stayed the same.",
      "你区分了种子交换中发生变化和保持不变的部分。",
    ],
    lookFor: [
      "The heading should cover changes to communication, with the meeting place unchanged.",
      "标题应涵盖沟通方式的变化，同时注意开会地点未变。",
    ],
    source:
      "Patients originally requested appointments by post. Phone calls later became the norm. Now most people book online, although they still visit the clinic in person.",
    instruction: [
      "Write a heading and identify what stayed the same.",
      "写一个标题，再指出什么没有变化。",
    ],
    example: "Changing ways to book a clinic visit. The appointments still take place in person.",
    checks: [
      ["Cover the sequence of booking methods.", "概括预约方式的演变。"],
      ["Keep booking separate from attending the appointment.", "把预约方式和实际就诊方式分开。"],
    ],
    lesson:
      "The club shared news in letters, then by email and now through an app. Meetings remain in the hall. Write a heading.",
  },
  ferry: {
    recognised: [
      "You identified the months when the usual ferry timetable applies.",
      "你找到了常规轮渡时刻表适用的月份。",
    ],
    lookFor: ["September through June inclusive.", "九月至次年六月，含首尾月份。"],
    source:
      "The café serves breakfast every day except Tuesdays and Thursdays, when it opens after lunch.",
    instruction: [
      "Rewrite the breakfast schedule without using “except”.",
      "不用 except，改写早餐营业时间。",
    ],
    example: "Breakfast is available on Monday, Wednesday, Friday, Saturday and Sunday.",
    checks: [
      ["Remove both exception days.", "去掉两个例外日期。"],
      ["Keep every day still covered, including weekends.", "保留所有仍适用的日期，包括周末。"],
    ],
    lesson:
      "Admission is free all year except in July and August. State the free months as a single date range.",
  },
  visits: {
    recognised: [
      "You included groups of exactly ten when applying the rule.",
      "你在判断预约要求时考虑到了刚好十人的团体。",
    ],
    lookFor: [
      "No. “Under ten” excludes the tenth birthday.",
      "不符合。under ten 不包括已经满十岁的人。",
    ],
    source: "Visitors aged twelve or under need an adult with them. Older visitors may enter alone.",
    instruction: [
      "Restate the rule for someone who has just turned twelve.",
      "针对刚满十二岁的访客改写规定。",
    ],
    example: "A twelve-year-old still needs an adult because “twelve or under” includes twelve.",
    checks: [
      ["Say whether the person needs an adult.", "说明是否需要成人陪同。"],
      ["Explain why the exact boundary is included.", "解释为什么刚好十二岁也在范围内。"],
    ],
    lesson:
      "A free pass covers children under ten. Explain whether a child turning ten today qualifies.",
  },
  hall: {
    recognised: [
      "You found the confirmed meeting point in the transcript.",
      "你在文字稿中找到了最终确认的集合地点。",
    ],
    lookFor: [
      "The hall. “We’ve now booked” overrides the suggested garden.",
      "大厅。we’ve now booked 说明花园只是建议。",
    ],
    source:
      "“The minibus normally waits by the main gate. We thought about using the café, but the driver has just confirmed the pickup is at the bookshop. Buy tickets in the café.”",
    instruction: [
      "Read the transcript. Give the pickup point and the words that settle it.",
      "阅读文字稿，写出上车地点和决定答案的词句。",
    ],
    example:
      "The bookshop. “The driver has just confirmed” settles the pickup point. The café is for tickets.",
    checks: [
      ["Identify the confirmed location.", "找出最终确定的地点。"],
      ["Distinguish the pickup from ticket sales.", "区分上车和购票的地点。"],
    ],
    lesson:
      "Ask for the final venue. “We first chose the theatre. The garden was suggested, but we’ve now booked the hall. Tickets are at the theatre.”",
  },
  boat: {
    recognised: [
      "You identified the revised check-in time in the transcript.",
      "你从文字稿中找到了调整后的登船手续办理时间。",
    ],
    lookFor: [
      "9.30. Apply the change to training, leaving reception at nine.",
      "九点半。提前半小时的是培训，接待时间仍为九点。",
    ],
    source:
      "“The doors open at six as usual. The concert was due to start at seven, but the start has been delayed by twenty minutes.”",
    instruction: [
      "Read the transcript. Give the updated start time and explain your calculation.",
      "阅读文字稿，给出调整后的开始时间，并解释计算过程。",
    ],
    example:
      "The concert starts at 7.20. The delay adds twenty minutes to seven. Doors still open at six.",
    checks: [
      ["Identify which time changed.", "找准发生变化的是哪个时间。"],
      ["Apply the change in the right direction.", "按正确的方向调整时间。"],
    ],
    lesson:
      "Ask when training starts. “Reception opens at nine. Training was set for ten but will now begin half an hour earlier.”",
  },
  address: {
    recognised: [
      "You combined the house number and street type in the transcript.",
      "你从文字稿中找到了相互对应的门牌号和街道类型。",
    ],
    lookFor: [
      "13 North Street. Ask for the number and full street name.",
      "13 North Street。核对门牌号和完整街名。",
    ],
    source:
      "“Our office is at eighty Lake Road. Please send the contract to my house, number eighteen on Lake Drive.”",
    instruction: [
      "Read the transcript. Give the mailing address and explain how you chose it.",
      "阅读文字稿，写出邮寄地址并解释选择依据。",
    ],
    example:
      "18 Lake Drive. The contract goes to the house, so both details must come from the second sentence.",
    checks: [
      ["Pick the house number.", "核对住宅的门牌号。"],
      ["Use the street type for the same destination.", "街道类型与同一个目的地对应。"],
    ],
    lesson:
      "Ask where to send the parcel. “The shop is at thirty North Place. Send parcels to the flat at thirteen North Street.”",
  },
  fees: {
    recognised: [
      "You converted the group cost to the amount per person.",
      "你把小组费用换算成了每人费用。",
    ],
    lookFor: [
      "£6 per guest. Check the learner distinguished the lunch cost before doing the division.",
      "每人 6 英镑。先确认学生听清了午餐费，再核对计算。",
    ],
    source:
      "“There’s a £6 fee per class. A box of materials costs £24 and is shared equally by three students.”",
    instruction: [
      "Read the transcript. Give the materials cost per student and explain your calculation.",
      "阅读文字稿，给出每名学生的材料费并说明计算方法。",
    ],
    example: "£8 each. Materials cost £24 for three students. The class fee is separate.",
    checks: [
      ["Select only the requested cost.", "只选取题目要求的费用。"],
      ["Convert the shared cost to a cost per person.", "把共用费用换算为每人费用。"],
    ],
    lesson:
      "Ask the cost of lunch per guest. “Entry costs five pounds each. One lunch tray costs eighteen pounds and serves three guests equally.”",
  },
  lecture: {
    recognised: [
      "You identified what comes next in the lecture transcript.",
      "你在讲座文字稿中辨认出了接下来要讲的内容。",
    ],
    lookFor: [
      "Transport. “For now” marks the move to the current topic.",
      "交通。for now 引出当前要讲的内容。",
    ],
    source:
      "“That brings us to the end of the history section. Maps were meant to come next, but they can wait until tomorrow. For the next ten minutes let’s look at population.”",
    instruction: [
      "Read the transcript. Name the immediate topic and the phrase that introduces it.",
      "阅读文字稿，指出接下来要讲的内容和引出它的短语。",
    ],
    example: "Population. “For the next ten minutes” marks the current plan. Maps will come tomorrow.",
    checks: [
      ["Distinguish the original plan from the current one.", "区分原定计划和当前安排。"],
      ["Identify the phrase that marks the immediate topic.", "找出提示马上要讲的内容的短语。"],
    ],
    lesson:
      "Ask what comes next. “We’ve covered the budget. Weather can wait until Friday. For now, let’s focus on transport.”",
  },
  recycling: {
    recognised: [
      "You found the speaker’s chief concern in the transcript.",
      "你在文字稿中找到了说话者最担心的问题。",
    ],
    lookFor: [
      "Safety. “My biggest worry” signals the speaker’s own priority.",
      "安全。my biggest worry 引出了说话者自己的首要担忧。",
    ],
    source:
      "“Customers often mention the prices. For me, unreliable deliveries are a much more urgent issue. The warehouse also needs painting, but that can wait.”",
    instruction: [
      "Read the transcript. Give the speaker’s priority and justify it.",
      "阅读文字稿，指出说话者优先考虑的问题并说明依据。",
    ],
    example:
      "Unreliable deliveries. “For me” gives the speaker’s view and “much more urgent” ranks the issue first.",
    checks: [
      ["Separate the speaker’s view from the customers’ views.", "区分说话者和顾客的看法。"],
      ["Point to the words that rank the concerns.", "指出表示优先程度的词语。"],
    ],
    lesson:
      "Ask for the speaker’s main concern. “The team often mentions costs. My biggest worry is safety. We can deal with delays later.”",
  },
};
