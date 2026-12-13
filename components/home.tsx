"use client";
import { useLanguage } from "./language";

import { useMemo, useState } from "react";
import { switchGap } from "@/lib/advice";
import { demoGoals } from "@/lib/model";
import { examples } from "@/lib/examples";
import { findMatches } from "@/lib/match";
import { CircleCheck, Clock3, Play, Plus, Sparkles } from "lucide-react";
import { Featured } from "./teachers";
import { Spot, StartLink, Portrait, useMarket } from "./shared";

const steps = [
  [
    "Tell us your goal",
    "Enter your target and any section minimums. A quick, optional skill check adapts to your answers.",
  ],
  [
    "Get your study plan",
    "See your route to the target, lesson by lesson. Compare the time and cost of different study routines.",
  ],
  [
    "Choose your teacher",
    "See why each teacher fits your needs, from essay feedback to mock interviews. Start with one lesson or a course.",
  ],
];

const faqAnswers = (zh: boolean) => [
  [
    "Can I get matched without an IELTS score?",
    <>
      {zh
        ? "可以。当前分数选择“我不确定”，我们会先提供初步计划，并安排老师在第一节课评估你的水平。问卷仅用于备考规划，正式雅思成绩以官方考试结果为准。"
        : "Yes. Choose “I’m not sure” for your current band. We’ll suggest a starting plan with a teacher-led level check in your first lesson. The quiz helps you plan. Only an official test can give you an IELTS result."}
    </>,
  ],
  [
    "How are my teachers chosen?",
    <>
      {zh ? (
        "我们会先根据考试类别、授课语言要求、预算和当地上课时间筛选老师，再比较你的学习需求和老师的专长、反馈方式、授课经验、排课及价格。你可以查看每项得分，也可以调整自己看重的因素，或直接"
      ) : (
        <>
          We check your test, language requirements, budget and local availability first. Then we compare
          the skills and techniques you need with each teacher’s specialties, feedback style, experience
          at your level, schedule and price. You can inspect each score and change what matters most. You
          can also{" "}
        </>
      )}
      <a href="#teachers">{zh ? "浏览全部老师" : "browse every teacher"}</a>
      {zh ? "。" : "."}
    </>,
  ],
  [
    "What does the quick skill check tell me?",
    <>
      {zh
        ? "四道简短的问题能帮你发现具体难点，例如阅读中如何定位依据，或写作中如何展开论点。如果答错，系统可能再出一道类似的题。你可以先预览结果再决定是否采用。我们不会用这几道题推断你的口语能力或雅思总分。"
        : "Four short questions help you spot specific difficulties, such as finding evidence in a text or developing an argument. A missed question can lead to a second example. You’ll see what changed before you use the results. We never infer your speaking ability or overall band from a short quiz."}
    </>,
  ],
  [
    "How much does it cost?",
    <>
      {zh
        ? "问卷和学习计划免费。每节课 50 分钟，由老师自行定价，费用以美元计。提交单节课或整期课程预约前，你会看到总价。演示预约不会扣款。"
        : "The quiz and your study plan are free. Each teacher sets a price in US dollars per 50-minute lesson. You’ll see the full cost before you request a lesson or course. Sample bookings never take payment."}
    </>,
  ],
  [
    "Can I study for both IELTS test types?",
    <>
      {zh ? (
        "可以。我们提供学术类和培训类的备考计划。如果还不确定，可以选择“还没决定”，再向学校或雇主核实要求。也可以查看"
      ) : (
        <>
          Yes. We offer plans for Academic and General Training. If you’re deciding between them, select
          “I’m still deciding” and check the requirements of your school or employer. See the{" "}
        </>
      )}
      <a href="https://ielts.org/take-a-test/test-types" target="_blank" rel="noreferrer">
        {zh ? "雅思官方考试类别说明" : "official IELTS test types"}
      </a>
      {zh ? "。" : "."}
    </>,
  ],
  [
    "How soon can I reach my target band?",
    <>
      {zh
        ? "备考时间取决于你的基础、练习和反馈。我们会建议第一阶段的课时，并让你根据学习进度重新评估。老师和学习计划都无法保证特定成绩。"
        : "Progress depends on your starting point, practice, and feedback. We suggest a first block of lessons and give you a way to reassess. No teacher or study plan can guarantee a particular result."}
    </>,
  ],
];

