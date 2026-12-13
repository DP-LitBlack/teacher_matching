CREATE TABLE IF NOT EXISTS teachers (
  id TEXT PRIMARY KEY,
  owner TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  profile TEXT NOT NULL CHECK (json_valid(profile)),
  photo BLOB,
  status TEXT NOT NULL CHECK (status IN ('pending','approved','declined','paused')),
  submitted INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS teachers_status ON teachers (status, submitted);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS reservations (
  id TEXT PRIMARY KEY,
  teacher TEXT NOT NULL REFERENCES teachers(id),
  teacher_name TEXT NOT NULL,
  student TEXT NOT NULL,
  student_name TEXT NOT NULL,
  student_email TEXT NOT NULL,
  starts INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('requested','accepted','checkout','paid','declined','cancelled','expired')),
  rate INTEGER NOT NULL CHECK (rate > 0),
  lessons INTEGER NOT NULL CHECK (lessons > 0),
  course TEXT NOT NULL,
  goals TEXT,
  created INTEGER NOT NULL,
  checkout_id TEXT UNIQUE,
  checkout_since INTEGER,
  confirmed INTEGER
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS reserved_teacher_slot ON reservations (teacher, starts)
WHERE status IN ('requested','accepted','checkout','paid');
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS reserved_student_slot ON reservations (student, starts)
WHERE status IN ('requested','accepted','checkout','paid');
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS reservations_student ON reservations (student, starts);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS reservations_teacher ON reservations (teacher, starts);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS reservations_upcoming ON reservations (starts, status);
