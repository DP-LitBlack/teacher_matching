// Reproducible contract checks, not a validation of real-world score gains.
// Reads only the fictional catalog. It does not need an app server or a database.
import assert from "node:assert/strict";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { compareCourses } from "../lib/alternatives";
import { topicContrast } from "../lib/advice";
import { decisionOptions } from "../lib/decision";
import { chinese, spokenKeys } from "../lib/i18n/labels";
import { examples } from "../lib/examples";
import { experiment } from "../lib/experiment";
import { emphases, methods, topicsFor, type Signal } from "../lib/learning";
import { comparisonAuthors, sampleFor, teachingPair } from "../lib/teaching-samples";
import {
  comparisonRounds,
  previewStyle,
  findMatches,
  matchVersion,
  skillsToTeach,
  styleBonus,
  type RankedTeacher,
} from "../lib/match";
import { demoGoals, skills, type Goals } from "../lib/model";
import { minimumAt, nextItem, overallBand, total } from "../lib/needs";
import { beforeDeadline, withinPreferences } from "../lib/routine";
import { courseDates, reviewDates } from "../lib/course-calendar";
import { availableSlots, day, lessonTime, inTeachingHours, wallClock } from "../lib/schedule";
import { goalSchema } from "../lib/validation";

const seed = 421303;
let state = seed;
const rand = () => {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0;
  return state / 4294967296;
};
function pick<T>(a: readonly T[]): T {
  return a[Math.floor(rand() * a.length)];
}
const zones = [
  "America/Chicago",
  "Asia/Kolkata",
  "America/Los_Angeles",
  "Europe/London",
  "Asia/Seoul",
  "Asia/Kathmandu",
  "Asia/Manila",
  "Asia/Dubai",
  "Europe/Paris",
  "Australia/Adelaide",
  "Pacific/Auckland",
  "Africa/Nairobi",
];
const dates = [
  "2026-12-13T00:20Z",
  "2027-03-12T13:10Z",
  "2027-03-27T21:04Z",
  "2027-07-10T03:30Z",
  "2027-10-29T02:40Z",
  "2027-11-05T05:30Z",
].map(Date.parse);
const bands = [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8];
const band = (b: number) => Math.max(3.5, Math.min(9, b));
const count = 4096;
const matches = { full: 0, individualOnly: 0, none: 0 };
const focused = {
  available: 0,
  alternativeToCourse: 0,
  firstSkillSpecialist: 0,
  whenNoCourse: 0,
  counts: {} as Record<string, number>,
};
// Vary only who submits an example. Every teacher still has their original
// timetable, price, and listing. Bound exhaustive enumeration to eight authors
// even if the demo directory grows later.
const pilotRoster = examples.slice(0, 8);
const submissions = pilotRoster
  .reduce<
    Set<string>[]
  >((sets, teacher) => [...sets, ...sets.map((ids) => new Set([...ids, teacher.id]))], [new Set<string>()])
  .map((ids) => ({ ids, covered: 0 }));
const feedbackChoices = {
  offeredProfiles: 0,
  changedProfiles: 0,
  rounds: 0,
  checks: 0,
  newLeader: 0,
  lowerPrice: 0,
  higherPrice: 0,
  samePrice: 0,
  originalLeader: 0,
  bySkill: { Writing: 0, Speaking: 0, Reading: 0, Listening: 0 },
};
const decisions = {
  closePairs: 0,
  offered: 0,
  checkedAnswers: 0,
  cheaperSwitches: 0,
  preservedPreferences: 0,
};
const coverage: Record<string, number> = {};
const eligiblePerPlan: string[][] = [];
const findings = {
  schedules: 0,
  replacementChecks: 0,
  replacementsFound: 0,
  scheduledLessons: 0,
  laterConflicts: 0,
  sectionRoutes: 0,
  minimumChecks: 0,
  adaptiveChecks: 0,
  responseFields: 0,
  fitBreakdowns: 0,
  localStarts: 0,
  stabilityChecks: 0,
  optionsScanned: 0,
  offers: 0,
  profileChanges: 0,
  noFullRecovered: 0,
  shortenedBlocks: 0,
  bilingualProfiles: 0,
  languageRequests: 0,
  modifiedSchedules: 0,
  modifiedScheduleSlots: 0,
};
const tests = { academic: 0, general: 0, undecided: 0 };
const approved = examples
  .map((t, i) => ({
    ...t,
    name: "Masked " + (99 - i),
    portrait: undefined,
    country: "Other",
    languages: "Other",
    photo: undefined,
  }))
  .reverse();
