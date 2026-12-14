import { test } from "node:test";
import assert from "node:assert/strict";
import { examples } from "../lib/examples";
import { demoGoals, type Goals } from "../lib/model";
import { teacherOffer, compareOffers, lowestPrice, directoryMatches } from "../lib/offers";
import { comparisonSearch, findMatches, recommend, packageLabel } from "../lib/match";
import { recoveries } from "../lib/advice";
import { decisionOptions } from "../lib/decision";
import { goalSchema } from "../lib/validation";
import { practiceProgress } from "../lib/progress";
import { availableSlots } from "../lib/schedule";

const now = Date.parse("2026-12-13T00:15:00Z");
const { zone } = demoGoals;
const teacher = (id: string) => examples.find((t) => t.id === id)!;
const offer = (id: string, patch: Partial<Goals> = {}) =>
  teacherOffer(teacher(id), { ...demoGoals, ...patch }, now, {}, zone);

test("a profile never silently drops the lesson cap, course limit, test, openings, or teacher identity", () => {
  const ellie = teacher("ellie");
  const limited = offer("ellie", { budget: 25 });
  assert.match(limited.reason, /\$32.*\$25/);
  assert.ok(!limited.match && !limited.suggestion && limited.independent);
  assert.ok(!offer("ellie", { courseBudget: 20 }).match);
  assert.ok(!offer("sophia", { exam: "General Training" }).suggestion);
  const unavailable = teacherOffer(ellie, demoGoals, now, { ellie: availableSlots(ellie, now) }, zone);
  assert.match(unavailable.reason, /No openings in the next 15 days/);
  assert.ok(!unavailable.independent && !unavailable.suggestion);
  const mine = teacherOffer(ellie, demoGoals, now, {}, zone, ellie.id);
  assert.ok(mine.mine && !mine.suggestion && !mine.independent);
  assert.ok(!offer("ellie", { focus: ["Listening"], courseBudget: 100 }).match);
});
test("a final-day opening can start a single lesson beyond the first two study weeks", () => {
  const zone = "Asia/Singapore";
  const start = Date.parse("2026-12-13T12:00:00+08:00");
  const endSlot = Date.parse("2026-12-28T10:00:00+08:00");
  const t = {
    ...teacher("ellie"),
    zone,
    weekdays: [1],
    hours: [10, 12],
    customHours: undefined,
    closedDates: ["2026-12-14", "2026-12-21"],
  };
  const goals = { ...demoGoals, zone };
  assert.deepEqual(availableSlots(t, start), [endSlot]);
  for (const zh of [false, true]) {
    const offer = teacherOffer(t, goals, start, {}, zone, undefined, zh);
    assert.equal(offer.suggestion, endSlot);
    // The requested course stays on the student's plan. Only an individual
    // lesson can be bought from this particular teacher.
    assert.equal(packageLabel(offer.match!), "Single lesson");
    assert.deepEqual(offer.match?.courseSlots, []);
    assert.equal(offer.match?.canCourse, false);
    assert.equal(offer.match?.routine.achieved, 0);
    assert.match(
      offer.match!.reasons.join(" "),
      zh ? /两周后有单节课/ : /Single lesson available after/,
    );
    const blocked = teacherOffer(t, goals, start, { [t.id]: [endSlot] }, zone, undefined, zh);
    assert.match(blocked.reason, zh ? /未来 15 天/ : /next 15 days/);
    assert.equal(blocked.suggestion, undefined);
  }
});
test("when only the course exceeds the cap, a valid one-skill offer is quoted using the engine", () => {
  const single = offer("ellie", { courseBudget: 100 });
  assert.equal(single.goals?.lessonFocus, "Writing");
  assert.equal(single.match?.canCourse, false);
  assert.equal(single.match?.sessionCount, 1);
  assert.equal(single.match?.courseTotal, 32);
  assert.equal(single.goals?.courseBudget, 100);
  const rerun = findMatches([teacher("ellie")], single.goals!, now);
  assert.deepEqual(single.match, rerun.matches[0]);
  assert.match(single.reason, /\$384.*\$100/);
  assert.ok(!offer("ellie", { budget: 25, courseBudget: 100 }).match);
});

