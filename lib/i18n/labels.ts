import type { Teacher } from "../model";
import { preferredZone, zoneLabel } from "../model";
import { vocabulary } from "./vocabulary";
import { errors } from "./errors";
import { captions } from "./captions";

const terms: Readonly<Record<string, string>> = { ...vocabulary, ...captions };
// Only controlled labels are translated. Free-form profile data remains the
// teacher's own text. Never use a translated label as a database or form ID.
export const chinese = (label: string) => (Object.hasOwn(terms, label) ? terms[label] : label);
export const chineseError = (message: string) => {
  if (Object.hasOwn(errors, message)) return errors[message];
  if (message.startsWith("Number must be greater than or equal to "))
    return "输入的数值不能小于 " + message.split(" ").at(-1) + "。";
  if (message.startsWith("Number must be less than or equal to "))
    return "输入的数值不能大于 " + message.split(" ").at(-1) + "。";
  if (message.startsWith("String must contain at least "))
    return "请至少输入 " + message.split(" ")[5] + " 个字符。";
  if (message.startsWith("String must contain at most "))
    return "最多可输入 " + message.split(" ")[5] + " 个字符。";
  return "未能完成操作，请检查填写的内容并重试。";
};

const courseKinds: Record<string, string> = {
  " intensive": "强化课",
  " focus lesson": "专项单节课",
  " practice": "专项训练",
  " sprint": "冲刺课",
};
export function chineseCourse(title: string) {
  for (const [end, kind] of Object.entries(courseKinds)) {
    if (!title.endsWith(end)) continue;
    const base = title.slice(0, -end.length);
    return chinese(base) + kind;
  }
  return chinese(title);
}
export const localizedBio = (p: Pick<Teacher, "bio" | "bioZh">, zh: boolean) =>
  zh && p.bioZh?.trim() ? p.bioZh : p.bio;
const zones: Record<string, string> = {
  UTC: "协调世界时 UTC",
  "Asia/Shanghai": "北京时间（上海）",
  "Asia/Hong_Kong": "香港",
  "Asia/Macau": "澳门",
  "Asia/Taipei": "台北",
  "Asia/Urumqi": "乌鲁木齐",
  "Asia/Singapore": "新加坡",
  "Asia/Tokyo": "东京",
  "Asia/Seoul": "首尔",
  "Asia/Kolkata": "印度（加尔各答）",
  "Asia/Kathmandu": "加德满都",
  "Asia/Dubai": "迪拜",
  "Asia/Manila": "马尼拉",
  "Asia/Bangkok": "曼谷",
  "Asia/Ho_Chi_Minh": "胡志明市",
  "Asia/Kuala_Lumpur": "吉隆坡",
  "America/Chicago": "美国中部（芝加哥）",
  "America/New_York": "美国东部（纽约）",
  "America/Los_Angeles": "美国西部（洛杉矶）",
  "America/Denver": "丹佛",
  "America/Toronto": "多伦多",
  "America/Vancouver": "温哥华",
  "America/Phoenix": "凤凰城",
  "Australia/Sydney": "悉尼",
  "Australia/Melbourne": "墨尔本",
  "Australia/Perth": "珀斯",
  "Australia/Adelaide": "阿德莱德",
  "Australia/Brisbane": "布里斯班",
  "Pacific/Auckland": "奥克兰",
  "Pacific/Honolulu": "檀香山",
  "Europe/London": "英国（伦敦）",
  "Europe/Dublin": "都柏林",
  "Europe/Paris": "巴黎",
  "Europe/Berlin": "柏林",
  "Europe/Madrid": "马德里",
  "Africa/Johannesburg": "约翰内斯堡",
  "Africa/Nairobi": "内罗毕",
};
export function chineseZone(zone: string) {
  const canonical = preferredZone(zone);
  return Object.hasOwn(zones, canonical) ? zones[canonical] : zoneLabel(canonical);
}

