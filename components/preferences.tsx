"use client";
import { useLanguage } from "./language";

import { useId, type ReactNode } from "react";
import { CalendarDays, ChevronDown, Check, PencilLine, SlidersHorizontal } from "lucide-react";
import { bandLabel, days, skills, type Goals } from "@/lib/model";
import { dimensions, methods, methodsText, topicsFor, type SectionBands } from "@/lib/learning";
import { overallBand, minimumAt } from "@/lib/needs";
import { Select, useMarket } from "./shared";
import { spokenKeys } from "@/lib/i18n/labels";

export type GoalEdit = { value: Goals; change: (patch: Partial<Goals>) => void };
const scores = Array.from({ length: 17 }, (_, i) => 9 - 0.5 * i);
export function SpokenLanguage({ value, change }: GoalEdit) {
  const { tr, zh } = useLanguage();
  const { teachers, account, demo } = useMarket();
  const choices = new Set(
    teachers
      .filter((t) => demo || t.id !== account?.application?.id)
      .flatMap((t) => spokenKeys(t.languages)),
  );
  if (value.spoken) choices.add(value.spoken);
  return (
    <label className="quiz-group spoken-goal">
      {zh ? "老师会说的语言" : "Teacher speaks"}
      <Select
        value={value.spoken ?? ""}
        onChange={(e) => change({ spoken: e.target.value || undefined })}
      >
        <option value="">{zh ? "不限语言" : "Any language"}</option>
        {[...choices]
          .sort((a, b) => tr(a).localeCompare(tr(b), zh ? "zh-CN" : "en"))
          .map((key) => (
            <option value={key} key={key}>
              {tr(key)}
            </option>
          ))}
      </Select>
    </label>
  );
}
export function BandInput({
  label,
  value,
  onChange,
  empty = "Unknown",
  disabled = false,
  required = false,
}: {
  label: string;
  value?: number | null;
  onChange: (v: number | undefined) => void;
  empty?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  const { tr } = useLanguage();

  return (
    <Select
      value={value ?? ""}
      aria-label={label}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : undefined)}
    >
      {!required && <option value="">{tr(empty)}</option>}
      {scores.map((n) => (
        <option key={n} value={n}>
          {bandLabel(n)}
        </option>
      ))}
    </Select>
  );
}

export function Overall({ value: g, change }: GoalEdit) {
  const { zh } = useLanguage();

  const calculated = overallBand(g.sections);
  return (
    <div className="bands">
      <label>
        {zh ? "当前总分" : "Current band"}
        <BandInput
          label={zh ? "当前总分" : "Current band"}
          value={calculated ?? g.current}
          disabled={calculated !== null}
          empty="I’m not sure"
          onChange={(n) => change({ current: n ?? null })}
        />
      </label>
      <label>
        {zh ? "目标总分" : "Target band"}
        <BandInput
          label={zh ? "目标总分" : "Target band"}
          value={g.target}
          required
          onChange={(n) => change({ target: n! })}
        />
      </label>
    </div>
  );
}

export function SectionEditor({ value: g, change }: GoalEdit) {
  const { tr, zh } = useLanguage();

  const score = overallBand(g.sections);
  const update = (key: "sections" | "minimums", skill: keyof SectionBands, v?: number) => {
    const next = { ...g[key] };
    if (v === undefined) delete next[skill];
    else next[skill] = v;
    const patch: Partial<Goals> = { [key]: next };
    if (key === "sections") patch.current = overallBand(next) ?? g.current;
    change(patch);
  };
  return (
    <div className="section-editor">
      <label className="minimum-input">
        {zh ? "单项最低分" : "Minimum in every section"}
        <BandInput
          label={zh ? "单项最低分" : "Minimum in every section"}
          value={g.minimum}
          empty="None"
          onChange={(v) => change({ minimum: v })}
        />
      </label>
      {Object.keys(g.minimums ?? {}).length > 0 && (
        <p className="fine">
          {zh ? (
            "单独设置的分数要求优先于统一最低分。"
          ) : (
            <>Your individual requirements override the shared minimum. </>
          )}
          <button type="button" className="text-link" onClick={() => change({ minimums: undefined })}>
            {zh ? "恢复统一要求" : "Reset overrides"}
          </button>
        </p>
      )}
      <div role="group" aria-label={zh ? "单项成绩" : "Section scores"} className="section-inputs">
        <span>{zh ? "单项" : "Section"}</span>
        <span>{zh ? "最近成绩" : "Last score"}</span>
        <span>{zh ? "最低要求" : "Required"}</span>
        {skills.map((skill) => (
          <div className="band-row" key={skill}>
            <strong>{tr(skill)}</strong>
            <BandInput
              label={zh ? `${tr(skill)}最近成绩` : skill + " last score"}
              value={g.sections?.[skill]}
              empty="Unsure"
              onChange={(n) => update("sections", skill, n)}
            />
            <BandInput
              label={zh ? `${tr(skill)}最低分` : skill + " minimum"}
              value={minimumAt(g, skill) || undefined}
              empty={g.minimum ? "Default" : "None"}
              onChange={(n) => update("minimums", skill, n)}
            />
          </div>
        ))}
      </div>
      <p className="fine" aria-live="polite">
        {zh
          ? score !== null
            ? "四项成绩换算后的总分为 " + bandLabel(score) + "，我们将以此作为你的起点。"
            : "填完四项成绩后，我们会计算总分，并给出一种达标方案。"
          : score !== null
            ? "Your section scores give an overall band of " +
              bandLabel(score) +
              ". We’ll use that as your starting band."
            : "Add all four scores to calculate your overall band and see one way to reach your target."}
      </p>
      {(g.minimum ||
        Object.keys(g.minimums ?? {}).length > 0 ||
        Object.keys(g.sections ?? {}).length > 0) && (
        <button
          type="button"
          className="text-link"
          onClick={() => change({ sections: undefined, minimum: undefined, minimums: undefined })}
        >
          {zh ? "只使用总分" : "Use overall score only"}
        </button>
      )}
    </div>
  );
}

