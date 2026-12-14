"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Language } from "@/lib/i18n/locale";
import { LanguageProvider, useLanguage } from "./language";
import { Check, X } from "lucide-react";
import type { StylePreference } from "@/lib/teaching-samples";
import { demoTeacherId } from "@/lib/teacher-onboarding";
import type { PracticeDraft, TeacherDraft } from "@/lib/teacher-draft";
import { readDraft, storeDraft, type QuizDraft } from "@/lib/quiz-draft";
import { clearBookingDraft, takeBookingDraft } from "@/lib/booking-draft";
import { goalSchema } from "@/lib/validation";
import { BookingDialog, type BookingChoice } from "@/components/booking";
import { Quiz } from "@/components/quiz";
import { Information } from "@/components/information";
import { Reservations } from "@/components/reservations";
import { Home } from "@/components/home";
import { Directory, ProfileDialog } from "@/components/teachers";
import { Busy, Footer, Header, MarketContext, requestJson, type Market } from "@/components/shared";
import { firstCase } from "@/lib/experiment";
import { examples } from "@/lib/examples";
import { agendaGroup } from "@/lib/agenda";
import {
  browserZone,
  demoGoals,
  generalZone,
  type Account,
  type DemoLesson,
  type Catalog,
  type Goals,
  type Teacher,
} from "@/lib/model";

function UnavailableView() {
  const { zh } = useLanguage();
  return (
    <div className="wrap empty" role="alert">
      <p>
        {zh
          ? "页面加载失败。请检查网络连接，然后重新加载。"
          : "This page couldn’t load. Check your connection and reload."}
      </p>
      <button className="button primary compact" onClick={() => window.location.reload()}>
        {zh ? "重新加载" : "Reload page"}
      </button>
    </div>
  );
}

// Keep the landing page and quiz ready immediately. The standalone build
// bundles these imports into its one HTML file, so they work offline too.
function onDemand<P extends object>(load: () => Promise<(props: P) => ReactNode>) {
  const View = lazy(async () => {
    try {
      return { default: await load() };
    } catch {
      return { default: UnavailableView };
    }
  });
  return function DeferredView(props: P) {
    return (
      <Suspense
        fallback={
          <div className="wrap page-space">
            <Busy />
          </div>
        }
      >
        <View {...props} />
      </Suspense>
    );
  };
}

const StudyPlan = onDemand(async () => (await import("./study")).StudyPlan);
const Demo = onDemand(async () => (await import("./study")).Demo);
const TeacherDemo = onDemand(async () => (await import("./teacher-demo")).TeacherDemo);
const RegistrationDemo = onDemand(async () => (await import("./registration-demo")).RegistrationDemo);
const DemoRequest = onDemand(async () => (await import("./teacher-demo")).DemoRequest);
const Teach = onDemand(async () => (await import("./teaching")).Teach);
const Review = onDemand(async () => (await import("./teaching")).Review);
const Lab = onDemand(async () => (await import("./lab")).Lab);

const isTour = (page: string) =>
  page === "demo" || page === "lab" || page === "teacher-demo" || page === "apply-demo";
