"use client";
import { useLanguage } from "./language";

import { useCallback, useState } from "react";
import { BadgeCheck, RotateCcw, Sparkles } from "lucide-react";
import { findMatches } from "@/lib/match";
import {
  singleLessonTitle,
  type Goals,
  type Teacher,
  type DemoLesson,
  type Profile,
  type Reservation,
} from "@/lib/model";

import { ApplicationForm, ResumeApplication } from "./teaching";
import type { PracticeDraft, TeacherDraft } from "@/lib/teacher-draft";
import { demoTeacherId } from "@/lib/teacher-onboarding";
import { ReservationCard } from "./reservations";
import { useMarket } from "./shared";
import { appointmentGoals } from "@/lib/lesson-prep";
import { courseDates } from "@/lib/course-calendar";
import { TeacherWorkspace } from "./teacher-workspace";

function sampleLesson(goals: Goals, teachers: Teacher[], now: number): DemoLesson | null {
  const { matches, plan } = findMatches(teachers, goals, now);
  if (!matches.length) return null;
  const {
    teacher,
    routine: { preferred: slot },
  } = matches[0];
  const { title, lessons } = plan;
  const request = appointmentGoals(goals, teacher.skills, plan);
  return {
    teacher,
    goals: request,
    starts: slot,
    proposedStarts: matches[0].canCourse ? courseDates(matches[0], goals, now, slot) : undefined,
    status: "requested",
    created: now,
    displayZone: goals.zone,
    course: matches[0].canCourse ? title : singleLessonTitle(request),
    lessons: matches[0].canCourse ? lessons : 1,
  };
}

type UpdateDemo = (lesson: DemoLesson) => void;

export function DemoRequest({
  booking,
  update,
  teaching = false,
}: {
  booking: DemoLesson;
  update: UpdateDemo;
  teaching?: boolean;
}) {
  const { zh } = useLanguage();

  const { teacher, goals, starts, status, lessons, course, created, displayZone } = booking;
  const request: Reservation = {
    id: "preview",
    teacherId: teacher.id,
    teacherName: teacher.name,
    studentName: "Maya",
    studentNote: booking.studentNote,
    proposedStarts: booking.proposedStarts,
    displayZone,
    teacherNote: booking.teacherNote,
    contact: null,
    starts,
    status,
    goals,
    rate: teacher.rate,
    lessons,
    course,
    created,
  };
  const card = (
    <ReservationCard
      key={created}
      r={request}
      teaching={teaching}
      practice={(action, teacherNote) =>
        update({
          ...booking,
          teacherNote: action === "accept" ? teacherNote : booking.teacherNote,
          status: action === "accept" ? "accepted" : action === "decline" ? "declined" : "cancelled",
        })
      }
    />
  );
  if (teaching) return card;
  return (
    <section
      className="panel reservations demo-request no-print"
      id="lessons"
      aria-label={zh ? "Maya 的模拟预约" : "Maya’s demo booking"}
    >
      <div className="reservation-head">
        <h2>{zh ? "模拟预约" : "Demo booking"}</h2>
        <a className="text-link" href="#teacher-demo">
          {zh ? "切换到教师端" : "View as teacher"}
        </a>
      </div>
      {card}
      <p className="fine">
        {zh ? (
          `${status === "accepted" ? "老师已接受。接下来双方可商定上课链接。" : status === "requested" ? "去教师端试着接受这次预约。" : "你可以试试另一位老师或其他时间。"}本次演示不会占用上课时间，也不会产生费用。`
        ) : (
          <>
            {status === "accepted"
              ? "Your teacher accepted. You’d now arrange a meeting link together. "
              : status === "requested"
                ? "Try accepting the request in the teacher view. "
                : "You can try another teacher or time. "}
            This example hasn’t reserved a time or charged you.
          </>
        )}
      </p>
    </section>
  );
}

