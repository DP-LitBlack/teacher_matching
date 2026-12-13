import assert from "node:assert/strict";
import { test } from "node:test";
import { appointmentGoals, lessonOutline, noteDraft } from "../lib/lesson-prep";
import { noteSchema } from "../lib/lesson-note";
import { demoGoals, type Goals } from "../lib/model";
import { dimensions, topics } from "../lib/learning";
import { teachingStyles } from "../lib/teaching-samples";
import { recommend } from "../lib/course";

test("every first-lesson topic and coaching style has safe editable drafts and a bilingual 50-minute outline", () => {
  for (const topic of topics) {
    const skill = dimensions[topic].area;
    for (const style of teachingStyles) {
      const g: Goals = {
        ...demoGoals,
        exam: topic === "tone" ? "General Training" : "Academic",
        lessonFocus: skill,
        lessonTopic: topic,
        feedbackStyle: { skill, style },
      };
      for (const zh of [true, false]) {
        const outline = lessonOutline(g, zh);
        assert.equal(
          outline.reduce((v, s) => v + s.minutes, 0),
          50,
        );
        assert.equal(outline.length, 4);
        for (const { title, text } of outline) {
          assert.ok(title && text);
          assert.equal(/[一-龥]/.test(text), zh);
        }
        const self = noteDraft(g, false, zh);
        const reply = noteDraft(g, true, zh);
        assert.notEqual(self, reply);
        for (const note of [self, reply]) {
          assert.equal(noteSchema.parse(note), note);
          assert.equal(/[一-龥]/.test(note), zh);
          assert.ok(!note.includes("$"));
        }
      }
    }
  }
});
test("the suggested preparation fits the selected specialist and stays separate from the course plan", () => {
  const g: Goals = { ...demoGoals, feedbackStyle: { skill: "Writing", style: "guide" } };
  assert.equal(appointmentGoals(g, ["Writing", "Speaking"]), g);
  const focused = appointmentGoals(g, ["Speaking"]);
  assert.equal(focused.lessonFocus, "Speaking");
  assert.equal(recommend(focused).curriculum[0].units[0].skill, "Speaking");
  assert.doesNotMatch(noteDraft(focused, true, false), /essay|ask questions/);
  assert.match(noteDraft(g, true, false), /ask questions/);
  assert.equal(g.lessonFocus, undefined);
  assert.equal(appointmentGoals(focused, ["Speaking"]), focused);
  const entry: Goals = { ...g, current: null, sections: undefined };
  assert.match(noteDraft(entry, true, false), /if you have one/);
  assert.match(lessonOutline(entry, true)[0].title, /评估/);
});