// Use only language names the teacher supplied. A translated bio, a flag,
// or a student's interface language is never evidence of a spoken language.
const spokenNames = [
  ["English", "英语", "英文", "英語"],
  [
    "Mandarin",
    "Mandarin Chinese",
    "Chinese Mandarin",
    "中文(普通话)",
    "汉语普通话",
    "普通话",
    "國語",
    "国语",
    "普通話",
    "中文(普通話)",
    "汉语(普通话)",
    "Chinese (Mandarin)",
  ],
  ["Cantonese", "粤语", "广东话", "廣東話", "粵語", "Chinese (Cantonese)", "中文(粤语)"],
  ["Chinese", "中文", "汉语", "漢語"],
  ...[
    "Spanish",
    "Japanese",
    "French",
    "Hindi",
    "Zulu",
    "German",
    "Korean",
    "Portuguese",
    "Arabic",
    "Italian",
    "Russian",
    "Thai",
    "Turkish",
    "Urdu",
    "Vietnamese",
    "Indonesian",
    "Bengali",
    "Malay",
    "Tamil",
    "Punjabi",
    "Polish",
    "Dutch",
    "Filipino",
    "Nepali",
  ].map((language) => [language, chinese(language)]),
];
const fold = (value: string) => value.normalize("NFKC").trim().toLowerCase();
const languageIndex = new Map(
  spokenNames.flatMap((group) => group.map((v) => [fold(v), group] as const)),
);
function spokenEntries(raw: string) {
  return raw
    .split(/[,，、;；/|&]|\s+and\s+/i)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((text) => {
      const name = fold(text);
      const exact = languageIndex.get(name);
      const annotated = !exact && /^(.+?)\s*(\([^()]+\))$/.exec(name);
      const group = exact || (annotated ? languageIndex.get(annotated[1].trim()) : undefined);
      const qualifier = group && annotated ? text.match(/[（(][^()（）]+[)）]$/)?.[0] : undefined;
      return { key: group?.[0] ?? text, group, qualifier };
    });
}
export function spokenKeys(raw: string) {
  return [...new Set(spokenEntries(raw).map(({ key }) => key))];
}
export function languageList(raw: string, zh: boolean) {
  return spokenEntries(raw)
    .map(({ key, qualifier, group }) => {
      const label = zh && group ? chinese(key) : key;
      return qualifier ? label + (zh ? "" : " ") + qualifier : label;
    })
    .join(zh ? "、" : ", ");
}
export const languagesZh = (raw: string) => languageList(raw, true);
export const languagesEn = (raw: string) => languageList(raw, false);

const countries = [
  "United Kingdom",
  "Australia",
  "India",
  "Canada",
  "South Africa",
  "Ireland",
  "United States",
  "China",
  "Singapore",
  "New Zealand",
  "Japan",
  "France",
  "Germany",
  "South Korea",
  "Vietnam",
  "Philippines",
  "Malaysia",
  "Spain",
  "Pakistan",
  "Thailand",
  "Indonesia",
  "Bangladesh",
  "United Arab Emirates",
  "Nepal",
  "Sri Lanka",
];
const countryIndex = new Map(
  countries.flatMap((k) => [k, chinese(k)].map((v) => [fold(v), k] as const)),
);
export const countryKey = (s: string) => countryIndex.get(fold(s)) ?? s;
export const countryLabel = (s: string, zh: boolean) => (zh ? chinese(countryKey(s)) : countryKey(s));

/** Bilingual search always uses the same index, even mid-query. */
export function teacherSearchTerms(teacher: Teacher, fields: string[]) {
  const list = [
    ...fields,
    countryKey(teacher.country),
    teacher.qualification,
    teacher.languages,
    ...teacher.exams,
  ];
  const languageTerms = spokenEntries(teacher.languages).flatMap(({ key, group }) =>
    key === "Mandarin" ? [...group!, "中文", "汉语", "漢語"] : (group ?? [key]),
  );
  return fold([teacher.name, ...list, ...list.map(chinese), ...languageTerms].join(" "));
}