const identity = (result: ReturnType<typeof findMatches>) =>
  result.matches.map((m) => [m.teacher.id, m.score, m.precise, m.canCourse]);
function sample(i: number): Goals {
  const current = pick(bands);
  const sections = Object.fromEntries(
    skills.map((s) => [s, band(current + pick([-1, -0.5, 0, 0, 0.5, 1]))]),
  );
  if (i % 8 === 0) delete sections.Speaking;
  const exam = pick([
    "Academic",
    "Academic",
    "Academic",
    "General Training",
    "General Training",
    "Undecided",
  ] as const);
  const target = pick([6, 6.5, 7, 7, 7.5, 8]);
  const focus = Array.from(new Set([pick(skills), pick(skills)])).slice(0, pick([0, 1, 1, 2, 2]));
  const skill = focus[0] ?? pick(skills);
  const topics = rand() < 0.55 ? [pick(topicsFor(skill, exam))] : [];
  const style = rand() < 0.75 ? Array.from(new Set([pick(methods), pick(methods)])) : [];
  const studyDays =
    rand() < 0.6
      ? []
      : Array.from(new Set(Array.from({ length: pick([1, 2, 3, 4]) }, () => Math.floor(rand() * 7))));
  const when = pick([
    "Flexible",
    "Flexible",
    "Flexible",
    "Weekends",
    "Morning",
    "Afternoon",
    "Evening",
  ] as const);
  const inputs: Goals = {
    ...demoGoals,
    exam,
    target,
    focus,
    topics,
    methods: style,
    sections: i % 5 === 0 ? undefined : sections,
    current: i % 10 === 0 ? null : current,
    minimum: rand() < 0.5 ? target - pick([0, 0.5, 1]) : undefined,
    minimums: rand() < 0.2 ? { [pick(skills)]: target } : undefined,
    studyDays: when === "Weekends" ? studyDays.filter((d) => d === 0 || d === 6) : studyDays,
    when,
    deadline: pick([0, 2, 4, 8, 8, 12] as const),
    pace: pick([1, 2, 2, 3] as const),
    minutes: pick([15, 30, 30, 45, 60] as const),
    budget: pick([0, 20, 25, 30, 35, 35, 45, 50]),
    courseBudget: pick([undefined, undefined, undefined, undefined, 180, 300, 400, 600, 800]),
    zone: pick(zones),
    emphasis: pick(emphases),
  };
  return goalSchema.parse(inputs);
}
for (let i = 0; i < count; i++) {
  try {
    const g = sample(i),
      now = pick(dates);
    tests[
      g.exam === "Academic" ? "academic" : g.exam === "General Training" ? "general" : "undecided"
    ]++;
    const busy: Record<string, number[]> = {};
    if (i % 4 === 0)
      for (const teacher of examples) {
        busy[teacher.id] = availableSlots(teacher, now).filter(() => rand() < 0.33);
      }
    if (i % 3 === 0) {
      const evidence: Signal[] = [];
      for (let question = 0; question < 4; question++) {
        const spread = topicContrast(findMatches(examples, { ...g, evidence }, now, busy).matches);
        const q = nextItem({ ...g, evidence }, spread)!.q;
        assert.ok(!evidence.some((e) => e.item === q.id));
        evidence.push({ item: q.id, correct: pick([true, true, false, false, null]) });
      }
      g.evidence = evidence;
      assert.equal(nextItem(g), null);
      findings.adaptiveChecks++;
      findings.responseFields += evidence.length;
    }
    const report = findMatches(examples, g, now, busy);
    // Language may change explanations only. Verify every eligible teacher
    // and every calendar option, including the cases without a full course.
    const localized = findMatches(examples, g, now, busy, true);
    const invariant = (r: ReturnType<typeof findMatches>) => ({
      excluded: r.excluded,
      plan: [
        r.plan.title,
        r.plan.needs,
        r.plan.route,
        r.plan.lessons,
        r.plan.weeks,
        r.plan.distribution,
        r.plan.curriculum.flatMap((w) => w.units.map((u) => [u.number, u.topic, u.skill, u.title])),
      ],
      matches: r.matches.map((m) => [
        m.teacher.id,
        m.score,
        m.precise,
        m.canCourse,
        m.sessionCount,
        m.courseTotal,
        m.slots,
        m.courseSlots,
        m.routine,
        m.factors.map((f) => [f.id, f.weight, f.earned]),
      ]),
    });
    assert.deepEqual(invariant(localized), invariant(report));
    assert.ok(/[\u3400-\u9fff]/.test(localized.plan.rationale));
    for (const match of localized.matches) {
      for (const f of match.factors)
        assert.ok(/[\u3400-\u9fff]/.test(f.label) && /[\u3400-\u9fff]/.test(f.detail), f.label);
    }
    findings.bilingualProfiles++;
    const { plan: p, matches: list } = report;
    const best = list[0];
    const close = best?.canCourse && list[1]?.canCourse && best.precise - list[1].precise <= 5;
    if (close) decisions.closePairs++;
    const choices = decisionOptions(g, report, { teachers: examples, busy }, now);
    if (choices) {
      decisions.offered++;
      assert.ok(close);
      assert.equal(choices.length, 2);
      assert.deepEqual(
        new Set(choices.map((choice) => choice.winner.teacher.id)),
        new Set(list.slice(0, 2).map((match) => match.teacher.id)),
      );
      assert.notEqual(choices[0].method, choices[1].method);
      if (g.methods?.length === 2) decisions.preservedPreferences++;
      for (const choice of choices) {
        const next = goalSchema.parse(choice.goals);
        assert.deepEqual(
          next,
          g.methods?.length === 2
            ? { ...g, methodPriority: choice.method }
            : { ...g, methods: [choice.method] },
        );
        const rerun = findMatches(examples, next, now, busy);
        const leader = rerun.matches[0];
        assert.equal(leader.teacher.id, choice.winner.teacher.id);
        assert.ok(leader.canCourse && leader.teacher.methods?.includes(choice.method));
        assert.equal(leader.score, choice.winner.score);
        assert.equal(leader.courseTotal, choice.winner.courseTotal);
        assert.ok(!g.budget || leader.teacher.rate <= g.budget);
        assert.ok(!g.courseBudget || leader.courseTotal <= g.courseBudget);
        assert.deepEqual(rerun.plan.distribution, p.distribution);
        assert.equal(rerun.plan.weeks, p.weeks);
        assert.deepEqual(
          leader.courseSlots,
          list.find((m) => m.teacher.id === leader.teacher.id)!.courseSlots,
        );
        if (leader.courseTotal < best.courseTotal) decisions.cheaperSwitches++;
        decisions.checkedAnswers++;
      }
    }
    // Replay both possible choices on every eligible first pair, without
    // changing the seeded learner stream, availability or the baseline plan.
    const rounds = comparisonRounds(report);
    if (rounds.length) {
      feedbackChoices.offeredProfiles++;
      for (const cohort of submissions) {
        if (cohort.ids.size < 2) continue;
        // Withdrawing a sample cannot create a new pair. Recheck both the
        // language and approach of each remaining pair in the original tier.
        if (
          rounds.some(
            ({ skill, teachers }) =>
              comparisonAuthors(
                teachers.filter((t) => cohort.ids.has(t.id)),
                skill,
              ).length > 1,
          )
        )
          cohort.covered++;
      }
    }
    let changed = false;
    for (const { skill, teachers } of rounds) {
      feedbackChoices.rounds++;
      feedbackChoices.bySkill[skill]++;
      const pair = teachingPair(teachers, skill)!;
      assert.ok(p.distribution[skill] > 0);
      assert.notEqual(pair[0].teacher.id, pair[1].teacher.id);
      assert.notEqual(pair[0].example.style, pair[1].example.style);
      for (const { teacher, example } of pair) {
        const preferred = goalSchema.parse({ ...g, feedbackStyle: { skill, style: example.style } });
        const rerun = findMatches(examples, preferred, now, busy);
        const projected = previewStyle(report, preferred.feedbackStyle);
        const scoreKey = (
          v: Pick<
            RankedTeacher,
            "teacher" | "score" | "precise" | "stylePoints" | "canCourse" | "courseTotal"
          >,
        ) => [v.teacher.id, v.score, v.precise, v.stylePoints, v.canCourse, v.courseTotal];
        assert.deepEqual(projected.matches.map(scoreKey), rerun.matches.map(scoreKey));
        assert.deepEqual(previewStyle(rerun).matches.map(scoreKey), list.map(scoreKey));
        const zh = findMatches(examples, preferred, now, busy, true);
        assert.deepEqual(invariant(zh), invariant(rerun));
        assert.deepEqual(rerun.excluded, report.excluded);
        assert.deepEqual(rerun.plan.distribution, p.distribution);
        assert.equal(rerun.plan.weeks, p.weeks);
        assert.equal(rerun.plan.lessons, p.lessons);
        assert.equal(rerun.matches.length, list.length);
        const leader = rerun.matches[0];
        assert.ok(rerun.matches.some((m) => m.teacher.id === teacher.id && m.styleMatch));
        assert.equal(leader.canCourse, best.canCourse);
        for (const m of rerun.matches) {
          const prior = list.find((v) => v.teacher.id === m.teacher.id)!;
          const applies = sampleFor(m.teacher, skill)?.style === example.style;
          assert.equal(!!m.styleMatch, applies);
          assert.equal(m.stylePoints, applies ? Math.min(styleBonus, 100 - prior.score) : 0);
          assert.equal(total(m.factors.map((f) => f.earned)) + m.adjustment + m.stylePoints, m.score);
          assert.equal(m.score, prior.score + m.stylePoints);
          assert.equal(m.canCourse, prior.canCourse);
          assert.equal(m.courseTotal, prior.courseTotal);
          assert.deepEqual(m.slots, prior.slots);
          assert.deepEqual(m.courseSlots, prior.courseSlots);
        }
        feedbackChoices.checks++;
        if (leader.teacher.id === best.teacher.id) feedbackChoices.originalLeader++;
        else {
          assert.ok(leader.styleMatch);
          changed = true;
          feedbackChoices.newLeader++;
          if (leader.teacher.rate < best.teacher.rate) feedbackChoices.lowerPrice++;
          else if (leader.teacher.rate > best.teacher.rate) feedbackChoices.higherPrice++;
          else feedbackChoices.samePrice++;
        }
      }
    }
    if (changed) feedbackChoices.changedProfiles++;
    const lessonFocus = p.needs[0].skill;
    const workshops = findMatches(examples, { ...g, lessonFocus }, now, busy);
    const immediate = workshops.matches[0];
    if (immediate) {
      focused.available++;
      focused.counts[immediate.teacher.name] = (focused.counts[immediate.teacher.name] ?? 0) + 1;
      if (best?.canCourse && best.teacher.id !== immediate.teacher.id) focused.alternativeToCourse++;
      if (immediate.teacher.skills[0] === lessonFocus) focused.firstSkillSpecialist++;
      if (!best?.canCourse) focused.whenNoCourse++;
      for (const t of workshops.matches) {
        assert.ok(!t.canCourse && t.sessionCount === 1 && t.courseTotal === t.teacher.rate);
        assert.ok(t.teacher.skills.includes(lessonFocus));
        assert.ok(!g.budget || t.teacher.rate <= g.budget);
        assert.ok(!g.courseBudget || t.teacher.rate <= g.courseBudget);
        assert.ok(t.slots.includes(t.routine.preferred));
      }
    }
    if (best?.canCourse) {
      matches.full++;
      if (p.limited) findings.shortenedBlocks++;
      coverage[best.teacher.name] = (coverage[best.teacher.name] ?? 0) + 1;
      eligiblePerPlan.push(list.filter((m) => m.canCourse).map((m) => m.teacher.name));
    } else if (best) matches.individualOnly++;
    else matches.none++;
    assert.equal(total(Object.values(report.excluded)) + list.length, examples.length);
    assert.ok(p.weeks >= 2 && (!g.deadline || p.weeks <= g.deadline));
    assert.equal(total(Object.values(p.distribution)), p.lessons);
    assert.equal(p.lessons, p.weeks * g.pace);
    assert.equal(p.curriculum.length, p.weeks);
    assert.ok(p.curriculum.every((w) => w.units.length === g.pace));
    assert.ok(Math.abs(1 - total(p.needs.map((n) => n.share))) < 1e-7);
    assert.equal(!!p.route, overallBand(g.sections) !== null);
    const mandatory = p.needs.filter((n) => n.shortfall > 0);
    if (p.lessons >= mandatory.length) assert.ok(mandatory.every((n) => p.distribution[n.skill] > 0));
    if (p.route) {
      const rounded = overallBand(p.route.bands)!;
      assert.ok(rounded >= g.target);
      for (const s of skills) {
        assert.ok(p.route.bands[s]! >= Math.max(g.sections![s]!, minimumAt(g, s)));
        if (minimumAt(g, s) > 0) findings.minimumChecks++;
      }
      const lowerBound = total(skills.map((s) => Math.max(g.sections![s]!, minimumAt(g, s))));
      assert.equal(p.route.sum, Math.max(lowerBound, g.target * 4 - 1));
      findings.sectionRoutes++;
    }
    for (const [index, m] of list.entries()) {
      const t = m.teacher;
      assert.ok(g.exam === "Undecided" || t.exams.includes(g.exam));
      assert.ok(!g.budget || t.rate <= g.budget);
      assert.ok(!g.courseBudget || m.courseTotal <= g.courseBudget);
      assert.ok(!g.focus.length || t.skills.some((s) => g.focus.includes(s)));
      assert.ok(m.slots.length > 0);
      for (const time of m.slots) {
        assert.ok(beforeDeadline(time, now, g) && withinPreferences(time, g));
        assert.ok(!(busy[t.id] ?? []).some((s) => Math.abs(s - time) < lessonTime));
        findings.localStarts++;
      }
      if (!m.canCourse && m.routine.canKeepPace && !m.uncovered.length) findings.laterConflicts++;
      if (m.canCourse) {
        assert.ok(m.courseSlots.includes(m.routine.preferred));
        const itinerary = courseDates(m, g, now, m.routine.preferred, busy[t.id]);
        assert.equal(itinerary.length, p.lessons);
        assert.equal(itinerary[0], m.routine.preferred);
        const dates = itinerary.map((slot) => Math.floor(wallClock(slot, g.zone) / day));
        assert.equal(new Set(dates).size, p.lessons);
        for (let i = 0; i < itinerary.length; i++) {
          const slot = itinerary[i];
          assert.ok(
            beforeDeadline(slot, now, g) && withinPreferences(slot, g) && inTeachingHours(t, slot),
          );
          assert.ok(!i || slot >= itinerary[i - 1] + lessonTime);
          assert.ok(!(busy[t.id] ?? []).some((s) => Math.abs(s - slot) < lessonTime));
          assert.equal(Math.floor((dates[i] - dates[0]) / 7), Math.floor(i / g.pace));
        }
        findings.schedules++;
        findings.scheduledLessons += itinerary.length;

        // Simulate a newly occupied later time. A proposed swap must still
        // fit the original study week without displacing any unaffected lesson.
        const lost = Math.floor(itinerary.length / 2);
        const blocked = [...(busy[t.id] ?? []), itinerary[lost]];
        const correction = reviewDates(t, g, itinerary, now, now, blocked);
        assert.equal(correction.size, 1);
        assert.ok(correction.has(itinerary[lost]));
        findings.replacementChecks++;
        const alternative = correction.get(itinerary[lost]);
        if (alternative) {
          assert.ok(alternative >= itinerary[lost - 1] + lessonTime);
          assert.ok(!itinerary[lost + 1] || alternative + lessonTime <= itinerary[lost + 1]);
          assert.ok(!blocked.some((s) => Math.abs(s - alternative) < lessonTime));
          assert.ok(
            inTeachingHours(t, alternative) &&
              beforeDeadline(alternative, now, g) &&
              withinPreferences(alternative, g),
          );
          const local = Math.floor(wallClock(alternative, g.zone) / day);
          assert.ok(!dates.some((d, i) => i !== lost && d === local));
          assert.equal(Math.floor((local - dates[0]) / 7), Math.floor(lost / g.pace));
          findings.replacementsFound++;
        }
        assert.ok(skillsToTeach(p).every((s) => t.skills.includes(s)));
        for (const week of [m.routine.firstWeek, m.routine.secondWeek]) {
          assert.equal(new Set(week.map((s) => Math.floor(wallClock(s, g.zone) / day))).size, g.pace);
        }
      }
      assert.equal(total(m.factors.map((f) => f.weight)), 100);
      assert.equal(total(m.factors.map((f) => f.earned)) + m.adjustment + m.stylePoints, m.score);
      assert.ok(m.score >= 0 && m.score <= 100);
      findings.fitBreakdowns++;
      if (index > 0)
        assert.ok(
          Number(list[index - 1].canCourse) > Number(m.canCourse) ||
            (list[index - 1].canCourse === m.canCourse && list[index - 1].precise >= m.precise),
        );
    }
    assert.deepEqual(identity(findMatches(approved, g, now, busy)), identity(report));
    findings.profileChanges++;
    if (i % 16 === 0) {
      const options = compareCourses(g, report, { teachers: examples, busy }, now);
      findings.optionsScanned += options.patterns;
      findings.offers += options.offers.length;
      if (!best?.canCourse && options.offers.length) findings.noFullRecovered++;
      for (const offer of options.offers) {
        const o = offer.option;
        const changed = findMatches(examples, o.goals, now, busy);
        assert.equal(changed.matches[0].teacher.id, o.teacher.teacher.id);
        assert.ok(changed.matches[0].canCourse && !changed.plan.limited);
        for (const key of [
          "exam",
          "budget",
          "courseBudget",
          "deadline",
          "minimum",
          "minimums",
          "sections",
          "zone",
          "studyDays",
          "when",
          "spoken",
          "focus",
          "target",
        ] as const)
          assert.deepEqual(o.goals[key], g[key]);
      }
    }
  } catch (e) {
    console.error("Synthetic case " + i + " failed, seed " + seed);
    throw e;
  }
}
assert.ok(decisions.offered > 0 && decisions.preservedPreferences > 0);
assert.equal(decisions.checkedAnswers, decisions.offered * 2);
const pair = { sets: 0, changedTeacher: 0, changedLessonMix: 0, sameOverall: 0 };
for (const zone of zones)
  for (const now of dates) {
    const { original, result, before, after } = experiment(zone, now, 0, 1);
    pair.sets++;
    if (original.matches[0].teacher.id !== result.matches[0].teacher.id) pair.changedTeacher++;
    if (original.plan.distribution.Speaking !== result.plan.distribution.Speaking)
      pair.changedLessonMix++;
    if (overallBand(before.sections) === overallBand(after.sections)) pair.sameOverall++;
  }
