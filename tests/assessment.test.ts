import assert from "node:assert/strict";
import { test } from "node:test";
import { answerFeedback } from "../lib/answer-feedback";
import { readings, referenceFor } from "../lib/assessment-guide";
import { finding, observations, quickQuestion } from "../lib/coaching-profile";
import { recommend } from "../lib/course";
import { followUps, retryId } from "../lib/follow-ups";
import { trials } from "../lib/independent-practice";
import type { Signal } from "../lib/learning";
import { demoGoals, exams, type Goals } from "../lib/model";
import {
  checkSize,
  applicable,
  itemById,
  questions,
  skillOf,
  starters,
  validItemSequence,
} from "../lib/questions";
import { nextItem } from "../lib/needs";
import { goalSchema } from "../lib/validation";

const zhText = (s: string) => /\p{Script=Han}/u.test(s);
const miss = (item: string) => ({ item, correct: false });
const examsToCheck = [...exams, "Undecided"] as const;

test("every opening has a distinct second example for exactly the same decision, including on a retake", () => {
  assert.equal(starters.length, 24);
  assert.equal(questions.length, 48);
  assert.equal(new Set(questions.map((q) => q.context)).size, 48);
  assert.equal(new Set(questions.map((q) => q.id)).size, 48);
  assert.deepEqual(Object.keys(trials).sort(), starters.map((q) => q.id).sort());
  assert.deepEqual(Object.keys(followUps).sort(), Object.keys(trials).sort());
  for (const start of starters) {
    const { anchor, topic } = start;
    const exam = topic === "tone" ? "General Training" : "Academic";
    const g: Goals = { ...demoGoals, exam, focus: [skillOf(start)], topics: [topic] };
    const result = quickQuestion(g, [miss(start.id)], { accuracy: 1, details: 1 })!;
    assert.equal(result.id, retryId(anchor));
    assert.equal(result.anchor, anchor);
    assert.equal(result.topic, topic);
    assert.equal(nextItem({ ...g, evidence: [miss(start.id)] })?.q, result);
    const alternate = starters.find((x) => x.topic === topic && x.id !== start.id)!;
    assert.ok(alternate);
    const previous = [miss(start.id), miss(result.id)];
    const retake = { ...g, evidence: previous };
    assert.equal(quickQuestion(retake, [], {})?.id, alternate.id);
    assert.equal(quickQuestion(retake, [miss(alternate.id)], {})?.id, retryId(alternate.anchor));
    assert.equal(
      quickQuestion(retake, [{ item: alternate.id, correct: true }], {})?.topic !== topic,
      true,
    );
    for (const correct of [true, false]) {
      const evidence = [miss(start.id), { item: result.id, correct }];
      const goals = goalSchema.parse({ ...g, evidence });
      const report = observations(goals)[0];
      assert.equal(report.item.id, start.id);
      assert.equal(report.parallel, true);
      assert.equal(report.recovered, correct);
      assert.equal(finding(report, false).label, correct ? "Worth another try" : "Practise first");
      assert.equal(report.weight, correct ? 1 : 2.5);
      assert.equal(recommend(goals).lessons, recommend(g).lessons);
      assert.deepEqual(recommend(goals).route, recommend(g).route);
      assert.notEqual(nextItem(goals)?.q.topic, topic);
    }
  }
});

test("answer position is balanced for original prompts, retakes and follow-ups without a repeat-or-switch shortcut", () => {
  const sequences = Array.from({ length: 3 }, () => [0, 0, 0]);
  const topic = new Set<string>();
  const counts = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (const q of starters) {
    const n = topic.has(q.topic) ? 1 : 0;
    topic.add(q.topic);
    const retry = itemById(retryId(q.anchor))!;
    counts[n][q.answer]++;
    counts[2 + n][retry.answer]++;
    sequences[q.answer][retry.answer]++;
  }
  assert.deepEqual(
    counts,
    Array.from({ length: 4 }, () => [4, 4, 4]),
  );
  assert.equal(
    sequences.reduce((sum, row, i) => sum + row[i], 0),
    8,
  );
  assert.ok(sequences.flat().every((n) => n >= 2 && n <= 3));
  for (const q of questions) {
    assert.equal(new Set(q.choices).size, 3);
    for (const zh of [false, true]) {
      const replies = q.choices.map((_, i) => answerFeedback(q, i, zh));
      assert.equal(new Set(replies).size, 3);
      assert.ok(replies.every((r) => zhText(r) === zh));
      assert.ok(replies.every((r) => r.endsWith(replies[q.answer])));
    }
  }
});

