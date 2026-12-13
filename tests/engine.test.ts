import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../lib/feedback";
import { compareCourses, shortlistOptions } from "../lib/alternatives";
import { examples } from "../lib/examples";
import { demoGoals, exampleGoals, skills, type Goals, type Skill, type Teacher } from "../lib/model";
import {
  concepts,
  learningNeeds,
  minimumAt,
  nextItem,
  overallBand,
  sectionRoute,
  total,
} from "../lib/needs";
import { contrast, findMatches, rankFor, recommend, skillsToTeach } from "../lib/match";
import { recoveries, switchGap, testSensitivity, topicContrast, whyFocus } from "../lib/advice";
import { dimensions, emphases, type SectionBands, type Signal } from "../lib/learning";
import { applicable, questions } from "../lib/questions";
import { goalSchema, profileSchema } from "../lib/validation";
import { bookingLead, day, wallClock } from "../lib/schedule";
import { beforeDeadline, routineFor, withinPreferences } from "../lib/routine";

const now = Date.parse("2026-12-13T00:15:00Z");
const catalog = { teachers: examples, busy: {} };
const match = (patch: Partial<Goals> = {}) => findMatches(examples, { ...demoGoals, ...patch }, now);
const scores = (W: number, S: number, R: number, L: number) => ({
  Writing: W,
  Speaking: S,
  Reading: R,
  Listening: L,
});

test("rounding uses the unrounded four-section average, never invented section scores", () => {
  assert.equal(overallBand(scores(6.5, 6, 6, 6)), 6);
  assert.equal(overallBand(scores(6.5, 6.5, 6, 6)), 6.5);
  assert.equal(overallBand(scores(7, 6, 6.5, 7)), 6.5);
  assert.equal(overallBand(scores(7, 7, 6, 7)), 7);
  assert.equal(overallBand({ Writing: 5.5 }), null);
  assert.equal(goalSchema.parse({ ...demoGoals, current: 9 }).current, 6);
  assert.equal(sectionRoute({ ...demoGoals, sections: { Reading: 5 } }), null);
  const unknown = recommend({
    ...exampleGoals,
    focus: [],
    current: null,
    sections: { Writing: 5 },
    minimum: 6,
  });
  assert.equal(unknown.route, null);
  assert.equal(unknown.needs.filter((n) => n.current !== null).length, 1);
  assert.ok(unknown.distribution.Writing > unknown.distribution.Reading);
  assert.equal(unknown.halfSteps, null);
});

test("an independent enumeration checks minimum total gain and all optimal routes", () => {
  for (const [sections, target, minimum, minimums] of [
    [scores(5, 6, 6.5, 6.5), 7, 6.5, {}],
    [scores(8, 5, 7.5, 7.5), 7, 0, { Speaking: 7 }],
    [scores(5.5, 7.5, 6, 6), 7.5, 6, { Writing: 7 }],
    [scores(3, 4, 4.5, 8), 8.5, 4.5, {}],
    [scores(8.5, 8, 8.5, 9), 9, 0, {}],
    [scores(9, 9, 9, 9), 6, 6.5, {}],
    [scores(4, 4, 4, 4), 4, 0, {}],
  ] as [SectionBands, number, number, SectionBands][]) {
    const g: Goals = { ...demoGoals, sections, target, minimum: minimum || undefined, minimums };
    let best = Infinity,
      count = 0;
    function search(index: number, sum: number) {
      if (sum > best) return;
      if (index === 4) {
        if (Math.floor(sum / 2 + 0.5) / 2 < target) return;
        if (sum < best) {
          best = sum;
          count = 0;
        }
        count++;
        return;
      }
      const skill = skills[index];
      for (let n = Math.max(sections[skill]!, minimumAt(g, skill)); n <= 9; n += 0.5)
        search(index + 1, sum + n);
    }
    search(0, 0);
    const route = sectionRoute(g)!;
    assert.equal(route.sum, best);
    assert.equal(route.candidates, count);
    assert.ok(overallBand(route.bands)! >= target);
    assert.equal(route.steps, 2 * (best - total(skills.map((s) => sections[s]!))));
    for (const s of skills)
      assert.ok(route.bands[s]! >= Math.max(sections[s]!, minimumAt(g, s)) && route.bands[s]! <= 9);
  }
});

