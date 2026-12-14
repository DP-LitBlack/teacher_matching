import { test } from "node:test";
import assert from "node:assert/strict";
import { answerFeedback } from "../lib/answer-feedback";
import { coachingProfile, finding, observations, quickQuestion } from "../lib/coaching-profile";
import { coachingCues } from "../lib/coaching-cues";
import { trials } from "../lib/independent-practice";
import { examples } from "../lib/examples";
import { dimensions, topicsFor, type Method } from "../lib/learning";
import { findMatches } from "../lib/match";
import { demoGoals, exams, skills, type Goals, type Skill } from "../lib/model";
import { applicable, questions, skillOf } from "../lib/questions";
import { teachingStyles } from "../lib/teaching-samples";
import { goalSchema } from "../lib/validation";

test("each priority gets a turn after success, or a different example of the same technique after a miss", () => {
  for (const exam of [...exams, "Undecided"] as const) {
    const choices: Skill[][] = [
      [],
      ...skills.map((s) => [s]),
      ...skills.flatMap((s) => skills.filter((t) => s !== t).map((t) => [s, t])),
    ];
    for (const focus of choices) {
      for (const topic of [undefined, ...topicsFor(focus[0] ?? "Writing", exam)]) {
        const goals: Goals = { ...demoGoals, exam, focus, topics: topic ? [topic] : undefined };
        const first = quickQuestion(goals, [], { accuracy: 1, evidence: 1 })!;
        assert.ok(first && applicable(first, goals));
        if (focus.length) assert.equal(skillOf(first), focus[0]);
        for (const correct of [false, true]) {
          const evidence = [{ item: first.id, correct }];
          const next = quickQuestion(goals, evidence, { headings: 1, precision: 1, corrections: 1 })!;
          assert.ok(applicable(next, goals));
          assert.notEqual(next.id, first.id);
          if (correct) {
            assert.notEqual(next.topic, first.topic);
            if (focus.length) assert.equal(skillOf(next), focus[1] ?? focus[0]);
          } else assert.equal(next.topic, first.topic);
          assert.ok(
            goalSchema.safeParse({ ...goals, evidence: [...evidence, { item: next.id, correct: true }] })
              .success,
          );
        }
      }
    }
  }
});

test("all distractors have distinct guidance and the three coaching replies use the same bilingual scene", () => {
  for (const q of questions) {
    const cue = coachingCues[q.topic];
    assert.equal(dimensions[q.topic].area, skillOf(q));
    for (const zh of [true, false]) {
      const answers = q.choices.map((_, i) => answerFeedback(q, i, zh));
      assert.equal(new Set(answers).size, 3);
      const i = zh ? 1 : 0;
      const examples = teachingStyles.map((s) => cue[s][i]);
      assert.equal(new Set(examples).size, 3);
      for (const text of [
        ...answers,
        ...examples,
        cue.scene[i],
        trials[q.anchor].recognised[i],
        trials[q.anchor].lookFor[i],
      ]) {
        assert.ok(text.length > 5);
        assert.equal(/\p{Script=Han}/u.test(text), zh, text);
      }
    }
  }
});

test("a named style needs a preference and never infers personality from mistakes, scores or locale", () => {
  const changed = {
    ...demoGoals,
    evidence: [
      { item: "park", correct: false },
      { item: "office", correct: false },
    ],
  };
  assert.equal(coachingProfile(changed, false), null);
  const names = new Set();
  for (const style of teachingStyles) {
    for (const methods of [[], ["timed"], ["live"], ["marking"]] as Method[][]) {
      const feedbackStyle = { skill: "Writing" as const, style };
      const g = { ...demoGoals, feedbackStyle, methods };
      const current = coachingProfile(g, false)!;
      const translated = coachingProfile({ ...changed, feedbackStyle, methods }, true)!;
      assert.equal(translated.style, current.style);
      assert.equal(translated.mode, current.mode);
      assert.match(translated.name, /\p{Script=Han}/u);
      assert.deepEqual(coachingProfile({ ...changed, feedbackStyle, methods }, false), current);
      names.add(current.name);
    }
  }
  assert.equal(names.size, 12);
  const mixed: Goals = {
    ...demoGoals,
    feedbackStyle: { skill: "Writing", style: "guide" },
    methods: ["live", "homework"],
  };
  assert.equal(coachingProfile(mixed, false)!.mode, "open");
  assert.equal(coachingProfile({ ...mixed, methodPriority: "homework" }, false)!.mode, "review");
  assert.equal(coachingProfile({ ...mixed, methodPriority: "live" }, false)!.mode, "live");
});

test("a successful retry cancels a provisional concern, repeated misses change fit but never sell extra lessons", () => {
  const now = Date.parse("2026-12-13T04:00:00Z");
  const baseline = findMatches(examples, demoGoals, now);
  for (const correct of [true, false]) {
    const evidence = [
      { item: "park", correct: false },
      { item: "office", correct },
    ];
    const goals = { ...demoGoals, evidence };
    const [result] = observations(goals);
    assert.equal(result.misses, correct ? 1 : 2);
    assert.equal(result.weight, correct ? 0 : 1.5);
    assert.equal(finding(result, false).label, correct ? "Worth another try" : "Practise first");
    const actual = findMatches(examples, goals, now);
    const rank = (r: typeof baseline) => r.matches.map((m) => [m.teacher.id, m.score]);
    if (correct) assert.deepEqual(rank(actual), rank(baseline));
    else assert.notDeepEqual(rank(actual), rank(baseline));
    assert.equal(actual.plan.lessons, baseline.plan.lessons);
    assert.deepEqual(actual.plan.route, baseline.plan.route);
  }
  assert.deepEqual(observations({ ...demoGoals, evidence: [{ item: "park", correct: null }] }), []);
  assert.deepEqual(
    observations({
      ...demoGoals,
      evidence: [
        { item: "commute", correct: true },
        { item: "park", correct: false },
      ],
    }).map((c) => c.topic),
    ["argument", "fluency"],
  );
});
