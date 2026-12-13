-- A private snapshot shared by the student and teacher. Later dates are
-- proposals only. They never create holds or block someone else's calendar.
CREATE TABLE IF NOT EXISTS course_proposals (
  booking TEXT PRIMARY KEY NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
  starts_json TEXT NOT NULL CHECK (json_valid(starts_json) AND json_array_length(starts_json) BETWEEN 2 AND 24)
);