test("a required minimum still drives the course after meeting the overall target", () => {
  const g: Goals = {
    ...exampleGoals,
    sections: scores(8.5, 8, 5.5, 8),
    focus: ["Writing"],
    minimums: { Reading: 7 },
  };
  assert.ok(overallBand(g.sections)! > g.target);
  const plan = recommend(g);
  assert.equal(plan.route?.steps, 3);
  assert.equal(plan.route?.bands.Reading, 7);
  assert.equal(plan.needs[0].skill, "Reading");
  assert.ok(plan.distribution.Reading > plan.distribution.Writing);
  assert.ok(plan.curriculum[0].units.some((u) => u.skill === "Reading"));
  assert.doesNotMatch(plan.rationale, /at or above/);
});

test("same overall, test, focus and budget lead to a different teacher, curriculum and quote", () => {
  const a = match();
  const b = match(switchGap(demoGoals, "Speaking"));
  assert.equal(overallBand(demoGoals.sections), overallBand(switchGap(demoGoals, "Speaking").sections));
  assert.deepEqual(
    [a.matches[0].teacher.id, a.matches[0].courseTotal, a.plan.distribution.Writing],
    ["ellie", 384, 8],
  );
  assert.deepEqual(
    [b.matches[0].teacher.id, b.matches[0].courseTotal, b.plan.distribution.Speaking],
    ["daniel", 300, 7],
  );
  assert.deepEqual(
    a.plan.curriculum.flatMap((w) => w.units).map((u) => u.number),
    Array.from({ length: 12 }, (_, i) => i + 1),
  );
  assert.equal(a.plan.curriculum[0].units[0].skill, "Writing");
  assert.equal(b.plan.curriculum[0].units[0].skill, "Speaking");
  assert.match(contrast(a.matches[0], a.matches[1]), /\$84/);
  const { stable, tested } = testSensitivity(demoGoals, a, catalog, now)!;
  assert.equal(tested, 8);
  assert.ok(stable <= tested && stable > 0);
  assert.equal(testSensitivity(exampleGoals, match({ sections: undefined }), catalog, now), null);
});

test("fit scores reconcile under every preference and leave out unanswered criteria", () => {
  const report = match({ topics: ["argument", "precision"], budget: 0 });
  for (const mode of emphases) {
    const result = rankFor(report.matches, mode);
    assert.deepEqual(
      result,
      match({ topics: ["argument", "precision"], budget: 0, emphasis: mode }).matches,
    );
    for (const m of result) {
      assert.equal(total(m.factors.map((f) => f.earned)), m.score);
      assert.equal(total(m.factors.map((f) => f.weight)), 100);
      assert.equal(m.score, Math.round(total(m.factors.map((f) => f.value * f.weight))));
      assert.ok(
        m.factors.every((f) => f.value >= 0 && f.value <= 1 && f.earned >= 0 && f.earned <= f.weight),
      );
    }
  }
  assert.deepEqual(
    findMatches(examples, { ...exampleGoals, current: null }, now).matches[0].factors.map((f) => f.id),
    ["skills", "time", "cost"],
  );
  assert.equal(rankFor(match().matches, "value")[0].teacher.id, "daniel");
  assert.equal(rankFor(match().matches, "specialist")[0].teacher.id, "ellie");
});

test("names, portraits, nationality and list order do not affect results, including ties", () => {
  const asc = (teachers: Teacher[]) =>
    findMatches(teachers, demoGoals, now).matches.map((m) => [m.teacher.id, m.precise]);
  const anonymous = examples
    .map((t, i) => ({
      ...t,
      name: "Candidate " + (examples.length - i),
      photo: "new",
      country: "Other",
      portrait: 7 - i,
      languages: "Unknown",
    }))
    .reverse();
  assert.deepEqual(asc(examples), asc(anonymous));
  assert.deepEqual(
    asc([
      { ...examples[0], id: "b" },
      { ...examples[0], id: "a" },
    ]).map((v) => v[0]),
    ["a", "b"],
  );
  const cheaper = { ...examples[0], id: "cheaper", rate: 15 };
  assert.equal(asc([examples[0], cheaper])[0][0], "cheaper");
  assert.equal(asc([examples[0]])[0][1], asc([examples[0], cheaper])[1][1]);
});