export function TeacherDemo({
  booking,
  update,
  draft,
  hasNewDraft,
  onDraft,
  updateTeacher,
}: {
  updateTeacher: (id: string, changes: Partial<Profile>) => void;
  booking: DemoLesson | null;
  update: UpdateDemo;
  draft: PracticeDraft | null;
  hasNewDraft: boolean;
  onDraft: (draft: PracticeDraft | null) => void;
}) {
  const { zh } = useLanguage();

  const { goals: current, teachers, now } = useMarket();
  // A minute passing should never change who the teacher is replying to.
  const [initial] = useState(() => booking ?? (current && sampleLesson(current, teachers, now)));
  const example = booking ?? initial;
  const t = teachers.find((t) => t.id === example?.teacher.id) ?? example?.teacher ?? teachers[0];
  const teacherId = t.id;
  const activeDraft = draft?.teacherId === teacherId ? draft?.value : undefined;
  const persist = useCallback(
    (value: TeacherDraft | null) => {
      onDraft(teacherId && value ? { teacherId, value } : null);
      return true;
    },
    [teacherId, onDraft],
  );
  const [applying, setApplying] = useState(false);
  const [submitted, setSubmitted] = useState<Profile | null>(null);
  const status = example?.status;
  const { id, sample, portrait, photo, history, ...profile } = t;
  const openForm = (show: boolean) => {
    setApplying(show);
    window.scrollTo(0, 0);
  };
  return (
    <>
      <div className="demo-ribbon">
        <div className="wrap">
          <strong>
            <Sparkles size={18} /> {zh ? "教师端演示" : "Teacher demo"}
          </strong>
          {!applying ? (
            <a className="register-entry" href="#apply-demo">
              {hasNewDraft
                ? zh
                  ? "继续模拟入驻"
                  : "Resume signup"
                : teachers.some((v) => v.id === demoTeacherId)
                  ? zh
                    ? "查看模拟入驻资料"
                    : "View demo listing"
                  : zh
                    ? "体验新老师入驻"
                    : "Try teacher signup"}
            </a>
          ) : (
            <span>
              {zh ? "仅供体验 · 不会提交任何数据" : "Practice only · No data will be submitted"}
            </span>
          )}
        </div>
      </div>
      <div className="account-bg">
        <div className="wrap account-page">
          {applying ? (
            <ApplicationForm
              practice={submitted || profile}
              practicePhoto={photo}
              draft={activeDraft}
              onDraft={persist}
              portrait={portrait}
              onExit={() => openForm(false)}
              onPracticeSubmit={(next, changedPhoto) => {
                setSubmitted(next);
                updateTeacher(teacherId, {
                  ...next,
                  ...(changedPhoto !== undefined
                    ? { photo: changedPhoto ?? undefined, portrait: undefined }
                    : {}),
                });
                if (!booking && example) update(example);
                openForm(false);
              }}
            />
          ) : (
            <>
              <TeacherWorkspace
                teacher={t}
                exampleStart={
                  status === "requested" || status === "accepted" ? example?.starts : undefined
                }
                exampleDates={
                  status === "requested" || status === "accepted" ? example?.proposedStarts : undefined
                }
                saveHours={async (schedule) => {
                  if (activeDraft)
                    persist({ ...activeDraft, profile: { ...activeDraft.profile, ...schedule } });
                  if (submitted) setSubmitted({ ...submitted, ...schedule });
                  updateTeacher(teacherId, schedule);
                  if (!booking && example) update(example);
                }}
                notice={
                  activeDraft ? (
                    <ResumeApplication
                      practice
                      draft={activeDraft}
                      resume={() => openForm(true)}
                      discard={() => onDraft(null)}
                    />
                  ) : undefined
                }
                sidebar={
                  teacherId === demoTeacherId ? (
                    <div className="practice-apply">
                      <p>
                        {zh
                          ? "这位老师来自你刚才的入驻演示。"
                          : "You created this profile in the signup demo."}
                      </p>
                      <a className="button secondary compact" href="#apply-demo">
                        {hasNewDraft
                          ? zh
                            ? "继续修改"
                            : "Resume application"
                          : zh
                            ? "查看资料与讲解"
                            : "Profile and replies"}
                      </a>
                    </div>
                  ) : (
                    <div className="practice-apply">
                      {submitted && (
                        <strong role="status">
                          {zh ? "模拟申请已完成" : "Practice application complete"}
                        </strong>
                      )}
                      <p>
                        {submitted
                          ? zh
                            ? "学生端演示已更新。退出演示后，所有改动会重置。"
                            : "The student demo now shows your changes. Exiting the demo resets them."
                          : zh
                            ? "试试修改讲解示例、专长、课价或每周授课时间。"
                            : "Try editing your sample replies, specialties, rate or weekly hours."}
                      </p>
                      <button className="button secondary compact" onClick={() => openForm(true)}>
                        <BadgeCheck size={18} />
                        {zh
                          ? submitted
                            ? "再试一次"
                            : activeDraft
                              ? "继续编辑"
                              : "体验入驻申请"
                          : submitted
                            ? "Try again"
                            : activeDraft
                              ? "Continue editing"
                              : "Preview application"}
                      </button>
                    </div>
                  )
                }
              >
                {example ? (
                  <div className="panel reservations">
                    <h2>{zh ? "学生预约" : "Student requests"}</h2>
                    <DemoRequest booking={example} teaching update={update} />
                    {status !== "requested" && (
                      <>
                        <p className="demo-outcome" role="status">
                          {zh
                            ? status === "accepted"
                              ? "Maya 可以在学生端查看已确认的课程。演示没有发送邮件。"
                              : "这一时段将重新开放给其他学生预约。模拟请求仅在当前预览中有效。"
                            : status === "accepted"
                              ? "Maya can now see her confirmed lesson. No email was sent."
                              : "The time would reopen for another student. This practice request only exists in this preview."}
                        </p>
                        <div className="row back-student">
                          <a href="#demo" className="button primary compact">
                            {zh ? "查看学生端结果" : "See student update"}
                          </a>
                          <button
                            className="text-link"
                            onClick={() =>
                              update({ ...example, status: "requested", teacherNote: undefined })
                            }
                          >
                            <RotateCcw size={16} />
                            {zh ? "重置预约" : "Reset request"}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <section className="panel reservations">
                    <h2>{zh ? "当前示例暂无预约" : "No request in this example"}</h2>
                    <p>
                      {zh
                        ? "没有老师符合当前条件。可以调整 Maya 的偏好，或继续体验教师入驻申请。"
                        : "No teacher fits Maya’s current criteria. Adjust her preferences or try the example teacher application."}
                    </p>
                    <a href="#lab" className="text-link reviewer-link">
                      {zh ? "返回匹配实验室" : "Return to the match lab"}
                    </a>
                  </section>
                )}
              </TeacherWorkspace>
              {(!example || status === "requested") && (
                <a href="#demo" className="text-link reviewer-link">
                  {zh ? "返回学生端演示" : "Back to student demo"}
                </a>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