assert.equal(pair.sameOverall, pair.sets);
assert.equal(pair.changedTeacher, pair.sets);
assert.equal(pair.changedLessonMix, pair.sets);
findings.stabilityChecks = pair.sets;
// Keep the baseline population comparable across releases. Independently
// replay the same teacher pool against explicit language and schedule changes.
for (const zone of [...zones, "Asia/Shanghai", "Asia/Hong_Kong"]) {
  for (const now of dates) {
    const goals = { ...demoGoals, zone, budget: 0 };
    const baseline = findMatches(examples, goals, now);
    for (const spoken of [...new Set(examples.flatMap((t) => spokenKeys(t.languages))), "Cantonese"]) {
      const limited = findMatches(examples, { ...goals, spoken }, now);
      const translated = findMatches(examples, { ...goals, spoken }, now, {}, true);
      const eligible = baseline.matches.filter((m) => m.teacher.languages.split(", ").includes(spoken));
      assert.deepEqual(identity(limited), identity({ ...baseline, matches: eligible }));
      assert.deepEqual(identity(translated), identity(limited));
      assert.deepEqual(
        limited.matches.map((m) => m.slots),
        translated.matches.map((m) => m.slots),
      );
      findings.languageRequests++;
    }
    for (const t of examples) {
      const local = (instant: number) => new Date(wallClock(instant, t.zone));
      const base = availableSlots(t, now);
      // Remove a whole date and shorten another weekday. Compare the exact set
      // of UTC instants, including changes that cross the student's midnight.
      const closed = local(base[0]).toISOString().slice(0, 10);
      const weekday = t.weekdays.find((d) => d !== local(base[0]).getUTCDay())!;
      const preferred = t.hours[0];
      const modified = { ...t, customHours: { [weekday]: [preferred] }, closedDates: [closed] };
      const expected = base.filter((instant) => {
        const date = local(instant);
        return (
          date.toISOString().slice(0, 10) !== closed &&
          (date.getUTCDay() !== weekday || date.getUTCHours() === preferred)
        );
      });
      assert.ok(expected.length > 0 && expected.length < base.length);
      assert.deepEqual(availableSlots(modified, now), expected);
      const g: Goals = {
        ...goals,
        exam: t.exams[0],
        focus: [t.skills[0]],
        lessonFocus: t.skills[0],
        spoken: "English",
      };
      const english = findMatches([modified], g, now);
      const localized = findMatches([modified], g, now, {}, true);
      assert.deepEqual(english.matches[0].slots, expected);
      assert.deepEqual(localized.matches[0].slots, expected);
      assert.ok(expected.includes(english.matches[0].routine.preferred));
      assert.equal(localized.matches[0].routine.preferred, english.matches[0].routine.preferred);
      findings.modifiedSchedules++;
      findings.modifiedScheduleSlots += expected.length;
    }
  }
}
assert.ok(feedbackChoices.changedProfiles > 0);
assert.ok(Object.values(feedbackChoices.bySkill).every((n) => n > 0));
assert.equal(feedbackChoices.checks, feedbackChoices.rounds * 2);
assert.equal(feedbackChoices.originalLeader + feedbackChoices.newLeader, feedbackChoices.checks);
const submissionCoverage = Array.from({ length: pilotRoster.length + 1 }, (_, authors) => {
  const counts = submissions.filter((s) => s.ids.size === authors).map((s) => s.covered);
  return {
    authors,
    combinations: counts.length,
    minimum: Math.min(...counts),
    mean: Number((total(counts) / counts.length).toFixed(1)),
    maximum: Math.max(...counts),
  };
});
assert.equal(submissions.length, 2 ** pilotRoster.length);
assert.equal(submissionCoverage[1].maximum, 0);
if (pilotRoster.length === examples.length)
  assert.equal(submissionCoverage[pilotRoster.length].minimum, feedbackChoices.offeredProfiles);
