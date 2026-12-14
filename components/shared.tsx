"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  ClipboardList,
  Heart,
  LoaderCircle,
  RotateCcw,
  Menu,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { agendaGroup } from "@/lib/agenda";
import { clearBookingDraft } from "@/lib/booking-draft";
import { clearTeacherDraft } from "@/lib/teacher-draft";
import { LanguageSwitch, useLanguage } from "./language";
import { type Account, type Catalog, type Goals, type Teacher } from "@/lib/model";

export type SeparateLesson = { reason: string; reasonZh: string; zone: string };
export type Market = Catalog & {
  account: Account | null;
  loading: boolean;
  saved: string[];
  goals: Goals | null;
  now: number;
  zone: string;
  demo: boolean;
  resuming: boolean;
  completed: string[];
  savePractice: (next: string[]) => void;
  offline: boolean;
  go: (page: string, replace?: boolean) => void;
  save: (teacher: Teacher) => void;
  view: (teacher: Teacher) => void;
  book: (
    teacher: Teacher,
    goals?: Goals | null,
    separate?: SeparateLesson,
    courseStart?: number,
  ) => void;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
};
export const MarketContext = createContext<Market | null>(null);
export function useMarket() {
  const context = useContext(MarketContext);
  if (!context) throw new Error("Missing marketplace context");
  return context;
}

export function Logo() {
  const { zh } = useLanguage();

  return (
    <a href="#home" className="logo" aria-label={zh ? "Bandwise 首页" : "Bandwise home"}>
      <img src="/favicon.svg" width="42" height="40" alt="" />
      <span className="wordmark">Bandwise</span>
    </a>
  );
}

