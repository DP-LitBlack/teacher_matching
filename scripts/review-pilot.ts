// Commercial feasibility scenarios only. No production data, bookings or network calls.
// Run with node --import tsx scripts/review-pilot.ts (optionally redirect the JSON).
import assert from "node:assert/strict";
import { examples } from "../lib/examples";
import {
  comparisonRounds,
  findMatches,
  matchVersion,
  previewStyle,
  type MatchReport,
} from "../lib/match";
import type { Goals, Teacher } from "../lib/model";
import { day, lessonTime, weeklyStarts } from "../lib/schedule";
import { comparisonAuthors, sampleFor, teachingPair, type TeachingStyle } from "../lib/teaching-samples";
import { goalSchema, profileSchema } from "../lib/validation";

const zone = "Asia/Singapore";
const monday = Date.parse("2027-01-04T12:00:00+08:00");
const week = [0, 1, 2, 3, 4, 5, 6];
const core = [1, 2, 3, 4];
const price = 35;

// These are proposed staff shifts. They are never mixed into the product directory.
// One independently authored bilingual illustration per hypothetical specialist.
function specialist(
  id: string,
  nights: number[],
  hour: number,
  style: TeachingStyle,
  reply: string,
  replyZh: string,
): Teacher {
  const profile = profileSchema.parse({
    name: "Fictional instructor " + id,
    country: "Singapore",
    languages: "English, Mandarin",
    qualification: "Illustration only",
    years: 5,
    exams: ["Academic"],
    skills: ["Writing"],
    expertise: ["argument"],
    methods: ["marking", "live"],
    levels: ["development"],
    rate: price,
    zone,
    weekdays: nights,
    hours: [hour],
    bio: "A fictional Writing teacher for the supply exercise, with one evening start per teaching day.",
    demonstrations: [{ skill: "Writing", style, reply, replyZh }],
  });
  return { id, sample: true, ...profile };
}
const rota = [
  specialist(
    "A",
    [1, 2, 3],
    19,
    "model",
    "Try ‘A protected lane lets a new cyclist reach work without sharing the road with buses.’ It names a rider and the risk removed.",
    "试着写，新手骑车上班时，有了专用车道就不用和公交车抢道了。这就说清了谁受益、避免了什么风险。",
  ),
  specialist(
    "B",
    [1, 2, 4],
    20,
    "guide",
    "Who might avoid cycling today? What would a protected lane change for that person on the way to work?",
    "今天谁可能不敢骑车？如果有独立车道，这个人上班路上会有什么变化？",
  ),
  specialist(
    "C",
    [1, 3, 4],
    21,
    "drill",
    "Underline ‘people’. Replace it with a group, add their main obstacle, then explain how the lane removes that obstacle.",
    "先画出‘人们’，换成一个具体群体，写出他们遇到的主要困难，再解释车道怎样解决这个困难。",
  ),
  specialist(
    "D",
    [2, 3, 4],
    19,
    "model",
    "A specific benefit could be ‘More commuters can cycle to the station instead of paying to park a car.’ Now the saving is clear.",
    "可以写，更多通勤者能骑车去车站，省下开车停车的钱。这样就说清了具体好处。",
  ),
];
const stacked = rota.map((t) => ({ ...t, weekdays: [1, 2, 3] }));
const overlap = rota.slice(0, 3).map((t) => ({ ...t, weekdays: core }));
// Model a recurring prior commitment on each core evening (4 of the 12 slots).
// Keep the same number of free teachers but vary who is absent by day.
const occupied = Object.fromEntries(
  overlap.map((t) => [
    t.id,
    Array.from({ length: 5 }, (_, i) => i * 7).flatMap((offset) =>
      ["A", "B", "C", "A"].flatMap((id, i) =>
        id === t.id ? [monday + (offset + i) * day + ((t.hours[0] - 12) * day) / 24] : [],
      ),
    ),
  ]),
);
function weeklySlots(roster: Teacher[]) {
  return roster.reduce((total, t) => total + weeklyStarts(t), 0);
}
assert.equal(weeklySlots(overlap), 12);
assert.equal(weeklySlots(rota), 12);
assert.equal(weeklySlots(stacked), 12);

