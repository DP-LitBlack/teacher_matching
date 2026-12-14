"use client";

import { useState, useRef } from "react";
import { MessageSquareText } from "lucide-react";
import { returnReasons, sameReplies, type TeachingExample } from "@/lib/teaching-samples";
import type { Application, Profile } from "@/lib/model";
import { useLanguage } from "./language";
import { Dialog, requestJson, Select } from "./shared";
import { ReplyEditor, invalidExample, showInvalidExample } from "./reply-editor";
import { PublishedReplies } from "./teaching-task";

export type Reason = (typeof returnReasons)[number];
const reasonLabels: Record<Reason, [string, string]> = {
  approach: ["Style label", "教法标签"],
  content: ["Accuracy", "讲解内容"],
  privacy: ["Privacy", "隐私信息"],
  translation: ["Translation", "中文译文"],
};
const feedback: Record<Reason, [string, string]> = {
  approach: ["Choose the approach that your reply actually uses.", "请根据实际讲解内容重新选择教法。"],
  content: [
    "Address the student’s answer and give an accurate next step.",
    "请针对学生的作答，给出准确、具体的下一步建议。",
  ],
  privacy: ["Remove names, links and identifying details.", "请删除姓名、链接和可识别身份的信息。"],
  translation: [
    "Check that the Chinese text matches the English reply.",
    "请核对中文译文，确保与英文原文一致。",
  ],
};

export function RevisionReason({
  reason,
  pick,
}: {
  reason?: Reason;
  pick: (reason: Reason | undefined) => void;
}) {
  const { zh } = useLanguage();
  return (
    <label className="field revision-reason">
      {zh ? "老师需要修改什么？" : "What should the teacher revise?"}
      <Select
        value={reason ?? ""}
        onChange={(e) => pick(e.target.value ? (e.target.value as Reason) : undefined)}
      >
        <option value="">{zh ? "选择一项修改建议" : "Choose feedback"}</option>
        {returnReasons.map((k) => (
          <option key={k} value={k}>
            {reasonLabels[k][zh ? 1 : 0]}
          </option>
        ))}
      </Select>
      {reason && <small>{feedback[reason][zh ? 1 : 0]}</small>}
    </label>
  );
}

type Props = { app: Application; after: () => Promise<void> };
const endpoint = "/api/teaching-replies";

function Proposal({ app }: { app: Application }) {
  const { zh, tr } = useLanguage();
  const proposed = app.replyReview!;
  const removed = app.profile.demonstrations?.filter(
    (x) => !proposed.replies.some((r) => r.skill === x.skill),
  );
  return (
    <div className="reply-proposal">
      <strong>{zh ? "送审的讲解" : "Submitted replies"}</strong>
      {!!removed?.length && (
        <p>
          {zh ? "申请移除" : "Proposed removal"} · {removed.map((e) => tr(e.skill)).join(" · ")}
        </p>
      )}
      <PublishedReplies review profile={{ ...app.profile, demonstrations: proposed.replies }} />
    </div>
  );
}

