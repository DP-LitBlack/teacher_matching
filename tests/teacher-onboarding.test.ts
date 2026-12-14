import test from "node:test";
import assert from "node:assert/strict";
import {
  blankTeacher,
  editableProfile,
  listingProfile,
  practiceTeacher,
  replyPrompts,
} from "../lib/teacher-onboarding";
import { aboutFields, firstIncomplete, readTeacherDraft, writeTeacherDraft } from "../lib/teacher-draft";
import { profileSchema } from "../lib/validation";
import { sameReplies, teachingStyles, type TeachingExample } from "../lib/teaching-samples";
import { skills, exams } from "../lib/model";
import { teacherTopics, methods } from "../lib/learning";
import { hasContact } from "../lib/lesson-note";

test("the short path produces truthful editable bilingual listings without inferring styles or language ability", () => {
  const blank = blankTeacher("Asia/Shanghai");
  assert.equal(Number.isNaN(blank.years) && Number.isNaN(blank.rate), true);
  assert.equal(firstIncomplete(blank), 0);
  assert.equal(firstIncomplete({ ...blank, name: "Xing Li", country: "China" }), 1);
  for (let n = 1; n < 16; n++) {
    const offered = skills.filter((_, i) => n & (1 << i));
    for (const tests of [[exams[0]], [exams[1]], [...exams]]) {
      const p = {
        ...practiceTeacher("Asia/Shanghai"),
        skills: offered,
        exams: tests,
        languages: "English",
      };
      assert.equal(firstIncomplete(p), 2);
      assert.equal(profileSchema.safeParse(p).success, false);
      const ready = profileSchema.parse(listingProfile(p));
      assert.equal(ready.languages, "English");
      assert.equal(ready.methods, undefined);
      assert.equal(ready.demonstrations, undefined);
      assert.equal(ready.expertise, undefined);
      assert.ok(ready.bio.includes(offered[0]));
      assert.match(ready.bioZh!, /[\p{Script=Han}]/u);
      const rich = listingProfile({
        ...p,
        expertise: teacherTopics(offered, tests).slice(0, 6),
        methods: methods.slice(0, 3),
      });
      assert.ok(profileSchema.safeParse(rich).success);
      assert.notEqual(rich.bio, ready.bio);
      assert.ok(!hasContact(rich.bio + rich.bioZh));
      assert.deepEqual(listingProfile(editableProfile(rich)), rich);
      const edited = {
        ...rich,
        bio: "我会根据你的目标一起商定练习计划，每节课后明确下一步的练习重点。",
      };
      assert.equal(listingProfile(edited), edited);
      assert.equal(editableProfile(edited), edited);
      const translated = {
        ...rich,
        bioZh: "我会和你一起分析练习中的问题，再按需要整理要点和复习计划。",
      };
      assert.equal(editableProfile(translated), translated);
      assert.ok(profileSchema.safeParse(edited).success);
      assert.equal(p.bio, "");
    }
  }
});
test("intro and examples preserve authorship across languages", () => {
  const p = practiceTeacher("UTC");
  const text = "我会根据你的目标一起商定练习计划，每节课后明确下一步的练习重点。";
  assert.equal(listingProfile({ ...p, bioZh: text }).bioZh, text);
  assert.ok(!aboutFields.safeParse({ ...p, bio: "Too short." }).success);
  for (const field of ["name", "country", "languages", "bio", "bioZh", "qualification"]) {
    const person = {
      ...listingProfile(p),
      [field]: "Please contact my office using teacher@example.test for questions.",
    };
    assert.equal(profileSchema.safeParse(person).success, false);
  }
  const a: TeachingExample = {
    skill: "Reading",
    style: "model",
    reply: "The time does not tell us how long the repairs took.",
  };
  const b: TeachingExample = {
    skill: "Writing",
    style: "guide",
    reply: "Who benefits when the city builds bike lanes?",
  };
  assert.ok(sameReplies([a, b], [b, a]));
  assert.equal(sameReplies([a], [{ ...a, replyZh: text }]), false);
  assert.equal(sameReplies([a], [{ ...a, style: "guide" }]), false);
  for (const skill of skills)
    for (const style of teachingStyles) {
      const [en, zh] = replyPrompts[skill][style];
      assert.match(zh, /\p{Script=Han}/u);
      assert.ok(en.length > 20);
    }
});

test("only a reply-only change on the same approved listing can carry forward a separate price draft", (t) => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  let saved: string | null = null;
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      setItem: (_key: string, value: string) => {
        saved = value;
      },
      getItem: () => saved,
      removeItem: () => {
        saved = null;
      },
    },
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, "sessionStorage", original);
    else Reflect.deleteProperty(globalThis, "sessionStorage");
  });
  const profile = listingProfile(practiceTeacher("Asia/Singapore"));
  const reply: TeachingExample = {
    skill: "Writing",
    style: "guide",
    reply: "What would make this route safer for a cyclist?",
  };
  const email = "teacher@example.test";
  const app = { profile, status: "approved" as const, id: "one", submitted: 100, email };
  const next = { ...app, submitted: 101, profile: { ...profile, demonstrations: [reply] } };
  const proposal = { profile: { ...profile, rate: 38 }, step: 1, reached: 1 };
  const store = () => assert.equal(writeTeacherDraft({ email, application: app }, proposal), true);
  store();
  const resume = readTeacherDraft({ email, application: next });
  assert.equal(resume?.profile.rate, 38);
  assert.deepEqual(resume?.profile.demonstrations, [reply]);
  assert.equal(resume?.step, 1);
  assert.equal("consent" in resume!, false);
  for (const invalid of [
    { ...next, id: "other" },
    { ...next, submitted: 99 },
    { ...next, status: "paused" as const },
    { ...next, profile: { ...next.profile, rate: 24 } },
    { ...next, profile: { ...next.profile, hours: [6] } },
  ]) {
    store();
    assert.equal(readTeacherDraft({ email, application: invalid }), null);
    assert.equal(saved, null);
  }
  store();
  assert.equal(readTeacherDraft({ email: "other@example.test", application: next }), null);
  writeTeacherDraft(
    { email, application: app },
    {
      ...proposal,
      profile: {
        ...proposal.profile,
        demonstrations: [{ ...reply, reply: "My own unfinished change" }],
      },
    },
  );
  assert.equal(readTeacherDraft({ email, application: next }), null);
});
