CREATE TABLE IF NOT EXISTS lesson_feedback (
  booking TEXT PRIMARY KEY REFERENCES reservations(id) ON DELETE CASCADE,
  exam TEXT NOT NULL CHECK(exam IN ('Academic','General Training','Undecided')),
  skill TEXT NOT NULL CHECK(skill IN ('Speaking','Writing','Reading','Listening')),
  usefulness INTEGER NOT NULL CHECK(usefulness IN (-1,0,1)),
  submitted INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS lesson_feedback_submitted ON lesson_feedback (submitted);