export function Header({ page, reset }: { page: string; reset: () => void }) {
  const { tr, zh } = useLanguage();

  const [expanded, setExpanded] = useState(false);
  const { saved, account, demo, go, now } = useMarket();
  const unanswered =
    account?.teaching.filter((item) => agendaGroup(item, now) === "waiting").length ?? 0;
  const needsReply = zh
    ? unanswered + " 条预约待回复"
    : unanswered + (unanswered === 1 ? " request" : " requests") + " awaiting reply";
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setExpanded(false);
  }, [page]);
  useEffect(() => {
    if (!expanded) return;
    const dismiss = (event: Event) => {
      if (!menu.current?.contains(event.target as Node)) setExpanded(false);
    };
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
    };
  }, [expanded]);
  if (demo)
    return (
      <header className="site-header tour-header">
        <div className="wrap bar">
          <div className="tour-brand">
            <Logo />
            <span>{zh ? "演示" : "Demo"}</span>
          </div>
          <nav aria-label={zh ? "演示视角" : "Demo views"}>
            {[
              ["demo", "Student"],
              ["lab", "Match lab"],
              ["teacher-demo", "Teacher"],
            ].map(([route, label]) => (
              <a
                key={route}
                href={"#" + route}
                aria-current={
                  page === route || (route === "teacher-demo" && page === "apply-demo")
                    ? "page"
                    : undefined
                }
              >
                {tr(label)}
              </a>
            ))}
          </nav>
          <div className="tour-actions">
            <LanguageSwitch />
            <button
              className="icon-button"
              title={zh ? "重置演示" : "Reset demo"}
              aria-label={zh ? "重置演示" : "Reset demo"}
              onClick={() => {
                reset();
                window.scrollTo(0, 0);
              }}
            >
              <RotateCcw size={17} />
            </button>
            <button className="subtle" onClick={() => go("home")}>
              <X size={17} />
              {zh ? "退出演示" : "Exit demo"}
            </button>
          </div>
        </div>
      </header>
    );
  return (
    <header className="site-header">
      <div
        className="wrap bar"
        ref={menu}
        onKeyDown={(e) => {
          if (expanded && e.key === "Escape") {
            setExpanded(false);
            menu.current?.querySelector<HTMLButtonElement>(".menu-toggle")?.focus();
          }
        }}
      >
        <Logo />
        <nav
          id="navigation"
          aria-label={zh ? "主导航" : "Main"}
          className={expanded ? "nav expanded" : "nav"}
          onClick={() => setExpanded(false)}
        >
          <a href="#teachers" aria-current={page === "teachers" ? "page" : undefined}>
            {zh ? "找老师" : "Find teachers"}
          </a>
          <a href="#how-it-works">{zh ? "匹配流程" : "How it works"}</a>
          <a href="#teach" className="teacher-link" aria-current={page === "teach" ? "page" : undefined}>
            {zh
              ? account?.application
                ? "教师中心"
                : "成为老师"
              : account?.application
                ? "Teacher space"
                : "Become a teacher"}
            {unanswered > 0 && (
              <>
                <span aria-hidden="true" className="reply-count">
                  {unanswered > 99 ? "99+" : unanswered}
                </span>
                <span className="visually-hidden">{needsReply}</span>
              </>
            )}
          </a>
          <a className="mobile-only" href="#saved">
            {zh ? `收藏的老师（${saved.length}）` : <>Saved teachers ({saved.length})</>}
          </a>
          <a className="mobile-only" href="#demo">
            {zh ? "查看演示" : "Try demo"}
          </a>
          {account?.reviewer && (
            <a className="mobile-only" href="#review">
              {zh ? "审核申请" : "Review applications"}
            </a>
          )}
        </nav>
        <div className="header-actions">
          <LanguageSwitch />
          <a
            href="#saved"
            className="saved-link"
            aria-label={
              zh ? `已收藏 ${saved.length} 位老师` : "Saved teachers, " + saved.length + " saved"
            }
          >
            <Heart size={20} fill={saved.length ? "currentColor" : "none"} />
            <span>
              {zh ? (
                `收藏${saved.length ? " (" + saved.length + ")" : ""}`
              ) : (
                <>Saved{saved.length ? " (" + saved.length + ")" : ""}</>
              )}
            </span>
          </a>
          <a href="#plan" className="button dark compact">
            <ClipboardList size={18} /> {zh ? "我的计划" : "My plan"}
          </a>
          <button
            className={"icon-button menu-toggle" + (unanswered ? " has-requests" : "")}
            aria-controls="navigation"
            aria-expanded={expanded}
            aria-label={
              (zh ? (expanded ? "关闭菜单" : "打开菜单") : expanded ? "Close menu" : "Open menu") +
              (unanswered ? " · " + needsReply : "")
            }
            onClick={(event) => {
              if (!expanded && event.detail === 0) {
                // The mobile links precede the toggle in the document. Move
                // keyboard users directly to the first link when it opens.
                requestAnimationFrame(() =>
                  menu.current?.querySelector<HTMLAnchorElement>(".nav.expanded a")?.focus(),
                );
              }
              setExpanded(!expanded);
            }}
          >
            {expanded ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const { zh } = useLanguage();

  const { account, demo } = useMarket();
  const [show, setShow] = useState(false);
  if (demo)
    return (
      <footer className="footer tour-footer">
        <div className="wrap">
          <p>
            {zh
              ? "仅供演示 · 老师、价格和预约均为模拟数据。"
              : "Demo only · Fictional teachers, sample prices and simulated bookings."}
          </p>
          <a className="text-link" href="#home">
            {zh ? "返回 Bandwise" : "Back to Bandwise"}
          </a>
        </div>
      </footer>
    );
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <Logo />
          <nav aria-label={zh ? "页脚" : "Footer"}>
            <a href="#teachers">{zh ? "找老师" : "Find teachers"}</a>
            <a href="#how-it-works">{zh ? "匹配流程" : "How it works"}</a>
            <a href="#teach">
              {zh
                ? account?.application
                  ? "教师中心"
                  : "成为老师"
                : account?.application
                  ? "Teacher space"
                  : "Become a teacher"}
            </a>
            <a href="#demo">{zh ? "查看演示" : "Try demo"}</a>
            {account?.reviewer && <a href="#review">{zh ? "审核申请" : "Review applications"}</a>}
          </nav>
        </div>
        <div className="footer-bottom">
          <p>
            {zh ? (
              `© ${new Date().getFullYear()} Bandwise 独立雅思备考平台，与雅思考试主办方无隶属关系。`
            ) : (
              <>
                © {new Date().getFullYear()} Bandwise. Independent IELTS preparation. No affiliation with
                the IELTS partners.
              </>
            )}
          </p>
          <div>
            <a href="#faq">{zh ? "常见问题" : "FAQs"}</a>
            <a href="#privacy">{zh ? "隐私说明" : "Privacy"}</a>
            <a href="#terms">{zh ? "使用条款" : "Terms"}</a>
            {account && !demo && (
              <button className="footer-account" onClick={() => setShow(true)}>
                {zh ? "账户" : "Account"}
              </button>
            )}
          </div>
        </div>
      </div>
      {show && account && (
        <Dialog title={zh ? "我的账户" : "Your account"} onClose={() => setShow(false)}>
          <div className="account-dialog">
            <p>
              {zh ? "当前登录账户" : "Signed in as"} <strong>{account.email}</strong>
            </p>
            <p className="fine">
              {zh
                ? "退出登录后，学习计划和收藏的老师仍保存在此浏览器中。如果你使用的是共用设备，请先删除这些信息。"
                : "Your plan and saved teachers stay on this browser when you sign out. Remove them first if you share this device."}
            </p>
            <a
              href={
                "/signout-with-chatgpt?return_to=" + encodeURIComponent("/?lang=" + (zh ? "zh" : "en"))
              }
              target="_top"
              onClick={() => {
                clearTeacherDraft();
                clearBookingDraft();
              }}
              className="button secondary compact"
            >
              {zh ? "退出登录" : "Sign out"}
            </a>
          </div>
        </Dialog>
      )}
    </footer>
  );
}

