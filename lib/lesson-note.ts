import { z } from "zod";

export const noteLimit = 280;
export const noteWarning = "Remove contact details and links from this lesson note.";
// Catch common pasted addresses, phone numbers and links before the request.
// This is input guidance, not an automatic guarantee about arbitrary free text.
export function hasContact(text: string) {
  const plain = text.normalize("NFKC");
  return /@|(?:\b(?:https?|ftp):\/\/|www\.)|(?:\d[\s().-]*){7}|\b(?:[\w-]+\.)+(?:com|net|org|edu|cn|co|me|io)\b/i.test(
    plain,
  );
}
export const noteSchema = z
  .string()
  .trim()
  .max(noteLimit)
  .refine((s) => !hasContact(s), noteWarning);