function attempt(choices: (boolean | null)[], initial: Goals = demoGoals) {
  const evidence: Signal[] = [];
  const g = { ...initial, evidence };
  for (const correct of choices) {
    const c = topicContrast(findMatches(examples, g, now).matches);
    const item = nextItem(g, c)!;
    assert.ok(item && applicable(item.q, g));
    assert.ok(!evidence.some((s) => s.item === item.q.id));
    evidence.push({ item: item.q.id, correct });
  }
  return g;
}
test("a miss triggers an independent follow-up and changes the plan only with evidence", () => {
  const start = attempt([false]);
  const follow = nextItem(start)!;
  assert.equal(follow.follow, true);
  assert.notEqual(start.evidence[0].item, follow.q.id);
  assert.equal(follow.q.topic, "argument");
  assert.equal(concepts(start).find((t) => t.topic === "argument")!.weight, 1);
  const mixed = attempt([false, true]);
  assert.equal(concepts(mixed).find((t) => t.topic === "argument")!.weight, 0);
  const repeated = attempt([false, false, true, true]);
  assert.equal(concepts(repeated).find((t) => t.topic === "argument")!.weight, 1.5);
  assert.equal(match(repeated).plan.distribution.Writing, 9);
  assert.equal(nextItem(repeated), null);
  const alternative = attempt([true, true, false, false]);
  assert.equal(match(alternative).matches[0].teacher.id, "daniel");
  assert.equal(match(alternative).plan.distribution.Speaking, 5);
  assert.equal(match(alternative).plan.lessons, match().plan.lessons);
  assert.equal(alternative.current, demoGoals.current);
  assert.deepEqual(match(attempt([null, null, null, null])), match());
});

test("question selection responds to competing specialties while respecting the exam", () => {
  assert.equal(nextItem(demoGoals, { accuracy: 1 })!.q.topic, "accuracy");
  assert.equal(nextItem(demoGoals, { argument: 1 })!.q.topic, "argument");
  for (const exam of ["Academic", "General Training", "Undecided"] as const) {
    const prompts = questions.filter((q) => applicable(q, { ...exampleGoals, exam }));
    assert.ok(prompts.length >= 16);
    for (const q of prompts) {
      assert.equal(new Set(q.choices).size, 3);
      assert.ok(q.choices[q.answer]);
      assert.ok(!["pronunciation", exam === "Academic" ? "tone" : "overview"].includes(q.topic));
      if (exam === "Undecided") assert.notEqual(q.topic, "tone");
    }
    for (const skill of skills) {
      const g = { ...exampleGoals, exam, focus: [skill] };
      assert.equal(dimensions[nextItem(g)!.q.topic].area, skill);
      const evidence = attempt([true, true, true, true], g).evidence;
      assert.equal(new Set(evidence.map((e) => e.item)).size, 4);
    }
  }
});

test("the pace is checked on separate local days even when many times are open", () => {
  const singleDay = match({ studyDays: [1] });
  assert.ok(singleDay.matches.length > 0);
  assert.ok(singleDay.matches.every((m) => !m.canCourse && m.routine.achieved <= 2));
  const g = { ...demoGoals, studyDays: [1] };
  const fixes = recoveries(g, singleDay, catalog, now);
  assert.ok(fixes.some((f) => f.goals.pace === 1));
  assert.ok(fixes.every((f) => f.first.canCourse));
  assert.deepEqual(g.studyDays, [1]);
  const any = match();
  for (const m of any.matches.filter((m) => m.canCourse)) {
    for (const dates of [m.routine.firstWeek, m.routine.secondWeek]) {
      assert.equal(new Set(dates.map((t) => Math.floor(wallClock(t, demoGoals.zone) / day))).size, 2);
    }
    assert.ok(m.courseSlots.includes(m.routine.preferred));
    assert.deepEqual(m.uncovered, []);
    assert.ok(skillsToTeach(any.plan).every((s) => m.teacher.skills.includes(s)));
  }
  const restricted = match({
    deadline: 2,
    zone: "Asia/Kathmandu",
    studyDays: [0, 2, 4],
    when: "Evening",
  });
  assert.ok(restricted.matches.length);
  for (const m of restricted.matches) {
    for (const t of m.slots) {
      const goal = {
        ...demoGoals,
        zone: "Asia/Kathmandu",
        studyDays: [0, 2, 4],
        when: "Evening" as const,
        deadline: 2 as const,
      };
      assert.ok(withinPreferences(t, goal) && beforeDeadline(t, now, goal));
    }
  }
});