test("pair comparisons respect the actual skill gap and the order of the full catalog", () => {
  const writing: Goals = {
    ...demoGoals,
    minimum: undefined,
    sections: undefined,
    current: null,
    focus: ["Writing"],
    methods: undefined,
    budget: 25,
  };
  const { matches } = findMatches(examples, writing, now);
  const rank = new Map(matches.map((m, i) => [m.teacher.id, i]));
  const pair = ["anika", "daniel"].map((id) => teacherOffer(teacher(id), writing, now, {}, zone));
  const message = compareOffers(pair, writing, rank);
  assert.match(message, /Writing/);
  assert.match(message, /Daniel lists it second/);
  assert.doesNotMatch(message, /Speaking|Listening/);
  assert.equal(message, compareOffers(pair.reverse(), writing, rank));
  assert.match(
    compareOffers(
      [offer("ellie"), offer("daniel")],
      demoGoals,
      new Map([
        ["ellie", 0],
        ["daniel", 1],
      ]),
    ),
    /\$84/,
  );
});
test("practice follows matching activities across price, pace and teacher changes without marking different content", () => {
  const original = practiceProgress(demoGoals, recommend(demoGoals), []);
  const all = original.items.map((i) => i.id);
  assert.equal(new Set(all).size, 12);
  const alternate: Goals = { ...demoGoals, pace: 3, budget: 25, emphasis: "value" };
  const reranked = practiceProgress(alternate, recommend(alternate), all);
  assert.equal(reranked.count, 12);
  assert.equal(reranked.next, undefined);
  const otherTest: Goals = { ...demoGoals, exam: "General Training" };
  assert.equal(practiceProgress(otherTest, recommend(otherTest), all).count, 0);
  const minus = practiceProgress(
    demoGoals,
    recommend(demoGoals),
    all.filter((_, i) => i !== 5),
  );
  assert.equal(minus.nextWeek, 3);
  assert.equal(minus.next?.number, 6);
});
test("the extra question preserves both preferences and only appears if it can change the first full-course match", () => {
  const catalog = { teachers: examples, busy: {} };
  const options = (g: Goals) => decisionOptions(g, findMatches(examples, g, now), catalog, now);
  const answers = options(demoGoals)!;
  assert.deepEqual(
    answers.map((v) => v.method),
    ["marking", "mock"],
  );
  assert.deepEqual(
    answers.map((v) => v.winner.teacher.id),
    ["ellie", "daniel"],
  );
  assert.deepEqual(
    answers.map((v) => v.winner.courseTotal),
    [384, 300],
  );
  for (const answer of answers) {
    assert.deepEqual(answer.goals, { ...demoGoals, methodPriority: answer.method });
    assert.equal(goalSchema.safeParse(answer.goals).success, true);
    assert.ok(answer.winner.canCourse);
    assert.equal(answer.winner.factors.find((f) => f.id === "methods")?.value, 2 / 3);
    assert.equal(options(answer.goals), null);
    assert.deepEqual(findMatches(examples, answer.goals, now).matches[0], answer.winner);
  }
  assert.equal(options({ ...demoGoals, studyDays: [1] }), null);
  assert.equal(options({ ...demoGoals, budget: 5 }), null);
  assert.equal(options({ ...demoGoals, methods: ["marking"] }), null);
  assert.equal(options({ ...demoGoals, methods: ["marking", "live"] }), null);
  assert.equal(goalSchema.safeParse({ ...demoGoals, methodPriority: "timed" }).success, false);
  const none = { ...demoGoals, methods: undefined };
  const first = options(none)!;
  assert.ok(first.length === 2);
  for (const item of first) assert.deepEqual(item.goals.methods, [item.method]);
});
test("a constrained learner can distinguish a lower-priced single, a short sprint and a new full budget", () => {
  const goals = { ...demoGoals, courseBudget: 210 };
  const report = findMatches(examples, goals, now);
  const options = recoveries(goals, report, { teachers: examples, busy: {} }, now);
  assert.equal(report.matches.length, 0);
  const single = lowestPrice(findMatches(examples, { ...goals, lessonFocus: "Writing" }, now).matches)!;
  assert.equal(single.teacher.rate, 20);
  assert.equal(single.sessionCount, 1);
  const sprint = options.find((o) => o.goals.pace === 1)!;
  assert.equal(packageLabel(sprint.first), "Short sprint");
  assert.equal(sprint.goals.courseBudget, 210);
  assert.equal(sprint.first.courseTotal, 200);
  assert.equal(sprint.first.sessionCount, 8);
  assert.equal(sprint.first.suggestedLessons, 12);
  const full = options.find((o) => o.goals.courseBudget !== goals.courseBudget)!;
  assert.equal(packageLabel(full.first), "Full course");
  assert.equal(full.first.courseTotal, 240);
  assert.equal(full.first.sessionCount, 12);
  assert.equal(goals.courseBudget, 210);
  const tooLow = { ...goals, courseBudget: 10, lessonFocus: "Writing" as const };
  assert.equal(lowestPrice(findMatches(examples, tooLow, now).matches), undefined);
  const three = { ...demoGoals, pace: 3 as const, studyDays: [1, 3] };
  const alternatives = recoveries(
    three,
    findMatches(examples, three, now),
    { teachers: examples, busy: {} },
    now,
  );
  assert.ok(alternatives.some((o) => o.goals.pace === 2 && packageLabel(o.first) === "Full course"));
});
test("reused calendars match fresh searches for every pace, budget, time window and first-lesson kind", () => {
  for (const time of [now, Date.parse("2027-03-12T12:20:00Z"), Date.parse("2027-10-29T21:15:00Z")]) {
    const busy = {
      ellie: availableSlots(teacher("ellie"), time).filter((_, i) => i % 2 === 0),
      daniel: availableSlots(teacher("daniel"), time).slice(0, 15),
    };
    const compare = comparisonSearch({ teachers: examples, busy }, time);
    const variants: Partial<Goals>[] = [
      {},
      { pace: 1 },
      { pace: 3 },
      { minutes: 60 },
      { courseBudget: 245 },
      { lessonFocus: "Writing" },
      { methodPriority: "mock" },
      { studyDays: [0] },
      { studyDays: [3, 4] },
      { zone: "Asia/Kathmandu", when: "Morning" },
      { when: "Evening", zone: "Europe/London" },
      { deadline: 2 },
      { deadline: 0 },
      { exam: "General Training", studyDays: [0, 1, 5] },
      { when: "Weekends" },
      {},
    ];
    for (const patch of variants) {
      const goals = { ...demoGoals, ...patch };
      assert.deepEqual(compare(goals), findMatches(examples, goals, time, busy));
    }
    const fresh = comparisonSearch({ teachers: examples, busy: {} }, time)(demoGoals);
    assert.deepEqual(fresh, findMatches(examples, demoGoals, time));
  }
});
test("directory fit, price, course and level-check badges agree with opening the student profile", () => {
  const busy = { daniel: availableSlots(teacher("daniel"), now) };
  for (const patch of [
    {},
    { courseBudget: 90 },
    { courseBudget: 289, focus: ["Speaking", "Reading"] as const },
    { courseBudget: 15 },
    { deadline: 2 },
    { studyDays: [1] },
    { courseBudget: 250, exam: "General Training" },
  ] as Partial<Goals>[]) {
    const g = { ...demoGoals, ...patch };
    const results = directoryMatches(examples, g, now, busy);
    assert.equal(results.length, new Set(results.map((o) => o.teacher.id)).size);
    for (const t of examples) {
      const offer = teacherOffer(t, g, now, busy, g.zone);
      assert.deepEqual(
        results.find((m) => m.teacher.id === t.id),
        offer.match,
      );
    }
  }
});