const base: Goals = {
  exam: "Academic",
  current: 6.5,
  target: 6.5,
  sections: { Writing: 6, Reading: 7, Speaking: 6.5, Listening: 6.5 },
  minimums: { Reading: 6.5, Writing: 6.5 },
  focus: ["Writing"],
  topics: ["argument"],
  deadline: 4,
  pace: 2,
  when: "Evening",
  zone,
  budget: price,
};
const pairsOfDays = (days: number[]) => days.flatMap((a, i) => days.slice(i + 1).map((b) => [a, b]));
const layout = (r: MatchReport) => r.matches.map((m) => [m.teacher.id, m.score, m.slots, m.courseSlots]);

// Require both teachers to have an in-window opening. A feasible course needs
// a valid first date for the complete proposed sequence, not a single free slot.
function hasPair(report: MatchReport, until: number, course: boolean) {
  const teachers = report.matches
    .filter(
      (m) =>
        (!course || m.canCourse) &&
        (course ? m.courseSlots : m.slots).some((start) => start + lessonTime <= until),
    )
    .map((m) => m.teacher);
  return comparisonAuthors(teachers, "Writing").length >= 2;
}

function assess(
  roster: Teacher[],
  days: number[],
  overrides: Partial<Goals> = {},
  busy: Record<string, number[]> = {},
) {
  const totals = {
    cases: 0,
    anySingle: 0,
    singlePair: 0,
    singlePair7d: 0,
    singlePair72h: 0,
    anyCourse: 0,
    coursePair: 0,
    coursePair7d: 0,
    planPair: 0,
    preferenceTrials: 0,
    changesOfLeader: 0,
    authorFirst: 0,
  };
  for (const studyDays of pairsOfDays(days)) {
    for (let arrival = 0; arrival < 7; arrival++) {
      const now = monday + arrival * day;
      const g = goalSchema.parse({ ...base, ...overrides, studyDays });
      const q = goalSchema.parse({ ...g, lessonFocus: "Writing", lessonTopic: "argument" });
      const plan = findMatches(roster, g, now, busy);
      const single = findMatches(roster, q, now, busy);
      assert.equal(plan.plan.lessons, 4);
      assert.equal(plan.plan.distribution.Writing, 4);
      assert.equal(single.plan.lessons, 1);
      assert.equal(single.plan.distribution.Writing, 1);
      assert.deepEqual(layout(single), layout(findMatches(roster, q, now, busy, true)));
      assert.deepEqual(layout(plan), layout(findMatches(roster, g, now, busy, true)));
      const coursePair = hasPair(plan, Infinity, true);
      const singlePair = hasPair(single, Infinity, false);
      const planPair = comparisonRounds(plan).length > 0;
      const round = comparisonRounds(single)[0];
      assert.equal(singlePair, !!round);
      if (plan.matches[0]?.canCourse) assert.equal(coursePair, planPair);
      // Try both choices once, irrespective of left/right presentation order.
      if (round) {
        const pair = teachingPair(round.teachers, "Writing");
        assert(pair);
        for (const { teacher, example } of pair) {
          const feedbackStyle = { skill: example.skill, style: example.style };
          const next = previewStyle(single, feedbackStyle).matches[0];
          assert.equal(
            next.teacher.id,
            findMatches(roster, { ...q, feedbackStyle }, now, busy).matches[0].teacher.id,
          );
          totals.preferenceTrials++;
          totals.changesOfLeader += Number(next.teacher.id !== single.matches[0].teacher.id);
          totals.authorFirst += Number(next.teacher.id === teacher.id);
        }
      }
      totals.cases++;
      totals.anySingle += Number(single.matches.length > 0);
      totals.anyCourse += Number(plan.matches.some((m) => m.canCourse));
      totals.singlePair += Number(singlePair);
      totals.singlePair7d += Number(hasPair(single, now + 7 * day, false));
      totals.singlePair72h += Number(hasPair(single, now + 3 * day, false));
      totals.coursePair += Number(coursePair);
      totals.coursePair7d += Number(hasPair(plan, now + 7 * day, true));
      totals.planPair += Number(planPair);
    }
  }
  assert.equal(totals.cases, (7 * days.length * (days.length - 1)) / 2);
  assert.equal(totals.preferenceTrials, totals.singlePair * 2);
  assert(totals.coursePair7d <= totals.coursePair && totals.coursePair <= totals.planPair);
  assert(totals.singlePair72h <= totals.singlePair7d && totals.singlePair7d <= totals.singlePair);
  assert(totals.singlePair <= totals.anySingle && totals.coursePair <= totals.anyCourse);
  return totals;
}

