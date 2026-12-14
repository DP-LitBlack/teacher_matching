"use client";

import { useState, type ReactNode } from "react";
import { CalendarDays, ChevronDown, Eye, Globe2, Languages, UserRound } from "lucide-react";
import { firstName, type Teacher } from "@/lib/model";
import { languageList } from "@/lib/i18n/labels";
import { weeklyStarts } from "@/lib/schedule";
import { useLanguage } from "./language";
import { useMarket, Portrait } from "./shared";
import { ProfileDialog } from "./teachers";
import { EditHours, type UpdateSchedule } from "./edit-hours";
import { ScheduleSummary } from "./availability";

export function TeacherWorkspace({
  teacher,
  children,
  sidebar,
  notice,
  teachingReplies,
  saveHours,
  exampleStart,
  exampleDates,
}: {
  teacher: Teacher;
  saveHours?: UpdateSchedule;
  exampleStart?: number;
  exampleDates?: number[];
  children: ReactNode;
  sidebar?: ReactNode;
  notice?: ReactNode;
  teachingReplies?: ReactNode;
}) {
  const { zh, localeZone } = useLanguage();
  const { zone, demo } = useMarket();
  const [preview, show] = useState(false);
  const [editing, edit] = useState(false);
  const [saved, confirm] = useState(false);
  return (
    <div className="teacher-workspace">
      <div className="desk-head teacher-demo-head">
        <Portrait teacher={teacher} />
        <div>
          <h1>
            {zh
              ? firstName(teacher.name) + " 的教师工作台"
              : firstName(teacher.name) + "’s teacher space"}
          </h1>
          <p>
            <Globe2 size={16} aria-hidden="true" />
            {zh ? "预约时间" : "Lesson times"} · {localeZone(zone)}
          </p>
        </div>
        <div className="desk-tools">
          {saveHours && (
            <button
              className="button compact secondary"
              onClick={() => {
                confirm(false);
                edit(true);
              }}
            >
              <CalendarDays size={17} />
              {zh ? "编辑授课时间" : "Edit availability"}
            </button>
          )}
          <button className="button compact secondary" onClick={() => show(true)}>
            <Eye size={17} />
            {zh ? "预览主页" : "Preview profile"}
          </button>
        </div>
      </div>
      {saved && (
        <p role="status" className="hours-confirm">
          <CalendarDays size={17} />
          {zh
            ? demo
              ? "已更新演示时间表。重置演示即可恢复。"
              : "授课时间已更新。现有预约保持不变。"
            : demo
              ? "Demo hours updated. Reset the demo to restore them."
              : "Availability updated. Existing lessons are unchanged."}
        </p>
      )}
      {notice}
      {teachingReplies}
      <div className="desk-grid">
        <div className="desk-inbox">{children}</div>
        <aside aria-label={zh ? "我的教师资料" : "My teaching profile"} className="desk-sidebar">
          <section className="panel desk-profile">
            <div className="listing-summary">
              <div className="desk-profile-head">
                <UserRound size={19} />
                <h2>{zh ? "教师资料" : "Teaching profile"}</h2>
                {demo && <span>{zh ? "示例" : "Sample"}</span>}
              </div>
              <div className="desk-identity">
                <b>{teacher.name}</b>
                <span>{teacher.qualification}</span>
              </div>
              <div className="spoken-list">
                <Languages size={15} />
                {languageList(teacher.languages, zh)}
              </div>
              <TeachingSummary teacher={teacher} />
            </div>
            {sidebar && <div className="desk-profile-actions">{sidebar}</div>}
          </section>
        </aside>
      </div>
      {editing && saveHours && (
        <EditHours
          teacher={teacher}
          hasDraft={!!notice}
          exampleStart={exampleStart}
          exampleDates={exampleDates}
          close={() => edit(false)}
          save={async (schedule) => {
            await saveHours(schedule);
            confirm(true);
          }}
        />
      )}
      {preview && (
        <ProfileDialog
          teacher={teacher}
          preview
          useCalendar
          heldStart={exampleStart}
          returnLabel={zh ? "返回教师工作台" : "Back to teacher space"}
          onClose={() => show(false)}
        />
      )}
    </div>
  );
}
function TeachingSummary({ teacher: t }: { teacher: Teacher }) {
  const { zh, tr, localeZone } = useLanguage();
  const starts = weeklyStarts(t);
  return (
    <>
      <div className="tags">
        {t.skills.map((s) => (
          <span key={s}>{tr(s)}</span>
        ))}
      </div>
      <div className="desk-pricing">
        <div>
          <strong>${t.rate}</strong>
          <small>{zh ? "每节 50 分钟" : "Per 50 min"}</small>
        </div>
        <div>
          <strong>{starts}</strong>
          <small>{zh ? "每周可约时段" : "Weekly slots"}</small>
        </div>
      </div>
      <details className="listing-hours">
        <summary>
          <CalendarDays size={17} />
          {zh ? "每周授课时间" : "Weekly hours"}
          <ChevronDown size={16} />
        </summary>
        <p>{localeZone(t.zone)}</p>
        <ScheduleSummary profile={t} />
      </details>
    </>
  );
}
