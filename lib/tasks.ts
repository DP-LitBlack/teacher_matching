import { dimensions, type Topic } from "./learning";

// A learner can revisit the same technique several times in a course.
// Change the material on each return and gradually remove the scaffolding.
const revisits: Record<Topic, readonly [string, string, string]> = {
  argument: [
    "Should libraries spend more on digital books? Plan both positions, choose one and write a paragraph that addresses the strongest objection.",
    "Take a paragraph about remote work. Remove the example and ask a reader which sentence now needs evidence. Add a more convincing example.",
    "Read a two-part question about public transport. Assign a paragraph to each part, then check that the conclusion answers both.",
  ],
  overview: [
    "A town’s bus journeys rose from 30,000 to 45,000 while train journeys fell from 50,000 to 40,000. Summarize the change in their relative positions.",
    "Work from a process diagram. Group the stages into phases and describe how the end product differs from the starting material.",
    "Compare two maps of the same neighborhood. Group the changes by land use before adding precise locations.",
  ],
  tone: [
    "Ask a neighbor to reduce late-night noise. Describe the impact, suggest a practical change and close on friendly terms.",
    "Write to a training center about a missed class. Explain why you missed it, request the materials and ask about catching up.",
    "Invite an old friend to visit. Explain what has changed in your city and propose two activities in a natural, informal tone.",
  ],
  accuracy: [
    "Compare three short sentences with a combined version. Check whether each pronoun has a clear reference and each clause has a subject.",
    "Underline every noun phrase in a paragraph. Check articles and plural endings, then rework one sentence that is hard to follow.",
    "Read an old answer aloud. Mark run-on sentences, separate unrelated points and check punctuation at each new boundary.",
  ],
  fluency: [
    "Tell a story about a journey that went wrong. Use four notes to move from the situation to the problem, the response and the outcome.",
    "Explain why some people prefer smaller towns. Give a reason, add an example and respond to a follow-up that challenges your view.",
    "Answer three questions about your daily routine. Extend each answer in a different way, using a reason, a comparison or an example.",
  ],
  pronunciation: [
    "Say the same sentence with the stress on a different word each time. Ask a partner what meaning they heard before explaining your intention.",
    "Mark thought groups in a sentence about your hometown. Record it twice and ask a listener where the ideas were easiest to follow.",
    "Read five phrases containing plural and past-tense endings. Ask a listener to write the words, then practice only the endings they missed.",
  ],
  precision: [
    "Explain how a household device works without naming it. Ask a partner to identify it and note which description helped most.",
    "Describe a crowded street, then a quiet park. Replace general phrases such as ‘very nice’ with concrete sights, sounds and movement.",
    "Describe a difficult decision. Paraphrase two words you hesitate over and finish the thought without stopping to translate.",
  ],
  evidence: [
    "Compare ‘some participants’ with ‘all participants’ in a short passage. Decide whether the stronger claim is contradicted or simply unsupported.",
    "Find a passage reporting two events in sequence. Check whether the writer actually links them as cause and effect.",
    "Write one true, one false and one unsupported claim about a paragraph. Ask a partner to classify them and explain any disagreement.",
  ],
  headings: [
    "Read the first and last sentence of each paragraph. Predict its function, then check whether the middle changes your interpretation.",
    "Find two headings that share a keyword. Test which one describes the author’s purpose throughout the paragraph.",
    "After matching a set of headings, cover the answers and summarize the passage using only your own headings as prompts.",
  ],
  paraphrase: [
    "Find three phrases about rising prices and rewrite each using a different part of speech. Check that the scale and direction stay the same.",
    "Scan a passage for names, dates and places. Time the search and check the surrounding sentence before accepting a match.",
    "Choose two questions that seem to point to the same paragraph. Locate the exact evidence that separates the answers.",
  ],
  corrections: [
    "Listen to a conversation about changing a train reservation. Separate suggested departures from the time the passenger actually accepts.",
    "Follow a discussion of two project topics. Note who objects to each proposal and what the speakers finally agree to do.",
    "Predict how a speaker might correct an address. Listen for the correction, write only the final version and verify the house number.",
  ],
  details: [
    "Listen to a registration call. Write the surname, postcode and phone number, then check each uncertain character against the transcript.",
    "Predict the unit for each gap in a timetable. Listen once, record the quantities and check whether each unit is already printed.",
    "Complete a short accommodation form from a recording. Separate errors in what you heard from errors in what you wrote.",
  ],
  signposts: [
    "Listen to a talk about an experiment. Mark the shift from the research question to the method and then to the results.",
    "Follow a short campus tour. Sketch the route using only the landmarks, then compare your turns with the spoken directions.",
    "Take notes on a lecture using one line per main idea. Put examples underneath and mark the phrase that introduced each one.",
  ],
};
export function exerciseFor(topic: Topic, visit: number) {
  const index = visit % 4;
  return index === 0 ? dimensions[topic].task : revisits[topic][index - 1];
}
export function nextTopic(priority: Topic[], available: Topic[], index: number) {
  const other = available.filter((t) => !priority.includes(t));
  if (!priority.length || !other.length)
    return (priority.length ? priority : available)[index % (priority.length || available.length)];
  // For a reported obstacle, devote two in every three sessions to priority
  // techniques while leaving room to transfer them to other exam tasks.
  const rest = Math.floor(index / 3);
  return index % 3 === 2 ? other[rest % other.length] : priority[(index - rest) % priority.length];
}
