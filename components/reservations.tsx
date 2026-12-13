"use client";
import { useLanguage } from "./language";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarPlus,
  CircleAlert,
  Mail,
  RefreshCw,
  CreditCard,
  Clock3,
  MessageSquareText,
  BookOpenCheck,
  Inbox,
} from "lucide-react";
import { type Reservation, examLabel, focusLabel, bandLabel } from "@/lib/model";
import { type Decision, expiresAt } from "@/lib/reservations";
import { CourseDates } from "./course-dates";
import { inTeachingHours, lessonTime } from "@/lib/schedule";
import { reviewDates } from "@/lib/course-calendar";
import { agendaFor, currentBooking, type AgendaFilter } from "@/lib/agenda";
import { Practice } from "./practice";
import { LessonNote } from "./lesson-note";
import { hasContact } from "@/lib/lesson-note";
import { LearningBrief, LessonFeedback } from "./lesson-feedback";
import { Busy, requestJson, signInLink, useMarket } from "./shared";

function calendarEvent(r: Reservation, zh: boolean) {
  const utc = (t: number) => new Date(t).toISOString().replaceAll(/[-:]/g, "").replace(".000", "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Bandwise//Lessons//EN",
    "BEGIN:VEVENT",
    "UID:" + r.id + "@bandwise",
    "DTSTAMP:" + utc(Date.now()),
    "DTSTART:" + utc(r.starts),
    "DTEND:" + utc(r.starts + lessonTime),
    zh ? "SUMMARY:Bandwise 雅思课程" : "SUMMARY:Bandwise IELTS lesson",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(lines.join("\r\n") + "\r\n");
}
const labels = {
  requested: "Awaiting teacher",
  accepted: "Accepted",
  checkout: "Checkout open",
  paid: "Paid",
  declined: "Declined",
  cancelled: "Cancelled",
  expired: "Expired",
};

export function ReservationCard({
  r: item,
  teaching,
  afterDecision,
  practice,
}: {
  r: Reservation;
  teaching: boolean;
  afterDecision?: (id: string) => void;
  practice?: (action: Decision, note?: string) => void;
}) {
  const {
    courseLabel,
    localeDate,
    localeBand,
    localeExam,
    localeFocus,
    localeSlot,
    problemText,
    tr,
    zh,
  } = useLanguage();

  const { zone: browserZone, account, now, refresh, teachers, busy } = useMarket();
  const r = currentBooking(item, now);
  const studentZone = r.displayZone ?? r.goals?.zone;
  const zone = teaching ? browserZone : (studentZone ?? browserZone);
  const otherZone = teaching ? studentZone : browserZone;
  const profile =
    teaching && !practice ? account?.application?.profile : teachers.find((t) => t.id === r.teacherId);
  const proposals = r.proposedStarts;
  const activeCourse =
    !!proposals &&
    proposals.length === r.lessons &&
    ["requested", "accepted", "checkout", "paid"].includes(r.status);
  const conflicts = useMemo(
    () =>
      activeCourse && profile && proposals && r.goals
        ? reviewDates(profile, r.goals, proposals, r.created, now, busy[r.teacherId])
        : undefined,
    [activeCourse, profile, proposals, r.goals, r.created, now, busy, r.teacherId],
  );
  const [reply, setReply] = useState("");
  const confirmBox = useRef<HTMLDivElement>(null);
  const notice = useRef<HTMLSpanElement>(null);
  const wasPending = useRef(false);
  const [confirm, setConfirm] = useState<Decision | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const future = r.starts > now;
  const outsideHours =
    teaching &&
    future &&
    profile &&
    ["requested", "accepted", "checkout", "paid"].includes(r.status) &&
    !inTeachingHours(profile, r.starts);
  const hoursWarning = outsideHours && (
    <p className="hours-warning">
      <CircleAlert size={17} aria-hidden="true" />
      <span>
        {r.status === "requested"
          ? zh
            ? "这节课不在当前授课时段内。请确认能按原定时间上课后再接受。"
            : "This lesson is outside your current teaching hours. Only accept if you can teach at the requested time."
          : zh
            ? "这节课不在当前授课时段内，已确认的上课时间仍然有效。"
            : "This lesson is outside your current teaching hours. The original time is still confirmed."}
      </span>
    </p>
  );
  const canPay =
    !teaching &&
    !practice &&
    account?.payments &&
    (r.status === "accepted" || r.status === "checkout") &&
    future;
  const label = teaching ? r.studentName : r.teacherName;
  const due = localeSlot(expiresAt(r.starts, r.created), zone);
  const lessonDate = localeSlot(r.starts, zone);
  const canAct = (r.status === "requested" || r.status === "accepted") && future;
  useEffect(() => {
    if (confirm && canAct) {
      const box = confirmBox.current;
      box?.focus({ preventScroll: true });
      box?.scrollIntoView({ block: "nearest" });
    }
  }, [confirm, canAct]);
  useEffect(() => {
    if (wasPending.current) {
      const badge = notice.current;
      badge?.focus({ preventScroll: true });
      badge?.scrollIntoView({ block: "center" });
      wasPending.current = false;
      setReply("");
    }
    setConfirm(null);
  }, [r.status]);
  const change = async (action: Decision) => {
    const teacherNote = action === "accept" ? reply.trim() || undefined : undefined;
    if (teacherNote && hasContact(teacherNote)) return;
    wasPending.current = true;
    if (practice) {
      practice(action, teacherNote);
      setConfirm(null);
      return;
    }
    setPending(true);
    setError("");
    try {
      await requestJson("/api/reservations", "PATCH", { id: r.id, action, teacherNote });
      await refresh();
      afterDecision?.(r.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
      setConfirm(null);
    }
  };
  const checkout = async (action: "open" | "expire") => {
    setPending(true);
    setError("");
    try {
      const result = await requestJson<{ url?: string }>("/api/checkout", "POST", { id: r.id, action });
      if (result.url) window.location.assign(result.url);
      else await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  };
  return (
    <article
      className="reservation"
      id={"booking-" + r.id}
      aria-label={courseLabel(r.course) + " · " + label}
    >
      <div className="reservation-overview">
        <div className="lesson-date" aria-hidden="true">
          <span>{localeDate(r.starts, zone, { month: "short" })}</span>
          <b>{localeDate(r.starts, zone, { day: "numeric" })}</b>
        </div>
        <div className="reservation-title">
          <div className="reservation-head">
            <strong>
              {zh ? (
                `${courseLabel(r.course)} · ${label}`
              ) : (
                <>
                  {r.course} with {label}
                </>
              )}
            </strong>
            <span tabIndex={-1} ref={notice} role="status" className={"status status-" + r.status}>
              {teaching && r.status === "requested"
                ? zh
                  ? "待你回复"
                  : "Reply needed"
                : tr(labels[r.status])}
            </span>
          </div>
          <p className="lesson-metadata">
            {zh ? (
              `${lessonDate} · ${r.lessons} 节课 · $${r.rate * r.lessons} USD`
            ) : (
              <>
                {lessonDate} · {r.lessons} {r.lessons === 1 ? "lesson" : "lessons"} · $
                {r.rate * r.lessons} USD
              </>
            )}
          </p>
          {otherZone && otherZone !== zone && (
            <p className="local-counterpart">
              <Clock3 size={14} />
              {teaching
                ? zh
                  ? "学生选定时间"
                  : "Student’s time"
                : zh
                  ? "本机时间"
                  : "On this device"}{" "}
              · {localeSlot(r.starts, otherZone)}
            </p>
          )}
        </div>
      </div>
      {teaching && r.goals && (
        <p className="fine lesson-facts">
          {zh ? (
            `${localeExam(r.goals)} · 目标 ${localeBand(r.goals.target)} 分 · ${r.goals.lessonFocus ? tr(r.goals.lessonFocus) : localeFocus(r.goals)} · ${r.lessons === 1 ? "单节课" : "每周 " + r.goals.pace + " 节"}`
          ) : (
            <>
              {examLabel(r.goals)} · Target band {bandLabel(r.goals.target)} ·{" "}
              {r.goals.lessonFocus ?? focusLabel(r.goals)} ·{" "}
              {r.lessons === 1 ? "Single lesson" : r.goals.pace + " per week"}
            </>
          )}
        </p>
      )}
      {r.studentNote && (
        <div className="shared-lesson-note">
          <b>
            <MessageSquareText size={15} />
            {zh ? (teaching ? "学生留言" : "我的留言") : teaching ? "Student note" : "Your note"}
          </b>
          <p dir="auto">{r.studentNote}</p>
        </div>
      )}
      {r.teacherNote && (
        <div className="shared-lesson-note preparation">
          <b>
            <BookOpenCheck size={16} />
            {zh
              ? teaching
                ? "我的首课准备建议"
                : "首课前请准备"
              : teaching
                ? "Your preparation note"
                : "Before your first lesson"}
          </b>
          <p dir="auto">{r.teacherNote}</p>
        </div>
      )}
      {r.goals && proposals && activeCourse && (
        <CourseDates
          dates={proposals}
          goals={r.goals}
          zone={zone}
          alternate={teaching ? studentZone : profile?.zone}
          context={teaching ? "teacher" : "student"}
          conflicts={conflicts}
        />
      )}
      {teaching && r.goals && <LearningBrief goals={r.goals} lessons={r.lessons} />}
      {!teaching && !practice && <LessonFeedback r={r} />}
      {!confirm && hoursWarning}
      {r.status === "requested" && (
        <p className={"reply-due" + (teaching ? " teacher-deadline" : "")}>
          <Clock3 size={16} aria-hidden="true" />
          <span>
            {zh ? (
              teaching ? (
                <>
                  {"请在 "}
                  <strong>{due}</strong>
                  {" 前回复，逾期将自动释放该时段。"}
                </>
              ) : (
                <>
                  等待老师确认即可。若老师未回复，请求将在 <strong>{due}</strong> 自动过期。
                </>
              )
            ) : teaching ? (
              <>
                Reply by <strong>{due}</strong>. Unanswered requests expire automatically.
              </>
            ) : (
              <>
                No action needed. If your teacher doesn’t reply by <strong>{due}</strong>, the request
                will expire.
              </>
            )}
          </span>
        </p>
      )}
      {!teaching && ["expired", "declined", "cancelled"].includes(r.status) && (
        <p className="fine">
          {zh
            ? "这个时段未保留。可以在下方选择其他时间或老师。"
            : "This time isn’t reserved. You can choose another time or teacher."}
        </p>
      )}
      {r.contact && (
        <>
          <p className="fine">
            {zh ? (
              `${future ? "请一起确认上课链接" + (r.lessons > 1 ? "和其余日期" : "") + "。" : ""}${!account?.payments && future && r.status === "accepted" ? "请直接协商付款方式。" : ""}${label} 的联系邮箱为 `
            ) : (
              <>
                {future
                  ? "Arrange the lesson link" +
                    (r.lessons > 1 ? " and remaining dates" : "") +
                    " together. "
                  : ""}
                {!account?.payments && future && r.status === "accepted"
                  ? "Discuss payment directly. "
                  : ""}
                Contact {label} at
              </>
            )}{" "}
            <a href={"mailto:" + encodeURIComponent(r.contact)}>{r.contact}</a>
            {zh ? "。" : "."}
          </p>
        </>
      )}
      {error && (
        <div className="error" role="alert">
          {problemText(error)}
        </div>
      )}
      {pending ? (
        <Busy label={zh ? "正在更新" : "Updating"} />
      ) : confirm && canAct ? (
        <div
          className={"decision-confirm " + confirm}
          ref={confirmBox}
          role="group"
          tabIndex={-1}
          aria-label={zh ? "核对预约操作" : "Review booking decision"}
        >
          <strong>
            {confirm === "accept"
              ? zh
                ? "确认接受这次预约？"
                : "Accept this request?"
              : confirm === "decline"
                ? zh
                  ? "拒绝这次预约？"
                  : "Decline this request?"
                : zh
                  ? "取消这次预约？"
                  : "Cancel this booking?"}
          </strong>
          <p>
            {label} · {lessonDate}
          </p>
          {confirm === "accept" && hoursWarning}
          <p className="fine">
            {confirm === "accept"
              ? practice
                ? zh
                  ? "学生端将显示已接受。演示不会发送邮件。"
                  : "The student will see your decision in the demo. No email will be sent."
                : zh
                  ? "首节课将被确认，双方可查看彼此的邮箱并商定上课链接。"
                  : "This confirms the first lesson. You’ll see each other’s email to arrange the meeting link."
              : zh
                ? "双方将不再保留这个时段。"
                : "This time will no longer be reserved for either of you."}
          </p>
          {confirm === "accept" && (
            <LessonNote teacher goals={r.goals} value={reply} change={setReply} />
          )}
          <div className="row">
            <button
              className={"button compact " + (confirm === "accept" ? "primary" : "dark")}
              disabled={pending || (confirm === "accept" && hasContact(reply))}
              onClick={() => change(confirm)}
            >
              {zh
                ? `确认${confirm === "cancel" ? "取消" : confirm === "accept" ? "接受" : "拒绝"}`
                : confirm === "cancel"
                  ? "Confirm cancellation"
                  : confirm === "accept"
                    ? "Confirm lesson"
                    : "Decline request"}
            </button>
            <button className="subtle" onClick={() => setConfirm(null)}>
              {zh ? "返回" : "Go back"}
            </button>
          </div>
        </div>
      ) : (
        <div className="row">
          {teaching && future && r.status === "requested" && (
            <>
              <button className="button primary compact" onClick={() => setConfirm("accept")}>
                {zh ? "接受预约" : "Accept request"}
              </button>
              <button className="text-link danger" onClick={() => setConfirm("decline")}>
                {zh ? "拒绝" : "Decline"}
              </button>
            </>
          )}
          {canPay && (
            <button className="button compact primary" onClick={() => checkout("open")}>
              <CreditCard size={17} />
              {zh
                ? r.status === "checkout"
                  ? "继续付款"
                  : "支付 $" + r.lessons * r.rate
                : r.status === "checkout"
                  ? "Resume checkout"
                  : "Pay $" + r.lessons * r.rate}
            </button>
          )}
          {!teaching && !practice && account?.payments && r.status === "checkout" && (
            <button className="text-link" onClick={() => checkout("expire")}>
              {zh ? "关闭付款页面" : "Close checkout"}
            </button>
          )}
          {!teaching && future && r.goals && ["accepted", "requested", "paid"].includes(r.status) && (
            <Practice lesson goals={r.goals} />
          )}
          {r.contact && future && (
            <>
              <a href={calendarEvent(r, zh)} download="bandwise-lesson.ics" className="text-link">
                <CalendarPlus size={17} />
                {zh ? "添加到日历" : "Add to calendar"}
              </a>
              <a href={"mailto:" + encodeURIComponent(r.contact)} className="text-link">
                <Mail size={16} />
                {zh ? (
                  `给${teaching ? "学生" : "老师"}发邮件`
                ) : (
                  <>Email {teaching ? "student" : "teacher"}</>
                )}
              </a>
            </>
          )}
          {future && (r.status === "accepted" || (!teaching && r.status === "requested")) && (
            <button className="text-link danger" onClick={() => setConfirm("cancel")}>
              {zh ? (
                `取消${r.status === "requested" ? "预约请求" : "课程"}`
              ) : (
                <>Cancel {r.status === "requested" ? "request" : "lesson"}</>
              )}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export function Reservations({ teaching = false }: { teaching?: boolean }) {
  const { problemText, zh, tr } = useLanguage();

  const { account, refresh, loading, offline, now } = useMarket();
  const items = teaching ? account?.teaching : account?.bookings;
  const [tab, filter] = useState<AgendaFilter | "all">("all");
  const [limit, more] = useState(5);
  const [refreshing, setRefreshing] = useState(false);
  const [recent, remember] = useState<string>();
  const resultBox = useRef<HTMLDivElement>(null);
  const agenda = useMemo(() => agendaFor(items ?? [], now, teaching), [items, now, teaching]);
  const selected = agenda[tab].length ? tab : "all";
  const list = agenda[selected];
  const visible = list.slice(0, limit);
  const moved =
    recent && !visible.some((r) => r.id === recent)
      ? agenda.all.find((r) => r.id === recent)
      : undefined;
  useEffect(() => {
    if (moved) {
      resultBox.current?.focus({ preventScroll: true });
      resultBox.current?.scrollIntoView({ block: "nearest" });
    }
  }, [moved?.id]);
  const showMoved = () => {
    if (!moved) return;
    const group = agenda.upcoming.includes(moved) ? "upcoming" : "history";
    filter(group);
    more(Math.max(agenda[group].indexOf(moved) + 1, 5));
    remember(undefined);
    requestAnimationFrame(() => {
      const status = document
        .getElementById("booking-" + moved.id)
        ?.querySelector<HTMLElement>(".status");
      status?.focus({ preventScroll: true });
      status?.scrollIntoView({ block: "center" });
    });
  };
  const tabs = {
    all: zh ? "全部" : "All",
    waiting: zh ? (teaching ? "待回复" : "待确认") : teaching ? "Needs reply" : "Waiting",
    upcoming: zh ? "即将上课" : "Upcoming",
    history: zh ? "历史" : "History",
  };
  const reload = async () => {
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };
  const [error, setError] = useState("");
  useEffect(() => {
    if (offline || teaching || !account) return;
    const query = new URLSearchParams(window.location.search);
    const paidId = query.get("reservation");
    if (!paidId) return;
    query.delete("reservation");
    const remainder = query.toString();
    window.history.replaceState(
      null,
      "",
      location.pathname + (remainder ? "?" + remainder : "") + location.hash,
    );
    requestJson("/api/checkout", "POST", { id: paidId, action: "verify" })
      .then(() => refresh())
      .catch((e) => setError(e.message));
  }, [account, refresh, teaching, offline]);
  if (offline) return null;
  if (!account && !loading && !teaching)
    return (
      <div className="guest-bookings no-print">
        <a className="text-link" href={signInLink("plan", zh)} target="_top">
          {zh ? "登录查看预约请求" : "Sign in to view lesson requests"}
        </a>
      </div>
    );
  if (!items?.length && !teaching) return null;
  return (
    <section className="panel reservations no-print" id={teaching ? "student-requests" : "lessons"}>
      <div className="reservation-head">
        <h2>
          {zh ? (teaching ? "学生预约" : "我的课程") : teaching ? "Student requests" : "My lessons"}
        </h2>
        <button className="text-link" disabled={refreshing} onClick={reload}>
          <RefreshCw className={refreshing ? "spinner" : undefined} size={15} />
          {zh ? "刷新" : "Refresh"}
        </button>
      </div>
      {error && (
        <div role="alert" className="error">
          {problemText(error)}
        </div>
      )}
      {!items?.length ? (
        <div className="quiet-inbox">
          <Inbox size={28} aria-hidden="true" />
          <b>{zh ? "暂无预约请求" : "No requests yet"}</b>
          <p>
            {zh
              ? account?.application?.status === "approved"
                ? "学生选择时段后，你可以在这里查看学习目标并回复。"
                : "资料上线后，可在这里查看和回复学生的预约。"
              : account?.application?.status === "approved"
                ? "When a student requests a time, review their goals and reply here."
                : "Once your profile is listed, student requests will appear here."}
          </p>
        </div>
      ) : (
        <>
          {items.length > 1 && (
            <div
              role="group"
              aria-label={zh ? "按预约状态筛选" : "Filter lessons"}
              className="agenda-tabs"
            >
              {(["all", "waiting", "upcoming", "history"] as const).map((id) => (
                <button
                  type="button"
                  key={id}
                  aria-pressed={selected === id}
                  disabled={!agenda[id].length}
                  onClick={() => {
                    remember(undefined);
                    filter(id);
                    more(5);
                  }}
                >
                  {tabs[id]} <b>{agenda[id].length}</b>
                </button>
              ))}
            </div>
          )}
          {moved && (
            <div className="decision-result" ref={resultBox} tabIndex={-1} role="status">
              <strong>
                {teaching ? moved.studentName : moved.teacherName} · {tr(labels[moved.status])}
              </strong>
              <button className="text-link" onClick={showMoved}>
                {zh ? "查看详情" : "View details"}
              </button>
            </div>
          )}
          {visible.map((r) => (
            <ReservationCard key={r.id} r={r} teaching={teaching} afterDecision={remember} />
          ))}
          {list.length > limit && (
            <button type="button" className="text-link show-bookings" onClick={() => more((v) => v + 5)}>
              {zh
                ? "再显示 " + Math.min(5, list.length - limit) + " 条"
                : "Show " + Math.min(5, list.length - limit) + " more"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