test("DST stability is checked in the student's time zone and tight starts stay on schedule", () => {
  const clock = Date.parse("2027-03-05T12:00:00Z");
  const slots = [
    "2027-03-06T16:00:00Z",
    "2027-03-13T16:00:00Z",
    "2027-03-07T16:00:00Z",
    "2027-03-14T16:00:00Z",
  ]
    .map(Date.parse)
    .sort();
  const g = { ...demoGoals, zone: "America/New_York", deadline: 2 as const };
  const r = routineFor(slots, g, clock);
  assert.equal(r.achieved, 4);
  assert.equal(r.repeated, 1);
  assert.ok(r.canKeepPace);
  const teacher = { ...examples[0], zone: "UTC", weekdays: [0, 6], hours: [16] };
  const match = findMatches([teacher], g, clock).matches[0];
  assert.deepEqual(match.slots, slots);
  assert.deepEqual(match.courseSlots, [slots[0]]);
  assert.ok(slots[0] > clock + bookingLead);
});

test("price, time and coverage are hard gates before ranking, with explicit recovery", () => {
  const cap = match({ courseBudget: 300 });
  assert.ok(cap.matches.length);
  assert.ok(cap.matches.every((m) => m.courseTotal <= 300 && m.teacher.rate <= 35));
  assert.equal(cap.matches[0].teacher.id, "daniel");
  const strict = { ...demoGoals, budget: 19, courseBudget: 200 };
  const empty = match(strict);
  assert.equal(empty.matches.length, 0);
  const changes = recoveries(strict, empty, catalog, now);
  assert.ok(
    changes.some(
      (c) => c.first.courseTotal <= c.goals.courseBudget! && c.first.teacher.rate <= c.goals.budget,
    ),
  );
  assert.equal(strict.courseBudget, 200);
  const partial = { ...examples[0], skills: ["Writing" as Skill], expertise: ["argument" as const] };
  const matchOne = findMatches([partial], demoGoals, now);
  assert.ok(!matchOne.matches[0].canCourse);
  assert.deepEqual(matchOne.matches[0].uncovered, ["Speaking"]);
  const busy = match().matches[0];
  assert.equal(
    findMatches(examples, demoGoals, now, { ellie: busy.slots }).matches.some(
      (m) => m.teacher.id === "ellie",
    ),
    false,
  );
});

test("weekly allocation is integral, interpretable, and follows effort and stated challenges", () => {
  const faster = recommend({ ...demoGoals, minutes: 60 });
  const slower = recommend({ ...demoGoals, minutes: 15 });
  assert.ok(faster.lessons < slower.lessons);
  assert.ok(recommend({ ...demoGoals, deadline: 2 }).limited);
  assert.equal(recommend({ ...demoGoals, sections: scores(8, 8, 8, 8) }).title, "Exam rehearsal");
  const challenger = { ...exampleGoals, focus: ["Writing" as Skill], topics: ["overview" as const] };
  assert.equal(recommend(challenger).curriculum[0].units[0].topic, "overview");
  for (const pace of [1, 2, 3] as const) {
    for (const target of [5, 6, 6.5, 7, 8, 9]) {
      const g = { ...demoGoals, pace, target, deadline: 0 as const };
      const plan = recommend(g);
      assert.ok(plan.weeks >= 2 && plan.lessons <= 24);
      assert.ok(Math.abs(total(learningNeeds(g).map((n) => n.share)) - 1) < 1e-10);
      const units = plan.curriculum.flatMap((w) => w.units);
      assert.equal(units.length, plan.lessons);
      for (const s of skills)
        assert.equal(units.filter((u) => u.skill === s).length, plan.distribution[s]);
    }
  }
});