// The presenter guides replay the same fictional calendar as the proposal.
// Never apply this clock to the student's own plan or a live booking.
const proposalTime = Date.parse("2026-12-13T12:00:00+08:00");
const proposalZone = "Asia/Singapore";
const titles: Record<string, string> = {
  home: "Find your IELTS teacher",
  teachers: "Find teachers",
  feedback: "Compare IELTS teacher feedback",
  quiz: "Matching quiz",
  saved: "Saved teachers",
  plan: "My study plan",
  demo: "Student demo",
  lab: "Match lab",
  "teacher-demo": "Teacher demo",
  "apply-demo": "Teacher demo",
  review: "Teacher applications",
  teach: "Teach with Bandwise",
  privacy: "Your privacy",
  terms: "Lessons and booking terms",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem("bw." + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, data: unknown) {
  try {
    window.localStorage.setItem("bw." + key, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export default function Marketplace({
  initialLanguage,
  ...props
}: {
  offline?: boolean;
  initial?: Catalog | null;
  initialLanguage?: Language;
}) {
  return (
    <LanguageProvider initial={initialLanguage}>
      <MarketplaceSurface {...props} />
    </LanguageProvider>
  );
}
function MarketplaceSurface({
  offline = false,
  initial = null,
}: {
  offline?: boolean;
  initial?: Catalog | null;
}) {
  const { problemText, tr, zh } = useLanguage();

  const [page, setPage] = useState("home");
  const [catalog, setCatalog] = useState<Catalog>(initial ?? { teachers: [], busy: {} });
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(!offline);
  const [resumeProblem, setResumeProblem] = useState("");
  const [preview, setPreview] = useState<DemoLesson | null>(null);
  const [applicationDemo, setApplicationDemo] = useState<PracticeDraft | null>(null);
  const [newTeacherDraft, setNewTeacherDraft] = useState<TeacherDraft | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState<string[]>([]);
  const [completed, setCompleted] = useState<string[]>([]);
  const [trialProgress, setTrialProgress] = useState<string[]>([]);
  const [plan, setPlan] = useState<Goals | null>(null);
  const [startStyle, setStartStyle] = useState<StylePreference>();
  const [draft, setDraft] = useState<QuizDraft | null>(null);
  const updateDraft = useCallback((next: QuizDraft | null) => {
    setDraft(next);
    return storeDraft(next);
  }, []);
  const [zone, setZone] = useState(generalZone);
  const [now, setNow] = useState(0);
  const [guided, setGuided] = useState(false);
  const [labChoice, setLabChoice] = useState(firstCase);
  const [simulation, setSimulation] = useState<Teacher[]>(examples);
  const [sample, setSample] = useState<Goals | null>(null);
  const [profile, setProfile] = useState<Teacher | null>(null);
  const [booking, setBooking] = useState<BookingChoice | null>(null);
  const [replay, setReplay] = useState(0);
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const version = useRef(0);
  const demo = isTour(page);
  const presenting = demo && guided;
  const demoZone = presenting ? proposalZone : zone;
  const resetTour = useCallback(() => {
    setLabChoice(firstCase);
    setSimulation(examples);
    setSample(null);
    setApplicationDemo(null);
    setNewTeacherDraft(null);
    setPreview(null);
    setTrialProgress([]);
    setReplay((r) => r + 1);
  }, []);
  const go = useCallback((next: string, replace = false) => {
    if (replace) {
      window.history.replaceState(null, "", "#" + next);
      window.dispatchEvent(new Event("hashchange"));
    } else if (window.location.hash === "#" + next) window.dispatchEvent(new Event("hashchange"));
    else window.location.hash = next;
  }, []);
  const notify = useCallback((text: string) => {
    clearTimeout(timer.current);
    setMessage(text);
    timer.current = setTimeout(() => setMessage(""), 2900);
  }, []);
  const synchronize = useCallback(
    async (initialCatalog?: Catalog | null) => {
      if (offline) return;
      const id = ++version.current;
      try {
        const [c, a] = await Promise.all([
          initialCatalog ?? requestJson<Catalog>("/api/catalog"),
          requestJson<{ account: Account | null }>("/api/account"),
        ]);
        if (id === version.current) {
          setCatalog(c);
          setAccount(a.account);
          setError("");
        }
      } catch (e) {
        if (id === version.current) setError((e as Error).message);
      } finally {
        if (id === version.current) setLoading(false);
      }
    },
    [offline],
  );
  const refresh = useCallback(() => synchronize(), [synchronize]);
  useEffect(() => {
    setZone(browserZone());
    setNow(Date.now());
    const saved = read<unknown>("saved", []);
    if (Array.isArray(saved)) setSaved(saved.filter((v) => typeof v === "string"));
    const last = read<Goals | null>("plan", null);
    const parsed = goalSchema.safeParse(last);
    const active = parsed.success && !parsed.data.lessonFocus ? parsed.data : null;
    setPlan(active);
    setDraft(readDraft(active));
    const marks = read<unknown>("practice", []);
    if (active && Array.isArray(marks))
      setCompleted(marks.filter((id) => typeof id === "string" && id.length <= 160).slice(-256));
    const navigate = () => {
      const route = window.location.hash.substring(1) || "home";
      setGuided(new URLSearchParams(window.location.search).get("replay") === "proposal");
      clearTimeout(timer.current);
      setMessage("");
      setProfile(null);
      setBooking(null);
      setResumeProblem("");
      setPage(route);
      if (route !== "quiz") setStartStyle(undefined);
      if (!isTour(route)) {
        setApplicationDemo(null);
        setNewTeacherDraft(null);
        setSample(null);
        setPreview(null);
        setLabChoice(firstCase);
        setTrialProgress([]);
        setSimulation(examples);
      }
      setNow(Date.now());
      if (route !== "main") window.scrollTo(0, 0);
    };
    navigate();
    const updateNow = setInterval(() => setNow(Date.now()), 60000);
    window.addEventListener("hashchange", navigate);
    void synchronize(initial);
    return () => {
      window.removeEventListener("hashchange", navigate);
      clearTimeout(timer.current);
      clearInterval(updateNow);
    };
  }, [synchronize, initial]);

  // Refresh status after a learner or teacher returns from another tab.
  // Never interrupt a form, confirmation or the stand-alone walkthrough.
  useEffect(() => {
    if (offline || demo || !account || loading) return;
    let hiddenAt = 0;
    const visibility = () => {
      if (document.hidden) {
        hiddenAt = Date.now();
        return;
      }
      if (
        hiddenAt &&
        Date.now() - hiddenAt >= 30000 &&
        !document.querySelector("dialog[open],.teach-form,.decision-confirm,.quiz-card")
      ) {
        setNow(Date.now());
        void refresh();
      }
      hiddenAt = 0;
    };
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, [account, offline, demo, loading, refresh]);

  useEffect(() => {
    document.title = "Bandwise | " + tr(titles[page] ?? titles.home);
  }, [page, tr]);
  useEffect(() => {
    if (page === "how-it-works" || page === "faq" || page === "feedback") {
      const target = document.getElementById(page);
      if (target) {
        target.tabIndex = -1;
        target.focus({ preventScroll: true });
        target.scrollIntoView();
      }
    } else if (page !== "quiz" && page !== "home") {
      document.querySelector("main")?.focus({ preventScroll: true });
    }
  }, [page]);

  useEffect(() => {
    if (!account || demo || loading) return;
    const result = takeBookingDraft(catalog.teachers, plan, account.application?.id);
    if (!result) return;
    if (result.error) {
      setResumeProblem(result.error);
      return;
    }
    setBooking({
      ...result,
      separate: result.separate
        ? {
            zone: result.resume.zone,
            reason: "You chose an independent lesson before signing in.",
            reasonZh: "你在登录前选择了单独预约。",
          }
        : undefined,
    });
  }, [account, demo, loading, catalog, plan]);
  const teachers = demo ? simulation : !catalog.teachers.length ? examples : catalog.teachers;
  const visibleSaved = saved.filter((id) => teachers.some((t) => t.id === id));
  const save = (teacher: Teacher) => {
    const removing = saved.includes(teacher.id);
    const updated = removing ? saved.filter((t) => t !== teacher.id) : [...saved, teacher.id];
    setSaved(updated);
    const ok = write("saved", updated);
    notify(
      !ok
        ? "Saved for this visit only"
        : removing
          ? "Removed from saved teachers"
          : "Added to saved teachers",
    );
  };
  const busy = useMemo(() => {
    if (demo || offline || !catalog.teachers.length) return {};
    if (!account) return catalog.busy;
    const own = [...account.bookings, ...account.teaching]
      .filter((r) => agendaGroup(r, now) !== "history")
      .map((r) => r.starts);
    if (!own.length) return catalog.busy;
    return Object.fromEntries(
      catalog.teachers.map((t) => [t.id, [...own, ...(catalog.busy[t.id] ?? [])]]),
    );
  }, [account, demo, offline, catalog, now]);
  const market: Market = {
    teachers,
    busy,
    account: demo ? null : account,
    loading,
    saved: demo ? [] : visibleSaved,
    resuming: !!draft && !demo,
    completed: demo ? trialProgress : completed,
    savePractice: (ids) => {
      const next = [...new Set(ids)].slice(-256);
      if (demo) setTrialProgress(next);
      else {
        setCompleted(next);
        if (!write("practice", next)) notify("Practice saved for this visit only.");
      }
    },
    zone,
    now: presenting ? proposalTime : now,
    demo,
    offline,
    goals: demo ? (sample ?? { ...demoGoals, zone: demoZone }) : plan,
    notify,
    refresh,
    go,
    save,
    view: setProfile,
    book: (teacher, goals = null, separate, courseStart) => {
      setProfile(null);
      setBooking({ teacher, goals, separate, courseStart });
    },
  };
  const finishQuiz = (value: Goals) => {
    updateDraft(null);
    setPlan(value);
    const stored = write("plan", value);
    go("plan", true);
    if (!stored) notify("This plan is only available during this visit.");
  };
  return (
    <MarketContext.Provider value={market}>
      <a
        href="#main"
        className="skip"
        onClick={(e) => {
          e.preventDefault();
          document.querySelector("main")?.focus();
        }}
      >
        {zh ? "跳到主要内容" : "Skip to content"}
      </a>
      <Header page={page} reset={resetTour} />
      {error && !demo && (
        <div className="error-bar" role="alert">
          {problemText(error) + " "}
          <button className="text-link" onClick={refresh}>
            {zh ? "重试" : "Retry"}
          </button>
        </div>
      )}
      {resumeProblem && !demo && (
        <div className="error-bar" role="alert">
          {problemText(resumeProblem)}{" "}
          <button className="text-link" onClick={() => setResumeProblem("")}>
            {zh ? "关闭提示" : "Dismiss"}
          </button>
        </div>
      )}
      <main id="main" tabIndex={-1}>
        {presenting && (
          <div className="replay-clock">
            {zh
              ? "提案演示 · 模拟时间为 2026 年 12 月 13 日新加坡时间中午 12 点"
              : "Proposal demo · Simulated time is noon in Singapore on 13 Dec 2026"}
          </div>
        )}
        {page === "teachers" || page === "saved" ? (
          <Directory key={page} favorites={page === "saved"} />
        ) : page === "quiz" ? (
          <Quiz
            initial={plan}
            startStyle={startStyle}
            draft={draft}
            persist={updateDraft}
            onComplete={finishQuiz}
            onExit={() => go(plan ? "plan" : "home", true)}
          />
        ) : page === "lab" ? (
          <Lab
            zone={demoZone}
            selection={labChoice}
            change={setLabChoice}
            open={(goal, teachers) => {
              setSimulation((entries) => [
                ...teachers,
                ...entries.filter((t) => t.id === demoTeacherId),
              ]);
              setPreview(null);
              setSample(goal);
              go("demo");
            }}
          />
        ) : page === "demo" ? (
          <Demo
            key={replay}
            startWithPlan={!!sample}
            goals={market.goals!}
            onChange={setSample}
            booked={!!preview}
            activeLesson={preview?.status === "accepted" || preview?.status === "requested"}
          >
            {preview && <DemoRequest booking={preview} update={setPreview} />}
          </Demo>
        ) : page === "apply-demo" ? (
          <RegistrationDemo
            key={replay}
            draft={newTeacherDraft}
            onDraft={setNewTeacherDraft}
            addTeacher={(teacher) => {
              setSimulation((entries) => [...entries.filter((t) => t.id !== teacher.id), teacher]);
              if (!sample) setSample(market.goals!);
              if (applicationDemo?.teacherId === teacher.id) setApplicationDemo(null);
            }}
          />
        ) : page === "teacher-demo" ? (
          <TeacherDemo
            key={replay}
            draft={applicationDemo}
            hasNewDraft={!!newTeacherDraft}
            onDraft={setApplicationDemo}
            updateTeacher={(id, changes) => {
              setSimulation((entries) => entries.map((t) => (t.id === id ? { ...t, ...changes } : t)));
              if (id === demoTeacherId)
                setNewTeacherDraft((prev) =>
                  prev ? { ...prev, profile: { ...prev.profile, ...changes } } : null,
                );
            }}
            booking={preview}
            update={(lesson) => {
              if (!sample) setSample(market.goals!);
              setPreview(lesson);
            }}
          />
        ) : page === "teach" ? (
          <Teach />
        ) : page === "review" ? (
          <Review />
        ) : page === "privacy" || page === "terms" ? (
          <Information privacy={page === "privacy"} payments={!!account?.payments} />
        ) : page === "plan" ? (
          <StudyPlan
            goals={plan}
            activeLesson={account?.bookings.some((r) => agendaGroup(r, now) !== "history")}
            change={(value) => {
              updateDraft(null);
              setPlan(value);
              if (!write("plan", value)) notify("This plan is only available during this visit.");
            }}
            edit={() => go("quiz")}
            clear={() => {
              updateDraft(null);
              clearBookingDraft();
              setPlan(null);
              setCompleted([]);
              write("practice", []);
              write("plan", null);
              go("plan", true);
            }}
          >
            <Reservations />
          </StudyPlan>
        ) : (
          <Home
            onStyle={(style) => {
              setStartStyle(style);
              go("quiz");
            }}
          />
        )}
      </main>
      <Footer />
      {profile && <ProfileDialog teacher={profile} onClose={() => setProfile(null)} />}
      {booking && (
        <BookingDialog
          onPracticeBooking={setPreview}
          choice={booking}
          onClose={() => setBooking(null)}
          replay={() => {
            setBooking(null);
            resetTour();
            window.scrollTo(0, 0);
          }}
        />
      )}
      {message && (
        <div className="toast" role="status">
          <Check size={18} />
          {tr(message)}
          <button aria-label={zh ? "关闭提示" : "Dismiss"} onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}
    </MarketContext.Provider>
  );
}
