import { test } from "node:test";
import assert from "node:assert/strict";
import { examples } from "../lib/examples";
import { demoGoals, skills, type Goals, type Teacher } from "../lib/model";
import {
  comparisonAuthors,
  teachingPair,
  teachingTasks,
  sampleFor,
  type StylePreference,
} from "../lib/teaching-samples";
import { goalSchema, profileSchema } from "../lib/validation";
import {
  comparisonRounds,
  previewStyle,
  contrast,
  findMatches,
  rankFor,
  reweight,
  styleBonus,
} from "../lib/match";
import { emphases } from "../lib/learning";
import { firstIncomplete } from "../lib/teacher-draft";

const now = Date.parse("2026-12-13T00:15:00Z");
const guide: StylePreference = { skill: "Writing", style: "guide" };
const choose: Goals = { ...demoGoals, feedbackStyle: guide };
const teacher = (id: string) => examples.find((t) => t.id === id)!;
function profile(t: Teacher) {
  const { id, portrait, sample, photo, history, ...fields } = t;
  return fields;
}
test("each fictional subject has an original bilingual reply and at least two approaches", () => {
  let count = 0;
  for (const t of examples) {
    const p = profileSchema.parse(profile(t));
    assert.equal(p.demonstrations?.length, t.skills.length);
    for (const s of t.skills) {
      const item = sampleFor(t, s);
      assert.ok(item && item.reply && item.replyZh);
      count++;
    }
  }
  assert.equal(count, 22);
  for (const s of skills) {
    const pair = teachingPair(examples, s)!;
    assert.ok(pair);
    assert.notEqual(pair[0].example.style, pair[1].example.style);
    assert.deepEqual(teachingPair(examples, s, 0, true), [pair[1], pair[0]]);
    const task = teachingTasks[s];
    assert.equal(task.attempt.split(task.highlight).length, 2);
    assert.ok(task.practice.options[task.practice.correct]);
  }
});

test("applications accept legacy profiles and reject duplicate, off-topic or identifiable replies", () => {
  const p = profile(teacher("ellie"));
  const reply = p.demonstrations![0];
  assert.ok(profileSchema.safeParse({ ...p, demonstrations: undefined }).success);
  assert.equal(firstIncomplete({ ...p, demonstrations: [{ ...reply, reply: "" }] }), 1);
  assert.equal(firstIncomplete(p), 2);
  for (const demonstrations of [
    [reply, reply],
    [{ ...reply, skill: "Reading" }],
    [{ ...reply, style: "unrecognized" }],
    [{ ...reply, reply: "Try again." }],
    [{ ...reply, reply: "  ".repeat(30) }],
    [{ ...reply, reply: "Find the example on demo.example.com" }],
    [{ ...reply, replyZh: "可以联系我，我的联系方式是 １２３４５６７８" }],
    [{ ...reply, replyZh: "太短" }],
    [{ ...reply, reply: "a".repeat(221) }],
    [{ ...reply, instructor: "Someone" }],
  ])
    assert.equal(profileSchema.safeParse({ ...p, demonstrations }).success, false);
  assert.deepEqual(goalSchema.parse(choose).feedbackStyle, guide);
  for (const feedbackStyle of [
    { ...guide, teacherId: "daniel" },
    { ...guide, score: 99 },
    { skill: "Vocabulary", style: "guide" },
    { skill: "Writing", style: "coach" },
  ])
    assert.equal(goalSchema.safeParse({ ...demoGoals, feedbackStyle }).success, false);
});

test("one author, identical replies, one approach and separate booking tiers cannot form a comparison", () => {
  const a = teacher("ellie"),
    b = teacher("daniel");
  const duplicate = { ...a.demonstrations![0], style: "guide" as const };
  for (const pair of [
    [a],
    [a, { ...b, id: a.id }],
    [a, { ...b, demonstrations: [duplicate] }],
    [a, teacher("oliver")],
    [a, { ...b, demonstrations: undefined }],
    [a, { ...b, demonstrations: [{ ...duplicate, reply: "No" }] }],
  ])
    assert.equal(teachingPair(pair, "Writing"), undefined);
  const split = findMatches([a, teacher("sophia")], demoGoals, now);
  assert.deepEqual(
    split.matches.map((m) => m.canCourse),
    [true, false],
  );
  assert.deepEqual(comparisonRounds(split), []);
  assert.deepEqual(comparisonRounds(findMatches(examples, { ...demoGoals, budget: 8 }, now)), []);
});

