"use client";
import { PublishedReplies } from "./teaching-task";
import { StyleSources } from "./style-sources";
import { useLanguage } from "./language";

import { useMemo, useRef, useState } from "react";
import {
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Heart,
  Languages,
  Search,
  Scale,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { exams, skills, firstName, type Teacher } from "@/lib/model";
import { dimensions, teacherMethods, stageLabels } from "@/lib/learning";
import {
  countryKey,
  countryLabel,
  languageList,
  spokenKeys,
  teacherSearchTerms,
} from "@/lib/i18n/labels";
import { flags } from "@/lib/examples";
import { packageLabel, type RankedTeacher } from "@/lib/match";
import { directoryMatches, teacherOffer } from "@/lib/offers";
import { bookingWindowDays } from "@/lib/schedule";
import { ComparePair } from "./compare";
import { Dialog, Empty, Favorite, Portrait, Select, StartLink, useMarket } from "./shared";

const flagFor = (country: string) => {
  const key = countryKey(country);
  return Object.hasOwn(flags, key) ? flags[key] : undefined;
};
export function TeacherCard({
  teacher,
  fit,
  showLanguages,
}: {
  teacher: Teacher;
  fit?: RankedTeacher | null;
  showLanguages?: boolean;
}) {
  const { tr, zh } = useLanguage();

  const { view } = useMarket();
  return (
    <article className="teacher-card">
      <div className="card-image">
        <Portrait teacher={teacher} />
        <Favorite teacher={teacher} />
      </div>
      <div className="teacher-details">
        {fit !== undefined && (
          <div className={"directory-fit" + (fit ? "" : " outside")}>
            {zh
              ? fit
                ? fit.sessionCount === 1
                  ? "仅限" + tr(fit.coverage[0].skill) + "单节课 · $" + fit.teacher.rate
                  : "匹配度 " + fit.score + "/100 · " + tr(packageLabel(fit))
                : "不符合计划"
              : fit
                ? fit.sessionCount === 1
                  ? fit.coverage[0].skill + " lesson only · $" + fit.teacher.rate
                  : fit.score + "/100 fit · " + packageLabel(fit)
                : "Outside your plan"}
          </div>
        )}
        <div className="teacher-name">
          <h3>
            <button className="cover-link" onClick={() => view(teacher)}>
              {teacher.name}
            </button>
          </h3>
          {flagFor(teacher.country) && (
            <span
              className="country-flag"
              title={countryLabel(teacher.country, zh)}
              role="img"
              aria-label={countryLabel(teacher.country, zh)}
            >
              {flagFor(teacher.country)}
            </span>
          )}
        </div>
        <p className="muted qualification">
          {tr(teacher.qualification)} <span>·</span>{" "}
          {zh ? (
            `${teacher.years} 年教龄`
          ) : (
            <>
              {teacher.years} {teacher.years === 1 ? "year" : "years"} teaching
            </>
          )}
        </p>
        {showLanguages && (
          <p className="spoken-list">
            <Languages aria-hidden="true" size={15} />
            <span>
              <span className="visually-hidden">{zh ? "使用语言 " : "Speaks "}</span>
              {languageList(teacher.languages, zh)}
            </span>
          </p>
        )}
        <div className="tags">
          {teacher.skills.map((skill) => (
            <span key={skill}>{tr(skill)}</span>
          ))}
        </div>
        {fit?.styleMatch && (
          <div className="card-style">
            <Check size={14} />
            {zh
              ? tr(fit.styleMatch.skill) + "教法符合偏好"
              : "Preferred " + fit.styleMatch.skill + " style"}
          </div>
        )}
        <div className="card-price">
          <span>
            <strong>${teacher.rate}</strong> {zh ? "/ 50 分钟" : "/ 50 min"}
          </span>
          <span className="text-link">{zh ? "查看资料" : "View profile"}</span>
        </div>
      </div>
    </article>
  );
}

export function SampleNote() {
  const { zh } = useLanguage();

  return (
    <p className="sample-note">
      {zh
        ? "以下是示例教师资料，供你体验匹配与预约流程。演示不收费。"
        : "These sample profiles illustrate how matching works. You can try booking a lesson without paying."}
    </p>
  );
}

export function Featured() {
  const { zh } = useLanguage();

  const { teachers } = useMarket();
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [start, setStart] = useState(0);
  const rotate = (by: number) => setStart((s) => (s + teachers.length + by) % teachers.length);
  const visible = Array.from(
    { length: Math.min(4, teachers.length) },
    (_, i) => teachers[(start + i) % teachers.length],
  );
  return (
    <section className="featured wrap" aria-labelledby="featured-title">
      <div className="section-top">
        <h2 id="featured-title">
          {teachers[0]?.sample
            ? zh
              ? "示例教师资料"
              : "Meet sample teachers"
            : zh
              ? "认识我们的老师"
              : "Meet our teachers"}
          <svg viewBox="0 0 32 35" fill="none" className="rays" aria-hidden="true">
            <path
              d="M4 16 9 2M13 21 27 9M16 30 30 27"
              stroke="currentColor"
              strokeWidth="3.8"
              strokeLinecap="round"
            />
          </svg>
        </h2>
        <div className="carousel-controls">
          <a className="text-link" href="#teachers">
            {zh ? "查看全部" : "View all"}
            <span>{zh ? "老师" : " teachers"}</span>
          </a>
          {teachers.length > 1 && (
            <div className={"nav-pair count-" + Math.min(teachers.length, 5)}>
              <button
                aria-label={zh ? "上一组老师" : "Previous teachers"}
                onClick={() => rotate(-1)}
                className="icon-button"
              >
                <ChevronLeft size={22} />
              </button>
              <button
                aria-label={zh ? "下一组老师" : "Next teachers"}
                onClick={() => rotate(1)}
                className="icon-button"
              >
                <ChevronRight size={22} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        className="teacher-grid highlights"
        aria-live="polite"
        onTouchStart={(e) => {
          touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          if (!touchStart.current) return;
          const dx = e.changedTouches[0].clientX - touchStart.current.x;
          const dy = e.changedTouches[0].clientY - touchStart.current.y;
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) rotate(dx < 0 ? 1 : -1);
          touchStart.current = null;
        }}
      >
        {visible.map((t) => (
          <TeacherCard teacher={t} key={t.id} />
        ))}
      </div>
      {teachers[0]?.sample && <SampleNote />}
    </section>
  );
}

const pageSize = 12;
function TeacherPages({ teachers, fits }: { teachers: Teacher[]; fits?: Map<string, RankedTeacher> }) {
  const { zh } = useLanguage();

  const [page, setPage] = useState(0);
  const grid = useRef<HTMLDivElement>(null);
  const pages = Math.ceil(teachers.length / pageSize);
  const current = Math.min(page, pages - 1);
  const begin = current * pageSize;
  const move = (index: number) => {
    setPage(index);
    requestAnimationFrame(() => {
      grid.current?.focus({ preventScroll: true });
      grid.current?.scrollIntoView({ block: "start" });
    });
  };
  return (
    <>
      <div
        className="teacher-grid directory-list"
        tabIndex={-1}
        ref={grid}
        role="group"
        aria-label={
          zh
            ? `教师列表 · 第 ${current + 1} 页，共 ${pages} 页`
            : "Teacher results · Page " + (current + 1) + " of " + pages
        }
      >
        {teachers.slice(begin, begin + pageSize).map((t) => (
          <TeacherCard
            showLanguages
            teacher={t}
            key={t.id}
            fit={fits ? (fits.get(t.id) ?? null) : undefined}
          />
        ))}
      </div>
      {pages > 1 && (
        <nav className="teacher-pages" aria-label={zh ? "教师列表分页" : "Teacher pages"}>
          <button
            type="button"
            className="icon-button"
            aria-label={zh ? "上一页" : "Previous page"}
            disabled={!current}
            onClick={() => move(current - 1)}
          >
            <ChevronLeft size={20} />
          </button>
          <span role="status">
            {zh ? (
              `第 ${begin + 1}–${Math.min(begin + pageSize, teachers.length)} 位，共 ${teachers.length} 位`
            ) : (
              <>
                {begin + 1}–{Math.min(begin + pageSize, teachers.length)} of {teachers.length}
              </>
            )}
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label={zh ? "下一页" : "Next page"}
            disabled={current === pages - 1}
            onClick={() => move(current + 1)}
          >
            <ChevronRight size={20} />
          </button>
        </nav>
      )}
    </>
  );
}

export function Directory({ favorites = false }: { favorites?: boolean }) {
  const { tr, zh } = useLanguage();

  const { teachers, saved, go, account, goals, now, busy } = useMarket();
  const ranked = useMemo(
    () =>
      goals
        ? directoryMatches(
            teachers.filter((t) => t.id !== account?.application?.id),
            goals,
            now,
            busy,
          )
        : [],
    [goals, teachers, now, busy, account],
  );
  const position = new Map(ranked.map((m, i) => [m.teacher.id, i]));
  const fits = new Map(ranked.map((m) => [m.teacher.id, m]));
  const [q, setQ] = useState("");
  const [active, setActive] = useState("");
  const [exam, setExam] = useState("");
  const [maximum, setMax] = useState(0);
  const [comparing, setComparing] = useState(false);
  const compareButton = useRef<HTMLButtonElement>(null);
  const [sort, setSort] = useState("");
  const [scope, setScope] = useState("");
  const [spoken, setSpoken] = useState(favorites ? "" : (goals?.spoken ?? ""));
  const teacherLanguages = useMemo(
    () => new Map(teachers.map((t) => [t.id, spokenKeys(t.languages)])),
    [teachers],
  );
  const search = q.normalize("NFKC").toLowerCase().trim();
  const listing = favorites ? teachers.filter((t) => saved.includes(t.id)) : teachers;
  const availableLanguages = [...new Set(listing.flatMap((t) => teacherLanguages.get(t.id) ?? []))].sort(
    (a, b) => tr(a).localeCompare(tr(b), zh ? "zh-CN" : "en"),
  );
  if (spoken && !availableLanguages.includes(spoken)) availableLanguages.push(spoken);
  const visible = listing.filter(
    (t) =>
      (!scope ||
        (scope === "course"
          ? fits.get(t.id)?.canCourse
          : scope === "single"
            ? fits.get(t.id)?.canCourse === false
            : fits.has(t.id))) &&
      (!spoken || teacherLanguages.get(t.id)?.includes(spoken)) &&
      (!active || t.skills.some((s) => s === active)) &&
      (!exam || t.exams.some((e) => e === exam)) &&
      (!maximum || t.rate <= maximum) &&
      (!search ||
        teacherSearchTerms(t, [
          ...t.skills,
          ...(t.expertise ?? []).map((k) => dimensions[k].label),
          ...(t.methods ?? []).map((m) => teacherMethods[m]),
        ]).includes(search)),
  );
  if (goals && sort === "")
    visible.sort((a, b) => (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity));
  if (sort === "price") visible.sort((a, b) => a.rate - b.rate);
  if (sort === "years") visible.sort((a, b) => b.years - a.years);
  const reset = () => {
    setQ("");
    setActive("");
    setExam("");
    setMax(0);
    setSort("");
    setScope("");
    setSpoken("");
  };
  return (
    <div className="wrap directory page-space">
      <div className="page-heading">
        <div>
          <h1>
            {zh
              ? favorites
                ? "收藏的老师"
                : "找雅思老师"
              : favorites
                ? "Saved teachers"
                : "Find an IELTS teacher"}
          </h1>
          <p>
            {zh
              ? favorites
                ? "你在此设备上收藏的老师。"
                : listing[0]?.sample
                  ? "这里展示的是示例老师，你可以对比资料、体验预约。"
                  : "比较老师的教学方式、专长和一对一课程价格。"
              : favorites
                ? "Your shortlist on this device."
                : listing[0]?.sample
                  ? "Explore sample profiles, compare teaching styles and try a booking."
                  : "Compare teaching styles, specializations, and prices for one-to-one lessons."}
          </p>
        </div>
        <div className="directory-actions">
          {visible.length >= 2 && (
            <button
              type="button"
              ref={compareButton}
              className={"button compact " + (goals ? "primary" : "secondary")}
              aria-expanded={comparing}
              onClick={() => setComparing((v) => !v)}
            >
              <Scale size={18} />
              {zh
                ? comparing
                  ? "收起对比"
                  : favorites
                    ? "对比收藏的老师"
                    : "对比老师"
                : comparing
                  ? "Hide comparison"
                  : favorites
                    ? "Compare saved"
                    : "Compare teachers"}
            </button>
          )}
          {goals ? (
            <a className="text-link" href="#plan">
              {zh ? "我的计划" : "My plan"} <ChevronRight size={17} />
            </a>
          ) : (
            <StartLink className="compact">{zh ? "开始匹配" : "Get matched"}</StartLink>
          )}
        </div>
      </div>
      {listing.length > 0 ? (
        <>
          {comparing && visible.length >= 2 && (
            <ComparePair
              listing={visible}
              rank={position}
              close={() => {
                setComparing(false);
                compareButton.current?.focus();
              }}
            />
          )}
          <div className={"filters" + (goals ? " plan-filters" : "")}>
            <label className="search-control">
              <Search size={19} />
              <input
                type="search"
                aria-label={zh ? "搜索老师" : "Search teachers"}
                placeholder={zh ? "姓名、语言或专长" : "Name, language or specialty"}
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </label>
            <Select
              aria-label={zh ? "按单项筛选" : "Filter by skill"}
              value={active}
              onChange={(e) => setActive(e.target.value)}
            >
              <option value="">{zh ? "全部单项" : "All skills"}</option>
              {skills.map((s) => (
                <option key={s} value={s}>
                  {tr(s)}
                </option>
              ))}
            </Select>
            <Select
              aria-label={zh ? "按考试类别筛选" : "Filter by test"}
              value={exam}
              onChange={(e) => setExam(e.target.value)}
            >
              <option value="">{zh ? "全部类别" : "All tests"}</option>
              {exams.map((s) => (
                <option key={s} value={s}>
                  {tr(s)}
                </option>
              ))}
            </Select>
            <Select
              aria-label={zh ? "单节课最高价格" : "Maximum lesson price"}
              value={maximum}
              onChange={(e) => setMax(Number(e.target.value))}
            >
              <option value="0">{zh ? "不限价格" : "Any price"}</option>
              {[25, 35, 45].map((n) => (
                <option key={n} value={n}>
                  {zh ? `不超过 $${n}` : <>Up to ${n}</>}
                </option>
              ))}
            </Select>
            <Select
              className="spoken-filter"
              aria-label={zh ? "按老师使用的语言筛选" : "Filter by spoken language"}
              value={spoken}
              onChange={(e) => setSpoken(e.target.value)}
            >
              <option value="">{zh ? "不限语言" : "Any language"}</option>
              {availableLanguages.map((name) => (
                <option key={name} value={name}>
                  {tr(name)}
                </option>
              ))}
            </Select>
            {goals && (
              <Select
                aria-label={zh ? "按计划匹配情况筛选" : "Filter by plan fit"}
                value={scope}
                onChange={(e) => setScope(e.target.value)}
              >
                <option value="">{zh ? "全部选项" : "All options"}</option>
                <option value="match">{zh ? "符合我的计划" : "Fits my plan"}</option>
                <option value="course">
                  {zh
                    ? ranked.some((m) => m.canCourse && m.sessionCount < m.suggestedLessons)
                      ? "冲刺课"
                      : "完整课程"
                    : ranked.some((m) => m.canCourse && m.sessionCount < m.suggestedLessons)
                      ? "Sprint"
                      : "Full course"}
                </option>
                <option value="single">{zh ? "仅限单节课" : "Single only"}</option>
              </Select>
            )}
          </div>
          <div className="directory-row">
            <div className="row">
              <strong role="status">
                {zh ? (
                  `${visible.length} 位老师`
                ) : (
                  <>
                    {visible.length} {visible.length === 1 ? "teacher" : "teachers"}
                  </>
                )}
              </strong>
              {(q || exam || active || maximum > 0 || scope || spoken) && (
                <button className="text-link" onClick={reset}>
                  <X size={15} /> {zh ? "清除筛选" : "Clear filters"}
                </button>
              )}
            </div>
            <div className="sort">
              <SlidersHorizontal size={16} />
              <Select
                aria-label={zh ? "教师排序" : "Sort teachers"}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="">
                  {zh ? (goals ? "匹配度优先" : "推荐顺序") : goals ? "My best matches" : "Featured"}
                </option>
                {goals && <option value="featured">{zh ? "推荐顺序" : "Featured"}</option>}
                <option value="price">{zh ? "价格从低到高" : "Lowest price"}</option>
                <option value="years">{zh ? "教龄从长到短" : "Most experience"}</option>
              </Select>
            </div>
          </div>
          {visible.length ? (
            <TeacherPages
              key={JSON.stringify([q, active, exam, maximum, sort, scope, spoken])}
              teachers={visible}
              fits={goals ? fits : undefined}
            />
          ) : (
            <Empty
              title={zh ? "暂无符合条件的老师" : "No matches with these filters"}
              text={
                zh
                  ? "试试减少筛选条件，或检查搜索关键词。"
                  : "Try removing a filter or checking the spelling of your search."
              }
            >
              <button className="button primary" onClick={reset}>
                {zh ? "清除筛选" : "Clear filters"}
              </button>
            </Empty>
          )}
          {listing[0]?.sample && <SampleNote />}
        </>
      ) : (
        <Empty
          title={
            zh
              ? favorites
                ? "还没有收藏老师"
                : "暂无教师资料"
              : favorites
                ? "Start a shortlist"
                : "No profiles available"
          }
          text={
            zh
              ? favorites
                ? "点击老师照片上的爱心，即可将资料保存在这里。"
                : "新老师通过审核后会在这里展示。"
              : favorites
                ? "Tap the heart on a teacher’s photo to save their profile here."
                : "New profiles will appear after they are reviewed."
          }
        >
          <button className="button primary" onClick={() => go(favorites ? "teachers" : "home")}>
            {favorites ? (
              <>
                <Heart size={18} /> {zh ? "浏览老师" : "Browse teachers"}
              </>
            ) : zh ? (
              "返回首页"
            ) : (
              "Back to home"
            )}
          </button>
        </Empty>
      )}
    </div>
  );
}

export function ProfileDialog({
  teacher,
  onClose,
  preview = false,
  useCalendar = false,
  heldStart,
  returnLabel,
}: {
  teacher: Teacher;
  onClose: () => void;
  preview?: boolean;
  useCalendar?: boolean;
  heldStart?: number;
  returnLabel?: string;
}) {
  const { localeSlot, teacherBio, tr, zh } = useLanguage();

  const { book, now, zone, busy, demo, goals, account } = useMarket();
  const [separate, setSeparate] = useState(false);
  const offer = useMemo(
    () =>
      teacherOffer(
        teacher,
        preview ? null : goals,
        now,
        preview && !useCalendar ? {} : heldStart ? { [teacher.id]: [heldStart] } : busy,
        zone,
        preview ? undefined : account?.application?.id,
        zh,
      ),
    [teacher, goals, now, busy, zone, account, preview, useCalendar, heldStart, zh],
  );
  const { match: matched, mine, reason, independent, suggestion } = offer;
  const displayZone = preview ? zone : (goals?.zone ?? zone);
  const outside = !!reason && !matched && !mine;
  const shownTime = separate ? independent : suggestion;
  return (
    <Dialog
      title={
        zh ? (preview ? "学生视角预览" : "教师资料") : preview ? "Student preview" : "Teacher profile"
      }
      onClose={onClose}
      wide
    >
      <div className="profile">
        <div className="profile-info">
          <div className="profile-portrait">
            <Portrait teacher={teacher} />
            {!demo && !preview && <Favorite teacher={teacher} />}
          </div>
          <div>
            <span className="small-label">
              {zh
                ? preview
                  ? "资料预览"
                  : teacher.sample
                    ? "示例老师"
                    : "雅思老师"
                : preview
                  ? "Profile preview"
                  : teacher.sample
                    ? "Sample teacher"
                    : "IELTS teacher"}
            </span>
            <h2>{teacher.name}</h2>
            <p className="muted">
              {zh ? (
                `${flagFor(teacher.country) ?? ""} ${countryLabel(teacher.country, zh)}`
              ) : (
                <>
                  {flagFor(teacher.country)} {countryLabel(teacher.country, zh)}
                </>
              )}
            </p>
            <div className="tags">
              {teacher.skills.map((s) => (
                <span key={s}>{tr(s)}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="profile-facts">
          <span>
            <GraduationCap />
            {tr(teacher.qualification)}
          </span>
          <span>
            <BadgeCheck />
            {zh ? (
              `${teacher.years} 年教龄`
            ) : (
              <>
                {teacher.years} {teacher.years === 1 ? "year" : "years"} teaching
              </>
            )}
          </span>
          <span>
            <Languages />
            {languageList(teacher.languages, zh)}
          </span>
        </div>
        <h3>
          {zh ? `跟 ${firstName(teacher.name)} 上课` : <>Lessons with {firstName(teacher.name)}</>}
        </h3>
        <p>{teacherBio(teacher)}</p>
        {teacher.demonstrations?.length ? (
          <PublishedReplies profile={teacher} preview={preview} sample={teacher.sample} />
        ) : (
          <p className="reply-origin">
            {zh
              ? "暂无讲解示例，暂不参与教法示例加分。"
              : "No teaching reply yet. This profile earns no sample-based style points."}
          </p>
        )}
        {teacher.expertise?.length || teacher.methods?.length || teacher.levels?.length ? (
          <>
            <h3 className="declared-teaching">{zh ? "老师填写的教学信息" : "Listed by the teacher"}</h3>
            <dl className="approach-list">
              {!!teacher.expertise?.length && (
                <div>
                  <dt>{zh ? "教学专长" : "Specialties"}</dt>
                  <dd>{teacher.expertise.map((t) => tr(dimensions[t].label)).join(" · ")}</dd>
                </div>
              )}
              {!!teacher.methods?.length && (
                <div>
                  <dt>{zh ? "反馈方式" : "Feedback"}</dt>
                  <dd>{teacher.methods.map((m) => tr(teacherMethods[m])).join(" · ")}</dd>
                </div>
              )}
              {!!teacher.levels?.length && (
                <div>
                  <dt>{zh ? "适合的起点分数" : "Starting bands"}</dt>
                  <dd>{teacher.levels.map((l) => tr(stageLabels[l])).join(" · ")}</dd>
                </div>
              )}
            </dl>
          </>
        ) : null}
        <StyleSources />
        {matched && (
          <div className="profile-fit">
            <strong>
              {zh ? (
                `${offer.goals?.lessonFocus ? tr(offer.goals.lessonFocus) + "单节课" : "你的计划"}匹配度 ${matched.score}/100`
              ) : (
                <>
                  {matched.score}/100 fit for{" "}
                  {offer.goals?.lessonFocus ? "one " + offer.goals.lessonFocus + " lesson" : "your plan"}
                </>
              )}
            </strong>
            {reason && (
              <p>
                {zh ? (
                  `${reason} 你可以在预算内先试一节课。`
                ) : (
                  <>{reason} You can try one lesson within your budget.</>
                )}
              </p>
            )}
            {matched.canCourse && (
              <p>
                {zh ? (
                  `${tr(packageLabel(matched))} · ${matched.sessionCount} 节共 $${matched.courseTotal}。`
                ) : (
                  <>
                    {packageLabel(matched)} · ${matched.courseTotal} for {matched.sessionCount} lessons.
                  </>
                )}
              </p>
            )}
            <p>{zh ? `${matched.reasons.join("。")}。` : <>{matched.reasons.join(". ")}.</>}</p>
            {!!matched.caveats.length && <p>{matched.caveats.join(" ")}</p>}
          </div>
        )}
        <div className="row test-list">
          {teacher.exams.map((s) => (
            <span key={s}>
              <Check size={16} /> {zh ? `雅思${tr(s)}` : <>IELTS {s}</>}
            </span>
          ))}
        </div>
        {!mine && (!outside || separate) && (
          <div className="next-slot">
            <CalendarDays size={22} />
            <div>
              <strong>
                {zh
                  ? separate
                    ? "独立预约"
                    : "建议时间"
                  : separate
                    ? "Separate lesson"
                    : "Suggested time"}
              </strong>
              <p>
                {shownTime
                  ? localeSlot(shownTime, displayZone)
                  : zh
                    ? `未来 ${bookingWindowDays} 天暂无空位`
                    : `No openings in the next ${bookingWindowDays} days`}
              </p>
            </div>
          </div>
        )}
        {outside && (
          <div className="profile-limits" role="status">
            <strong>{zh ? "不符合你的计划" : "Outside your plan"}</strong>
            <p>{reason}</p>
            {separate ? (
              <p>
                {zh ? (
                  `以下为单独预约的全部可用时间，每节 $${teacher.rate}。你的计划和预算不会改变，问卷答案也不会分享给老师。`
                ) : (
                  <>
                    You’re viewing all available times for a separate ${teacher.rate} lesson. Your plan
                    and spending limits stay unchanged. Your quiz answers won’t be shared.
                  </>
                )}
              </p>
            ) : (
              <p>
                {zh ? "可前往" : <>Review your limits in </>}
                <a className="text-link" href="#plan">
                  {zh ? "我的计划" : "My plan"}
                </a>
                {zh
                  ? independent
                    ? "检查条件，或单独预约一节课。"
                    : "检查条件。"
                  : independent
                    ? " or explore a separate lesson."
                    : "."}
              </p>
            )}
          </div>
        )}
      </div>
      <div className="dialog-bottom">
        <div className="price">
          <strong>${teacher.rate}</strong> {zh ? "/ 50 分钟" : "/ 50 min"}
        </div>
        {preview ? (
          <button className="button primary" onClick={onClose}>
            {returnLabel ?? (zh ? "返回申请" : "Back to application")}
          </button>
        ) : mine ? (
          <a href="#teach" className="button secondary">
            {zh ? "教师中心" : "Teacher space"}
          </a>
        ) : outside && !separate ? (
          <button className="button secondary" onClick={() => setSeparate(true)} disabled={!independent}>
            {zh
              ? independent
                ? "查看其他时间"
                : "暂无空位"
              : independent
                ? "View other times"
                : "No openings"}
          </button>
        ) : (
          <button
            disabled={!shownTime}
            className="button primary"
            onClick={() =>
              book(
                teacher,
                offer.goals,
                separate
                  ? {
                      reason: zh
                        ? teacherOffer(teacher, goals, now, busy, zone, account?.application?.id).reason
                        : reason,
                      reasonZh: zh
                        ? reason
                        : teacherOffer(teacher, goals, now, busy, zone, account?.application?.id, true)
                            .reason,
                      zone: displayZone,
                    }
                  : undefined,
              )
            }
          >
            {zh
              ? separate
                ? "单独预约"
                : teacher.sample
                  ? "体验预约"
                  : "选择时间"
              : separate
                ? "Book separately"
                : teacher.sample
                  ? "Try booking"
                  : "Choose a time"}
          </button>
        )}
      </div>
    </Dialog>
  );
}
