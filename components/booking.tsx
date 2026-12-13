"use client";
import { useLanguage } from "./language";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock3,
  LockKeyhole,
  RotateCcw,
  Sparkles,
  Video,
} from "lucide-react";
import { singleLessonTitle, firstName, type DemoLesson, type Goals, type Teacher } from "@/lib/model";
import { availableSlots, groupSlots, suggestedSlot } from "@/lib/schedule";
import { findMatches } from "@/lib/match";
import {
  type SeparateLesson,
  Busy,
  Dialog,
  Portrait,
  requestJson,
  signInLink,
  StartLink,
  useMarket,
} from "./shared";
import { LessonNote } from "./lesson-note";
import { hasContact } from "@/lib/lesson-note";
import { TimeZone, windowLabel } from "./quiz";

export type BookingChoice = {
  teacher: Teacher;
  goals: Goals | null;
  separate?: SeparateLesson;
  resume?: { kind: "course" | "lesson"; starts: number; zone?: string };
};

export function BookingDialog({
  choice,
  onClose,
  replay,
  onPracticeBooking,
}: {
  choice: BookingChoice;
  onClose: () => void;
  replay: () => void;
  onPracticeBooking: (lesson: DemoLesson) => void;
}) {
  const { courseLabel, localeDate, localeSlot, localeZone, problemText, tr, zh } = useLanguage();

  const { demo, busy, account, zone: defaultZone, now, refresh, go } = useMarket();
  const { teacher, goals, resume, separate } = choice;
  const simulated = !!teacher.sample || demo;
  const report = useMemo(
    () => (goals ? findMatches([teacher], goals, now, busy) : null),
    [goals, teacher, now, busy],
  );
  const match = report?.matches[0];
  const [kind, setKind] = useState<"course" | "lesson">(
    resume?.kind ?? (demo && match?.canCourse && goals?.current !== null ? "course" : "lesson"),
  );
  const [step, setStep] = useState<"time" | "review" | "done">(resume ? "review" : "time");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [student, setStudent] = useState(account && account.name !== account.email ? account.name : "");
  const [studentNote, setStudentNote] = useState("");
  const [consent, setConsent] = useState(false);
  const plan = report?.plan;
  const lessons = kind === "course" && plan ? plan.lessons : 1;
  const total = teacher.rate * lessons;
  const title = kind === "course" && plan ? plan.title : singleLessonTitle(goals);
  const [zone, setZone] = useState(resume?.zone || goals?.zone || separate?.zone || defaultZone);
  const groups = useMemo(() => {
    const slots = !goals
      ? availableSlots(teacher, now, busy[teacher.id])
      : !match
        ? []
        : kind === "course"
          ? match.canCourse
            ? match.courseSlots
            : []
          : match.slots;
    return groupSlots(slots, zone);
  }, [teacher, now, busy, zone, match, kind, goals]);
  const suggested = match?.routine.preferred ?? suggestedSlot(groups.flat(), zone) ?? 0;
  const [slot, setSlot] = useState(resume?.starts ?? (demo ? suggested : 0));
  const [dateIndex, setDateIndex] = useState(
    Math.max(
      0,
      groups.findIndex((g) => g.includes(slot || suggested)),
    ),
  );
  const validSlot = groups.some((g) => g.includes(slot));
  const activeDate = validSlot
    ? groups.findIndex((g) => g.includes(slot))
    : Math.min(dateIndex, Math.max(0, groups.length - 1));
  const times = groups[activeDate] || [];
  const daySize = 4;
  const offset = Math.floor(activeDate / daySize) * daySize;
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const dialog = body.current?.closest("dialog");
    if (dialog) {
      dialog.scrollTop = 0;
      dialog.focus({ preventScroll: true });
    }
  }, [step]);
  const pickDay = (i: number) => {
    setDateIndex(i);
    setSlot(0);
  };
  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      if (!simulated) {
        await requestJson("/api/reservations", "POST", {
          teacherId: teacher.id,
          starts: slot,
          goals,
          kind,
          studentName: student.trim(),
          displayZone: zone,
          studentNote: studentNote.trim() || undefined,
          expectedRate: teacher.rate,
          consent,
        });
        await refresh();
      }
      if (demo && goals) {
        onPracticeBooking({
          teacher,
          goals,
          starts: slot,
          lessons,
          course: title,
          created: Date.now(),
          displayZone: zone,
          studentNote: studentNote.trim() || undefined,
          status: "requested",
        });
      }
      setStep("done");
    } catch (e) {
      setError((e as Error).message);
      await refresh();
    } finally {
      setSubmitting(false);
    }
  };
  const keepChoice = () => {
    try {
      sessionStorage.setItem(
        "bw.booking",
        JSON.stringify({
          id: teacher.id,
          withPlan: !!goals,
          separate: !!separate,
          zone,
          lessonFocus: goals?.lessonFocus,
          lessonTopic: goals?.lessonTopic,
          kind,
          starts: slot,
        }),
      );
    } catch {}
  };
  const bookingTitle =
    step === "done"
      ? simulated
        ? "Demo complete"
        : "Request sent"
      : step === "time"
        ? "Choose your first lesson"
        : "Review your booking";
  return (
    <Dialog
      title={step === "done" && demo && goals ? (zh ? "模拟预约" : "Demo booking") : tr(bookingTitle)}
      onClose={() => {
        if (!submitting) onClose();
      }}
      wide
    >
      <div className="booking-body" ref={body}>
        {step === "done" ? (
          <div className="booking-done" role="status">
            <span className="success-icon">
              <CircleCheck size={38} />
            </span>
            <h2>
              {zh
                ? simulated
                  ? demo && goals
                    ? "模拟预约已就绪"
                    : "预约演示完成"
                  : "老师已收到你的预约请求"
                : simulated
                  ? demo && goals
                    ? "Maya’s request is ready"
                    : "Booking walkthrough complete"
                  : "Your teacher has your request"}
            </h2>
            <p>
              {zh
                ? simulated
                  ? (demo && goals
                      ? "切换到教师端，看看 " + firstName(teacher.name) + " 如何回复 Maya 的预约。"
                      : "") + "本次演示没有占用上课时间，也没有产生费用。"
                  : "请在「我的计划」中查看 " +
                    firstName(teacher.name) +
                    " 的回复。老师接受后，页面会显示对方的邮箱，方便你们商定上课链接。当前未扣款。"
                : simulated
                  ? (demo && goals
                      ? "Switch to " +
                        firstName(teacher.name) +
                        "’s view to review the request and reply to Maya. "
                      : "") + "No time was reserved and no payment was taken."
                  : "Check My plan for a reply from " +
                    firstName(teacher.name) +
                    ". Once accepted, you’ll see their email there to arrange the meeting link. You haven’t been charged."}
            </p>
            <div className="confirmation">
              <Portrait teacher={teacher} />
              <div>
                <strong>
                  {zh ? (
                    `${courseLabel(title)} · ${firstName(teacher.name)}`
                  ) : (
                    <>
                      {title} with {firstName(teacher.name)}
                    </>
                  )}
                </strong>
                <p>{localeSlot(slot, zone)}</p>
                <p>
                  {zh ? (
                    `${lessons} 节课 · ${simulated ? "示例总价 " : ""}$${total} USD`
                  ) : (
                    <>
                      {lessons} {lessons === 1 ? "lesson" : "lessons"} · ${total} USD
                      {simulated ? " example total" : ""}
                    </>
                  )}
                </p>
              </div>
            </div>
            {demo ? (
              <div className="demo-options">
                {goals ? (
                  <button className="button primary" onClick={() => go("teacher-demo")}>
                    {zh ? "体验教师端" : "See the teacher side"}
                  </button>
                ) : (
                  <StartLink>{zh ? "匹配我的老师" : "Find my own match"}</StartLink>
                )}
                <button className="button secondary" onClick={replay}>
                  <RotateCcw size={17} />
                  {zh ? "重播演示" : "Replay demo"}
                </button>
              </div>
            ) : (
              <button
                className="button primary"
                onClick={() => {
                  onClose();
                  if (!simulated) go("plan");
                }}
              >
                {zh ? (simulated ? "完成" : "前往我的计划") : simulated ? "Done" : "Go to my plan"}
              </button>
            )}
            {demo && (
              <div className="demo-next">
                {goals && (
                  <a href="#quiz" className="text-link">
                    {zh ? "匹配我的老师" : "Find my own match"}
                  </a>
                )}
                <a href="#home" className="subtle">
                  {zh ? "退出演示" : "Exit demo"}
                </a>
              </div>
            )}
          </div>
        ) : (
          <>
            {simulated && (
              <div className="practice-banner">
                <Sparkles size={17} />
                {zh ? (
                  `${demo ? "演示 · 第 " + (step === "time" ? "3" : "4") + " / 4 步" : "模拟预约"} · 不收费，不占用名额`
                ) : (
                  <>
                    {demo ? "Demo · Step " + (step === "time" ? "3" : "4") + " of 4" : "Sample booking"}{" "}
                    · No charge or reservation
                  </>
                )}
              </div>
            )}
            {separate && (
              <div className="profile-limits">
                <strong>{zh ? "单独预约" : "Separate lesson"}</strong>
                <p>
                  {zh ? (
                    `${separate.reasonZh}此次预约不使用你的学习计划。`
                  ) : (
                    <>{separate.reason} Your plan won’t be used for this booking.</>
                  )}
                </p>
              </div>
            )}
            <div className="booking-person">
              <Portrait teacher={teacher} />
              <div>
                <strong>{teacher.name}</strong>
                <div className="row">
                  <span>
                    <Video size={16} />
                    {zh ? "在线" : "Online"}
                  </span>
                  <span>
                    <Clock3 size={15} />
                    {zh ? "50 分钟" : "50 min"}
                  </span>
                </div>
              </div>
              <span className="price">
                <strong>${teacher.rate}</strong> {zh ? "/ 节" : "/ lesson"}
              </span>
            </div>
            {plan?.limited && kind === "course" && (
              <p className="level-check-note">
                {zh ? (
                  `建议学习 ${plan.suggested} 节，考前可完成 ${plan.lessons} 节冲刺课。请在第一周结束后评估进展。`
                ) : (
                  <>
                    This sprint covers {plan.lessons} of the {plan.suggested} suggested lessons before
                    your test. Review your progress after week one.
                  </>
                )}
              </p>
            )}
            {step === "time" ? (
              <>
                {goals?.current === null && !goals.lessonFocus && kind === "lesson" && (
                  <p className="level-check-note">
                    {zh
                      ? "建议首节课先评估当前水平，再把结果填入「我的计划」以更新课程。"
                      : "Use the first session to check your starting level. Add the results to My plan to update the course."}
                  </p>
                )}
                {goals?.lessonFocus && (
                  <p className="hint">
                    <b>{courseLabel(title)}</b>{" "}
                    {zh
                      ? "· 1 节课，50 分钟。原学习计划保持不变。"
                      : "· One 50-minute session. Your full plan stays unchanged."}
                  </p>
                )}
                {plan && !goals?.lessonFocus && !match?.canCourse && (
                  <p className="hint">
                    {zh ? (
                      `仅可预约单节课。${match?.uncovered.length ? "这位老师无法辅导计划中的所有单项。" : "整期课程需要更多可约时段。"}`
                    ) : (
                      <>
                        Single lesson only.{" "}
                        {match?.uncovered.length
                          ? "This teacher does not cover every skill in the plan."
                          : "The full course needs more openings."}
                      </>
                    )}
                  </p>
                )}
                {plan && (match?.canCourse || kind === "course") && (
                  <div
                    className="booking-kind"
                    role="group"
                    aria-label={zh ? "课程选择" : "Lesson options"}
                  >
                    <button aria-pressed={kind === "lesson"} onClick={() => setKind("lesson")}>
                      <b>{zh ? "单节课" : "Single lesson"}</b>
                      <span>
                        {zh
                          ? goals?.current === null
                            ? "水平评估"
                            : "先上一节"
                          : goals?.current === null
                            ? "Level check"
                            : "Start with one"}
                      </span>
                      <strong>${teacher.rate}</strong>
                    </button>
                    <button
                      aria-pressed={kind === "course"}
                      onClick={() => {
                        setKind("course");
                        if (slot && !match?.courseSlots.includes(slot)) pickDay(0);
                      }}
                      disabled={!match?.canCourse}
                    >
                      <b>
                        {zh
                          ? plan.limited
                            ? "短期冲刺"
                            : "整期课程"
                          : plan.limited
                            ? "Short sprint"
                            : "Full course"}
                      </b>
                      <span>
                        {zh ? (
                          `${plan.lessons} 节课 · ${plan.weeks} 周`
                        ) : (
                          <>
                            {plan.lessons} lessons · {plan.weeks} weeks
                          </>
                        )}
                      </span>
                      <strong>${teacher.rate * plan.lessons}</strong>
                    </button>
                  </div>
                )}
                {validSlot ? (
                  <div role="status" className="booking-suggest chosen">
                    <CalendarDays size={18} />
                    <span>
                      <strong>{zh ? "已选时间" : "Selected time"}</strong>
                      <small>{localeSlot(slot, zone)}</small>
                    </span>
                    <Check size={18} />
                  </div>
                ) : (
                  !!suggested &&
                  groups.some((g) => g.includes(suggested)) && (
                    <button type="button" className="booking-suggest" onClick={() => setSlot(suggested)}>
                      <CalendarDays size={18} />
                      <span>
                        <strong>{zh ? "使用推荐时间" : "Use suggested time"}</strong>
                        <small>{localeSlot(suggested, zone)}</small>
                      </span>
                      <ChevronRight size={18} />
                    </button>
                  )
                )}
                <div className="schedule-top">
                  <h3>{zh ? "选择日期" : "Select a date"}</h3>
                  <TimeZone value={zone} onChange={setZone} />
                </div>
                {goals &&
                (goals.when !== "Flexible" || (zone !== goals.zone && goals.studyDays?.length)) ? (
                  <div className="window-switch">
                    <span>
                      {zh ? (
                        `${tr(windowLabel[goals.when])} · ${localeZone(goals.zone)}`
                      ) : (
                        <>
                          {windowLabel[goals.when]} · {goals.zone.replaceAll("_", " ")}
                        </>
                      )}
                    </span>
                  </div>
                ) : null}
                {!!groups.length ? (
                  <>
                    <div className="date-picker">
                      <button
                        className="icon-button"
                        aria-label={zh ? "较早的日期" : "Earlier dates"}
                        disabled={!offset}
                        onClick={() => pickDay(offset - daySize)}
                      >
                        <ChevronLeft />
                      </button>
                      <div>
                        {groups.slice(offset, offset + daySize).map(([s], i) => (
                          <button
                            key={s}
                            aria-pressed={i + offset === activeDate}
                            onClick={() => {
                              if (activeDate !== i + offset) pickDay(i + offset);
                            }}
                          >
                            {localeDate(s, zone, { weekday: "short" })}
                            <strong>{localeDate(s, zone, { month: "short", day: "numeric" })}</strong>
                          </button>
                        ))}
                      </div>
                      <button
                        className="icon-button"
                        aria-label={zh ? "较晚的日期" : "Later dates"}
                        disabled={offset + daySize >= groups.length}
                        onClick={() => pickDay(offset + daySize)}
                      >
                        <ChevronRight />
                      </button>
                    </div>
                    <h3>{zh ? "开始时间" : "Start time"}</h3>
                    <div className="time-options">
                      {times.map((t) => (
                        <button key={t} onClick={() => setSlot(t)} aria-pressed={slot === t}>
                          {localeDate(t, zone, { hour: zh ? "2-digit" : "numeric", minute: "2-digit" })}
                        </button>
                      ))}
                    </div>
                    {kind === "course" && (
                      <p className="fine">
                        {zh ? (
                          `先预约第一节课。老师接受预约后，请直接与老师商定其余 ${lessons - 1} 节课的时间。`
                        ) : (
                          <>
                            Choose your first lesson now. Arrange the remaining {lessons - 1} times
                            directly with your teacher after acceptance.
                          </>
                        )}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="hint">
                    {zh
                      ? "该时间段暂无空位。请调整偏好或换一位老师。"
                      : "No openings in this window. Try different preferences or another teacher."}
                  </p>
                )}
              </>
            ) : (
              <>
                <div className="booking-review">
                  <h3>{courseLabel(title)}</h3>
                  <p>
                    <CalendarDays size={18} />
                    {localeSlot(slot, zone)}
                  </p>
                  <p>
                    {zh ? (
                      `共 ${lessons} 节，每节 50 分钟，单价 $${teacher.rate}`
                    ) : (
                      <>
                        {lessons} × 50-minute {lessons === 1 ? "lesson" : "lessons"} at ${teacher.rate}{" "}
                        each
                      </>
                    )}
                  </p>
                  {kind === "course" && (
                    <p className="fine">
                      {zh
                        ? "这是首节课的时间。其余上课日期由你和老师商定。"
                        : "This is the first lesson. You’ll agree on the remaining dates with your teacher."}
                    </p>
                  )}
                </div>
                {!validSlot && (
                  <p className="error" role="alert">
                    {zh
                      ? "所选时间已无法预约。请返回选择其他时间。"
                      : "That time is no longer open. Go back and choose another time."}
                  </p>
                )}
                {!simulated && !account && (
                  <p className="hint">
                    <LockKeyhole />
                    {zh
                      ? "请登录后发送预约请求。你可以随时回到「我的计划」查看老师的回复。"
                      : "Sign in to send a request. You can return to your plan to check the teacher’s reply."}
                  </p>
                )}
                {(simulated || account) && (
                  <LessonNote
                    value={studentNote}
                    change={(v) => {
                      setStudentNote(v);
                      setError("");
                    }}
                  />
                )}
                {!simulated && account && (
                  <>
                    <label className="field">
                      {zh ? "你的姓名" : "Your name"}
                      <input
                        required
                        minLength={2}
                        maxLength={70}
                        value={student}
                        placeholder={zh ? "希望老师如何称呼你" : "Name for your teacher"}
                        autoComplete="name"
                        onChange={(e) => setStudent(e.target.value)}
                      />
                    </label>
                    <label className="consent">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => setConsent(e.target.checked)}
                      />
                      <span>
                        {zh ? (
                          `我同意将我的姓名、预约时区${goals ? "、学习目标、各项成绩、个人偏好和小测结果" : ""}${studentNote.trim() ? "及课前留言" : ""}提供给这位老师，并在对方接受预约后分享我的邮箱（${account.email}）。我同意`
                        ) : (
                          <>
                            I agree to share my name and selected time zone
                            {goals ? ", goals, score details, preferences and skill check results" : ""}
                            {studentNote.trim() ? " and my lesson note" : ""} with this teacher, and my
                            email ({account.email}) once they accept. I agree to the{" "}
                          </>
                        )}
                        <a href="#terms" target="_blank" rel="noreferrer">
                          {zh ? "预约条款" : "booking terms"}
                        </a>
                        {zh ? "。" : "."}
                      </span>
                    </label>
                  </>
                )}
                <div className="due-now">
                  <Check size={18} />
                  <span>
                    {zh
                      ? simulated
                        ? "本次演示无需填写付款信息。"
                        : "现在无需付款。" +
                          (account?.payments
                            ? "老师接受预约后即可付款。"
                            : "老师接受预约后，请直接与老师商定付款方式。")
                      : simulated
                        ? "No payment details needed for this demo."
                        : "You won’t pay now. " +
                          (account?.payments
                            ? "Checkout becomes available after acceptance."
                            : "Once accepted, agree on payment directly with your teacher.")}
                  </span>
                </div>
                {error && (
                  <p className="error" role="alert">
                    {problemText(error)}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </div>
      {step !== "done" && (
        <div className="dialog-bottom booking-bottom">
          <span className="price">
            <strong>${total} USD</strong>
            <small>
              {zh
                ? step === "time"
                  ? "总价"
                  : "当前应付 $0"
                : step === "time"
                  ? "Total"
                  : "$0 due now"}
            </small>
          </span>
          <div className="row">
            {step === "review" && (
              <button
                disabled={submitting}
                className="subtle"
                onClick={() => {
                  setStep("time");
                  setError("");
                }}
              >
                {zh ? "返回" : "Back"}
              </button>
            )}
            {step === "time" ? (
              <button className="button primary" disabled={!validSlot} onClick={() => setStep("review")}>
                {zh ? "核对预约" : "Review booking"}
              </button>
            ) : !simulated && !account ? (
              <a
                className="button primary"
                href={signInLink(goals ? "plan" : "teachers", zh)}
                target="_top"
                onClick={keepChoice}
              >
                {zh ? "登录" : "Sign in"}
              </a>
            ) : (
              <button
                className="button primary"
                disabled={
                  submitting ||
                  !validSlot ||
                  hasContact(studentNote) ||
                  (!simulated && (!consent || student.trim().length < 2))
                }
                onClick={submit}
              >
                {submitting ? (
                  <Busy label={zh ? "正在发送" : "Sending"} />
                ) : zh ? (
                  simulated ? (
                    "确认演示预约"
                  ) : (
                    "发送预约请求"
                  )
                ) : simulated ? (
                  "Confirm demo"
                ) : (
                  "Send request"
                )}
              </button>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