function MatchExample() {
  const { tr, zh } = useLanguage();

  const { now } = useMarket();
  const [lower, setLower] = useState<"Writing" | "Speaking">("Writing");
  const example = useMemo(
    () => findMatches(examples, switchGap(demoGoals, lower), now || Date.UTC(2026, 11, 13)),
    [now, lower],
  );
  const top = example.matches[0];
  const { plan } = example;
  const other = lower === "Speaking" ? "Writing" : "Speaking";
  return (
    <section className="match-example" aria-label={zh ? "互动匹配示例" : "Interactive sample match"}>
      <div className="example-story">
        <div className="small-label">
          <Sparkles size={17} /> {zh ? "试试匹配效果" : "Try a sample match"}
        </div>
        <h3>{zh ? "总分相同，适合的老师却不同" : "Same band. Different teacher."}</h3>
        <p>
          {zh
            ? "Maya 的目标是总分 7.0，单项不低于 6.5。保持她目前的总分 6.0 不变，试试调整最低分的单项。"
            : "Maya needs a 7.0 overall and at least 6.5 in every section. Keep her overall band at 6.0 and change her lowest score."}
        </p>
        <div role="group" aria-label={zh ? "Maya 的最低分单项" : "Maya’s lower score"}>
          {(["Writing", "Speaking"] as const).map((s) => (
            <button key={s} type="button" aria-pressed={lower === s} onClick={() => setLower(s)}>
              {zh ? `${tr(s)} 5.0` : <>{s} 5.0</>}
            </button>
          ))}
        </div>
      </div>
      <div className="example-outcome" aria-live="polite">
        <div className="example-tutor">
          <Portrait teacher={top.teacher} />
          <div>
            <span>{zh ? "匹配示例" : "Sample match"}</span>
            <strong>{top.teacher.name}</strong>
          </div>
          <div>
            <b>${top.courseTotal}</b>
            <span>{zh ? `共 ${plan.weeks} 周` : <>for {plan.weeks} weeks</>}</span>
          </div>
        </div>
        <p>
          <b>{zh ? `${tr(lower)}最需要提升。` : <>{lower} needs the most work.</>}</b>{" "}
          {zh ? (
            `${plan.lessons} 节课中有 ${plan.distribution[lower]} 节主攻${tr(lower)}，正好是这位老师最擅长的单项。`
          ) : (
            <>
              {plan.distribution[lower]} of {plan.lessons} lessons focus on {lower}, this teacher’s first
              specialty.
            </>
          )}
        </p>
        <div className="example-split" aria-hidden="true">
          {Array.from({ length: plan.lessons }, (_, i) => (
            <i key={i} className={i < plan.distribution.Writing ? "writing" : "speaking"} />
          ))}
        </div>
        <div className="example-key">
          <span>
            {zh ? `写作 · ${plan.distribution.Writing}` : <>Writing · {plan.distribution.Writing}</>}
          </span>
          <span>
            {zh ? `口语 · ${plan.distribution.Speaking}` : <>Speaking · {plan.distribution.Speaking}</>}
          </span>
        </div>
        <span className="visually-hidden">
          {zh ? (
            `另外 ${plan.distribution[other]} 节重点练习${tr(other)}。`
          ) : (
            <>
              The other {plan.distribution[other]} lessons focus on {other}.
            </>
          )}
        </span>
      </div>
    </section>
  );
}

export function Home() {
  const { tr, zh } = useLanguage();

  return (
    <>
      <section className="hero">
        <img
          className="hero-art"
          src="/images/study-sky.webp"
          alt=""
          width="2079"
          height="756"
          fetchPriority="high"
        />
        <div className="wrap hero-content">
          <h1>
            {zh ? "找到适合你的" : "Find your perfect"}
            <br />
            <span>
              {zh ? "雅思老师" : "IELTS teacher"}
              <svg viewBox="0 0 450 23" preserveAspectRatio="none" fill="none" aria-hidden="true">
                <path
                  d="M3 18C116 0 324-9 446 15C450 16 449 20 444 20C317 7 130 10 6 23C1 24-2 20 3 18Z"
                  fill="#ffbd19"
                />
              </svg>
            </span>
          </h1>
          <p>
            {zh ? (
              <>
                结合你的目标分数和薄弱项，
                <br />
                为你推荐老师、课程和备考周期。
              </>
            ) : (
              "See which skills to work on, how long to study and why a teacher fits your target band."
            )}
          </p>
          <div className="hero-actions">
            <StartLink>{zh ? "开始匹配" : "Find my match"}</StartLink>
            <a href="#demo" className="button try-demo">
              <Play size={18} strokeWidth={2.3} fill="currentColor" />
              {zh ? "查看演示" : "Try demo"}
            </a>
          </div>
          <div className="hero-facts">
            <span>
              <Clock3 />
              {zh ? "2 分钟问卷" : "2-minute quiz"}
            </span>
            <i aria-hidden="true" />
            <span>
              <CircleCheck />
              {zh ? "免费，无需注册" : "Free, no sign-up"}
            </span>
          </div>
        </div>
      </section>
      <Featured />
      <section className="how" id="how-it-works" aria-labelledby="how-heading">
        <div className="wrap">
          <h2 id="how-heading">{zh ? "匹配流程" : "How it works"}</h2>
          <div className="step-row">
            {steps.map(([title, text], i) => (
              <article key={title}>
                <Spot index={i as 0 | 1 | 2} />
                <h3>{tr(title)}</h3>
                <p>{tr(text)}</p>
              </article>
            ))}
          </div>
          <MatchExample />
          <div className="example-actions">
            <StartLink>{zh ? "获取学习计划" : "Get my study plan"}</StartLink>
            <a href="#lab" className="text-link">
              <Play size={17} />
              {zh ? "进入匹配实验室" : "Explore the match lab"}
            </a>
          </div>
        </div>
      </section>
      <section className="faq wrap" id="faq" aria-labelledby="questions">
        <h2 id="questions">{zh ? "常见问题" : "Frequently asked questions"}</h2>
        <div>
          {faqAnswers(zh).map(([title, text]) => (
            <details key={String(title)}>
              <summary>
                {tr(String(title))}
                <Plus size={22} />
              </summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