type PracticeProps = { demo: Profile; save: (replies: TeachingExample[] | undefined) => void };
export function TeacherReplies(props: Props | PracticeProps) {
  const practice = "demo" in props;
  const app = practice ? undefined : props.app;
  const profile = practice ? props.demo : props.app.profile;
  const keepEditing = useRef<HTMLButtonElement>(null);
  const { zh, problemText } = useLanguage();
  const proposed = app?.replyReview;
  const original = profile.demonstrations;
  const pending = proposed?.reason === null;
  const [editing, edit] = useState(false);
  const [items, set] = useState<TeachingExample[] | undefined>(proposed?.replies ?? original);
  const [confirmed, confirm] = useState(false);
  const [leaving, leave] = useState(false);
  const [error, fail] = useState("");
  const [sending, send] = useState(false);
  const [withdrawing, withdraw] = useState(false);
  const data = { ...profile, demonstrations: items };
  const changed = !sameReplies(proposed?.replies ?? original, items);
  const hasChanges = !sameReplies(original, items) && (!proposed || changed);
  const title = original?.length
    ? zh
      ? "管理讲解示例"
      : "Manage teaching replies"
    : zh
      ? "添加讲解示例"
      : "Add a teaching reply";
  const close = () => {
    if (sending) return;
    if (changed) {
      leave(true);
      requestAnimationFrame(() => keepEditing.current?.focus());
      return;
    }
    edit(false);
    fail("");
    confirm(false);
    withdraw(false);
  };
  async function submit(cancel = false) {
    if (sending || (cancel && !proposed)) return;
    if (!cancel) {
      const invalid = invalidExample(data);
      if (invalid) {
        const id = showInvalidExample(invalid);
        fail("Complete or remove the unfinished teaching reply. Keep contact details and links out.");
        requestAnimationFrame(() => document.getElementById(id)?.focus());
        return;
      }
      if (!confirmed || !hasChanges) return;
      if (practice) {
        props.save(items);
        edit(false);
        confirm(false);
        fail("");
        return;
      }
    }
    if (practice || !app) return;
    send(true);
    fail("");
    try {
      const ref = { id: app.id, version: app.submitted };
      if (cancel && proposed)
        await requestJson(endpoint, "PATCH", { ...ref, reviewId: proposed.id, action: "withdraw" });
      else
        await requestJson(endpoint, "POST", {
          ...ref,
          replaces: proposed?.id ?? null,
          replies: items ?? [],
          consent: true,
        });
      edit(false);
      await props.after();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      send(false);
      withdraw(false);
    }
  }
  return (
    <div className="manage-replies">
      <b>
        <MessageSquareText size={17} />
        {zh ? "讲解示例" : "Teaching replies"}
      </b>
      {pending ? (
        <p role="status">
          {zh
            ? "新讲解审核中。学生仍可查看原资料并预约。"
            : "Replies under review. Your current listing stays bookable."}
        </p>
      ) : proposed?.reason ? (
        <p role="status">
          {zh ? "请修改讲解" : "Revision requested"} · {feedback[proposed.reason][zh ? 1 : 0]}
        </p>
      ) : (
        <p>
          {original?.length
            ? practice
              ? zh
                ? "修改讲解，再查看匹配度如何变化。"
                : "Change a reply to see how it affects the match."
              : zh
                ? "单独更新讲解，审核期间仍可接课。"
                : "Update replies while your listing stays live."
            : zh
              ? "针对一道题写一份讲解，即可参与该单项的教法匹配。"
              : "Answer one prompt to be considered for a style match in that skill."}
        </p>
      )}
      <button className="text-link" type="button" onClick={() => edit(true)}>
        {pending
          ? zh
            ? "查看送审内容"
            : "View submission"
          : proposed
            ? zh
              ? "修改讲解"
              : "Revise replies"
            : title}
      </button>
      {proposed && !practice && (
        <button className="text-link" type="button" onClick={props.after}>
          {zh ? "刷新状态" : "Check status"}
        </button>
      )}
      {editing && (
        <Dialog wide title={title} onClose={close}>
          <div className="review-author">
            <p>
              {practice
                ? zh
                  ? "模拟审核通过仅更新本次演示，退出后清除。"
                  : "Approval is simulated. Your reply is cleared when you leave the demo."
                : zh
                  ? "仅更新讲解示例。审核通过前，学生看到的资料和可预约时间保持不变。"
                  : "Only teaching replies change. Your current profile and booking times stay available during review."}
            </p>
            {pending && app ? (
              <Proposal app={app} />
            ) : (
              <>
                {proposed?.reason && (
                  <p className="author-reminder">{feedback[proposed.reason][zh ? 1 : 0]}</p>
                )}
                <ReplyEditor
                  expanded
                  profile={data}
                  change={(v) => {
                    set(v);
                    confirm(false);
                    leave(false);
                    fail("");
                  }}
                />
                {!!original?.length && !items?.length && (
                  <p>{zh ? "审核通过后将移除所有讲解。" : "Approval would remove all your replies."}</p>
                )}
                {proposed && !changed && (
                  <p className="fine">
                    {zh
                      ? "请根据审核意见修改后再提交。"
                      : "Make the requested change before resubmitting."}
                  </p>
                )}
                <label className="consent">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => confirm(e.target.checked)}
                  />
                  <span>
                    {practice
                      ? zh
                        ? "我了解这只是演示，不会发布任何内容。"
                        : "I understand this is only a demo. Nothing will be published."
                      : !items?.length
                        ? zh
                          ? "我确认要在审核通过后移除全部讲解。"
                          : "I agree to remove all replies once the change is approved."
                        : zh
                          ? "我确认讲解由本人撰写，审核通过后可以匿名对比并显示在我的主页。"
                          : "I wrote these replies and agree to show them anonymously in comparisons and on my profile after approval."}
                  </span>
                </label>
              </>
            )}
            {error && (
              <p role="alert" className="error">
                {problemText(error)}
              </p>
            )}
            {leaving ? (
              <div className="leave-reply" role="alert">
                <p>
                  {zh
                    ? "关闭后会丢失未提交的修改。"
                    : "Closing will discard the changes you haven’t sent."}
                </p>
                <button
                  type="button"
                  ref={keepEditing}
                  className="text-link"
                  onClick={() => leave(false)}
                >
                  {zh ? "继续填写" : "Keep editing"}
                </button>
                <button
                  type="button"
                  className="text-link danger"
                  onClick={() => {
                    set(proposed?.replies ?? original);
                    leave(false);
                    edit(false);
                    fail("");
                    confirm(false);
                  }}
                >
                  {zh ? "放弃修改" : "Discard changes"}
                </button>
              </div>
            ) : (
              <div className="row">
                {!pending && !withdrawing && (
                  <button
                    className="button compact primary"
                    type="button"
                    disabled={sending || !confirmed || !hasChanges}
                    onClick={() => void submit()}
                  >
                    {practice
                      ? zh
                        ? "模拟审核通过"
                        : "Simulate approval"
                      : zh
                        ? "提交讲解审核"
                        : "Send replies for review"}
                  </button>
                )}
                {proposed && (
                  <button
                    className="text-link danger"
                    type="button"
                    disabled={sending}
                    onClick={() => (withdrawing ? void submit(true) : withdraw(true))}
                  >
                    {withdrawing
                      ? zh
                        ? "确认撤回"
                        : "Confirm withdrawal"
                      : zh
                        ? "撤回讲解"
                        : "Withdraw replies"}
                  </button>
                )}
                {withdrawing && (
                  <button type="button" className="subtle" onClick={() => withdraw(false)}>
                    {zh ? "取消" : "Cancel"}
                  </button>
                )}
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}

export function ReviewReplies({ app, after }: Props) {
  const { zh, problemText } = useLanguage();
  const [reason, pick] = useState<Reason>();
  const [choice, choose] = useState<"approve" | "return">();
  const [busy, set] = useState(false);
  const [error, fail] = useState("");
  const review = app.replyReview;
  if (!review || review.reason) return null;
  async function act() {
    if (busy || !choice || !review || (choice === "return" && !reason)) return;
    set(true);
    fail("");
    try {
      await requestJson(endpoint, "PATCH", {
        id: app.id,
        version: app.submitted,
        reviewId: review.id,
        action: choice,
        reason: choice === "return" ? reason : undefined,
      });
      await after();
    } catch (e) {
      fail((e as Error).message);
    } finally {
      set(false);
      choose(undefined);
    }
  }
  return (
    <section className="review-proposal">
      <h3>{zh ? "讲解更新待审核" : "Teaching replies awaiting review"}</h3>
      <p>
        {zh
          ? "核对匿名性、准确性、教法和译文。通过后，仅替换下方列出的讲解，其他资料不变。"
          : "Check anonymity, accuracy, the approach and any translation. Approval replaces the set of replies only."}
      </p>
      <Proposal app={app} />
      {choice === "return" && <RevisionReason reason={reason} pick={pick} />}
      {error && (
        <p className="error" role="alert">
          {problemText(error)}
        </p>
      )}
      <div className="row">
        {choice ? (
          <>
            <button
              className="button compact primary"
              type="button"
              disabled={busy || (choice === "return" && !reason)}
              onClick={act}
            >
              {choice === "approve"
                ? zh
                  ? "确认发布讲解"
                  : "Confirm publishing replies"
                : zh
                  ? "确认退回"
                  : "Confirm revision request"}
            </button>
            <button
              type="button"
              className="subtle"
              disabled={busy}
              onClick={() => {
                choose(undefined);
                pick(undefined);
              }}
            >
              {zh ? "取消" : "Cancel"}
            </button>
          </>
        ) : (
          <>
            <button className="button compact primary" type="button" onClick={() => choose("approve")}>
              {zh ? "通过讲解" : "Approve replies"}
            </button>
            <button className="text-link" type="button" onClick={() => choose("return")}>
              {zh ? "请老师修改" : "Request a revision"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