export function Portrait({
  teacher,
  className = "",
}: {
  teacher: Pick<Teacher, "name" | "portrait" | "photo">;
  className?: string;
}) {
  const i = teacher.portrait;
  return (
    <span className={"portrait " + className} aria-hidden="true">
      {i !== undefined ? (
        <img
          alt=""
          className={"sheet quadrant-" + (i % 4)}
          src={i < 4 ? "/images/teachers-a.webp" : "/images/teachers-b.webp"}
        />
      ) : teacher.photo ? (
        <img alt="" src={teacher.photo} className="headshot" />
      ) : !teacher.name.trim() ? (
        <span className="initials blank-portrait">
          <UserRound strokeWidth={1.5} />
        </span>
      ) : (
        <span
          className="initials"
          data-initials={teacher.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => Array.from(s)[0])
            .join("")}
        />
      )}
    </span>
  );
}

export function Spot({ index, className = "" }: { index: 0 | 1 | 2; className?: string }) {
  return (
    <span className={"spot " + className} aria-hidden="true">
      <img loading="lazy" src="/images/study-steps.webp" alt="" className={"spot-" + index} />
    </span>
  );
}

export function Favorite({ teacher }: { teacher: Teacher }) {
  const { zh } = useLanguage();

  const { save, saved } = useMarket();
  const selected = saved.includes(teacher.id);
  return (
    <button
      type="button"
      className={"favorite icon-button" + (selected ? " selected" : "")}
      aria-pressed={selected}
      aria-label={
        zh
          ? selected
            ? "取消收藏 " + teacher.name
            : "收藏 " + teacher.name
          : selected
            ? "Remove " + teacher.name + " from saved"
            : "Save " + teacher.name
      }
      onClick={() => save(teacher)}
    >
      <Heart size={20} fill={selected ? "currentColor" : "none"} />
    </button>
  );
}

export function StartLink({
  children = "Find my teacher",
  href = "#quiz",
  className = "",
}: {
  children?: ReactNode;
  href?: string;
  className?: string;
}) {
  const { tr, zh } = useLanguage();

  const { resuming } = useMarket();
  return (
    <a href={href} className={"button primary " + className}>
      <Sparkles size={20} strokeWidth={2.1} />
      {resuming && href === "#quiz"
        ? zh
          ? "继续问卷"
          : "Resume quiz"
        : typeof children === "string"
          ? tr(children)
          : children}
    </a>
  );
}

export function Select({ children, className = "", ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={"select-wrap " + className}>
      <select {...props}>{children}</select>
      <ChevronDown size={18} aria-hidden="true" />
    </span>
  );
}

export function Dialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const { zh } = useLanguage();

  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const node = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    node.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      node.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide-dialog" : ""}
      aria-labelledby={id}
      onCancel={(event) => {
        // React propagates cancel through a portal to an underlying quiz dialog.
        // Only the dialog currently receiving Escape should be dismissed.
        event.stopPropagation();
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dialog-box">
        <div className="dialog-bar">
          <h2 id={id}>{title}</h2>
          <LanguageSwitch />
          <button className="icon-button" aria-label={zh ? "关闭" : "Close"} onClick={onClose}>
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Busy({ label = "Loading" }: { label?: string }) {
  const { tr } = useLanguage();

  return (
    <span className="busy" role="status">
      <LoaderCircle size={20} className="spinner" />
      {tr(label)}
    </span>
  );
}
export function InfoLine({ children }: { children: ReactNode }) {
  return (
    <span className="info-line">
      <Check size={17} aria-hidden="true" />
      {children}
    </span>
  );
}
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <BookOpen size={34} color="var(--blue)" />
      <h2>{title}</h2>
      <p>{text}</p>
      {children}
    </div>
  );
}

export function signInLink(page: string, zh: boolean) {
  return (
    "/signin-with-chatgpt?return_to=" + encodeURIComponent("/?lang=" + (zh ? "zh" : "en") + "#" + page)
  );
}

export async function requestJson<T>(
  url: string,
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET",
  body?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    cache: "no-store",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => {
    throw new Error("Couldn’t connect. Check your internet connection and try again.");
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw new Error(
      (data as { error?: string } | null)?.error || "Something went wrong. Please try again.",
    );
  return data as T;
}