test("IELTS references, independent practice and first-lesson evidence cover the whole bank in both languages", () => {
  assert.equal(readings.length, 6);
  assert.equal(new Set(readings.map((s) => s.url)).size, 6);
  for (const { note, title, url } of readings) {
    assert.equal(new URL(url).protocol, "https:");
    for (const pair of [title, note]) assert.deepEqual(pair.map(zhText), [false, true]);
  }
  assert.equal(new Set(Object.values(trials).map((t) => t.lesson)).size, 24);
  assert.equal(new Set(Object.values(trials).map((t) => t.source)).size, 24);
  for (const q of questions) {
    const task = trials[q.anchor];
    assert.equal(task.checks.length, 2);
    assert.ok(
      [q.context, task.source, task.example, task.lesson].every((s) => s.length >= 12 && !zhText(s)),
    );
    assert.equal(new Set([q.context, task.source, task.example, task.lesson]).size, 4);
    for (const pair of [task.instruction, ...task.checks, task.lookFor, task.recognised])
      assert.deepEqual(pair.map(zhText), [false, true]);
    for (const exam of examsToCheck) {
      if (!applicable(q, { exam })) continue;
      const en = referenceFor(q, exam, false),
        zh = referenceFor(q, exam, true);
      const url = new URL(en.url);
      assert.equal(url.hostname, "ielts.org");
      assert.equal(url.protocol, "https:");
      assert.equal(en.url, zh.url);
      for (const key of ["target", "reference", "limit", "category", "applies"] as const) {
        assert.ok(!zhText(en[key]) && zhText(zh[key]));
      }
      if (exam === "General Training" && ["Reading", "Writing"].includes(en.area))
        assert.match(en.url, /general-training/);
      if (en.area === "Listening") assert.match(en.limit, /transcript/);
      if (en.area === "Speaking") assert.match(en.limit, /hear you speak/);
      if (en.area === "Reading" && exam === "Undecided") assert.match(en.alternate!, /general-training/);
      if (q.topic === "argument") assert.match(en.reference, /Task 2 · Task response/);
      assert.equal(en.category.includes("criterion"), ["Writing", "Speaking"].includes(en.area));
    }
  }
});

test("four-question branches stay valid after a skip, success, miss or retry without triple-counting a topic", () => {
  const outcomes = [true, false, null] as const;
  for (const exam of examsToCheck) {
    for (let run = 0; run < 3 ** checkSize; run++) {
      let n = run;
      const evidence: Signal[] = [];
      const g: Goals = { ...demoGoals, exam, evidence };
      for (let i = 0; i < checkSize; i++) {
        const { q, follow } = nextItem(g)!;
        assert.ok(applicable(q, g));
        if (follow) {
          assert.equal(q.anchor, evidence[i - 1].item);
          assert.equal(evidence[i - 1].correct, false);
        } else assert.equal(q.anchor, q.id);
        evidence.push({ item: q.id, correct: outcomes[n % 3] });
        n = Math.floor(n / 3);
      }
      assert.equal(nextItem(g), null);
      assert.ok(goalSchema.safeParse(g).success);
      assert.equal(new Set(evidence.map((s) => s.item)).size, checkSize);
      const used = new Set(evidence.map((r) => itemById(r.item)!.anchor));
      const retry: Signal[] = [];
      for (let i = 0; i < checkSize; i++) {
        const it = nextItem({ ...g, evidence: retry }, {}, undefined, evidence)!.q;
        assert.ok(!used.has(it.anchor));
        retry.push(miss(it.id));
      }
    }
  }
});

test("reject out-of-order follow-ups and preserve older two-example records without claiming a new paired success", () => {
  const retry = miss("park-retry"),
    base = miss("park");
  for (const evidence of [
    [retry],
    [miss("office"), retry],
    [base, miss("office"), retry],
    [{ item: "park", correct: true }, retry],
    [base, retry, miss("office")],
    [base, retry, miss("office-retry")],
    [base, base],
    [base, miss("fees"), retry],
  ]) {
    assert.equal(validItemSequence(evidence), false);
    assert.equal(goalSchema.safeParse({ ...demoGoals, evidence }).success, false);
  }
  const legacy = goalSchema.parse({ ...demoGoals, evidence: [base, { item: "office", correct: true }] });
  const original = observations(legacy)[0];
  assert.equal(original.parallel, false);
  assert.equal(original.weight, 0);
  assert.doesNotMatch(finding(original, false).summary, /got the follow-up/);
  assert.ok(validItemSequence([base, { item: "park-retry" }]));
  assert.ok(!validItemSequence([{ item: "park" }, { item: "park-retry" }]));
});
