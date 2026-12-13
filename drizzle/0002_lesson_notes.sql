CREATE TABLE IF NOT EXISTS lesson_notes (
  booking TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  author TEXT NOT NULL CHECK (author IN ('student', 'teacher')),
  body TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 280),
  PRIMARY KEY (booking, author)
);
