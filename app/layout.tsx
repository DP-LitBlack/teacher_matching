import type { Metadata } from "next";
import { headers } from "next/headers";
import {
  languageTag,
  languageHeader,
  pageCopy,
  supportedLanguage,
  browserLanguage,
} from "@/lib/i18n/locale";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/plus-jakarta-sans";
import "./globals.css";

async function currentLanguage() {
  const values = await headers();
  return supportedLanguage(values.get(languageHeader)) ?? browserLanguage(values.get("accept-language"));
}
export async function generateMetadata(): Promise<Metadata> {
  const language = await currentLanguage();
  return {
    ...pageCopy[language],
    alternates: { languages: { "zh-CN": "/?lang=zh", en: "/?lang=en" } },
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  };
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const language = await currentLanguage();
  return (
    <html lang={languageTag(language)}>
      <body>{children}</body>
    </html>
  );
}
