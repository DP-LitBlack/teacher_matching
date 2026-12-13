import { once } from "node:events";
import { createFixture } from "./fixture.mjs";

const { mf, db } = await createFixture({ port: 4175 });
try {
  // An unlisted instructor and a completed session for the private feedback
  // browser journey. These records only exist in the test Worker's memory.
  const teacher = crypto.randomUUID();
  const before = Date.now() - 86_400_000;
  const profile = {
    name: "Robin Lee",
    skills: ["Writing"],
    exams: ["Academic"],
    rate: 30,
    weekdays: [2],
    hours: [13],
    zone: "America/Chicago",
  };
  const goals = {
    exam: "Academic",
    focus: ["Writing"],
    target: 7,
    current: 6,
    deadline: 8,
    when: "Flexible",
    pace: 2,
    budget: 35,
    zone: "America/Chicago",
  };
  await db
    .prepare(
      "INSERT INTO teachers (id,owner,email,profile,status,submitted) VALUES (?,'test-past-coach','coach@example.test',?,'paused',?)",
    )
    .bind(teacher, JSON.stringify(profile), before - 86_400_000)
    .run();
  await db
    .prepare(
      "INSERT INTO reservations (id,teacher,teacher_name,student,student_name,student_email,starts,status,rate,lessons,course,goals,created) VALUES (?,?,'Robin Lee','test-past-student','Student','student@example.test',?,'accepted',30,12,'Writing',?,?)",
    )
    .bind(crypto.randomUUID(), teacher, before, JSON.stringify(goals), before - 86_400_000)
    .run();
  console.log("Ready", (await mf.ready).href);
  await Promise.race([once(process, "SIGINT"), once(process, "SIGTERM")]);
} finally {
  await mf.dispose();
}
