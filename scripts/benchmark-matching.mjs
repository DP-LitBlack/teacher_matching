// A repeatable CPU-only comparison on synthetic teachers. This excludes the
// network, rendering time and database I/O. Compare timings on the same machine.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { compareCourses } from "../lib/alternatives.ts";
import { testSensitivity } from "../lib/advice.ts";
import { findMatches, previewStyle } from "../lib/match.ts";
import { demoGoals } from "../lib/model.ts";
import { examples } from "../lib/examples.ts";

const now = Date.parse("2026-12-13T03:00Z");
const teachers = Array.from({ length: 1000 }, (_, i) => ({
  ...examples[i % examples.length],
  id: "profile" + i,
  rate: 20 + (i % 21),
  hours: [8 + (i % 3), 12 + (i % 2), 14 + (i % 3), 18 + (i % 4)],
}));
const catalog = { teachers, busy: {} };
const report = findMatches(teachers, demoGoals, now);
const runs = { search: [], stylePreview: [], styleFullSearch: [], studyRoutines: [], scoreChanges: [] };
let digest;
for (let i = -2; i < 7; i++) {
  const start = performance.now();
  const primary = findMatches(teachers, demoGoals, now);
  const ranked = performance.now();
  const feedbackStyle = { skill: "Writing", style: "guide" };
  const preview = previewStyle(primary, feedbackStyle);
  const previewed = performance.now();
  const full = findMatches(teachers, { ...demoGoals, feedbackStyle }, now);
  const rerun = performance.now();
  const alts = compareCourses(demoGoals, report, catalog, now);
  const compared = performance.now();
  const compare = testSensitivity(demoGoals, report, catalog, now);
  const finished = performance.now();
  if (i >= 0) {
    runs.search.push(ranked - start);
    runs.stylePreview.push(previewed - ranked);
    runs.styleFullSearch.push(rerun - previewed);
    runs.studyRoutines.push(compared - rerun);
    runs.scoreChanges.push(finished - compared);
  }
  const key = (m) => [m.teacher.id, m.score, m.precise, m.canCourse, m.courseTotal, m.stylePoints];
  assert.deepEqual(preview.matches.map(key), full.matches.map(key));
  const hash = createHash("sha256").update(JSON.stringify({ primary, alts, compare })).digest("hex");
  if (digest) assert.equal(hash, digest, "Inconsistent recommendations with unchanged inputs");
  digest = hash;
}
const median = (a) =>
  Number(
    a
      .slice()
      .sort((a, b) => a - b)
      [Math.floor(a.length / 2)].toFixed(1),
  );
console.log(
  JSON.stringify(
    {
      teachers: teachers.length,
      measuredRuns: runs.search.length,
      warmups: 2,
      medianMilliseconds: Object.fromEntries(
        Object.entries(runs).map(([name, values]) => [name, median(values)]),
      ),
      digest,
      note: "Local algorithm timing. The digest checks repeatability with fixed inputs.",
    },
    null,
    2,
  ),
);