test("every starting author has a valid partner despite duplicate replies or translations", () => {
  const a = teacher("ellie");
  const b = teacher("daniel");
  const x = sampleFor(a, "Writing")!;
  const y = sampleFor(b, "Writing")!;
  const duplicate = (id: string, reply: string, replyZh?: string): Teacher => ({
    ...a,
    id,
    demonstrations: [{ ...x, reply, replyZh }],
  });
  const sameText = duplicate("copy", y.reply.toUpperCase().replaceAll(" ", "  "), x.replyZh);
  const sameTranslation = duplicate("translation", x.reply, y.replyZh);
  const noTranslation = duplicate("english", x.reply);
  const authors = comparisonAuthors([sameText, sameTranslation, a, b, a, noTranslation], "Writing");
  assert.deepEqual(authors, [a, b, noTranslation]);
  for (let i = 0; i < authors.length; i++) {
    const pair = teachingPair(authors, "Writing", i)!;
    assert.equal(pair[0].teacher.id, authors[i].id);
    assert.notEqual(pair[0].example.style, pair[1].example.style);
  }
  assert.deepEqual(comparisonAuthors([sameText, sameTranslation, b], "Writing"), []);
  const copyBoth = duplicate("both", y.reply, y.replyZh);
  assert.deepEqual(comparisonAuthors([copyBoth, b], "Writing"), []);
  const second = { ...b, id: "second", demonstrations: [{ ...y, reply: x.reply, replyZh: x.replyZh }] };
  assert.deepEqual(comparisonAuthors([copyBoth, b, second], "Writing"), [copyBoth, second]);
});

test("a preference can change the teacher while the quote per teacher, pace, lesson count and constraints stay fixed", () => {
  const before = findMatches(examples, demoGoals, now);
  const after = findMatches(examples, choose, now);
  const [first, second] = after.matches;
  assert.equal(before.matches[0].teacher.id, "ellie");
  assert.deepEqual(
    [first.teacher.id, first.score, first.courseTotal, first.stylePoints],
    ["daniel", 87, 300, 6],
  );
  assert.deepEqual(
    [second.teacher.id, second.score, second.courseTotal, second.stylePoints],
    ["ellie", 83, 384, 0],
  );
  assert.match(contrast(first, second), /teaching style/);
  assert.match(contrast(first, second, true), /偏好/);
  assert.deepEqual(after.plan, before.plan);
  const switched = { skill: "Writing", style: "model" } as const;
  const compared = previewStyle(after, switched).matches;
  const fresh = findMatches(examples, { ...choose, feedbackStyle: switched }, now);
  assert.deepEqual(
    compared.map((m) => [m.teacher.id, m.precise]),
    fresh.matches.map((m) => [m.teacher.id, m.precise]),
  );
  for (const m of after.matches) {
    const original = before.matches.find((v) => v.teacher.id === m.teacher.id)!;
    assert.deepEqual(m.slots, original.slots);
    assert.equal(m.courseTotal, original.courseTotal);
    assert.deepEqual(m.factors, original.factors);
    assert.equal(m.score, original.score + m.stylePoints);
  }
  assert.equal(after.matches.find((m) => m.teacher.id === "anika")?.stylePoints, styleBonus);
  for (const emphasis of emphases) {
    const reranked = rankFor(after.matches, emphasis);
    const full = findMatches(examples, { ...choose, emphasis }, now);
    assert.deepEqual(
      reranked.map((m) => [m.teacher.id, m.score, m.stylePoints]),
      full.matches.map((m) => [m.teacher.id, m.score, m.stylePoints]),
    );
  }
  assert.deepEqual(findMatches(examples, { ...choose, feedbackStyle: undefined }, now), before);
});

test("an unrelated lesson, missing sample or hard limit gets no boost or waiver", () => {
  for (const patch of [
    { lessonFocus: "Reading" as const },
    { feedbackStyle: { skill: "Reading" as const, style: "drill" as const } },
    { budget: 10 },
    { courseBudget: 100 },
    { spoken: "Mandarin" },
  ]) {
    const report = findMatches(examples, { ...choose, ...patch }, now);
    assert.ok(report.matches.every((m) => !m.styleMatch && !m.stylePoints));
    assert.ok(report.matches.every((m) => m.teacher.id !== "daniel" || !m.stylePoints));
  }
  const legacy = { ...teacher("daniel"), demonstrations: undefined };
  assert.deepEqual(findMatches([legacy], choose, now), findMatches([legacy], demoGoals, now));
  const focus = findMatches(examples, { ...choose, lessonFocus: "Writing" }, now);
  assert.ok(focus.matches.some((m) => m.styleMatch));
});

test("history and teaching style reconcile independently even at the score ceiling", () => {
  const factors = [{ id: "skills" as const, label: "Skills", value: 0.95, detail: "" }];
  const result = reweight(
    factors,
    "balanced",
    { exam: "Academic", skill: "Writing", points: 3, group: "25–49" },
    false,
    guide,
  );
  assert.equal(result.score, 100);
  assert.equal(result.adjustment, 3);
  assert.equal(result.stylePoints, 2);
  assert.equal(result.beforeStyle, 95 + 3);
  assert.equal(result.factors[0].earned + result.stylePoints + result.adjustment, 100);
});