test("inputs reject forged signals, impossible scores and conflicting specialties", () => {
  const signal = { item: "park", correct: true };
  for (const patch of [
    { sections: { Reading: 5.4 } },
    { minimums: { Speaking: 10 } },
    { minimum: 0 },
    { evidence: [signal, signal] },
    { studyDays: [7] },
    { evidence: [{ item: "unseen", correct: false }] },
    { topics: ["tone"] },
    { courseBudget: -1 },
    { topics: ["argument", "argument"] },
  ]) {
    assert.equal(goalSchema.safeParse({ ...demoGoals, ...patch }).success, false);
  }
  for (const { id, sample, portrait, ...profile } of examples) {
    assert.equal(profileSchema.safeParse(profile).success, true, id);
    assert.equal(
      profileSchema.safeParse({ ...profile, skills: ["Speaking"], expertise: ["accuracy"] }).success,
      false,
    );
    assert.equal(
      profileSchema.safeParse({ ...profile, exams: ["Academic"], expertise: ["tone"] }).success,
      false,
    );
  }
});
test("course search compares feasible blocks and no suggested change silently relaxes a hard limit", () => {
  for (const g of [
    demoGoals,
    exampleGoals,
    { ...demoGoals, courseBudget: 300 },
    { ...demoGoals, studyDays: [1, 2, 3, 5] },
    { ...demoGoals, deadline: 2 as const },
  ]) {
    const report = findMatches(examples, g, now);
    const result = compareCourses(g, report, catalog, now);
    assert.equal(result.patterns, 12);
    assert.equal(result.examined, 96);
    assert.deepEqual(shortlistOptions(result.frontier), result.frontier);
    assert.equal(new Set(result.offers.map((o) => o.option)).size, result.offers.length);
    for (const { option: o } of result.offers) {
      const actual = findMatches(examples, o.goals, now);
      assert.ok(!actual.plan.limited && actual.matches[0].canCourse);
      assert.equal(actual.matches[0].teacher.id, o.teacher.teacher.id);
      assert.equal(actual.matches[0].courseTotal, o.cost);
      assert.equal(o.weekly, 50 * o.goals.pace + o.daily * 7);
      for (const key of [
        "sections",
        "minimum",
        "deadline",
        "when",
        "budget",
        "courseBudget",
        "studyDays",
        "focus",
        "target",
        "exam",
      ] as const) {
        assert.deepEqual(o.goals[key], g[key]);
      }
    }
  }
  const { current, frontier, offers } = compareCourses(demoGoals, match(), catalog, now);
  assert.ok(current);
  assert.equal(offers.find((o) => o.title === "Lower price")?.option.cost, 300);
  assert.equal(offers.find((o) => o.title === "Earlier finish")?.option.weeks, 4);
  assert.equal(offers.find((o) => o.title === "Lighter week")?.option.weekly, current.weekly - 105);
  assert.ok(
    !shortlistOptions([...frontier, { ...current, cost: current.cost + 9999 }]).some(
      (o) => o.cost > 9999,
    ),
  );
  assert.equal(
    compareCourses({ ...demoGoals, deadline: 2 }, match({ deadline: 2 }), catalog, now).feasible,
    0,
  );
});
test("history follows the actual first skill when minimum scores take all the sprint lessons", () => {
  const g: Goals = {
    ...demoGoals,
    sections: scores(7, 6, 6, 7),
    target: 6.5,
    focus: ["Writing"],
    topics: ["argument"],
    deadline: 2,
    pace: 1,
  };
  const teacher: Teacher = {
    ...examples[0],
    skills: ["Writing", "Speaking", "Reading"],
    weekdays: [0, 1, 2, 3, 4, 5, 6],
    history: [
      summarize("Academic", "Writing", 25, -25)!,
      summarize("Academic", "Speaking", 25, 25)!,
      summarize("Academic", "Reading", 10, 10)!,
    ],
  };
  for (const zh of [false, true]) {
    const report = findMatches([teacher], g, now, {}, zh);
    const {
      plan,
      matches: [m],
    } = report;
    assert.equal(plan.needs[0].skill, "Writing");
    assert.equal(plan.distribution.Writing, 0);
    assert.equal(plan.curriculum[0].units[0].skill, "Speaking");
    assert.match(whyFocus(g, report, zh), zh ? /口语.*写作.*自学/ : /Speaking.*Writing independently/);
    assert.match(plan.rationale, zh ? /总分已达标/ : /overall score meets the target/);
    assert.doesNotMatch(plan.rationale, /0 lessons to Writing|写作安排了 0 节课/);
    assert.ok(m.canCourse);
    assert.equal(m.experience?.skill, "Speaking");
    assert.equal(m.adjustment, 3);
    const specialist = findMatches([{ ...teacher, skills: ["Writing", "Reading"] }], g, now, {}, zh)
      .matches[0];
    assert.equal(specialist.canCourse, false);
    assert.equal(specialist.experience?.skill, "Reading");
    assert.equal(specialist.adjustment, 2);
    const focused = findMatches([teacher], { ...g, lessonFocus: "Writing" }, now, {}, zh).matches[0];
    assert.equal(focused.experience?.skill, "Writing");
    assert.equal(focused.adjustment, -3);
  }
});

