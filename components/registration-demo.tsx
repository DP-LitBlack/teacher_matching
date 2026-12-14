"use client";

import { useCallback, useState } from "react";
import { ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { type Teacher, demoGoals, type Skill } from "@/lib/model";
import { type TeacherDraft } from "@/lib/teacher-draft";
import { blankTeacher, demoTeacherId } from "@/lib/teacher-onboarding";
import { teacherOffer } from "@/lib/offers";
import { profileFields } from "@/lib/validation";
import { sampleFor, styleName, teachingStyles } from "@/lib/teaching-samples";
import { useLanguage } from "./language";
import { useMarket, Portrait } from "./shared";
import { ApplicationForm } from "./teaching";
import { TeacherReplies } from "./reply-review";

// The exercise always uses one eligible skill, with no price cap. Never
// invent a perfect match or change Maya's actual plan to make the demo work.
export function ReplyImpact({ teacher }: { teacher: Teacher }) {
  const { zh, tr } = useLanguage();
  const { now } = useMarket();
  const [selected, select] = useState<Skill>();
  const skill =
    selected && teacher.skills.includes(selected)
      ? selected
      : (teacher.skills.find((s) => sampleFor(teacher, s)) ?? teacher.skills[0]);
  const [selectedStyle, choose] = useState<(typeof teachingStyles)[number]>();
  const reply = sampleFor(teacher, skill);
  const style = selectedStyle ?? reply?.style ?? "guide";
  const goals = {
    ...demoGoals,
    exam: teacher.exams[0],
    focus: [skill],
    lessonFocus: skill,
    zone: teacher.zone,
    budget: 0,
    methods: undefined,
  };
  const before = teacherOffer(teacher, goals, now, {}, teacher.zone, undefined, zh);
  const after = teacherOffer(
    teacher,
    { ...goals, feedbackStyle: { skill, style } },
    now,
    {},
    teacher.zone,
    undefined,
    zh,
  );
  return (
    <section className="impact-test">
      <h2>{zh ? "哪种偏好会影响匹配？" : "Which preferences change the match?"}</h2>
      <p>
        {zh
          ? "试试一个单节课示例。假设学生没有价格上限，时间灵活。不会修改 Maya 的学习计划。"
          : "Try a single lesson with a flexible schedule and no price limit. Maya’s plan stays the same."}
      </p>
      <div className="impact-picker" role="group" aria-label={zh ? "示例单项" : "Example skill"}>
        {teacher.skills.map((s) => (
          <button
            type="button"
            key={s}
            aria-pressed={skill === s}
            onClick={() => {
              select(s);
              choose(undefined);
            }}
          >
            {tr(s)}
          </button>
        ))}
      </div>
      <b>{zh ? "学生选择的讲解方式" : "Student’s preferred explanation"}</b>
      <div className="impact-picker" role="group" aria-label={zh ? "学生偏好" : "Student preference"}>
        {teachingStyles.map((s) => (
          <button type="button" key={s} aria-pressed={style === s} onClick={() => choose(s)}>
            {styleName(s, zh)}
          </button>
        ))}
      </div>
      <div className="impact-readout" role="status">
        {before.match && after.match ? (
          <>
            <strong>
              {before.match.score} → {after.match.score} {zh ? "匹配度" : "fit points"}
            </strong>
            <p>
              {!reply
                ? zh
                  ? `你还没有提供${tr(skill)}讲解。仅勾选反馈方式不会获得教法示例加分。`
                  : `No ${skill} reply yet. Selecting feedback methods alone earns no style bonus.`
                : after.match.styleMatch
                  ? zh
                    ? `这份${tr(skill)}讲解与偏好一致，实际增加 ${after.match.stylePoints} 分，匹配度上限为 100 分。`
                    : `Your ${skill} reply matches this preference. It adds ${after.match.stylePoints} points, capped at 100 total.`
                  : zh
                    ? `你的${tr(skill)}讲解采用「${styleName(reply.style, true)}」，与这项偏好不同，不加分也不扣分。`
                    : `Your ${skill} reply uses “${styleName(reply.style, false)}”. A different preference adds no points and carries no penalty.`}
            </p>
          </>
        ) : (
          <p>{after.reason}</p>
        )}
      </div>
      {reply && (
        <blockquote lang={zh && reply.replyZh ? "zh-CN" : "en"}>
          {zh && reply.replyZh ? reply.replyZh : reply.reply}
        </blockquote>
      )}
    </section>
  );
}

export function RegistrationDemo({
  draft,
  onDraft,
  addTeacher,
}: {
  draft: TeacherDraft | null;
  onDraft: (v: TeacherDraft | null) => void;
  addTeacher: (teacher: Teacher) => void;
}) {
  const { zh, teacherBio } = useLanguage();
  const { teachers, zone, go, view } = useMarket();
  const teacher = teachers.find((t) => t.id === demoTeacherId);
  const [editing, edit] = useState(!!draft);
  const persist = useCallback(
    (next: TeacherDraft | null) => {
      onDraft(next);
      return true;
    },
    [onDraft],
  );
  const initial = teacher ? profileFields.strip().parse(teacher) : blankTeacher(zone);
  return (
    <>
      <div className="demo-ribbon">
        <div className="wrap">
          <strong>
            <Sparkles size={18} />
            {zh ? "新教师入驻演示" : "Teacher signup demo"}
          </strong>
          <span className="tour-hint">
            {zh ? "请使用虚构资料 · 不会提交" : "Use fictional details · Nothing is sent"}
          </span>
        </div>
      </div>
      <div className="account-bg">
        <div className="wrap account-page">
          {!teacher || editing ? (
            <ApplicationForm
              practice={initial}
              newDemo
              draft={draft}
              onDraft={persist}
              practicePhoto={teacher?.photo}
              onExit={() => {
                if (teacher) {
                  edit(false);
                  window.scrollTo(0, 0);
                } else go("teacher-demo");
              }}
              onPracticeSubmit={(profile, photo) => {
                addTeacher({
                  ...profile,
                  id: demoTeacherId,
                  sample: true,
                  photo: photo === undefined ? teacher?.photo : (photo ?? undefined),
                });
                edit(false);
                window.scrollTo(0, 0);
              }}
            />
          ) : (
            <div className="registration-result panel">
              <div className="signup-heading">
                <CheckCircle2 size={20} />
                {zh ? "已模拟通过审核" : "Approval simulated"}
              </div>
              <h1>{zh ? "从学生的角度看看" : "See it as a student"}</h1>
              <p>
                {zh
                  ? "新资料已加入这次演示。真实申请需由审核员核对后才能上线。重置或退出演示即可清除。"
                  : "Your listing is in this demo only. A real profile goes live after review. Reset or exit the demo to clear it."}
              </p>
              <div className="registration-card">
                <Portrait teacher={teacher} />
                <div>
                  <strong>
                    {teacher.name} · ${teacher.rate} / {zh ? "50 分钟" : "50 min"}
                  </strong>
                  <p>{teacherBio(teacher)}</p>
                </div>
              </div>
              <div className="row">
                <button type="button" className="button primary compact" onClick={() => view(teacher)}>
                  {zh ? "查看学生端资料" : "Open student view"}
                  <ArrowRight size={16} />
                </button>
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    edit(true);
                    window.scrollTo(0, 0);
                  }}
                >
                  {zh
                    ? draft
                      ? "继续修改"
                      : "修改申请"
                    : draft
                      ? "Resume changes"
                      : "Edit application"}
                </button>
              </div>
              <p className="fine">
                {zh
                  ? "学生端将按 Maya 的实际预算和空闲时间显示可选课程和模拟预约。"
                  : "The student view uses Maya’s actual budget and schedule. Try booking there or check why a lesson doesn’t fit."}
              </p>
              <ReplyImpact key={JSON.stringify(teacher.demonstrations)} teacher={teacher} />
              {!draft && (
                <TeacherReplies
                  demo={teacher}
                  save={(demonstrations) => addTeacher({ ...teacher, demonstrations })}
                />
              )}
              <a href="#demo" className="text-link">
                {zh ? "查看 Maya 的全部匹配结果" : "See Maya’s full matches"} <ArrowRight size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
