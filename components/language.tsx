"use client";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Languages } from "lucide-react";
import { repeatedHour } from "@/lib/schedule";
import { chinese, chineseCourse, chineseZone, chineseError, localizedBio } from "@/lib/i18n/labels";
import {
  dateLabel,
  slotLabel,
  examLabel,
  zoneLabel,
  focusLabel,
  bandLabel,
  type Goals,
  type Teacher,
} from "@/lib/model";

import { type Language, supportedLanguage, preference, languageTag, pageCopy } from "@/lib/i18n/locale";

function storedLanguage(initial?: Language): Language {
  const query = supportedLanguage(new URLSearchParams(window.location.search).get("lang"));
  if (query) return query;
  try {
    const value = localStorage.getItem(preference);
    if (value === "en" || value === "zh") return value;
  } catch {
    /* Explicit links and browser preferences work in private browsing. */
  }
  return (
    initial ??
    navigator.languages.map(supportedLanguage).find(Boolean) ??
    supportedLanguage(navigator.language) ??
    "en"
  );
}

function copy(language: Language, switchLanguage: () => void) {
  const zh = language === "zh";
  const tr = zh ? chinese : (s: string) => s;
  function localeDate(time: number, zone: string, options: Intl.DateTimeFormatOptions) {
    if (!zh) return dateLabel(time, zone, options);
    return new Intl.DateTimeFormat("zh-CN", {
      ...options,
      timeZone: zone,
      ...(options.hour ? { hourCycle: "h23" } : {}),
    }).format(time);
  }
  function localeTime(time: number, zone: string) {
    return localeDate(time, zone, {
      hour: zh ? "2-digit" : "numeric",
      minute: "2-digit",
      timeZoneName: repeatedHour(time, zone) ? "shortOffset" : undefined,
    });
  }
  function localeSlot(time: number, zone: string) {
    if (!zh) return slotLabel(time, zone);
    return (
      localeDate(time, zone, { month: "long", day: "numeric" }) +
      " " +
      localeDate(time, zone, { weekday: "short" }) +
      " " +
      localeDate(time, zone, { hour: "2-digit", minute: "2-digit" }) +
      " " +
      new Intl.DateTimeFormat("zh-CN", { timeZone: zone, timeZoneName: "shortOffset" })
        .formatToParts(time)
        .find((p) => p.type === "timeZoneName")?.value
    );
  }
  return {
    language,
    zh,
    tr,
    switchLanguage,
    localeDate,
    localeTime,
    localeSlot,
    localeZone: zh ? chineseZone : zoneLabel,
    localeExam: (g: Goals) =>
      zh ? (g.exam === "Undecided" ? "雅思" : "雅思" + chinese(g.exam)) : examLabel(g),
    localeFocus: (g: Goals) => (zh ? g.focus.map(chinese).join("和") || "听说读写四项" : focusLabel(g)),
    localeBand: (n: number | null) => (n === null && zh ? "不确定" : bandLabel(n)),
    teacherBio: (teacher: Pick<Teacher, "bio" | "bioZh">) => localizedBio(teacher, zh),
    courseLabel: zh ? chineseCourse : (v: string) => v,
    problemText: zh ? chineseError : (v: string) => v,
  };
}
const Locale = createContext<ReturnType<typeof copy> | null>(null);
export function LanguageProvider({ children, initial }: { children: ReactNode; initial?: Language }) {
  // Hydration starts in the server language. An offline file can read the
  // browser preference immediately because it has no server markup to hydrate.
  const [language, setLanguage] = useState<Language>(
    () => initial ?? (typeof window === "undefined" ? "en" : storedLanguage()),
  );
  useLayoutEffect(() => {
    setLanguage(storedLanguage(initial));
  }, [initial]);
  useLayoutEffect(() => {
    document.documentElement.lang = languageTag(language);
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute("content", pageCopy[language].description);
  }, [language]);
  const switchLanguage = useCallback(() => {
    const next = language === "en" ? "zh" : "en";
    setLanguage(next);
    let saved = false;
    try {
      localStorage.setItem(preference, next);
      saved = true;
    } catch {}
    // Only the explicit language preference is shared with the first-party
    // renderer. Offline demos keep the selection in browser storage alone.
    if (["https:", "http:"].includes(location.protocol)) {
      try {
        document.cookie =
          preference +
          "=" +
          next +
          "; Path=/; Max-Age=31536000; SameSite=Lax" +
          (location.protocol === "https:" ? "; Secure" : "");
      } catch {}
    }
    try {
      const url = new URL(window.location.href);
      if (!saved || url.searchParams.has("lang")) {
        url.searchParams.set("lang", next);
        window.history.replaceState(window.history.state, "", url.href);
      }
    } catch {
      /* Some file browsers restrict history updates. */
    }
  }, [language]);
  const value = useMemo(() => copy(language, switchLanguage), [language, switchLanguage]);
  return <Locale.Provider value={value}>{children}</Locale.Provider>;
}
export function useLanguage() {
  const value = useContext(Locale);
  if (!value) throw new Error("Missing language provider");
  return value;
}
export function LanguageSwitch() {
  const { zh, switchLanguage } = useLanguage();
  return (
    <button
      type="button"
      className="language-switch"
      onClick={switchLanguage}
      title={zh ? "切换到英文" : "Switch to Simplified Chinese"}
    >
      <Languages size={17} aria-hidden="true" />
      {zh ? (
        <span lang="en">
          En<span className="language-long">glish</span>
        </span>
      ) : (
        <span lang="zh-CN">中文</span>
      )}
      <span className="visually-hidden">{zh ? " · 切换到英文" : " · Switch to Simplified Chinese"}</span>
    </button>
  );
}
