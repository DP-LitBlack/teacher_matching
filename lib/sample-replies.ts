import type { Skill } from "./model";
import type { TeachingExample, TeachingStyle } from "./teaching-samples";

function example(skill: Skill, style: TeachingStyle, reply: string, replyZh: string): TeachingExample {
  return { skill, style, reply, replyZh };
}

// Original worked examples attributed to fictional profiles only. Live teachers
// supply their own response in their application, which goes through review.
export const sampleReplies: Record<string, TeachingExample[]> = {
  ellie: [
    example(
      "Writing",
      "model",
      "Try “Protected lanes let children cycle to school away from traffic.” Now we know who benefits and how. Keep that pair in mind when you write your next reason.",
      "试试这句 “Protected lanes let children cycle to school away from traffic.” 有了孩子和上学路上的车流，谁受益、怎么受益就清楚了。写下一个理由时也想想这两点。",
    ),
    example(
      "Speaking",
      "guide",
      "What would you miss if you moved away tomorrow? Picture one place you go every week. Can you finish “I love my neighbourhood because…” with that place in mind?",
      "如果明天就搬走，你最舍不得什么？想一个每周都会去的地方。想着它，试着把 “I love my neighbourhood because…” 说完整。",
    ),
  ],
  james: [
    example(
      "Speaking",
      "drill",
      "Say “Yes” and pause. Name one place, then say what you do there. Record those three parts together. Listen back once and check whether you still need the second “nice”.",
      "先说 “Yes”，停一下。说一个地点，再说你在那里做什么。把这三段连起来录一遍，回听时看看还需不需要第二个 “nice”。",
    ),
    example(
      "Listening",
      "guide",
      "Which word tells you the speaker is having second thoughts? Read on from “Actually”. Where does “there” point now? Follow that last clue and you’ll get the café.",
      "哪个词提示说话人改变了主意？从 “Actually” 往后读。最后的 “there” 现在指哪里？顺着这条线索就能找到 café。",
    ),
  ],
  sophia: [
    example(
      "Reading",
      "drill",
      "Circle “three months”. Underline the only date in the passage, “May”. Look for a start date. We only know when the museum reopened, so mark Not Given.",
      "圈出 “three months”，画出文中唯一的时间 “May”，再找开工日期。文中只说了何时重新开放，工期没给出，选 Not Given。",
    ),
    example(
      "Writing",
      "drill",
      "Replace “people” with a group, say commuters. Cross out “good”. Add one change to their journey. Read the sentence again and check that the benefit is clear.",
      "把 “people” 换成某一群人，比如通勤者。划掉 “good”，补充一个出行上的变化。再读一遍，检查具体的好处是否清楚。",
    ),
  ],
  daniel: [
    example(
      "Speaking",
      "model",
      "I’d say “Yes, there’s a tiny bakery downstairs. I wake up to the smell of bread.” A detail like that makes your answer yours. What can you hear from your window?",
      "我会说 “Yes, there’s a tiny bakery downstairs. I wake up to the smell of bread.” 这样的细节会让回答有个人色彩。你家窗外能听到什么？",
    ),
    example(
      "Writing",
      "guide",
      "Imagine someone on a bike tomorrow morning. Who are they? What gets easier or safer on their journey? Use your answers to replace “help people” with one clear benefit.",
      "想象明早有个人骑车出门。这个人是谁？路上哪件事变得更轻松或更安全了？把你的回答写出来，用一个具体的好处替换 “help people”。",
    ),
  ],
  anika: [
    example(
      "Listening",
      "drill",
      "Write “gate” in pencil. At “Actually”, pause and listen for a new place. Cross out “gate” when you hear “café”. Check that “See you there” confirms the change.",
      "先用铅笔记下 “gate”。听见 “Actually” 时留意新地点。听到 “café” 后划掉 “gate”，再用 “See you there” 确认这个变动。",
    ),
    example(
      "Reading",
      "guide",
      "Could the repairs have taken two months? Could they have taken three? Both fit a May reopening. We can’t rule either out, so choose Not Given.",
      "维修有可能用了两个月吗？三个月呢？两种情况都可以在五月重新开放。原文无法排除任何一种可能，所以选 Not Given。",
    ),
    example(
      "Writing",
      "guide",
      "If a reader asked “Help them do what?”, what would you say? Think about someone who avoids cycling on busy roads. How would a protected lane change their choice?",
      "如果读者追问 “Help them do what?”，你会怎么说？想想那些因为路上车多而不骑车的人。有了隔离车道，他们会怎么选？",
    ),
    example(
      "Speaking",
      "drill",
      "Set a ten-second timer. Say one thing you like and give an example from yesterday. Try again with a new example. Which version felt easier to say?",
      "计时十秒。说出一个你喜欢的地方，再举一个昨天的例子。换个例子再说一次。哪一版说起来更顺？",
    ),
  ],
  oliver: [
    example(
      "Writing",
      "model",
      "“A separate lane lets commuters bypass queues of cars.” The verb “bypass” does most of the work. Look for an equally precise verb when you explain your next point.",
      "可以写 “A separate lane lets commuters bypass queues of cars.” 关键在动词 “bypass”。下一个论点也试着找一个同样准确的动词。",
    ),
    example(
      "Reading",
      "model",
      "Imagine the text said “The repairs took a week.” That would make three months False. Here we only have a reopening date, so the answer is Not Given.",
      "假如文中说 “The repairs took a week.”，那么三个月就是 False。这里仅有重新开放的日期，工期应选 Not Given。",
    ),
    example(
      "Speaking",
      "guide",
      "What does “nice” mean to you here? Is it quiet, convenient or friendly? Pick one. What happened last week that would show me why you chose that word?",
      "这里的 “nice” 对你来说是安静、方便，还是人情味？选一个词。上周发生了什么事，能让我明白你为什么选它？",
    ),
  ],
  zoe: [
    example(
      "Speaking",
      "model",
      "Try a tiny contrast. “Yes, it’s busy during the day, but at night I can hear the crickets.” You get two details in one breath. How does your street change at night?",
      "试试小小的对比。“Yes, it’s busy during the day, but at night I can hear the crickets.” 一句话就有了两个细节。你家门前的街道到了晚上有什么变化？",
    ),
    example(
      "Listening",
      "model",
      "My notes would look like “gate → café ✓”. The arrow stands for “Actually” and the tick for “See you there”. That way I can spot the final choice at a glance.",
      "我会记成 “gate → café ✓”。箭头代表 “Actually”，对勾代表 “See you there”。这样一眼就能看出最后选的是咖啡馆。",
    ),
    example(
      "Reading",
      "guide",
      "Tell me in your own words what happened in May. Did the writer say when work began? Without that clue, can we know its length? That’s why I’d choose Not Given.",
      "用自己的话说说五月发生了什么。作者有没有说工程何时开始？没有这条线索，我们能知道工期吗？这就是我选 Not Given 的原因。",
    ),
    example(
      "Writing",
      "drill",
      "Say your reason out loud as if a neighbour asked you. Write down the person you pictured and the problem they face. Turn those notes into one sentence about the lane.",
      "假装邻居在问你，大声说出理由。记下你想到的那个人和他遇到的困难。用这些笔记写一句话，说明自行车道有什么用。",
    ),
  ],
  nora: [
    example(
      "Writing",
      "guide",
      "What could a cyclist do tomorrow that feels risky today? Which part of the new lane makes that possible? Join those ideas with “because” and see if you still need “good”.",
      "今天让骑车人觉得危险的事，明天能放心做了吗？新车道的什么设计让这种改变成为可能？用 “because” 连起来，再看还需不需要 “good”。",
    ),
    example(
      "Listening",
      "drill",
      "Draw two columns, “suggested” and “agreed”. Put the gate on the left. Listen through the correction to the final agreement. Only the café goes on the right.",
      "画两栏，左边是“提议”，右边是“确定”。把大门写在左边。听完更正和最后的确认，右边只写咖啡馆。",
    ),
    example(
      "Reading",
      "model",
      "“Reopened in May” gives a point in time. “Took three months” gives a length of time. One can’t prove or disprove the other here, so I’d write Not Given.",
      "“Reopened in May” 给了一个时间点，“Took three months” 说的是一段时间。前者在这里无法证实或否定后者，所以我会写 Not Given。",
    ),
  ],
};
