-- A proposed set of replies is private. The live profile and its booking
-- availability stay unchanged until the reviewer accepts the proposal.
CREATE TABLE IF NOT EXISTS teacher_reply_reviews (
  teacher TEXT PRIMARY KEY NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  id TEXT NOT NULL UNIQUE,
  submitted INTEGER NOT NULL,
  replies TEXT NOT NULL CHECK (json_valid(replies) AND json_type(replies)='array' AND json_array_length(replies)<=4),
  reason TEXT CHECK (reason IN ('approach','content','privacy','translation'))
);
--> statement-breakpoint
-- A full resubmission or hiding the listing supersedes the private proposal.
-- Publishing the new examples also clears it, in the same write. A calendar
-- update leaves the proposal in place and never publishes it. A transition
-- from pending to approved can put the initial examples into revision.
CREATE TRIGGER IF NOT EXISTS close_teaching_reply_review
AFTER UPDATE OF status, profile ON teachers
WHEN NEW.status <> 'approved'
  OR (OLD.status='approved' AND json_extract(NEW.profile, '$.demonstrations') IS NOT json_extract(OLD.profile, '$.demonstrations'))
BEGIN
  DELETE FROM teacher_reply_reviews WHERE teacher=NEW.id;
END;
