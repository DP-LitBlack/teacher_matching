export type Language = "en" | "zh";
export const preference = "bw.language";
export const languageHeader = "x-bandwise-language";
export const languageTag = (l: Language) => (l === "zh" ? "zh-CN" : "en");
export const pageCopy = {
  en: {
    title: "Bandwise | Find your IELTS teacher",
    description:
      "Compare how two IELTS teachers explain the same answer. Match with a teacher and see your lesson plan, timeline and total cost.",
  },
  zh: {
    title: "Bandwise | 找到适合你的雅思老师",
    description:
      "先对比两位雅思老师对同一答案的讲解，再匹配适合你的老师，查看学习计划、备考周期和课程总价。",
  },
};

export function supportedLanguage(value: string | null | undefined): Language | undefined {
  const code = value?.trim().toLowerCase().split(/[-_]/, 1)[0];
  return code === "zh" || code === "en" ? code : undefined;
}
export function browserLanguage(accept: string | null): Language {
  let result: Language = "en",
    weight = 0;
  for (const item of (accept ?? "").split(",")) {
    const [tag, param] = item.trim().split(";");
    const language = supportedLanguage(tag);
    const q = param ? Number(param.trim().replace(/^q=/i, "")) : 1;
    if (language && q <= 1 && q > weight) {
      result = language;
      weight = q;
    }
  }
  return result;
}
export function requestLanguage(url: URL, headers: Pick<Headers, "get">): Language {
  const saved = headers.get("cookie")?.match(/(?:^|;\s*)bw\.language=(en|zh)(?:;|$)/)?.[1];
  return (
    supportedLanguage(url.searchParams.get("lang")) ??
    supportedLanguage(saved) ??
    browserLanguage(headers.get("accept-language"))
  );
}
