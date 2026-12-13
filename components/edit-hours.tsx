"use client";

import { useState } from "react";
import { Check, CircleAlert } from "lucide-react";
import type { Teacher } from "@/lib/model";
import { agendaGroup, currentBooking } from "@/lib/agenda";
import { scheduleSchema } from "@/lib/validation";
import { availableSlots, inTeachingHours, scheduleOf, type TeachingSchedule } from "@/lib/schedule";
import { Dialog, useMarket } from "./shared";
import { useLanguage } from "./language";
import { Availability } from "./availability";

export type UpdateSchedule = (schedule: TeachingSchedule) => Promise<void>;
export function EditHours({
  teacher,
  save,
  close,
  hasDraft,
  exampleStart,
  exampleDates,
}: {
  teacher: Teacher;
  save: UpdateSchedule;
  close: () => void;
  hasDraft: boolean;
  exampleStart?: number;
  exampleDates?: number[];
}) {
  const { zh, localeSlot, problemText } = useLanguage();
  const { account, now, busy, demo } = useMarket();
  const [initial] = useState(() => scheduleOf(teacher));
  const [schedule, setSchedule] = useState(initial);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [leaving, ask] = useState(false);
  const dirty = JSON.stringify(schedule) !== JSON.stringify(initial);
  const parsed = scheduleSchema.safeParse(schedule);
  const starts = demo
    ? exampleStart
      ? [exampleStart]
      : []
    : (account?.teaching ?? []).filter((r) => agendaGroup(r, now) !== "history").map((r) => r.starts);
  // A later lesson can still be upcoming after lesson one moves into history.
  // A proposal is a discussion point, never an occupied slot.
  const suggestions = (
    demo
      ? (exampleDates?.slice(1) ?? [])
      : (account?.teaching ?? [])
          .filter((r) =>
            ["requested", "accepted", "paid", "checkout"].includes(currentBooking(r, now).status),
          )
          .flatMap((r) => r.proposedStarts?.slice(1) ?? [])
  ).filter((t) => t > now);
  const removed = (t: number) => !inTeachingHours(schedule, t) && inTeachingHours(initial, t);
  const affected = starts.filter(removed);
  const affectedSuggestions = suggestions.filter(removed).sort((a, b) => a - b);
  const available = availableSlots(schedule, now, demo ? starts : busy[teacher.id]).length;
  const cancel = () => {
    if (!pending) {
      if (dirty) ask(true);
      else close();
    }
  };
  async function submit() {
    if (!parsed.success || !dirty || pending) return;
    setPending(true);
    setError("");
    try {
      await save(scheduleOf(parsed.data));
      close();
    } catch (e) {
      setError((e as Error).message);
      setPending(false);
    }
  }
  return (
    <Dialog title={zh ? "编辑授课时间" : "Edit availability"} onClose={cancel} wide>
      <div className="teach-form edit-hours">
        <p className="schedule-policy">
          {zh
            ? (demo ? "只在本次演示中生效。" : "保存后立即生效，教师资料将保持上线。") +
              "现有预约和待回复的请求不变。"
            : (demo
                ? "Only this demo will change. "
                : "Your listing stays live and new hours apply immediately. ") +
              "Existing lessons and pending requests stay in place."}
        </p>
        {hasDraft && (
          <p className="fine">
            {zh
              ? "保存后，未提交的申请草稿也将使用新的时间表。"
              : "These hours will also replace the schedule in your saved application draft."}
          </p>
        )}
        <Availability
          profile={schedule}
          appointments={starts}
          suggestions={suggestions}
          update={(patch) => {
            setSchedule((v) => ({ ...v, ...patch }));
            ask(false);
            setError("");
          }}
        />
      </div>
      <div className="dialog-bottom schedule-save">
        {leaving ? (
          <div role="alert" className="unsaved-hours">
            <strong>{zh ? "放弃对授课时间的修改？" : "Discard your schedule changes?"}</strong>
            <div className="row">
              <button className="button compact secondary" onClick={() => ask(false)}>
                {zh ? "继续编辑" : "Keep editing"}
              </button>
              <button className="text-link danger" onClick={close}>
                {zh ? "放弃修改" : "Discard changes"}
              </button>
            </div>
          </div>
        ) : (
          <>
            {(!!affected.length || !!affectedSuggestions.length) && (
              <div className="changed-hours" role="status">
                <CircleAlert size={16} />
                <div>
                  {!!affected.length && (
                    <p>
                      {zh ? "仍需处理的原有预约" : "Existing commitments outside your new hours"} ·{" "}
                      {localeSlot(affected[0], schedule.zone)}
                      {affected.length > 1 &&
                        (zh ? " 等 " + affected.length + " 次" : " + " + (affected.length - 1))}
                    </p>
                  )}
                  {!!affectedSuggestions.length && (
                    <p>
                      {zh
                        ? "需与学生协调的建议时间 · " + affectedSuggestions.length + " 节"
                        : affectedSuggestions.length +
                          (affectedSuggestions.length === 1
                            ? " proposed lesson to revisit"
                            : " proposed lessons to revisit")}
                      {!affected.length && <> · {localeSlot(affectedSuggestions[0], schedule.zone)}</>}
                    </p>
                  )}
                </div>
              </div>
            )}
            {(error || !parsed.success) && (
              <p className="error" role="alert">
                {problemText(error || parsed.error!.issues[0].message)}
              </p>
            )}
            <div className="hours-row">
              <span className="fine" role="status">
                {zh
                  ? "未来两周可约 " + available + " 个时段"
                  : available + (available === 1 ? " opening" : " openings") + " in the next two weeks"}
              </span>
              <div className="row">
                <button className="subtle" disabled={pending} onClick={cancel}>
                  {zh ? "取消" : "Cancel"}
                </button>
                <button
                  className="button primary compact"
                  disabled={pending || !parsed.success || !dirty}
                  onClick={submit}
                >
                  <Check size={17} />
                  {zh ? (pending ? "保存中…" : "保存时间") : pending ? "Saving…" : "Save hours"}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
