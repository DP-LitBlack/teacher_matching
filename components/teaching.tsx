"use client";
import { useLanguage } from "./language";
import { LocalizedForm } from "./localized-form";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BadgeCheck,
  FilePenLine,
  Save,
  Camera,
  Check,
  CircleCheck,
  Pause,
  Pencil,
  RefreshCw,
  UsersRound,
  X,
} from "lucide-react";
import {
  firstIncomplete,
  readTeacherDraft,
  writeTeacherDraft,
  type TeacherDraft,
} from "@/lib/teacher-draft";
import { languagesZh, languagesEn, countryLabel } from "@/lib/i18n/labels";
import { exams, type Application, type Profile } from "@/lib/model";
import { profileFields, profileSchema } from "@/lib/validation";
import { Busy, Empty, Portrait, requestJson, signInLink, Spot, useMarket } from "./shared";
import { ReplyEditor, invalidExample, showInvalidExample } from "./reply-editor";
import { PublishedReplies } from "./teaching-task";
import { Availability, ScheduleSummary, ScheduleWarnings } from "./availability";
import { teachingDates } from "@/lib/agenda";
import { Chips } from "./preferences";
import { dimensions, methods, teacherMethods, stages, stageLabels, teacherTopics } from "@/lib/learning";
import { ProfileDialog } from "./teachers";
import { ListingReview, TeachingOrder } from "./listing-review";
import { Reservations } from "./reservations";
import type { TeachingSchedule } from "@/lib/schedule";
import { TeacherWorkspace } from "./teacher-workspace";

function toggled<T>(items: T[], value: T) {
  return items.includes(value) ? items.filter((v) => v !== value) : [...items, value];
}
function ToggleGroup<T extends string | number>({
  values,
  selected,
  change,
  label,
  group,
}: {
  values: readonly T[];
  selected: T[];
  change: (v: T[]) => void;
  label?: (v: T) => string;
  group: string;
}) {
  const { tr } = useLanguage();

  return (
    <div className="options toggles" role="group" aria-label={group}>
      {values.map((value) => (
        <button
          type="button"
          key={value}
          onClick={() => change(toggled(selected, value))}
          aria-pressed={selected.includes(value)}
        >
          {tr(label ? label(value) : String(value))}
        </button>
      ))}
    </div>
  );
}
// Re-encode the public avatar client-side. Keep only a small square JPEG
// without the uploaded file's location metadata or original filename.
async function avatar(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw new Error("Choose a JPEG, PNG or WebP photo under 8 MB.");
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Couldn’t prepare the photo.");
  ctx.fillStyle = "#f3f6ff";
  ctx.fillRect(0, 0, 480, 480);
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 480, 480);
  image.close();
  const data = canvas.toDataURL("image/jpeg", 0.83);
  if (data.length > 220000) throw new Error("Choose a simpler or smaller headshot.");
  return data;
}