test("only sufficiently supported same-skill feedback changes close rankings, with bounded influence", () => {
  assert.equal(summarize("Academic", "Writing", 4, 4), undefined);
  const signal = summarize("Academic", "Writing", 25, 25)!;
  assert.equal(signal.points, 3);
  for (const n of [5, 10, 20, 40, 80, 1000]) {
    assert.equal(summarize("Academic", "Writing", n, 0)!.points, 0);
    const positive = summarize("Academic", "Writing", n, n)!.points;
    assert.ok(positive <= 4);
    assert.equal(summarize("Academic", "Writing", n, -n)!.points, -positive);
  }
  const list = examples.map((t) => (t.id === "daniel" ? { ...t, history: [signal] } : t));
  const result = findMatches(list, demoGoals, now);
  assert.equal(result.matches[0].teacher.id, "daniel");
  for (const m of result.matches) {
    assert.equal(total(m.factors.map((f) => f.earned)) + m.adjustment + m.stylePoints, m.score);
  }
  assert.equal(findMatches(list, switchGap(demoGoals, "Speaking"), now).matches[0].adjustment, 0);
  assert.equal(
    findMatches(list, { ...demoGoals, exam: "General Training" }, now).matches.some(
      (m) => m.adjustment !== 0,
    ),
    false,
  );
  assert.equal(
    findMatches(list, { ...demoGoals, budget: 24 }, now).matches.some((m) => m.teacher.id === "daniel"),
    false,
  );
  assert.deepEqual(
    rankFor(result.matches, "routine"),
    findMatches(list, { ...demoGoals, emphasis: "routine" }, now).matches,
  );
});
test("one unconfirmed miss counts less than a repeated difficulty, including after reprioritizing", () => {
  const one = match(attempt([false]));
  const two = match(attempt([false, false]));
  const points = (r: typeof one, mode: (typeof emphases)[number]) =>
    rankFor(r.matches, mode)[0].factors.find((f) => f.id === "topics")!.weight;
  for (const mode of emphases) {
    assert.ok(points(one, mode) < points(two, mode));
    assert.equal(points(two, mode), points(match({ topics: ["argument"] }), mode));
  }
});
test("a one-off session has its own skill, relevant feedback methods, price limit and task", () => {
  const g: Goals = {
    ...switchGap(demoGoals, "Reading"),
    lessonFocus: "Reading",
    lessonTopic: "headings",
    courseBudget: 30,
  };
  const { plan, matches } = match(g);
  assert.equal(plan.lessons, 1);
  assert.equal(plan.curriculum[0].units[0].topic, "headings");
  assert.deepEqual(plan.distribution, { Writing: 0, Reading: 1, Speaking: 0, Listening: 0 });
  assert.equal(matches[0].teacher.id, "sophia");
  assert.ok(
    matches.every((m) => !m.canCourse && m.teacher.skills.includes("Reading") && m.courseTotal <= 30),
  );
  assert.ok(matches.every((m) => !m.factors.some((f) => f.id === "methods")));
  assert.equal(goalSchema.safeParse({ ...g, lessonTopic: "tone" }).success, false);
  assert.equal(goalSchema.safeParse({ ...g, lessonFocus: undefined }).success, false);
  assert.equal(match({ ...g, budget: 10 }).matches.length, 0);
});
test("even a 24-lesson block revisits a difficulty with distinct exercises", () => {
  const sessions = recommend({
    ...exampleGoals,
    current: 4,
    target: 8.5,
    deadline: 0,
    focus: ["Writing"],
    topics: ["argument"],
  }).curriculum.flatMap((w) => w.units);
  assert.equal(sessions.length, 24);
  assert.equal(sessions.filter((u) => u.topic === "argument").length, 16);
  assert.equal(new Set(sessions.map((u) => u.task)).size, 24);
  assert.ok(sessions.some((u) => u.topic === "overview"));
  assert.ok(!sessions.some((u) => u.topic === "tone"));
});
test("a shorter sprint identifies required sections without a lesson and never fabricates time", () => {
  const p = recommend({
    ...demoGoals,
    sections: scores(5, 5, 5, 5),
    minimum: 6.5,
    deadline: 2,
    pace: 1,
  });
  assert.equal(p.lessons, 2);
  assert.ok(p.limited);
  assert.equal(p.needs.filter((n) => n.shortfall > 0 && !p.distribution[n.skill]).length, 2);
  assert.equal(p.curriculum.flatMap((w) => w.units).length, 2);
});
test("a partial first day cannot hide an available weekly pair and the deadline still applies", () => {
  // At 10 am Monday, the 12-hour lead rules out all remaining daytime lessons.
  const clock = Date.parse("2026-12-14T16:00Z");
  const zone = "America/Chicago";
  const t = { ...examples[0], weekdays: [1, 3], hours: [8, 11], zone };
  const g = { ...demoGoals, studyDays: [1, 3], zone };
  const course = findMatches([t], g, clock).matches[0];
  assert.ok(course.canCourse);
  assert.equal(course.routine.repeated, 2);
  const dates = [...course.routine.firstWeek, ...course.routine.secondWeek].map((s) =>
    new Date(wallClock(s, zone)).getUTCDate(),
  );
  assert.deepEqual(dates, [16, 21, 23, 28]);
  const sprint = findMatches([t], { ...g, deadline: 2 }, clock).matches[0];
  assert.ok(sprint.canCourse);
  assert.ok(sprint.courseSlots.includes(sprint.routine.preferred));
  assert.ok(sprint.courseSlots.every((s) => new Date(wallClock(s, zone)).getUTCDate() === 16));
  assert.ok(sprint.routine.secondWeek.every((s) => beforeDeadline(s, clock, { ...g, deadline: 2 })));
  const busy = { [t.id]: sprint.slots.filter((s) => new Date(wallClock(s, zone)).getUTCDate() === 28) };
  const blocked = findMatches([t], { ...g, deadline: 2 }, clock, busy).matches[0];
  assert.equal(blocked.canCourse, false);
  assert.equal(
    findMatches([{ ...t, hours: [11] }], { ...g, deadline: 2 }, clock).matches[0].canCourse,
    false,
  );
});

test("the Monday and Wednesday example supports two weekly lessons at each hour of the week", () => {
  for (const zone of ["America/Chicago", "Europe/Dublin", "Asia/Kolkata", "Pacific/Auckland"]) {
    for (let i = 0; i < 168; i++) {
      const clock = Date.parse("2026-12-13T00:15Z") + i * 3600000;
      const g = { ...demoGoals, zone, studyDays: [1, 3] };
      const first = findMatches(examples, g, clock).matches[0];
      assert.ok(first?.canCourse, zone + " " + new Date(clock).toISOString());
      for (const week of [first.routine.firstWeek, first.routine.secondWeek]) {
        assert.deepEqual(week.map((s) => new Date(wallClock(s, zone)).getUTCDay()).sort(), [1, 3]);
      }
    }
  }
});
