import { getChatGPTUser } from "@/app/chatgpt-auth";
import { db, handle, isReviewer, noStore, Problem } from "@/lib/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

export const GET = handle(async (req) => {
  const id = z.string().uuid().parse(new URL(req.url).searchParams.get("id"));
  const user = await getChatGPTUser();
  const photo = await db
    .prepare("SELECT photo FROM teachers WHERE id=? AND (status='approved' OR owner=? OR ?=1)")
    .bind(id, user?.userId ?? "", user && isReviewer(user.email) ? 1 : 0)
    .first<ArrayBuffer | number[]>("photo");
  if (!photo) throw new Problem(404, "No photo available.");
  const bytes = Array.isArray(photo) ? Uint8Array.from(photo) : new Uint8Array(photo);
  return new Response(bytes, {
    headers: {
      ...noStore,
      "Content-Type": "image/jpeg",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
});