export function ApplicationForm({
  onExit,
  practice,
  portrait,
  onPracticeSubmit,
  draft,
  onDraft,
}: {
  draft?: TeacherDraft | null;
  onDraft: (v: TeacherDraft | null) => boolean;
  onExit: () => void;
  practice?: Profile;
  portrait?: number;
  onPracticeSubmit?: (p: Profile) => void;
}) {
  const { problemText, teacherBio, tr, zh } = useLanguage();

  const { account, zone, refresh, notify, now } = useMarket();
  const application = practice ? null : account?.application;
  const [step, setStep] = useState(draft?.step ?? 0);
  const [reached, setReached] = useState(draft?.reached ?? 0);
  const [dirty, setDirty] = useState(!!draft);
  const [stored, setStored] = useState(true);
  const heading = useRef<HTMLHeadingElement>(null);
  const [restored, setRestored] = useState(!!draft);
  const [leave, setLeave] = useState(false);
  const [preview, setPreview] = useState(false);
  const [photo, setPhoto] = useState<string | null | undefined>(draft?.photo);
  const [profile, setProfile] = useState<Profile>(
    draft?.profile ??
      practice ??
      application?.profile ?? {
        name: account?.name && account.name !== account.email ? account.name : "",
        country: "",
        languages: "English",
        years: 1,
        qualification: "",
        exams: [],
        skills: [],
        bio: "",
        rate: 30,
        zone,
        weekdays: [],
        hours: [],
      },
  );
  const [hiddenExamples, setHiddenExamples] = useState<NonNullable<Profile["demonstrations"]>>([]);
  const [showChinese, setShowChinese] = useState(!!profile.bioZh);
  const [confirm, setConfirm] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!dirty) return;
    setStored(onDraft({ profile, step, reached, photo }));
  }, [profile, dirty, step, reached, photo, onDraft]);
  useEffect(() => {
    const top = heading.current?.closest(".teach-form")?.getBoundingClientRect().top;
    window.scrollTo(
      0,
      top !== undefined && (step > 0 || innerHeight < 740) ? window.scrollY + top - 12 : 0,
    );
    heading.current?.focus({ preventScroll: true });
  }, [step]);
  const update = (partial: Partial<Profile>) => {
    setDirty(true);
    setConfirm(false);
    setProfile((p) => {
      const next = { ...p, ...partial };
      if (partial.skills || partial.exams) {
        const valid = teacherTopics(next.skills, next.exams);
        next.expertise = next.expertise?.filter((t) => valid.includes(t));
      }
      return next;
    });
    setError("");
  };
  const changeStep = (next: number) => {
    setStep(next);
    setReached((last) => Math.max(last, next));
    setRestored(false);
    setDirty(true);
    setLeave(false);
    setError("");
  };
  const picture = photo === undefined ? application?.photo : (photo ?? undefined);
  const flag = (key: string, message: string) => {
    setError(message);
    requestAnimationFrame(() => {
      const root = document.getElementById(key);
      const field = root?.matches("input,textarea")
        ? root
        : root?.querySelector<HTMLElement>("button, input, textarea");
      field?.focus({ preventScroll: true });
      root?.scrollIntoView({ block: "center" });
    });
  };
  const submit = async () => {
    if (step === 0) {
      const valid = profileFields
        .pick({ name: true, country: true, languages: true, bio: true, bioZh: true })
        .strip()
        .safeParse(profile);
      if (!valid.success) {
        if (valid.error.issues[0]?.path[0] === "bioZh") {
          setShowChinese(true);
          flag("teacher-bioZh", valid.error.issues[0].message);
          return;
        }
        const issue = valid.error.issues[0];
        flag("teacher-" + issue.path[0], issue.message);
        return;
      }
      changeStep(1);
      return;
    }
    if (step === 1) {
      if (!profile.skills.length || !profile.exams.length) {
        if (!profile.exams.length) flag("teaching-tests", "Select a test type.");
        else flag("teaching-skills", "Select a skill.");
        return;
      }
      if (profile.qualification.trim().length < 2) {
        flag("teacher-qualification", "Please add a teaching qualification.");
        return;
      }
      const invalid = invalidExample(profile);
      if (invalid) {
        flag(
          showInvalidExample(invalid),
          "Complete or remove the unfinished teaching reply. Keep contact details and links out.",
        );
        return;
      }
      changeStep(2);
      return;
    }
    const parsed = profileSchema.safeParse(profile);
    if (!parsed.success) {
      const incomplete = firstIncomplete(profile);
      if (incomplete < 2) changeStep(incomplete);
      flag(profile.weekdays.length ? "teaching-hours" : "teaching-days", parsed.error.issues[0].message);
      return;
    }
    if (!confirm) {
      setError("Please confirm that your details are accurate.");
      return;
    }
    if (practice) {
      onDraft(null);
      onPracticeSubmit?.(parsed.data);
      return;
    }
    setPending(true);
    setError("");
    try {
      await requestJson("/api/applications", "POST", {
        profile: parsed.data,
        consent: true,
        photo,
        version: application?.submitted ?? null,
      });
      setDirty(false);
      onDraft(null);
      await refresh();
      onExit();
      notify("Application submitted for review");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
    }
  };
  const draftTeacher = {
    ...profile,
    photo: picture,
    portrait: photo === undefined ? portrait : undefined,
    id: "draft",
  };
  const hasPicture = !!picture || draftTeacher.portrait !== undefined;
  const labels = ["Your profile", "Teaching experience", "Availability"];
  const sectionNames = zh
    ? ["个人资料", "教学经验", "授课时间"]
    : ["Profile", "Teaching", "Availability"];
  const allowed = Math.min(reached, firstIncomplete(profile));
  const dates = step === 2 && application && account ? teachingDates(account.teaching, now) : undefined;
  return (
    <div className="application-grid">
      <LocalizedForm
        className="panel teach-form"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="quiz-top">
          <span>
            {zh ? `教师入驻申请 · 第 ${step + 1} / 3 步` : <>Teacher application · {step + 1} of 3</>}
          </span>
          <button
            className="subtle"
            type="button"
            disabled={pending}
            onClick={() => (dirty && !stored ? setLeave(true) : onExit())}
          >
            <X size={16} />
            {dirty && stored && !practice ? (zh ? "保存并退出" : "Save & exit") : zh ? "退出" : "Exit"}
          </button>
        </div>
        <nav className="progress teacher-steps" aria-label={zh ? "申请步骤" : "Application steps"}>
          {sectionNames.map((name, index) => (
            <button
              key={index}
              type="button"
              aria-label={
                zh ? "第 " + (index + 1) + " 步，" + name : "Step " + (index + 1) + ", " + name
              }
              className={index <= step ? "filled" : ""}
              aria-current={step === index ? "step" : undefined}
              disabled={pending || index > allowed}
              onClick={() => {
                if (index !== step) changeStep(index);
              }}
            >
              <span aria-hidden="true" />
              {name}
            </button>
          ))}
        </nav>
        {leave && (
          <div role="alert" className="leave-application">
            <p>
              {zh
                ? "当前浏览器无法暂存草稿，退出会丢失未保存的修改。"
                : "Your browser can’t save this draft. Leaving will discard unsaved changes."}
            </p>
            <button type="button" className="text-link" onClick={() => setLeave(false)}>
              {zh ? "继续填写" : "Keep editing"}
            </button>
            <button
              type="button"
              className="text-link danger"
              onClick={() => {
                onDraft(null);
                onExit();
              }}
            >
              {zh ? "放弃修改并退出" : "Discard and exit"}
            </button>
          </div>
        )}
        {restored && (
          <p className="draft-note" role="status">
            <FilePenLine size={16} />
            {zh ? "已恢复申请草稿" : "Application resumed"}
          </p>
        )}
        <h1 tabIndex={-1} ref={heading}>
          {tr(labels[step])}
        </h1>
        {step === 0 ? (
          <>
            <div className="upload-row">
              <Portrait teacher={{ ...draftTeacher, name: profile.name || "?" }} />
              <div className="upload-actions">
                <label className="file-picker">
                  <Camera size={18} />
                  {zh
                    ? hasPicture
                      ? "更换照片"
                      : "上传照片"
                    : hasPicture
                      ? "Change photo"
                      : "Add photo"}
                  <input
                    type="file"
                    aria-label={zh ? "个人照片" : "Profile photo"}
                    accept="image/png,image/jpeg,image/webp"
                    disabled={pending}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (!file) return;
                      setPending(true);
                      try {
                        setPhoto(await avatar(file));
                        setDirty(true);
                        setConfirm(false);
                        setError("");
                      } catch (err) {
                        setError((err as Error).message || "Choose another image.");
                      } finally {
                        setPending(false);
                      }
                    }}
                  />
                </label>
                {hasPicture ? (
                  <button
                    type="button"
                    className="text-link danger"
                    disabled={pending}
                    onClick={() => {
                      setPhoto(null);
                      setDirty(true);
                      setConfirm(false);
                    }}
                  >
                    {zh ? "删除" : "Remove"}
                  </button>
                ) : (
                  <p className="fine">
                    {zh
                      ? "选填 · 支持 JPG、PNG 或 WebP，最大 8 MB"
                      : "Optional · JPG, PNG or WebP up to 8 MB"}
                  </p>
                )}
              </div>
            </div>
            <div className="fields">
              <label className="field">
                {zh ? "公开显示的姓名" : "Public name"}
                <input
                  required
                  id="teacher-name"
                  autoComplete="name"
                  minLength={2}
                  maxLength={70}
                  value={profile.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
              </label>
              <label className="field">
                {zh ? "国家或地区" : "Country"}
                <input
                  required
                  id="teacher-country"
                  autoComplete="country-name"
                  minLength={2}
                  maxLength={70}
                  placeholder={zh ? "英国" : "United Kingdom"}
                  value={profile.country}
                  onChange={(e) => update({ country: e.target.value })}
                />
              </label>
            </div>
            <label className="field">
              {zh ? "使用的语言" : "Languages you speak"}
              <input
                required
                minLength={2}
                id="teacher-languages"
                maxLength={120}
                placeholder={zh ? "例如 英语、普通话" : "e.g. English, Mandarin"}
                value={profile.languages}
                onChange={(e) => update({ languages: e.target.value })}
              />
              <small>
                {zh
                  ? "用顿号或逗号分隔，方便学生按语言找到你。"
                  : "Separate languages with commas so students can find you."}
              </small>
            </label>
            <label className="field">
              {zh ? "个人简介" : "Introduce yourself"}
              <textarea
                required
                id="teacher-bio"
                minLength={60}
                maxLength={800}
                rows={4}
                placeholder={
                  zh
                    ? "你会怎样帮助学生备考雅思？通常一节课会安排哪些内容？"
                    : "How do you help students prepare for IELTS? What happens in a typical lesson?"
                }
                value={profile.bio}
                onChange={(e) => update({ bio: e.target.value })}
              />
              <small>
                {zh ? (
                  `${profile.bio.trim().length} / 800 个字符 · 至少 60 个字符。请勿填写私人联系方式。`
                ) : (
                  <>
                    {profile.bio.trim().length} / 800 characters · Minimum 60. Leave out private contact
                    details.
                  </>
                )}
              </small>
            </label>
            <details
              className="second-bio"
              open={showChinese}
              onToggle={(event) => setShowChinese(event.currentTarget.open)}
            >
              <summary>{zh ? "中文简介（选填）" : "Chinese introduction (optional)"}</summary>
              <p className="fine">
                {zh
                  ? "如需双语展示，请在上方填写英文简介，在这里填写中文简介。未填写时，两种界面都会使用上方的简介。"
                  : "To show both versions, write your English introduction above and add Chinese here. Otherwise students see the same introduction in both languages."}
              </p>
              <label className="field">
                {zh ? "给中文读者的简介" : "Introduction for Chinese readers"}
                <textarea
                  id="teacher-bioZh"
                  lang="zh-CN"
                  onInvalid={() => setShowChinese(true)}
                  placeholder={
                    zh ? "请用中文介绍你的教学方式和课堂安排。" : "Describe your teaching in Chinese."
                  }
                  rows={3}
                  minLength={20}
                  maxLength={800}
                  value={profile.bioZh ?? ""}
                  onChange={(e) => update({ bioZh: e.target.value || undefined })}
                />
                <small>
                  {profile.bioZh?.trim().length ?? 0}
                  {zh
                    ? " / 800 个字符 · 如填写，至少 20 个字符。"
                    : " / 800 characters · Minimum 20 if supplied."}
                </small>
              </label>
            </details>
          </>
        ) : step === 1 ? (
          <>
            <div className="fields credential-fields">
              <label className="field">
                {zh ? "教学资质" : "Qualification"}
                <input
                  required
                  minLength={2}
                  id="teacher-qualification"
                  maxLength={85}
                  placeholder={zh ? "例如 CELTA" : "e.g. CELTA"}
                  value={profile.qualification}
                  onChange={(e) => update({ qualification: e.target.value })}
                />
              </label>
              <label className="field">
                {zh ? "教龄（年）" : "Years teaching"}
                <input
                  type="number"
                  required
                  min={0}
                  max={75}
                  value={Number.isNaN(profile.years) ? "" : profile.years}
                  onChange={(e) => update({ years: e.target.valueAsNumber })}
                />
              </label>
              <label className="field">
                {zh ? "每节课价格（50 分钟，美元）" : "Price per 50-minute lesson (USD)"}
                <input
                  type="number"
                  required
                  min={5}
                  max={500}
                  value={Number.isNaN(profile.rate) ? "" : profile.rate}
                  onChange={(e) => update({ rate: e.target.valueAsNumber })}
                />
              </label>
            </div>
            <fieldset className="field" id="teaching-tests">
              <legend>{zh ? "教授的考试类别" : "Tests you teach"}</legend>
              <ToggleGroup
                values={exams}
                selected={profile.exams}
                change={(next) => update({ exams: next })}
                group={zh ? "考试类别" : "Test types"}
              />
            </fieldset>
            <fieldset className="field" id="teaching-skills">
              <legend>{zh ? "教学单项" : "Skills you teach"}</legend>
              <p className="fine">
                {zh
                  ? "按擅长程度排序。排在第一位的单项对匹配影响最大。"
                  : "Rank the skills you teach. Your strongest skill has the most influence on matches."}
              </p>
              <TeachingOrder
                order={profile.skills}
                change={(next) => {
                  // Temporarily unticking and reticking a skill should not erase a reply.
                  const replies = [...(profile.demonstrations ?? []), ...hiddenExamples];
                  setHiddenExamples(replies.filter((e) => !next.includes(e.skill)));
                  const included = replies.filter((e) => next.includes(e.skill));
                  update({ skills: next, demonstrations: included.length ? included : undefined });
                }}
              />
              {hiddenExamples.length > 0 && (
                <p className="fine" role="status">
                  {zh
                    ? "已移除对应讲解。离开此页前重新勾选该单项即可恢复。"
                    : "Associated replies removed. Reselect the skill before leaving this page to restore them."}
                </p>
              )}
            </fieldset>
            <ReplyEditor profile={profile} change={(demonstrations) => update({ demonstrations })} />
            <div className="teaching-optional">
              <h2>
                {zh ? "匹配偏好" : "Matching preferences"} <span>{zh ? "选填" : "Optional"}</span>
              </h2>
              {!!profile.exams.length && !!profile.skills.length && (
                <div className="refine-field">
                  <strong>{zh ? "你擅长辅导哪些具体技巧？" : "Specific techniques you coach"}</strong>
                  <p className="fine">
                    {zh
                      ? "最多选择 6 项。我们会据此匹配需要这些专项辅导的学生。"
                      : "Choose up to six. We use these to match students who need help with these exact tasks."}
                  </p>
                  <Chips
                    label={zh ? "教学专长" : "Teaching specialties"}
                    items={teacherTopics(profile.skills, profile.exams)}
                    selected={profile.expertise ?? []}
                    limit={6}
                    format={(t) => dimensions[t].label}
                    onChange={(expertise) => update({ expertise })}
                  />
                </div>
              )}
              <div className="refine-field">
                <strong>{zh ? "你通常怎样提供反馈？" : "How do you give feedback?"}</strong>
                <p className="fine">
                  {zh ? "最多选择 3 种常用方式。" : "Choose up to three methods you regularly use."}
                </p>
                <Chips
                  label={zh ? "教学方式" : "Teaching methods"}
                  items={methods}
                  selected={profile.methods ?? []}
                  limit={3}
                  format={(m) => teacherMethods[m]}
                  onChange={(methods) => update({ methods })}
                />
              </div>
              <div className="refine-field">
                <strong>{zh ? "常教学生的起点分数" : "Starting bands you usually teach"}</strong>
                <Chips
                  label={zh ? "学生起点水平" : "Teaching levels"}
                  items={stages}
                  selected={profile.levels ?? []}
                  format={(s) => stageLabels[s]}
                  onChange={(levels) => update({ levels })}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <Availability profile={profile} update={update} {...dates} />
            {application && dates && (
              <ScheduleWarnings schedule={profile} initial={application.profile} {...dates} />
            )}
            <ListingReview teacher={draftTeacher} open={() => setPreview(true)} />
            {application?.status === "approved" && (
              <p className="hint">
                {zh
                  ? "重新提交后，资料将暂时隐藏，直至再次通过审核。已有预约仍保留在教师工作台。"
                  : "Submitting changes hides your profile until it is reviewed again. Existing bookings stay in your teacher space."}
              </p>
            )}
            <label className="consent">
              <input
                type="checkbox"
                required
                checked={confirm}
                onChange={(e) => setConfirm(e.target.checked)}
              />
              {practice ? (
                <span>
                  {zh
                    ? "我了解这是模拟申请。资料仅用于本次演示，不会提交或发布。"
                    : "I understand this is a practice application. My details stay in this demo and won’t be published."}
                </span>
              ) : (
                <span>
                  {zh ? (
                    `我确认资料真实准确。同意 Bandwise 审核通过后公开这份资料，并把我的邮箱（${account?.email}）提供给我已接受预约的学生。`
                  ) : (
                    <>
                      I confirm my details are accurate. Bandwise may publish this profile after review
                      and share my email ({account?.email}) with students whose requests I accept.
                    </>
                  )}
                </span>
              )}
            </label>
          </>
        )}
        <div className="teacher-actions">
          {error && (
            <p role="alert" className="error">
              {problemText(error)}
            </p>
          )}
          <div className="quiz-nav">
            {step === 0 && !practice && (
              <span className={stored ? "draft-indicator" : "draft-indicator warning"}>
                <Save size={16} />
                {zh
                  ? stored
                    ? dirty
                      ? "已暂存"
                      : "可在本标签页继续"
                    : "未保存"
                  : stored
                    ? dirty
                      ? "Saved in this tab"
                      : "Saves in this tab"
                    : "Not saved"}
              </span>
            )}
            {step > 0 && (
              <button
                type="button"
                className="subtle"
                disabled={pending}
                onClick={() => changeStep(step - 1)}
              >
                {zh ? "返回" : "Back"}
              </button>
            )}
            <button type="submit" disabled={pending} className="button primary">
              {pending ? (
                <Busy label={zh ? "正在保存" : "Saving"} />
              ) : step < 2 ? (
                zh ? (
                  "下一步"
                ) : (
                  "Continue"
                )
              ) : practice ? (
                zh ? (
                  "模拟提交"
                ) : (
                  "Try submitting"
                )
              ) : zh ? (
                "提交申请"
              ) : (
                "Submit application"
              )}
            </button>
          </div>
        </div>
      </LocalizedForm>
      {preview && <ProfileDialog teacher={draftTeacher} preview onClose={() => setPreview(false)} />}
      <aside className="panel teach-preview">
        <h2>{zh ? "资料预览" : "Profile preview"}</h2>
        <Portrait teacher={{ ...draftTeacher, name: profile.name || "?" }} />
        <h3>{zh ? profile.name || "你的姓名" : profile.name || "Your name"}</h3>
        <p>
          {zh
            ? [tr(profile.qualification), countryLabel(profile.country, zh)]
                .filter(Boolean)
                .join(" · ") || "雅思老师"
            : [profile.qualification, countryLabel(profile.country, zh)].filter(Boolean).join(" · ") ||
              "IELTS teacher"}
        </p>
        <div className="tags">
          {profile.skills.map((s) => (
            <span key={s}>{tr(s)}</span>
          ))}
        </div>
        <p>
          {zh
            ? teacherBio(profile) || "告诉学生你会怎样帮助他们进步。"
            : profile.bio || "Tell students how you’ll help them make progress."}
        </p>
        {!!profile.expertise?.length && (
          <p>
            <strong>{zh ? "教学专长" : "Specialties"}</strong>
            <br />
            {zh
              ? profile.expertise.map((t) => tr(dimensions[t].label)).join(" · ")
              : profile.expertise.map((t) => dimensions[t].label).join(" · ")}
          </p>
        )}
        {!!profile.methods?.length && (
          <p>
            <strong>{zh ? "反馈方式" : "Feedback"}</strong>
            <br />
            {zh
              ? profile.methods.map((m) => tr(teacherMethods[m])).join(" · ")
              : profile.methods.map((m) => teacherMethods[m]).join(" · ")}
          </p>
        )}
        <div className="price">
          <strong>${profile.rate || 0}</strong> {zh ? "/ 50 分钟" : "/ 50 min"}
        </div>
      </aside>
    </div>
  );
}

