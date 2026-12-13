import type { Goals, Skill } from "./model";

type Answer = {
  text: string;
  feedback: string;
  correct?: true;
};

type Exercise = {
  context: string;
  question: string;
  options: [Answer, Answer, Answer];
  next: string;
};

// Original mini-lessons illustrate a single strategy. A selection never alters
// a learner's band, their matches or the price of the suggested course.
const writing: Record<Goals["exam"], Exercise> = {
  Academic: {
    context:
      "Between 2015 and 2025, the share of commuters who cycled rose from 12% to 24%. The share who drove fell from 60% to 50%.",
    question: "Which overview best describes both trends?",
    options: [
      {
        text: "Cycling became the most popular way to commute.",
        feedback:
          "Cycling grew quickly, but its final share of 24% was still below driving’s 50%. Compare the final values too.",
      },
      {
        text: "Cycling doubled its share while driving lost ground.",
        correct: true,
        feedback:
          "12% to 24% is a doubling. “While” links that rise to the fall in driving, so one sentence captures both trends.",
      },
      {
        text: "Higher fuel prices led more people to cycle.",
        feedback:
          "The figures show a change in travel habits. We have no evidence about fuel prices, so describe the change without guessing its cause.",
      },
    ],
    next: "Write a second sentence comparing the final figures. A teacher can help you choose which numbers support the overview.",
  },
  "General Training": {
    context:
      "You’re writing to a hotel manager about a jacket you left behind. You haven’t met the manager.",
    question: "Which opening is clear and polite?",
    options: [
      {
        text: "I’m writing to ask if you could help me locate a jacket I left in room 12.",
        correct: true,
        feedback:
          "The opening states the purpose, gives the room number and makes a courteous request. That’s useful context for the manager.",
      },
      {
        text: "Hey, I forgot some stuff when I left.",
        feedback:
          "“Hey” works with a friend. With a manager you haven’t met, use a polite request and name the missing item.",
      },
      {
        text: "I am writing about a matter of great importance.",
        feedback:
          "The tone is formal, but the purpose is unclear. Name the jacket and ask the manager to check your room.",
      },
    ],
    next: "Add one sentence describing the jacket. A teacher can check whether the rest of the letter keeps the same tone.",
  },
  Undecided: {
    context: "Your essay argues that a longer library day would help people who work.",
    question: "Which example best supports that idea?",
    options: [
      {
        text: "The library opened in 1985.",
        feedback:
          "The year gives background. Connect opening hours to a worker’s daily routine to support your claim.",
      },
      {
        text: "Libraries have a wide range of books.",
        feedback:
          "This tells us what a library offers. Explain how extra hours would help someone use it.",
      },
      {
        text: "A nurse finishing at six could study there if it stayed open until eight.",
        correct: true,
        feedback:
          "This example gives a specific person, a time constraint and a benefit. The reader can see how the two extra hours help.",
      },
    ],
    next: "Add a sentence about another worker. A teacher can help connect the examples to your main point.",
  },
};

const shared: Record<Exclude<Skill, "Writing">, Exercise> = {
  Speaking: {
    context: "An examiner asks, “What do you like about the area where you live?”",
    question: "Which answer develops one idea with a specific detail?",
    options: [
      {
        text: "It’s very nice, really very nice.",
        feedback:
          "Repeating “nice” doesn’t explain what you enjoy. Name one place and say how you use it.",
      },
      {
        text: "I’ve lived here since I was ten.",
        feedback: "You’ve explained how long you’ve been there. Add what you enjoy about the area now.",
      },
      {
        text: "I love the riverside path because I can walk there after work and unwind.",
        correct: true,
        feedback:
          "The answer names a place, gives a reason and adds a detail from everyday life. That builds a natural response.",
      },
    ],
    next: "Say your own answer aloud. A teacher can listen for pauses and help you connect the ideas naturally.",
  },
  Reading: {
    context:
      "The town opened a second library in June. Members can return a book to either branch, regardless of where they borrowed it.",
    question: "“Both libraries have the same opening hours.” Is this true, false or not given?",
    options: [
      {
        text: "True",
        feedback:
          "A shared return policy tells us nothing about the opening hours. Look for evidence that directly supports the statement.",
      },
      {
        text: "False",
        feedback:
          "To mark this false, the text would need to say the hours differ. Missing information alone doesn’t contradict a claim.",
      },
      {
        text: "Not given",
        correct: true,
        feedback:
          "The passage explains where books can be returned and says nothing about opening hours. Neither possibility is ruled out.",
      },
    ],
    next: "Change the statement so it becomes true. A teacher can help you find the words in the passage that prove your answer.",
  },
  Listening: {
    context:
      "Transcript • “The workshop was down for Tuesday at ten. Sorry, we’ve moved it to Thursday. It’s still at ten, in room three.”",
    question: "Which day should you put on the booking form?",
    options: [
      {
        text: "Tuesday",
        feedback:
          "Tuesday was the original booking. “Sorry” signals an update. Listen for the new day that follows.",
      },
      {
        text: "Thursday",
        correct: true,
        feedback: "“We’ve moved it to Thursday” corrects the original day. The time stays at ten.",
      },
      {
        text: "The day is undecided",
        feedback: "“We’ve moved it” confirms a change. The final day is Thursday.",
      },
    ],
    next: "Listen for corrections like “actually” or “sorry” in your next recording. Ask your teacher to practice a booking call with you.",
  },
};

export function practiceFor(skill: Skill, exam: Goals["exam"]): Exercise {
  return skill === "Writing" ? writing[exam] : shared[skill];
}