export function Optional({
  title,
  subtitle,
  children,
  open = false,
  icon = "sliders",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  open?: boolean;
  icon?: "scores" | "dates" | "sliders";
}) {
  const Icon = icon === "scores" ? PencilLine : icon === "dates" ? CalendarDays : SlidersHorizontal;
  return (
    <details className="optional-field" open={open}>
      <summary>
        <Icon size={19} />
        <span>
          {title}
          {subtitle && <small>{subtitle}</small>}
        </span>
        <ChevronDown size={18} />
      </summary>
      <div className="optional-body">{children}</div>
    </details>
  );
}

export function Chips<T extends string | number>({
  label,
  items,
  selected,
  onChange,
  format = String,
  limit = Infinity,
  compact = false,
}: {
  label: string;
  items: readonly T[];
  selected: readonly T[];
  onChange: (values: T[]) => void;
  format?: (v: T) => string;
  limit?: number;
  compact?: boolean;
}) {
  const { tr } = useLanguage();

  return (
    <div className={"coach-chips" + (compact ? " compact-chips" : "")} role="group" aria-label={label}>
      {items.map((item) => {
        const chosen = selected.includes(item);
        return (
          <button
            key={item}
            type="button"
            aria-pressed={chosen}
            disabled={!chosen && selected.length >= limit}
            onClick={() => onChange(chosen ? selected.filter((x) => x !== item) : [...selected, item])}
          >
            {chosen && !compact && <Check size={15} />}
            {tr(format(item))}
          </button>
        );
      })}
    </div>
  );
}
export function Challenges({ value: g, change }: GoalEdit) {
  const { tr, zh } = useLanguage();

  const order = g.focus.length ? g.focus : skills;
  return (
    <div className="challenge-set">
      <p className="fine">
        {zh
          ? "最多选择四个难点，我们会根据老师列出的专长逐项匹配。"
          : "Choose up to four difficulties. Each is matched with a teacher’s listed specialties."}
      </p>
      {order.map((skill) => (
        <div key={skill}>
          <strong>{tr(skill)}</strong>
          <Chips
            label={zh ? `${tr(skill)}难点` : skill + " challenges"}
            selected={g.topics ?? []}
            items={topicsFor(skill, g.exam)}
            limit={4}
            format={(id) => dimensions[id].issue}
            onChange={(topics) => change({ topics })}
          />
        </div>
      ))}
    </div>
  );
}
export function Approach({ value: g, change, quiz = false }: GoalEdit & { quiz?: boolean }) {
  const { tr, zh } = useLanguage();

  return (
    <div className="refine-field">
      <strong>
        {quiz
          ? zh
            ? "希望老师安排哪些练习？"
            : "What should your lessons include?"
          : zh
            ? "你希望怎样学习？"
            : "How do you like to learn?"}
      </strong>
      <p className="fine">
        {quiz
          ? zh
            ? "最多选两项，帮助我们找出适合你的上课方式。"
            : "Choose up to two to shape your coaching profile."
          : zh
            ? "最多选择两种反馈方式，也可以不选。"
            : "Pick up to two types of feedback or leave it open."}
      </p>
      <Chips
        label={zh ? "教学偏好" : "Coaching preferences"}
        items={methods}
        selected={g.methods ?? []}
        limit={2}
        format={(m) => methodsText[m]}
        onChange={(methods) => change({ methods, methodPriority: undefined })}
      />
      {g.methodPriority && (
        <p className="fine">
          {zh ? (
            `你更看重“${tr(methodsText[g.methodPriority])}”。`
          ) : (
            <>You gave extra weight to {methodsText[g.methodPriority].toLowerCase()}. </>
          )}
          <button
            type="button"
            className="text-link"
            onClick={() => change({ methodPriority: undefined })}
          >
            {zh ? "恢复相同权重" : "Weight equally"}
          </button>
        </p>
      )}
    </div>
  );
}
export function PracticeMinutes({ value: g, change }: GoalEdit) {
  const { zh } = useLanguage();

  return (
    <div className="refine-field">
      <strong>{zh ? "每天课外练习多久" : "Daily practice outside lessons"}</strong>
      <Chips
        compact
        label={zh ? "每天练习时间" : "Daily practice time"}
        selected={g.minutes ? [g.minutes] : []}
        items={[15, 30, 45, 60] as const}
        format={(m) => m + (zh ? " 分钟" : " min")}
        onChange={(values) => change({ minutes: values.at(-1) })}
      />
      <p className="fine">
        {zh
          ? "如果课外练习时间较少，可能需要更多老师指导。"
          : "Shorter practice sessions can mean more time with your teacher."}
      </p>
    </div>
  );
}
export function StudyDays({ value: g, change }: GoalEdit) {
  const { zh } = useLanguage();

  const restricted = g.when === "Weekends";
  const options = restricted ? [6, 0] : [1, 2, 3, 4, 5, 6, 0];
  const count = g.studyDays?.length || options.length;
  return (
    <div className="refine-field">
      <strong>{zh ? "哪几天可以上课" : "Days you can study"}</strong>
      <Chips
        compact
        label={zh ? "可上课的日期" : "Available weekdays"}
        items={options}
        selected={g.studyDays ?? []}
        format={(i) => days[i]}
        onChange={(studyDays) => change({ studyDays })}
      />
      <p className={count < g.pace ? "tight-choice" : "fine"}>
        {zh
          ? count < g.pace
            ? restricted && g.pace === 3
              ? "仅周末上课，每周最多两节。"
              : "按当前频率上完整课程，请至少选 " + g.pace + " 天。"
            : g.studyDays?.length
              ? "只会匹配你选择的日期。"
              : restricted
                ? "不选则周六、周日都可以。"
                : "不选则一周七天都可以。"
          : count < g.pace
            ? restricted && g.pace === 3
              ? "Weekends allow at most two lessons a week."
              : "Choose at least " + g.pace + " days for a full course at your pace."
            : g.studyDays?.length
              ? "Only the selected days will be used."
              : "No days selected means any " + (restricted ? "weekend " : "") + "day."}
      </p>
      {count < g.pace && (
        <button
          type="button"
          className="text-link adjust-pace"
          onClick={() => change({ pace: count === 1 ? 1 : 2 })}
        >
          {zh
            ? count === 1
              ? "改为每周一节课"
              : "改为每周两节课"
            : count === 1
              ? "Switch to one lesson a week"
              : "Switch to two lessons a week"}
        </button>
      )}
    </div>
  );
}

export function Caps({ value: g, change }: GoalEdit) {
  const { zh } = useLanguage();

  const id = useId();
  return (
    <div className="refine-field">
      <strong>{zh ? "预算上限（美元）" : "Spending limits in USD"}</strong>
      <div className="cap-fields">
        <label htmlFor={id}>
          {zh ? "单节课" : "Per lesson"}
          <input
            type="number"
            id={id}
            min="5"
            max="500"
            step="1"
            inputMode="numeric"
            placeholder={zh ? "不限" : "No limit"}
            value={g.budget || ""}
            onChange={(e) => change({ budget: e.target.valueAsNumber || 0 })}
          />
        </label>
        <label>
          {zh ? "整期课程" : "Whole course"}
          <input
            type="number"
            min="5"
            max="12000"
            step="1"
            inputMode="numeric"
            placeholder={zh ? "不限" : "No limit"}
            value={g.courseBudget ?? ""}
            onChange={(e) => change({ courseBudget: e.target.valueAsNumber || undefined })}
          />
        </label>
      </div>
      <p className="fine">
        {zh
          ? "两项上限同时生效。不限制的项目可以留空。"
          : "We apply both limits. Leave either blank if you’re flexible."}
      </p>
    </div>
  );
}
