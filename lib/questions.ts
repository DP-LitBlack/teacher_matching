import { dimensions, topicFits, type Topic } from "./learning";
import type { Goals } from "./model";

// Two independent probes for each testable strategy. These are original
// coaching prompts. Production and pronunciation require live assessment.
export type Item = {
  id: string;
  topic: Topic;
  context: string;
  prompt: string;
  choices: [string, string, string];
  answer: 0 | 1 | 2;
  explanation: string;
};
function item(
  topic: Topic,
  id: string,
  context: string,
  prompt: string,
  choices: Item["choices"],
  answer: Item["answer"],
  explanation: string,
): Item {
  return { id, topic, context, prompt, choices, answer, explanation };
}
export const questions: Item[] = [
  item(
    "argument",
    "park",
    "An essay argues that cities should plant more trees to make walking safer in summer.",
    "Which sentence develops this argument?",
    [
      "Trees vary considerably in height.",
      "Shade reduces heat on exposed footpaths, so people can walk further in comfort.",
      "Walking is important to many city residents.",
    ],
    1,
    "The second sentence connects a specific benefit of trees to the experience of a pedestrian. The others leave the connection unstated.",
  ),
  item(
    "argument",
    "office",
    "A prompt asks whether working from home helps both employees and employers.",
    "Which thesis covers the whole question?",
    [
      "It saves workers commuting time and can reduce office costs for employers.",
      "I work from home on most Fridays.",
      "Remote work is becoming more common.",
    ],
    0,
    "Name both groups and the effect on each. A trend or a personal example alone leaves part of the question unanswered.",
  ),
  item(
    "overview",
    "rail",
    "A rail line carried 20,000, 38,000 and 60,000 passengers in three successive years. Bus use stayed near 50,000 each year.",
    "Which overview captures the biggest change?",
    [
      "Bus travel fell steadily.",
      "Both services attracted more passengers.",
      "Rail use tripled and overtook buses, whose use stayed stable.",
    ],
    2,
    "Rail increased from 20,000 to 60,000 and passed the bus figure. An overview can combine a trend with a comparison.",
  ),
  item(
    "overview",
    "rent",
    "Rent rose by 30% in the centre and 10% in the suburbs. The chart gives no reasons.",
    "Which sentence stays within the evidence?",
    [
      "Rent grew faster in the centre than in the suburbs.",
      "New offices pushed up central rents.",
      "Central homes cost three times as much as suburban homes.",
    ],
    0,
    "Growth rates tell us how quickly rents changed. They reveal neither the starting prices nor the cause of the rise.",
  ),
  item(
    "tone",
    "repair",
    "You need to write to a landlord you have never met about a leaking window.",
    "Which request suits this reader?",
    [
      "You’ve got to sort this out today!",
      "Could you please arrange a repair this week?",
      "Hey, what’s up with the window?",
    ],
    1,
    "A specific, polite request gives the landlord a clear next step while keeping a professional tone.",
  ),
  item(
    "tone",
    "friend",
    "You are writing to a close friend to thank them for helping you move.",
    "Which opening fits the purpose and reader?",
    [
      "To whom it may concern, I have recently relocated.",
      "I am writing to confirm receipt of your assistance.",
      "Thanks so much for carrying those boxes on Saturday!",
    ],
    2,
    "The personal detail and informal thanks make the relationship and purpose clear immediately.",
  ),
  item(
    "accuracy",
    "agreement",
    "Complete the sentence. “The number of students taking evening classes ___ grown.”",
    "Which verb fits?",
    ["have", "has", "are"],
    1,
    "The subject is “the number”, which is singular. The plural word “students” sits inside a longer phrase.",
  ),
  item(
    "accuracy",
    "despite",
    "You want to show a contrast in one sentence.",
    "Which version is grammatically complete?",
    [
      "Despite the rain, the event went ahead.",
      "Although the rain, the event went ahead.",
      "Despite it rained, the event went ahead.",
    ],
    0,
    "Use “despite” with a noun phrase such as “the rain”. With a full clause, use “although it rained”.",
  ),
  item(
    "fluency",
    "commute",
    "You’re asked how you usually travel to work.",
    "Which answer develops a thought naturally?",
    [
      "By train. Trains are trains, you know.",
      "Travel is an important issue in modern society.",
      "I take the train because it gives me half an hour to read.",
    ],
    2,
    "A direct answer plus a reason and a personal detail creates a clear thread. A teacher can then check your pace and pauses aloud.",
  ),
  item(
    "fluency",
    "library",
    "You’re describing a library you often visit. You’ve just said where it is.",
    "Which next sentence continues the same idea?",
    [
      "I go there after class because the quiet desks help me concentrate.",
      "Libraries and schools are different buildings.",
      "There are many types of public transport.",
    ],
    0,
    "The first answer adds a personal reason to the place you just identified. Try saying the two ideas together without memorizing them.",
  ),
  item(
    "precision",
    "camera",
    "You forget the word “tripod” while talking about taking a photo.",
    "How can you keep speaking clearly?",
    [
      "I put my camera on the thing for the thing.",
      "I used a three-legged stand to hold the camera still.",
      "It was a very good, very nice object.",
    ],
    1,
    "The shape and purpose identify the missing word. Paraphrasing helps you keep the conversation moving.",
  ),
  item(
    "precision",
    "noise",
    "You want your listener to picture a very busy café.",
    "Which detail conveys the atmosphere most clearly?",
    [
      "It was a place where people went.",
      "It was very, very busy and good.",
      "The tables were packed and I had to raise my voice to order.",
    ],
    2,
    "A concrete scene gives more information than repeating a general adjective.",
  ),
  item(
    "evidence",
    "museum",
    "The museum opens at 9 am on weekdays. Entry to the permanent collection is free.",
    "“The museum opens later on Sundays.”",
    ["True", "False", "Not given"],
    2,
    "The passage specifies weekdays only. A Sunday time could be earlier, the same or later.",
  ),
  item(
    "evidence",
    "bikes",
    "Every member can borrow a bike for up to two hours. A bike must be returned before another can be borrowed.",
    "“A member may borrow two bikes at the same time.”",
    ["True", "False", "Not given"],
    1,
    "The rule requires a return before another loan. That directly contradicts simultaneous borrowing.",
  ),
  item(
    "headings",
    "market",
    "The market moved indoors after a flood. Stalls now have permanent roofs, and drains guide heavy rain away from the aisles.",
    "Choose the best heading.",
    ["Adapting a market to wet weather", "How stalls set prices", "The year of the flood"],
    0,
    "The flood explains why several changes were made. A useful heading covers the whole paragraph, including the solutions.",
  ),
  item(
    "headings",
    "seeds",
    "Seeds were first sent by post. Later, growers exchanged them at fairs. Today, an online network connects gardeners across the country.",
    "Choose the best heading.",
    ["Setting up a website", "How seed sharing has changed", "The cost of postage"],
    1,
    "The timeline traces changes in how people exchange seeds. A website and the postal service each cover only one stage.",
  ),
  item(
    "paraphrase",
    "ferry",
    "“The final ferry departs at dusk, except in winter when services cease at noon.”",
    "Which phrase means the boats stop running?",
    ["at dusk", "final ferry", "services cease"],
    2,
    "“Cease” means stop. Look for the same idea in different words instead of searching for a repeated word.",
  ),
  item(
    "paraphrase",
    "visits",
    "“Advance reservations are compulsory for parties of ten or more.”",
    "Who must book before arriving?",
    ["All groups of at least ten people", "Only groups larger than ten", "Anyone arriving before ten"],
    0,
    "“Compulsory” means required. “Ten or more” includes ten, which “larger than ten” excludes.",
  ),
  item(
    "corrections",
    "hall",
    "Transcript • “We planned to meet in Hall B. Actually, that’s being painted, so it’ll be Hall D, beside Hall A.”",
    "Where will the group meet?",
    ["Hall B", "Hall D", "Hall A"],
    1,
    "“Actually” signals a correction. Hall B was the original plan and Hall A is a landmark.",
  ),
  item(
    "corrections",
    "boat",
    "Transcript • “The boat leaves at nine. We used to ask people to arrive at eight, but now check-in starts at eight thirty.”",
    "When does check-in start now?",
    ["8 am", "9 am", "8.30 am"],
    2,
    "“Used to” signals the old arrangement. “Now” introduces the new check-in time, which differs from the departure time.",
  ),
  item(
    "details",
    "address",
    "Transcript • “Send the form to 14 Mill Road. That’s M-I-L-L, with two Ls.”",
    "Which address belongs on the form?",
    ["14 Mill Road", "40 Mill Road", "14 Mil Road"],
    0,
    "Separate the house number from the spelling. The speaker explicitly gives two Ls.",
  ),
  item(
    "details",
    "fees",
    "Transcript • “The registration fee is twenty pounds per group. Materials are five pounds per person.”",
    "Which figure belongs under ‘Materials per person’?",
    ["£20", "£5", "£25"],
    1,
    "The label asks for one cost per person. The registration fee applies to the entire group.",
  ),
  item(
    "signposts",
    "lecture",
    "Transcript • “We’ve looked at the cost of wind farms. Let’s turn to their effect on migrating birds. We’ll discuss noise next week.”",
    "What will the lecturer discuss immediately?",
    ["The cost of wind farms", "Noise levels", "Bird migration"],
    2,
    "“Let’s turn to” introduces the next idea. The other two topics are already covered or saved for later.",
  ),
  item(
    "signposts",
    "recycling",
    "Transcript • “There are two main obstacles. Funding is the first. The second, and more serious one, is the lack of trained staff.”",
    "What is the speaker’s main concern?",
    ["A shortage of skilled people", "The available funding", "The number of obstacles"],
    0,
    "“More serious” tells you which point carries greater weight. It comes after the first possible answer.",
  ),
];
const indexed = new Map(questions.map((q) => [q.id, q]));
export const itemById = (id: string) => indexed.get(id);
export const applicable = (item: Item, goals: Pick<Goals, "exam">) => topicFits(item.topic, goals.exam);
export const skillOf = (q: Item) => dimensions[q.topic].area;
export const checkSize = 4;