const mandarin = { spoken: "Mandarin" };
const cases = {
  demo25: assess(examples, week, { budget: 25 }),
  demo35: assess(examples, week),
  demo45: assess(examples, week, { budget: 45 }),
  demoMandarin35: assess(examples, week, mandarin),
  demo35total: assess(examples, week, { courseBudget: 35 }),
  pilotAny: assess(overlap, week, mandarin),
  pilotOverlap: assess(overlap, core, mandarin),
  pilotOccupied: assess(overlap, core, mandarin, occupied),
  pilotOverlapDropOne: overlap.map((t) => ({
    absent: t.id,
    ...assess(
      overlap.filter((other) => other !== t),
      core,
      mandarin,
    ),
  })),
  pilotUnder35: assess(overlap, core, { ...mandarin, budget: 25 }),
  pilotCore: assess(rota, core, mandarin),
  pilotStacked: assess(stacked, core, mandarin),
  pilotCoreDropOne: rota.map((t) => ({
    absent: t.id,
    ...assess(
      rota.filter((other) => other !== t),
      core,
      mandarin,
    ),
  })),
};
assert.equal(cases.demoMandarin35.singlePair, 0);
assert.equal(cases.demo35total.anyCourse, 0);
assert.equal(cases.demo35total.singlePair, cases.demo35.singlePair);
assert.equal(cases.pilotUnder35.anySingle, 0);
assert.equal(cases.pilotCore.singlePair, cases.pilotCore.cases);
assert.equal(cases.pilotOverlap.coursePair7d, 42);
assert(cases.pilotOverlapDropOne.every((t) => t.coursePair7d === 42));
assert.equal(cases.pilotOccupied.coursePair, 7);
assert.equal(cases.pilotOccupied.singlePair7d, 42);
assert(cases.pilotCoreDropOne.every((t) => t.coursePair <= cases.pilotCore.coursePair));

// Repeat the pilot with EVERY way of allocating 4 standing commitments across
// the 12 weekly openings. These are availability scenarios, not probabilities.
// With one distinct style per teacher we can independently check single and
// course feasibility by counting free weekdays. The booking lead (12h) excludes
// the arrival evening. The same evening next week falls outside 7 x 24 hours.
function stress() {
  const perCalendar: { single: number; course: number }[] = [];
  // A Friday clinic sends ten learners who all have the same two nights free.
  // Count each teacher's time only once, even if ten people could choose it.
  const clinic = {
    learners: 10,
    cases: 0,
    enoughSeats: 0,
    maxWithOneTeacher: 0,
    seatsIn14Days: {} as Record<number, number>,
  };
  for (let mask = 0; mask < 2 ** 12; mask++) {
    if (mask.toString(2).split("1").length !== 5) continue;
    const free = overlap
      .map((teacher, index) => ({
        ...teacher,
        weekdays: core.filter((_, d) => !(mask & (1 << (index * 4 + d)))),
      }))
      .filter((t) => t.weekdays.length > 0);
    assert.equal(weeklySlots(free), 8);
    let single = 0,
      course = 0;
    for (const studyDays of pairsOfDays(core)) {
      const goals = goalSchema.parse({ ...base, ...mandarin, studyDays });
      for (let d = 0; d < 7; d++) {
        const now = monday + d * day;
        const singles = findMatches(
          free,
          { ...goals, lessonFocus: "Writing", lessonTopic: "argument" },
          now,
        );
        const block = findMatches(free, goals, now);
        if (d === 4) {
          const seats = singles.matches.map((m) =>
            m.slots.filter((slot) => slot + lessonTime <= now + 14 * day),
          );
          const total = seats.reduce((sum, times) => sum + times.length, 0);
          const shifts = free.flatMap((t) => t.weekdays.filter((w) => studyDays.includes(w)));
          assert.equal(total, shifts.length * 2);
          clinic.cases++;
          clinic.seatsIn14Days[total] = (clinic.seatsIn14Days[total] ?? 0) + 1;
          clinic.enoughSeats += Number(total >= clinic.learners);
          clinic.maxWithOneTeacher = Math.max(clinic.maxWithOneTeacher, ...seats.map((s) => s.length));
        }
        const one = hasPair(singles, now + 7 * day, false);
        const four = hasPair(block, now + 7 * day, true);
        assert.equal(
          one,
          free.filter((t) => studyDays.some((w) => w !== (d + 1) % 7 && t.weekdays.includes(w)))
            .length >= 2,
        );
        assert.equal(
          four,
          free.filter((t) => studyDays.every((w) => t.weekdays.includes(w))).length >= 2,
        );
        single += Number(one);
        course += Number(four);
      }
    }
    perCalendar.push({ single, course });
  }
  assert.equal(perCalendar.length, 495);
  assert.equal(clinic.cases, 495 * 6);
  // At least 5 of the 6 relevant weekly shifts must be free. The four
  // commitments can all fall elsewhere (15 ways), or just one can fall
  // here (6 choices times 20 ways to allocate the other three).
  assert.equal(clinic.enoughSeats, 6 * (15 + 6 * 20));
  assert.equal(clinic.maxWithOneTeacher, 4);
  const summary = (field: "single" | "course") => {
    const counts = perCalendar.map((t) => t[field]);
    return {
      pairs: counts.reduce((a, b) => a + b, 0),
      min: Math.min(...counts),
      max: Math.max(...counts),
    };
  };
  return {
    calendars: perCalendar.length,
    cases: perCalendar.length * 42,
    clinic,
    single: summary("single"),
    course: summary("course"),
  };
}
const sensitivity = stress();

