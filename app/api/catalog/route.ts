import { handle, json } from "@/lib/server";
import { liveCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const GET = handle(async () => json(await liveCatalog()));
