import assert from "node:assert/strict";
import { test } from "node:test";
import { days, demoGoals, exams, skills, singleLessonTitle, type Goals } from "../lib/model";
import { examples } from "../lib/examples";
import { scenarios, experiment } from "../lib/experiment";
import {
  emphasisNames,
  stageLabels,
  methodsText,
  teacherMethods,
  dimensions,
  topics,
} from "../lib/learning";
import { practiceProgress } from "../lib/progress";
import { practiceFor } from "../lib/practice";
import { questions } from "../lib/questions";
import { profileFields, profileSchema } from "../lib/validation";
import { recommend } from "../lib/course";
import { checkZh, exerciseZh } from "../lib/i18n/assessment";
import { practiceZh } from "../lib/i18n/training";
import {
  chinese,
  chineseCourse,
  chineseError,
  countryLabel,
  localizedBio,
  languageList,
  teacherSearchTerms,
  spokenKeys,
} from "../lib/i18n/labels";

const hasChinese = (s: string) => assert.match(s, /[\u3400-\u9fff]/);
const checkLabel = (s: string) => hasChinese(chinese(s));
test("Every tested technique and sample response has Chinese directions and feedback", () => {
  assert.deepEqual(Object.keys(checkZh).sort(), questions.map((q) => q.id).sort());
  for (const q of questions) checkZh[q.id].forEach(hasChinese);
  for (const skill of skills)
    for (const exam of [...exams, "Undecided"] as const) {
      const exercise = exerciseZh(skill, exam);
      hasChinese(exercise.question);
      hasChinese(exercise.next);
      assert.equal(exercise.feedback.length, practiceFor(skill, exam).options.length);
      exercise.feedback.forEach(hasChinese);
    }
  for (const t of topics) {
    checkLabel(dimensions[t].label);
    checkLabel(dimensions[t].issue);
    hasChinese(practiceZh[t].check);
    practiceZh[t].tasks.forEach(hasChinese);
  }
  [
    ...skills,
    ...days,
    ...exams,
    ...Object.values(emphasisNames),
    ...Object.values(stageLabels),
    ...Object.values(methodsText),
    ...Object.values(teacherMethods),
  ].forEach(checkLabel);
});
test("Lesson IDs, progress and stored course titles outlive interface changes", () => {
  const cases: Goals[] = [
    demoGoals,
    { ...demoGoals, deadline: 2 },
    { ...demoGoals, lessonFocus: "Writing", lessonTopic: "argument" },
    { ...demoGoals, current: null, sections: undefined },
    { ...demoGoals, target: 8.5, deadline: 12, pace: 3 },
  ];
  for (const g of cases) {
    const en = recommend(g),
      zh = recommend(g, true);
    assert.equal(en.title, zh.title);
    hasChinese(chineseCourse(en.title));
    hasChinese(chineseCourse(singleLessonTitle(g)));
    assert.deepEqual(en.distribution, zh.distribution);
    const a = practiceProgress(g, en, []);
    const b = practiceProgress(g, zh, [a.items[0].id]);
    assert.equal(b.count, 1);
    assert.deepEqual(
      a.items.map((i) => i.id),
      b.items.map((i) => i.id),
    );
    for (const { unit } of b.items) {
      hasChinese(unit.task);
      checkLabel(unit.title);
    }
    for (const week of zh.curriculum) {
      checkLabel(week.title);
      hasChinese(week.check);
    }
  }
});
test("All six Match Lab experiments preserve students, rankings and costs in Chinese", () => {
  const now = Date.UTC(2026, 11, 12, 22);
  for (const [i, scenario] of scenarios.entries()) {
    [scenario.title, scenario.short, scenario.choice].forEach(checkLabel);
    for (const [option, label] of scenario.options.entries()) {
      if (!label.startsWith("$")) checkLabel(label);
      const base = experiment("Asia/Shanghai", now, i, option);
      const cn = experiment("Asia/Shanghai", now, i, option, true);
      assert.deepEqual(cn.after, base.after);
      [cn.title, cn.intro, cn.lesson, cn.emphasis].forEach(hasChinese);
      const summary = (e: typeof base) =>
        e.result.matches.map((m) => [
          m.teacher.id,
          m.score,
          m.sessionCount,
          m.courseTotal,
          m.routine.preferred,
        ]);
      assert.deepEqual(summary(cn), summary(base));
      for (const match of cn.result.matches)
        for (const factor of match.factors) {
          hasChinese(factor.label);
          hasChinese(factor.detail);
        }
    }
  }
});
test("Teacher-written profiles use the selected introduction with an original-language fallback", () => {
  const empty = profileFields.strip().parse(examples[0]);
  delete empty.bioZh;
  assert.equal(localizedBio(empty, true), empty.bio);
  assert.ok(profileSchema.safeParse(empty).success);
  for (const example of examples) {
    const profile = profileFields.strip().parse(example);
    assert.equal(localizedBio(profile, false), profile.bio);
    assert.equal(localizedBio(profile, true), profile.bioZh);
    hasChinese(localizedBio(profile, true));
    assert.ok(profileSchema.safeParse(profile).success);
  }
  for (const bioZh of ["  ", "介绍", "中".repeat(801)]) {
    const result = profileSchema.safeParse({ ...empty, bioZh });
    assert.ok(!result.success);
    hasChinese(chineseError(result.error.issues[0].message));
  }
  assert.equal(chinese("constructor"), "constructor");
  assert.equal(chinese("__proto__"), "__proto__");
});
test("A translated profile never implies Mandarin fluency. Search and language filters work in either script", () => {
  const indexes = examples.map((t) => teacherSearchTerms(t, [...t.skills]));
  for (const keyword of ["中文", "汉语", "mandarin", "chinese", "普通话", "普通話"])
    assert.deepEqual(
      examples.filter((_, i) => indexes[i].includes(keyword)).map((t) => t.name),
      ["Sophia Chen"],
    );
  for (const country of ["加拿大", "canada"])
    assert.deepEqual(
      examples.filter((_, i) => indexes[i].includes(country)).map((t) => t.name),
      ["Sophia Chen", "Oliver Reid"],
    );
  assert.deepEqual(spokenKeys("英语、普通话"), ["English", "Mandarin"]);
  assert.deepEqual(spokenKeys("英语，中文（普通话） / 粵語"), ["English", "Mandarin", "Cantonese"]);
  assert.deepEqual(spokenKeys("English, English (native); 日本語"), ["English", "日本語"]);
  assert.deepEqual(spokenKeys("中文、粤语"), ["Chinese", "Cantonese"]);
  assert.equal(languageList("英语、普通话", false), "English, Mandarin");
  assert.equal(languageList("English, Mandarin", true), "英语、中文（普通话）");
  assert.equal(languageList("Hindi (native), Arabic", true), "印地语(native)、阿拉伯语");
  assert.equal(countryLabel("中国", false), "China");
  assert.equal(countryLabel("United Kingdom", true), "英国");
  assert.equal(countryLabel("Unknown place", true), "Unknown place");
});