for (const a of submissions) {
  for (const b of submissions) {
    if (a.ids.size < b.ids.size && [...a.ids].every((id) => b.ids.has(id)))
      assert.ok(a.covered <= b.covered);
  }
}
const demo = ([0, 1, 2, 3] as const).map((i) => {
  const x = experiment(demoGoals.zone, dates[0], 0, i);
  const top = x.result.matches[0];
  return {
    lower: skills.find((s) => x.after.sections![s] === 5),
    teacher: top.teacher.name,
    points: top.score,
    lessons: x.result.plan.distribution,
    price: top.courseTotal,
  };
});
const illustration = findMatches(examples, demoGoals, dates[0]).matches[0];
const examplePoints = illustration.factors.map((f) => ({
  label: f.label,
  points: f.earned,
  weight: f.weight,
}));
// A high share of first places can reflect a lack of eligible alternatives.
// Count only teachers who can deliver the whole proposed block, including sprints.
const leaders = Object.keys(coverage)
  .sort((a, b) => coverage[b] - coverage[a])
  .slice(0, 2);
const supply = {
  leaders,
  oneTeacher: 0,
  leadersOnly: 0,
  othersOnly: 0,
  mixed: 0,
  leaderWinsInMixed: 0,
};
for (const eligible of eligiblePerPlan) {
  const inPair = eligible.filter((name) => leaders.includes(name)).length;
  if (eligible.length === 1) supply.oneTeacher++;
  if (!inPair) supply.othersOnly++;
  else if (inPair === eligible.length) supply.leadersOnly++;
  else {
    supply.mixed++;
    if (leaders.includes(eligible[0])) supply.leaderWinsInMixed++;
  }
}
const leaderWins = total(leaders.map((name) => coverage[name]));
assert.equal(supply.leadersOnly + supply.othersOnly + supply.mixed, matches.full);
assert.equal(supply.leadersOnly + supply.leaderWinsInMixed, leaderWins);
assert.equal(total(eligiblePerPlan.map((names) => names.length)), findings.schedules);
const report = {
  version: matchVersion,
  seed,
  examplePoints,
  count,
  teacherCount: examples.length,
  zoneCount: zones.length,
  dates,
  tests,
  matches,
  coverage,
  supply,
  focused,
  feedbackChoices,
  submissionCoverage,
  decisions,
  pair,
  findings,
  demo,
  note: "Generated scenarios for checking implementation behavior only. Counts do not measure market coverage, booking likelihood, prediction quality or IELTS gains.",
};
mkdirSync("outputs", { recursive: true });
writeFileSync("outputs/Matching-evaluation.json", JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
const fmt = (n: number) => n.toLocaleString("en-US");
const percent = (a: number, b: number) => ((a / b) * 100).toFixed(1) + "%";
const icon = "data:image/svg+xml;base64," + readFileSync("public/favicon.svg").toString("base64");
const shell = readFileSync("docs/evaluation.html", "utf8");
for (const zh of [false, true]) {
  const code = zh ? "zh" : "en";
  const tr = zh ? chinese : (s: string) => s;
  const values: Record<string, string | number> = {
    code,
    lang: zh ? "zh-CN" : "en",
    pageName: zh ? "匹配评估报告" : "Matching review",
    openLab: zh ? "打开匹配实验室" : "Open match lab",
    otherLang: zh ? "en" : "zh-CN",
    otherReport: zh ? "Matching-Review.html" : "Matching-Review.zh.html",
    switchLabel: zh ? "English" : "中文版",
    bilingual: fmt(findings.bilingualProfiles),
    languageRequests: fmt(findings.languageRequests),
    courseCalendars: fmt(findings.schedules),
    replacementChecks: fmt(findings.replacementChecks),
    replacementsFound: fmt(findings.replacementsFound),
    noReplacements: fmt(findings.replacementChecks - findings.replacementsFound),
    proposedLessons: fmt(findings.scheduledLessons),
    laterConflicts: fmt(findings.laterConflicts),
    scheduleCases: fmt(findings.modifiedSchedules),
    scheduleSlots: fmt(findings.modifiedScheduleSlots),
    icon,
    version: matchVersion,
    seed,
    count: fmt(count),
    teachers: examples.length,
    zones: zones.length,
    examples: demo
      .map(
        (r) =>
          "<tr><th>" +
          tr(r.lower!) +
          "</th><td>" +
          r.teacher +
          "</td><td class='optional'>" +
          Object.entries(r.lessons)
            .filter(([, v]) => v > 0)
            .map(([s, n]) => tr(s) + " " + n + (zh ? " 节" : ""))
            .join(" · ") +
          "</td><td>" +
          r.points +
          "</td><td>$" +
          r.price +
          "</td></tr>",
      )
      .join(""),
    changed: pair.changedTeacher,
    pairs: pair.sets,
    segments: Object.entries({
      "Full course": matches.full - findings.shortenedBlocks,
      "Short sprint": findings.shortenedBlocks,
      "Single lesson only": matches.individualOnly,
      "No initial match": matches.none,
    })
      .map(
        ([k, n]) =>
          '<div class="segment"><span>' +
          tr(k) +
          '</span><i aria-hidden="true"><span style="width:' +
          percent(n, count) +
          '"></span></i><b>' +
          fmt(n) +
          "</b></div>",
      )
      .join(""),
    blocks: fmt(matches.full),
    other: fmt(focused.alternativeToCourse),
    rescued: fmt(focused.whenNoCourse),
    missing: fmt(count - matches.full),
    concentration: percent(leaderWins, matches.full),
    oneTeacher: fmt(supply.oneTeacher),
    leadersOnly: fmt(supply.leadersOnly),
    mixed: fmt(supply.mixed),
    leaderWinsInMixed: fmt(supply.leaderWinsInMixed),
    routes: fmt(findings.sectionRoutes),
    times: fmt(findings.localStarts),
    points: fmt(findings.fitBreakdowns),
    checks: fmt(findings.adaptiveChecks),
    responses: fmt(findings.responseFields),
    patterns: fmt(findings.optionsScanned),
    close: fmt(decisions.closePairs),
    asked: fmt(decisions.offered),
    reruns: fmt(decisions.checkedAnswers),
    pilotRoster: fmt(pilotRoster.length),
    fourSets: fmt(submissionCoverage[4].combinations),
    fourMin: fmt(submissionCoverage[4].minimum),
    fourMax: fmt(submissionCoverage[4].maximum),
    styleProfiles: fmt(feedbackChoices.offeredProfiles),
    changedProfiles: fmt(feedbackChoices.changedProfiles),
    styleRounds: fmt(feedbackChoices.rounds),
    styleChecks: fmt(feedbackChoices.checks),
    newLeader: fmt(feedbackChoices.newLeader),
    lowerPrice: fmt(feedbackChoices.lowerPrice),
    higherPrice: fmt(feedbackChoices.higherPrice),
    score: illustration.score,
    explanation: zh
      ? illustration.teacher.name +
        " 的得分包括" +
        examplePoints.map((v) => chinese(v.label) + " " + v.points + " 分").join("、") +
        "。"
      : illustration.teacher.name +
        " earns " +
        new Intl.ListFormat("en", { type: "conjunction" }).format(
          examplePoints.map(
            (v, i) => v.points + (i === 0 ? " points" : "") + " for " + v.label.toLowerCase(),
          ),
        ) +
        ".",
  };
  const html = shell
    .replace("{{content}}", () => readFileSync("docs/report." + code + ".html", "utf8"))
    .replace(/{{(\w+)}}/g, (_, key) => {
      assert.ok(Object.hasOwn(values, key), key);
      return String(values[key]);
    });
  writeFileSync("outputs/Matching-Review" + (zh ? ".zh" : "") + ".html", html);
}
