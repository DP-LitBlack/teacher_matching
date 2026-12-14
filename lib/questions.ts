import { dimensions, topicFits, type Topic } from "./learning";
import type { Goals } from "./model";

import { followUps, retryId, type Anchor } from "./follow-ups";

// Each topic has two starting prompts. Every prompt has a separate example
// that elicits the same decision. Keep the original IDs stable for saved plans.
export type Item = {
  id: string;
  anchor: Anchor;
  topic: Topic;
  context: string;
  prompt: string;
  choices: [string, string, string];
  answer: 0 | 1 | 2;
  explanation: string;
};
function item(
  topic: Topic,
  id: Anchor,
  context: string,
  prompt: string,
  choices: Item["choices"],
  answer: Item["answer"],
  explanation: string,
): Item {
  return { id, anchor: id, topic, context, prompt, choices, answer, explanation };
}
export const starters: Item[] = [
  item(
    "argument",
    "park",
    "An essay claims that planting trees would make it safer to walk to work during heatwaves.",
    "Which sentence best supports that claim?",
    [
      "Popular walking routes tend to have more trees than quieter streets.",
      "Shade cuts direct sun exposure, reducing the risk of overheating on foot.",
      "Tree-lined streets encourage commuters to walk instead of taking a bus.",
    ],
    1,
    "Shade explains how trees reduce a specific risk. Link the proposed change to the exact outcome in the question.",
  ),
  item(
    "argument",
    "office",
    "“Does working from home benefit employers as much as employees?” You think employees gain more.",
    "Which thesis makes that comparison clear?",
    [
      "Lower office costs help firms, but daily savings in travel time matter more to staff.",
      "Home working cuts office costs for employers and saves employees travel time.",
      "Employees save more travel time when firms let them work from home every day.",
    ],
    0,
    "“As much as” asks you to weigh the benefits. A direct comparison makes your position clear.",
  ),
  item(
    "overview",
    "rail",
    "Annual rail journeys (thousands) rose from 20 to 38 to 60. Bus journeys were 50, 52 and 51.",
    "Which overview best captures the main change?",
    [
      "Rail travel grew threefold, while bus travel fell slightly across the period.",
      "Both modes grew overall, with rail consistently attracting more journeys.",
      "Rail journeys tripled and overtook bus journeys, which changed very little.",
    ],
    2,
    "Rail goes from below to above bus use. Include that change in rank alongside the broader trends.",
  ),
  item(
    "overview",
    "rent",
    "Between 2015 and 2020, average rent rose 30% in the centre and 10% in the suburbs. No prices are shown.",
    "Which comparison is justified?",
    [
      "The average central rent ended up three times the average suburban rent.",
      "The percentage rise in central rents was three times the suburban rise.",
      "The cash increase in central rent was three times the suburban increase.",
    ],
    1,
    "30% is three times 10%. The starting prices are unknown, so the chart only supports a comparison of rates.",
  ),
  item(
    "tone",
    "repair",
    "You have never met your landlord. Rain is coming through a window. Ask for an inspection this week without assigning blame.",
    "Which request fits both the reader and the task?",
    [
      "Would it be possible to have the leaking window inspected by Friday?",
      "I trust you will explain this week why the window was left in this condition.",
      "I would appreciate your advice this week on how to keep the rain out.",
    ],
    0,
    "A polite request with a specific action and deadline gives the landlord a clear next step.",
  ),
  item(
    "tone",
    "friend",
    "A close friend helped you move on Saturday. Open a thank-you letter by mentioning one thing they did.",
    "Which opening sounds personal and meets the brief?",
    [
      "I’m so glad we’re finally in the new flat. You’ll have to come over soon!",
      "Please accept my sincere gratitude for your assistance in transporting my books.",
      "Thanks for carrying all those books upstairs on Saturday. You saved my back!",
    ],
    2,
    "The specific favour and an informal thank-you establish the relationship and purpose straight away.",
  ),
  item(
    "accuracy",
    "agreement",
    "Since 2020, the proportion of commuters who ___ by bike ___ doubled.",
    "Which pair completes the sentence?",
    ["travel / have", "travel / has", "travels / has"],
    1,
    "“Who” refers to commuters, so use “travel”. The main subject is the singular “proportion”, which takes “has”.",
  ),
  item(
    "accuracy",
    "despite",
    "A report compares two changes. “Fares rose sharply. Passenger numbers still increased.”",
    "Which revision expresses the contrast correctly?",
    [
      "Despite the sharp rise in fares, passenger numbers increased.",
      "Although the sharp rise in fares, passenger numbers increased.",
      "Despite fares rose sharply, passenger numbers still increased.",
    ],
    0,
    "Use “despite” with a noun phrase such as “the sharp rise”. Use “although” with a clause such as “fares rose sharply”.",
  ),
  item(
    "fluency",
    "commute",
    "“How do you usually travel to work, and why?”",
    "Which reply answers both parts with a personal reason?",
    [
      "I usually take the train. I change at Central and get off two stops later.",
      "Trains are quite popular here because parking near the office is expensive.",
      "I tend to take the train so I can catch up on my reading before work.",
    ],
    2,
    "The reply connects a routine to a personal benefit. In a live lesson, try saying it in one natural stretch.",
  ),
  item(
    "fluency",
    "library",
    "“Is the library a good place for you to study?” You start with “It depends on the time of day.”",
    "Which continuation best develops that opening?",
    [
      "There’s a study room upstairs and a much bigger reading area downstairs.",
      "It’s quiet before lunch, but after school I can barely hear myself think.",
      "I often study there after lunch because the desks are close to a window.",
    ],
    1,
    "The contrast between two times explains “it depends”. Say both parts aloud to practise linking your ideas.",
  ),
  item(
    "precision",
    "camera",
    "You forget the word “tripod” while describing a night photograph.",
    "Which paraphrase identifies the object most precisely?",
    [
      "I rested my camera on a flat surface so the picture would stay sharp.",
      "I fixed the camera to a three-legged stand to keep it still.",
      "I attached a device to my camera to reduce movement in the dark.",
    ],
    1,
    "A distinctive feature and a purpose narrow down the object. That lets you keep speaking when a word escapes you.",
  ),
  item(
    "precision",
    "noise",
    "You describe a café as “busy”. You want the listener to picture how noisy it was without saying “noisy”.",
    "Which detail communicates that most precisely?",
    [
      "A line of customers stretched past the tables and out onto the street.",
      "The staff were rushing between tables with trays full of coffee cups.",
      "I had to lean across the counter and shout my order twice.",
    ],
    2,
    "Having to shout gives the listener evidence of the sound level. Choose a detail tied to the exact quality you mean.",
  ),
  item(
    "evidence",
    "museum",
    "The museum opens at 9 am on weekdays. On Sundays, guided tours begin an hour later than on weekdays.",
    "“The museum opens later on Sundays than on weekdays.”",
    ["True", "False", "Not given"],
    2,
    "The one-hour change applies to tours. Sunday opening hours are missing, so the claim cannot be confirmed or contradicted.",
  ),
  item(
    "evidence",
    "bikes",
    "A member may reserve two bikes in advance. Before collecting a second bike, the member must return the first.",
    "“A member may have two bikes on loan at the same time.”",
    ["True", "False", "Not given"],
    1,
    "The return rule directly rules out overlapping loans. Two reservations are allowed, but only one bike can be held at a time.",
  ),
  item(
    "headings",
    "market",
    "A flood shut the outdoor market for a month. When stalls reopened, goods sat on raised platforms. Removable roof panels now channel rain into drains beneath the aisles.",
    "Choose the heading that covers the whole paragraph.",
    [
      "How a market adapted to flooding",
      "The month a flood disrupted local trade",
      "A new drainage system for market roofs",
    ],
    0,
    "The flood explains both changes. A broad heading covers the raised goods as well as the new way of handling rain.",
  ),
  item(
    "headings",
    "seeds",
    "Growers once posted seeds to neighbours. Regional fairs later allowed exchanges in person. An online network now connects gardeners nationwide, although most still send their seeds by post.",
    "Choose the best heading.",
    [
      "Why online exchanges replaced the postal service",
      "How regional seed fairs grew into national events",
      "The changing ways growers find exchange partners",
    ],
    2,
    "The way people connect changes over time. Posting seeds remains common, even when partners meet online.",
  ),
  item(
    "paraphrase",
    "ferry",
    "“Except between November and February, the final ferry departs at dusk. During those four months no sailings take place after midday.”",
    "Which timetable entry matches the notice?",
    [
      "March through October · Last departure at dusk",
      "November to February only · Last departure at dusk",
      "March through October · No departures after midday",
    ],
    0,
    "Remove the four exception months. The rule about dusk applies to the remaining months, March through October.",
  ),
  item(
    "paraphrase",
    "visits",
    "“Groups of ten or more must book in advance. Smaller parties need only do so on public holidays.”",
    "Who needs a reservation on an ordinary Tuesday?",
    [
      "All groups of at least ten people",
      "Only groups larger than ten people",
      "All groups regardless of their size",
    ],
    0,
    "“At least ten” includes exactly ten. On a regular weekday the holiday rule drops out.",
  ),
  item(
    "corrections",
    "hall",
    "Transcript · “The group was to meet in Hall B. Hall D was suggested instead during repairs. We’ve now confirmed that change, but registration will stay in Hall A.”",
    "Where will the group meet?",
    ["Hall B", "Hall D", "Hall A"],
    1,
    "“Confirmed that change” accepts Hall D. Keep the meeting point separate from the registration desk.",
  ),
  item(
    "corrections",
    "boat",
    "Transcript · “The boat still leaves at nine. Your email says check-in opens at eight. We’ve moved that back half an hour so the crew can get ready.”",
    "When does check-in now open?",
    ["8 am", "9 am", "8.30 am"],
    2,
    "The change applies to check-in. Moving it half an hour later than eight gives 8.30 am.",
  ),
  item(
    "details",
    "address",
    "Transcript · “I work at number forty on Mill Lane. Send the papers to my flat, number fourteen. Same street name, but it’s Road, not Lane. Mill has two Ls.”",
    "Which address should go on the envelope?",
    ["14 Mill Road", "40 Mill Road", "14 Mill Lane"],
    0,
    "Match “my flat” to fourteen and apply the change from Lane to Road. Both parts have to describe the same address.",
  ),
  item(
    "details",
    "fees",
    "Transcript · “It’s twenty pounds per group to register. The materials pack costs fifteen pounds, and one pack covers exactly three participants.”",
    "What should a group of three record under “Materials per person”?",
    ["£15", "£5", "£20"],
    1,
    "The materials cost £15 for three people. Divide by three to match the unit required by the form.",
  ),
  item(
    "signposts",
    "lecture",
    "Transcript · “That covers the cost of wind farms. I had planned to tackle noise next, but I’ll leave that for Friday. Before we break, let’s look at the routes taken by migrating birds.”",
    "What will the lecturer cover immediately?",
    ["The cost of wind farms", "Noise from wind farms", "Bird migration routes"],
    2,
    "“Before we break” signals the next topic. The lecturer postpones the planned discussion of noise.",
  ),
  item(
    "signposts",
    "recycling",
    "Transcript · “Funding attracts most of the headlines. A shortage of trained staff is less visible, yet it threatens the scheme far more. Equipment delays should ease by March.”",
    "What does the speaker consider the greatest risk?",
    ["Too few skilled workers", "Uncertain funding", "Late equipment deliveries"],
    0,
    "“Threatens the scheme far more” ranks the risks. The staffing problem is the speaker’s main concern.",
  ),
];
export const questions: Item[] = [
  ...starters,
  ...starters.map(({ anchor, topic }) => {
    const { context, prompt, choices, answer, reason } = followUps[anchor];
    return {
      id: retryId(anchor),
      anchor,
      topic,
      context,
      prompt: prompt[0],
      choices,
      answer,
      explanation: reason[0],
    };
  }),
];
const indexed = new Map(questions.map((q) => [q.id, q]));
export const itemById = (id: string) => indexed.get(id);
export const applicable = (item: Item, goals: Pick<Goals, "exam">) => topicFits(item.topic, goals.exam);
export const skillOf = (q: Item) => dimensions[q.topic].area;
export const checkSize = 4;

// A new round can supply at most one opening and one coached response per
// topic. Two original openings are valid together on pre-pairing plans.
export function validItemSequence(items: { item: string; correct?: boolean | null }[]) {
  const seen = new Map<Topic, Item | null>();
  for (const [i, { item }] of items.entries()) {
    const q = itemById(item);
    if (!q) return false;
    const previous = seen.get(q.topic);
    if (previous === null) return false;
    if (q.id !== q.anchor) {
      if (
        i === 0 ||
        items[i - 1].item !== q.anchor ||
        items[i - 1].correct !== false ||
        previous?.id !== q.anchor
      )
        return false;
    } else if (previous && previous.id !== previous.anchor) return false;
    if (previous && previous.id === q.id) return false;
    seen.set(q.topic, previous ? null : q);
  }
  return true;
}
