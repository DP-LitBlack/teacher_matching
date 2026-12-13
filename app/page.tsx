import { headers } from "next/headers";
import { browserLanguage, languageHeader, supportedLanguage } from "@/lib/i18n/locale";
import Marketplace from "@/components/marketplace";
import { liveCatalog } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Page() {
  // Hydrate with the same directory shown in the initial HTML. If the database
  // is temporarily unavailable, the client can retry without blocking the quiz.
  const initial = await liveCatalog().catch(() => null);
  const values = await headers();
  const language =
    supportedLanguage(values.get(languageHeader)) ?? browserLanguage(values.get("accept-language"));
  return <Marketplace initial={initial} initialLanguage={language} />;
}