const statusCopy = {
  pending: [
    "Under review",
    "Only you and the reviewer can see your profile. You can return here to check its status.",
  ],
  approved: ["Listed", "Students can now find you in the teacher directory and request lessons."],
  declined: [
    "Not approved",
    "Check your teaching experience and profile details. You can update them and apply again.",
  ],
  paused: ["Hidden", "Your profile is hidden. Submit it for review when you’re ready to teach."],
};
type Action = "approve" | "pause" | "decline" | "withdraw";

function ApplicationPanel({
  application: app,
  edit,
  after,
}: {
  application: Application;
  edit?: () => void;
  after: () => Promise<void>;
}) {
  const { localeZone, problemText, teacherBio, tr, zh } = useLanguage();

  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [confirm, setConfirm] = useState<Action | null>(null);
  const { profile: p, status } = app;
  const standalone = edit && status !== "approved";
  const [checking, setChecking] = useState(false);
  async function checkStatus() {
    setChecking(true);
    try {
      await after();
    } finally {
      setChecking(false);
    }
  }
  async function act(action: Action) {
    setPending(true);
    setError("");
    try {
      await requestJson("/api/applications", "PATCH", { id: app.id, version: app.submitted, action });
      await after();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setPending(false);
      setConfirm(null);
    }
  }
  const actions: Record<Action, string> = {
    approve: "Approve & list",
    decline: "Decline",
    pause: "Hide profile",
    withdraw: "Withdraw",
  };
  return (
    <article
      className={
        standalone ? "panel application-status" : edit ? "my-application" : "panel application-panel"
      }
    >
      {standalone && (
        <div className="application-status-head">
          <h2>{zh ? "申请进度" : "Application status"}</h2>
          <button className="text-link" onClick={checkStatus} disabled={checking || pending}>
            <RefreshCw size={15} className={checking ? "spinner" : undefined} />
            {zh ? "刷新状态" : "Check status"}
          </button>
        </div>
      )}
      {edit ? (
        <div className="listing-status" role="status">
          <span className={"status status-" + status}>{tr(statusCopy[status][0])}</span>
          {standalone && (
            <span>
              {zh ? "更新于 " : "Updated "}
              {new Date(app.submitted).toLocaleDateString(zh ? "zh-CN" : "en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </span>
          )}
        </div>
      ) : (
        <div className="application-person">
          <Portrait teacher={{ name: p.name, photo: app.photo }} />
          <div>
            <span className={"status status-" + status}>{tr(statusCopy[status][0])}</span>
            <h2>{p.name}</h2>
            <p>
              {zh ? (
                `${countryLabel(p.country, zh)} · ${tr(p.qualification)} · ${p.years} 年教龄`
              ) : (
                <>
                  {countryLabel(p.country, zh)} · {p.qualification} · {p.years}{" "}
                  {p.years === 1 ? "year" : "years"} teaching
                </>
              )}
            </p>
          </div>
        </div>
      )}
      {edit ? (
        <p>{tr(statusCopy[status][1])}</p>
      ) : (
        <p>
          {zh ? (
            `${app.email} · 更新于 ${new Date(app.submitted).toLocaleDateString("zh-CN")}`
          ) : (
            <>
              {app.email} · Updated {new Date(app.submitted).toLocaleDateString("en-US")}
            </>
          )}
        </p>
      )}
      {!edit && (
        <>
          {p.bioZh ? (
            <div className="profile-translations">
              <p>
                <b>{zh ? "主要简介" : "Main introduction"}</b> {p.bio}
              </p>
              <p>
                <b>{zh ? "中文简介" : "Chinese introduction"}</b> <span lang="zh-CN">{p.bioZh}</span>
              </p>
            </div>
          ) : (
            <p>{teacherBio(p)}</p>
          )}
          {!!p.demonstrations?.length && (
            <>
              <p className="fine">
                {zh
                  ? "请检查讲解是否匿名、切题，教法是否与标注一致，并核对译文。"
                  : "Check anonymity, accuracy, the declared approach and any translations before approving."}
              </p>
              <PublishedReplies profile={p} review />
            </>
          )}
          <div className="application-facts">
            {!!p.expertise?.length && (
              <span>
                {zh ? (
                  `教学专长 · ${p.expertise.map((t) => tr(dimensions[t].label)).join("、")}`
                ) : (
                  <>Specialties · {p.expertise.map((t) => dimensions[t].label).join(", ")}</>
                )}
              </span>
            )}
            {!!p.methods?.length && (
              <span>
                {zh ? (
                  `反馈方式 · ${p.methods.map((m) => tr(teacherMethods[m])).join("、")}`
                ) : (
                  <>Feedback · {p.methods.map((m) => teacherMethods[m]).join(", ")}</>
                )}
              </span>
            )}
            {!!p.levels?.length && (
              <span>
                {zh ? (
                  `学生起点分数 · ${p.levels.map((s) => tr(stageLabels[s])).join("、")}`
                ) : (
                  <>Starting bands · {p.levels.map((s) => stageLabels[s]).join(", ")}</>
                )}
              </span>
            )}
            <span>
              {zh ? (
                `${p.exams.map(tr).join("、")} · ${p.skills.map(tr).join("、")}`
              ) : (
                <>
                  {p.exams.join(" & ")} · {p.skills.join(", ")}
                </>
              )}
            </span>
            <span>
              {zh ? (
                `${languagesZh(p.languages)} · 每节 $${p.rate}`
              ) : (
                <>
                  {languagesEn(p.languages)} · ${p.rate} per lesson
                </>
              )}
            </span>
            <ScheduleSummary profile={p} />
            <span>{localeZone(p.zone)}</span>
          </div>
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {problemText(error)}
        </p>
      )}
      {confirm ? (
        <div className="row">
          <button className="button compact primary" disabled={pending} onClick={() => act(confirm)}>
            {zh ? `确认${tr(actions[confirm])}` : <>Confirm {actions[confirm].toLowerCase()}</>}
          </button>
          <button className="subtle" disabled={pending} onClick={() => setConfirm(null)}>
            {zh ? "取消" : "Cancel"}
          </button>
        </div>
      ) : (
        <div className="row">
          {edit && (
            <button className="button secondary compact" onClick={edit}>
              <Pencil size={16} />
              {zh ? "编辑资料" : "Edit profile"}
            </button>
          )}
          {status === "pending" &&
            (edit ? (
              <button className="subtle" onClick={() => setConfirm("withdraw")}>
                {zh ? "撤回申请" : "Withdraw"}
              </button>
            ) : (
              <>
                <button className="button primary compact" onClick={() => setConfirm("approve")}>
                  <Check size={16} />
                  {zh ? "通过并上线" : <>Approve & list</>}
                </button>
                <button className="text-link danger" onClick={() => setConfirm("decline")}>
                  {zh ? "拒绝" : "Decline"}
                </button>
              </>
            ))}
          {status === "approved" && (
            <button className="subtle" onClick={() => setConfirm("pause")}>
              <Pause size={16} />
              {zh ? "隐藏资料" : "Hide profile"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

export function ResumeApplication({
  draft,
  resume,
  discard,
  practice = false,
}: {
  draft: TeacherDraft;
  resume: () => void;
  discard: () => void;
  practice?: boolean;
}) {
  const { zh, tr } = useLanguage();
  const [confirming, confirm] = useState(false);
  return (
    <div className="resume-application">
      <div>
        <FilePenLine size={21} />
        <div>
          <strong>
            {confirming
              ? zh
                ? "删除未提交的修改？"
                : "Discard these unsent changes?"
              : zh
                ? "申请草稿 · 第 " + (draft.step + 1) + "/3 步"
                : "Application draft · Step " + (draft.step + 1) + " of 3"}
          </strong>
          <p>
            {tr(["Your profile", "Teaching experience", "Availability"][draft.step])} ·{" "}
            {zh
              ? practice
                ? "仅保留至退出本次演示"
                : "仅暂存在当前标签页"
              : practice
                ? "Only in this demo"
                : "Saved in this tab"}
          </p>
        </div>
      </div>
      <div className="row">
        {confirming ? (
          <>
            <button className="button compact secondary" onClick={() => confirm(false)}>
              {zh ? "保留草稿" : "Keep draft"}
            </button>
            <button className="text-link danger" onClick={discard}>
              {zh ? "确认删除草稿" : "Confirm discard"}
            </button>
          </>
        ) : (
          <>
            <button className="button compact primary" onClick={resume}>
              {zh ? "继续填写申请" : "Resume application"}
            </button>
            <button className="text-link" onClick={() => confirm(true)}>
              {zh ? "删除草稿" : "Discard draft"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export function Teach() {
  const { zh } = useLanguage();

  const { account, loading, refresh, go, offline } = useMarket();
  const [editing, setEditing] = useState(false);
  const applicant = account?.application;
  const [draft, setDraft] = useState<TeacherDraft | null>(null);
  const identity = account?.email;
  useEffect(() => {
    if (!account || loading) return;
    setDraft(readTeacherDraft(account));
  }, [identity, applicant?.submitted, loading]);
  const persist = useCallback(
    (v: TeacherDraft | null) => {
      setDraft(v);
      return account ? writeTeacherDraft(account, v) : false;
    },
    [account],
  );
  const resume = () => setEditing(true);
  const changeHours = async (schedule: TeachingSchedule) => {
    if (!account || !applicant) return;
    const { revision } = await requestJson<{ revision: number }>("/api/availability", "PUT", {
      id: applicant.id,
      version: applicant.submitted,
      schedule,
    });
    if (draft) {
      const updated = { ...draft, profile: { ...draft.profile, ...schedule } };
      writeTeacherDraft({ ...account, application: { ...applicant, submitted: revision } }, updated);
      setDraft(updated);
    }
    await refresh();
  };
  const application = applicant && (
    <ApplicationPanel application={applicant} edit={resume} after={refresh} />
  );
  const listed = applicant?.status === "approved";
  const banner = draft && (
    <ResumeApplication draft={draft} resume={resume} discard={() => persist(null)} />
  );
  return (
    <div className="account-bg">
      <div className="wrap account-page">
        {loading ? (
          <Busy />
        ) : editing && account ? (
          <ApplicationForm
            draft={draft}
            onDraft={persist}
            onExit={() => {
              setEditing(false);
              window.scrollTo(0, 0);
            }}
          />
        ) : (
          <>
            {applicant ? (
              <TeacherWorkspace
                teacher={{ ...applicant.profile, id: applicant.id, photo: applicant.photo }}
                saveHours={listed ? changeHours : undefined}
                sidebar={listed ? application : undefined}
                notice={banner}
              >
                {!listed && application}
                {(listed || !!account?.teaching.length) && <Reservations teaching />}
              </TeacherWorkspace>
            ) : (
              <section className="panel join-panel">
                <div>
                  <div className="small-label">{zh ? "入驻 Bandwise" : "Teach with Bandwise"}</div>
                  <h1>{zh ? "让学生先看见你的教法" : "Let students see how you teach"}</h1>
                  <p>
                    {zh
                      ? "用一道题展示你的讲解。学生可以先匿名对比教法，再根据自己的目标和时间选择老师。你可以自主定价和排课。"
                      : "Show how you’d help with a single IELTS answer. Students can compare your feedback before they see your name and price. Set your own schedule and rate."}
                  </p>
                  <ul>
                    <li>
                      <CircleCheck />
                      {zh
                        ? "创建主页，按需添加讲解示例"
                        : "Build a profile with optional teaching examples"}
                    </li>
                    <li>
                      <CircleCheck />
                      {zh ? "选择可授课的时段" : "Choose the times you can teach"}
                    </li>
                    <li>
                      <CircleCheck />
                      {zh ? "通过审核后处理学生预约" : "Review requests after approval"}
                    </li>
                  </ul>
                  {banner}
                  <div className="row teacher-ctas">
                    {!offline &&
                      !draft &&
                      (account ? (
                        <button className="button primary" onClick={() => setEditing(true)}>
                          {zh ? "申请入驻" : "Apply to teach"}
                        </button>
                      ) : (
                        <a className="button primary" href={signInLink("teach", zh)} target="_top">
                          {zh ? "登录并申请" : "Sign in to apply"}
                        </a>
                      ))}
                    <a className={offline ? "button primary" : "text-link"} href="#teacher-demo">
                      {zh ? "体验教师端演示" : "Try teacher demo"}
                    </a>
                  </div>
                  <p className="fine">
                    {zh
                      ? offline
                        ? "离线预览使用示例数据。请在正式网站提交入驻申请。"
                        : account
                          ? "已登录 " + account.email
                          : "使用 ChatGPT 账号管理入驻申请和课程。"
                      : offline
                        ? "This offline preview uses sample data. Real applications require the hosted site."
                        : account
                          ? "Signed in as " + account.email
                          : "Use your ChatGPT account to manage your application and lessons."}
                  </p>
                </div>
                <Spot index={2} />
              </section>
            )}
            {account?.reviewer && (
              <button className="text-link reviewer-link" onClick={() => go("review")}>
                <BadgeCheck size={19} />
                {zh ? "审核教师申请" : "Review teacher applications"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function Review() {
  const { problemText, zh } = useLanguage();

  const { account, loading, refresh } = useMarket();
  const [apps, setApps] = useState<Application[] | null>(null);
  const [error, setError] = useState("");
  const [all, setAll] = useState(false);
  const reload = useCallback(async () => {
    try {
      setError("");
      const response = await requestJson<{ applications: Application[] }>("/api/applications");
      setApps(response.applications);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    if (account?.reviewer) void reload();
  }, [account?.reviewer, reload]);
  const filtered = apps?.filter((a) => all || a.status === "pending");
  if (loading)
    return (
      <div className="wrap page-space">
        <Busy />
      </div>
    );
  if (!account?.reviewer)
    return (
      <div className="wrap">
        <Empty
          title={zh ? "需要审核员权限" : "Reviewer access required"}
          text={
            zh
              ? "请使用网站所有者账号登录，审核教师申请。"
              : "Sign in with the site owner’s account to review teacher applications."
          }
        >
          {!account && (
            <a className="button primary" href={signInLink("review", zh)} target="_top">
              {zh ? "登录" : "Sign in"}
            </a>
          )}
        </Empty>
      </div>
    );
  return (
    <div className="account-bg">
      <div className="wrap account-page">
        <div className="page-heading">
          <div>
            <h1>{zh ? "教师入驻申请" : "Teacher applications"}</h1>
            <p>
              {zh
                ? "请核实教学资质和授课时间后再将老师加入名录。"
                : "Check qualifications and schedule details before listing a teacher."}
            </p>
          </div>
          <button className="button compact secondary" onClick={reload}>
            <RefreshCw size={16} />
            {zh ? "刷新" : "Refresh"}
          </button>
        </div>
        <div className="options review-tabs">
          <button aria-pressed={!all} onClick={() => setAll(false)}>
            {zh ? (
              `待审核（${apps?.filter((a) => a.status === "pending").length ?? 0}）`
            ) : (
              <>Pending ({apps?.filter((a) => a.status === "pending").length ?? 0})</>
            )}
          </button>
          <button aria-pressed={all} onClick={() => setAll(true)}>
            {zh ? "全部资料" : "All profiles"}
          </button>
        </div>
        {error ? (
          <p className="error" role="alert">
            {problemText(error)}
          </p>
        ) : !filtered ? (
          <Busy />
        ) : filtered.length ? (
          filtered.map((app) => (
            <ApplicationPanel
              key={app.id}
              application={app}
              after={async () => {
                await Promise.all([reload(), refresh()]);
              }}
            />
          ))
        ) : (
          <Empty
            title={
              zh ? (all ? "暂无申请" : "审核已全部完成") : all ? "No applications" : "All caught up"
            }
            text={zh ? "新的教师入驻申请会显示在这里。" : "New teacher applications will appear here."}
          >
            <a href="#teach" className="text-link">
              <UsersRound size={18} />
              {zh ? "教师工作台" : "Teacher space"}
            </a>
          </Empty>
        )}
      </div>
    </div>
  );
}
