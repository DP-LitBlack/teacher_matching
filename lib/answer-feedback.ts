import { followUps } from "./follow-ups";
import { checkZh } from "./i18n/assessment";
import type { Item } from "./questions";

// The two distractors in display order. Give targeted feedback immediately.
// The student's exact answer is never needed by the matching engine.
type Bilingual = [english: string, chinese: string];
const distractors: Record<Item["anchor"], [Bilingual, Bilingual]> = {
  park: [
    [
      "Popular routes show a link with tree cover, but tell us little about safety.",
      "热门路线与树木数量有关，却没有说明为什么更安全。",
    ],
    [
      "More people walking tells us about popularity, not their safety in the heat.",
      "步行人数增加说明出行选择发生了变化，炎热天气下是否更安全仍未交代。",
    ],
  ],
  office: [
    [
      "You covered both groups but left the reader to decide who gains more.",
      "你写到了双方，却没有判断谁获益更多。",
    ],
    [
      "The comparison is between schedules. The prompt compares two groups of people.",
      "这一句比较的是居家办公的频率。题目要比较的是两类人。",
    ],
  ],
  rail: [
    [
      "The fall from 52 to 51 covers only the last interval. Buses started at 50.",
      "52 降至 51 只是最后一段的变化。公交起点是 50。",
    ],
    [
      "Rail finishes ahead but starts well below bus use. “Consistently” changes the claim.",
      "铁路最终领先，起初却远低于公交。“consistently”把结论扩大到了全程。",
    ],
  ],
  rent: [
    [
      "A greater rate of growth does not tell you which rent ended higher.",
      "涨幅较大无法说明最终哪边的租金更高。",
    ],
    [
      "The same rate can mean very different amounts of money on different starting rents.",
      "起始租金不同，同样的百分比也可能对应不同的金额。",
    ],
  ],
  repair: [
    [
      "Asking for an explanation implies fault and leaves out the inspection.",
      "追问原因有指责的意味，也没有提出检查要求。",
    ],
    [
      "The tone is polite, but the reader could simply send advice.",
      "语气礼貌，但对方只需给出建议，未必会来检查。",
    ],
  ],
  friend: [
    [
      "A warm invitation still leaves the favour and the thank-you unstated.",
      "邀请很亲切，但没有具体提到对方的帮助，也没有道谢。",
    ],
    [
      "The content is complete. “Please accept my sincere gratitude” sounds formal for this friend.",
      "内容完整，但“Please accept my sincere gratitude”用在好友之间偏正式。",
    ],
  ],
  agreement: [
    [
      "The nearby plural “commuters” belongs inside the longer subject phrase.",
      "附近的复数 commuters 只是长主语中的一部分。",
    ],
    [
      "The main verb is right. Check who actually travels by bike.",
      "主句谓语正确。再看看实际骑车的是谁。",
    ],
  ],
  despite: [
    ["There is no verb in the phrase that follows “although”.", "这里的“although”之后缺少谓语动词。"],
    [
      "“Fares rose sharply” is a full clause. You can introduce it with “although”.",
      "“Fares rose sharply”是完整分句，可以用“although”来引导。",
    ],
  ],
  commute: [
    [
      "You gave a clear route. The missing piece is why you choose it.",
      "路线交代得很清楚，还需要说明选择它的原因。",
    ],
    [
      "That explains a general preference. The interviewer also needs to hear your own routine.",
      "这解释了大众的选择。考官还想知道你的通勤习惯。",
    ],
  ],
  library: [
    [
      "This contrasts two places. The opening promises a contrast in time.",
      "这里比较了两个地点，但开头说的是时间上的区别。",
    ],
    [
      "You mention one time, but the reason given is about where the desks are.",
      "虽然提到了时间，但给出的理由是桌子的位置。",
    ],
  ],
  camera: [
    [
      "A flat surface could be a wall or a table. Add a distinctive feature.",
      "平面也可能是墙面或桌面。再加上一个独有特征。",
    ],
    [
      "A listener can tell what the device does, but several devices could do it.",
      "听者知道设备的作用，但很多设备都能做到这一点。",
    ],
  ],
  noise: [
    [
      "A long queue shows how many customers are waiting. It could still be quiet.",
      "长队能体现顾客人数多，但排队的人也可能很安静。",
    ],
    [
      "The speed of service creates a sense of activity. The sound level is still unclear.",
      "服务员的动作体现了忙碌程度，声音大小还不明确。",
    ],
  ],
  museum: [
    [
      "It is easy to transfer the later tour time to the building itself.",
      "容易把导览推迟的时间当作开馆时间。",
    ],
    [
      "To mark this false you would need evidence that the museum opens at the same time or earlier.",
      "要判为 False，原文必须说明周日开馆时间相同或更早。",
    ],
  ],
  bikes: [
    [
      "You can reserve two. Check the condition for actually collecting the second one.",
      "可以预约两辆。再看看实际领取第二辆的条件。",
    ],
    [
      "“Must return the first” gives decisive evidence, even without the phrase “at the same time”.",
      "即使没有出现“at the same time”，“must return the first”也提供了明确依据。",
    ],
  ],
  market: [
    [
      "The closure sets up the problem. Most of the paragraph describes what followed.",
      "停业只是背景。段落的大部分内容在讲之后的变化。",
    ],
    [
      "Roof drainage is one solution. The raised platforms also need to fit your heading.",
      "屋顶排水只是一项改进，标题还需要能概括垫高的平台。",
    ],
  ],
  seeds: [
    [
      "The final clause explicitly keeps the postal service in the picture.",
      "最后一个分句明确说明人们仍在使用邮寄服务。",
    ],
    [
      "Fairs cover just one stage. A different network now connects the whole country.",
      "展会只是一个阶段。现在连接全国的是另一种网络。",
    ],
  ],
  ferry: [
    [
      "November to February are the exception to the dusk timetable.",
      "十一月到次年二月是黄昏末班船规定的例外。",
    ],
    [
      "You found the remaining months but kept the restriction that belongs to winter.",
      "剩余月份找对了，但保留了冬季才有的时间限制。",
    ],
  ],
  visits: [
    [
      "“Larger than ten” would allow ten people to arrive without booking.",
      "“larger than ten”会让正好十人的团体被排除在外。",
    ],
    [
      "The requirement for smaller groups applies only on public holidays.",
      "小团体需要预约的规定只适用于公共假日。",
    ],
  ],
  hall: [
    [
      "“Was to meet” describes the original plan. The speaker moves on to a change.",
      "“was to meet”讲的是原定计划。后面说话人又提到了变动。",
    ],
    [
      "The last room you hear is for registration. Check what the question asks for.",
      "最后提到的房间用来签到。先确认题目问的是哪项活动。",
    ],
  ],
  boat: [
    [
      "The email gives the earlier arrangement. Wait for the update.",
      "邮件里的时间是原来的安排。还要留意之后的调整。",
    ],
    [
      "Nine is still the departure time. The form asks when check-in opens.",
      "九点仍然是开船时间，但题目问的是开始办理手续的时间。",
    ],
  ],
  address: [
    [
      "You caught the change to Road but carried over the office number.",
      "你注意到了 Road，但沿用了办公室的门牌号。",
    ],
    [
      "The house number is right. “Same street name” refers only to Mill.",
      "门牌号正确。“Same street name”只指 Mill。",
    ],
  ],
  fees: [
    [
      "That is the price of the whole pack. Look at how many people share it.",
      "这是整包材料的费用。看看一包供几个人使用。",
    ],
    [
      "That is the group registration fee. This field asks for materials.",
      "这是全组的报名费。这一栏问的是材料费。",
    ],
  ],
  lecture: [
    [
      "“That covers” closes a topic the lecturer has just finished.",
      "“That covers”表示刚刚讲完这个话题。",
    ],
    [
      "The word “next” is part of an earlier plan. Listen for what follows “but”.",
      "“next”属于原计划。要留意“but”后面的转折。",
    ],
  ],
  recycling: [
    [
      "Media attention tells you what makes the news. Look for the speaker’s own judgement.",
      "媒体关注度说明什么容易上新闻。还要找出说话人自己的判断。",
    ],
    [
      "Equipment comes last, but the speaker expects that problem to ease.",
      "设备虽然最后提到，但说话人预计这个问题会缓解。",
    ],
  ],
};

export function answerFeedback(q: Item, picked: number, zh: boolean) {
  const reason = zh ? checkZh[q.id][1] : q.explanation;
  if (picked === q.answer) return reason;
  const hints = q.id === q.anchor ? distractors[q.anchor] : followUps[q.anchor].distractors;
  const note = hints[picked < q.answer ? picked : picked - 1][zh ? 1 : 0];
  return note + (zh ? "" : " ") + reason;
}