// All amounts are USD. These are decision assumptions, not provider quotes or transactions.
// Same variable costs per settled and delivered lesson, including paid repeats.
const assumptions = {
  payout: 25,
  paymentAndPayoutFraction: 0.05,
  support: 2,
  refundAllowance: 1,
  repeats: 3,
  returning: 0.4,
  qualifiedToPaid: 0.1,
  acquisitionCostPerBuyer: 10,
};
function economics(
  amount: number,
  capture = 1,
  paymentFraction = assumptions.paymentAndPayoutFraction,
  payout = assumptions.payout,
  support = assumptions.support,
) {
  const { repeats, returning, qualifiedToPaid, refundAllowance, acquisitionCostPerBuyer } = assumptions;
  const contribution = amount * (1 - paymentFraction) - payout - support - refundAllowance;
  const expectedSessions = 1 + repeats * returning * capture;
  const perBuyer = contribution * expectedSessions;
  return {
    price: amount,
    capture,
    paymentFraction,
    payout,
    support,
    contribution,
    expectedSessions,
    perBuyer,
    perQualified: perBuyer * qualifiedToPaid,
    afterAcquisition: perBuyer - acquisitionCostPerBuyer,
    weeklyBeforeAcquisition: weeklySlots(overlap) * contribution,
    weeklyAfterAcquisition:
      (weeklySlots(overlap) * (perBuyer - acquisitionCostPerBuyer)) / expectedSessions,
    repeatCaptureBreakEven:
      contribution <= 0 || !returning
        ? null
        : Math.max(0, (acquisitionCostPerBuyer / contribution - 1) / (repeats * returning)),
    repeatShareBreakEven:
      contribution <= 0 || !capture
        ? null
        : Math.max(0, (acquisitionCostPerBuyer / contribution - 1) / (repeats * capture)),
  };
}
const model = {
  assumptions,
  competitorPrice: economics(24),
  low: economics(29),
  firstOnly: economics(price, 0),
  half: economics(price, 0.5),
  full: economics(price),
  high: economics(39),
  higherFees: economics(price, 1, 0.08),
  higherPayout: economics(price, 1, 0.05, 28),
  higherSupport: economics(price, 1, 0.05, 25, 4),
};
const qualified = 100,
  outreach = 100,
  buffer = 0.25;
const gate = {
  qualified,
  outreach,
  buffer,
  enrolled: qualified * assumptions.qualifiedToPaid,
  breakEvenLessons: Math.ceil(outreach / model.full.contribution),
  hurdleLessons: Math.ceil(((1 + buffer) * outreach) / model.full.contribution),
  acquisitionLimit: model.full.perBuyer / (1 + buffer),
};
assert.equal(model.full.contribution, 5.25);
assert(Math.abs(model.full.perBuyer - 11.55) < 1e-9);
assert(model.low.perBuyer < 0 && model.half.afterAcquisition < 0 && model.full.afterAcquisition > 0);
console.log(
  JSON.stringify(
    {
      version: matchVersion,
      synthetic: true,
      base,
      firstArrival: new Date(monday),
      slotCount: weeklySlots(overlap),
      overlap: overlap.map((t) => ({
        id: t.id,
        nights: t.weekdays,
        hour: t.hours[0],
        style: sampleFor(t, "Writing")?.style,
      })),
      rotating: rota.map((t) => ({
        id: t.id,
        nights: t.weekdays,
        hour: t.hours[0],
        style: sampleFor(t, "Writing")?.style,
      })),
      cases,
      sensitivity,
      model,
      gate,
    },
    (_, v) => (typeof v === "number" ? Number(v.toFixed(6)) : v),
    2,
  ),
);
