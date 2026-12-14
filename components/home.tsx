"use client";
import { useLanguage } from "./language";
import { AssessmentGuide } from "./assessment-guide";

import { useMemo, useState } from "react";
import { switchGap } from "@/lib/advice";
import { demoGoals } from "@/lib/model";
import { examples } from "@/lib/examples";
import { findMatches } from "@/lib/match";
import { Clock3, Play, Plus, Sparkles, MessagesSquare } from "lucide-react";
import type { StylePreference } from "@/lib/teaching-samples";
import { HomeComparison } from "./feedback-choice";
import { Featured } from "./teachers";
import { Spot, StartLink, Portrait, useMarket } from "./shared";

const steps = [
  ["Tell us your goal", "Try two short questions. See why you missed a clue or what you got right."],
  [
    "Get your study plan",
    "Choose the reply you’d find most useful. See your coaching profile, weekly plan and total cost.",
  ],
  [
    "Choose your teacher",
    "Compare two explanations of the same IELTS answer. Check your fit and price, then start with one lesson or a course.",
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
    zh ? "选了喜欢的讲解，会怎样影响推荐？" : "How does choosing a reply affect my matches?",
    zh
      ? "对比时先隐藏老师姓名和课价。确认应用后，我们只记录你选择的单项和教法。老师在计划内的该单项提供同类讲解示例，匹配度最多可增加 6 分。预算、时间、授课语言和课程要求始终不变。你可以随时清除偏好。"
      : "Names and prices stay hidden until you choose or reveal both. Apply a choice to save the skill and teaching style. Teachers who demonstrate that approach for the skill in your plan can gain up to six fit points. Your budget, schedule, language and course requirements still apply. Clear your preference at any time.",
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
        ? "先做两道题。第一题答错会换一个例子再试，答对则换一项技巧。你会看到答题依据、练习建议和三种讲解示例。学习画像来自你选择的教法和练习方式，随时可以修改。也可以跳过，或在计划中另做四题小测。小测只考查解题思路，听力用文字材料，不评估发音或估算雅思分数。"
        : "Miss the first question and you’ll get a fresh example of the same technique. Get it right and you’ll try a different one. See the reasoning, choose a coaching reply and get a practice suggestion. Your profile reflects preferences you can change. You can skip the check or take four questions later. We use transcripts for Listening and never estimate your band or pronunciation from these tasks."}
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

export function Home({ onStyle }: { onStyle: (style: StylePreference) => void }) {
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
          <div className="hero-topic">
            {zh ? "雅思一对一 · 学术类与培训类" : "IELTS · Academic & General Training"}
          </div>
          <h1>
            {zh ? "先看怎么教" : "See how they teach."}
            <br />
            <span>
              {zh ? "再选雅思老师" : "Find your match."}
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
                做两道题，找出值得优先练的技巧。
                <br />
                选喜欢的讲解，看学习画像和老师推荐。
              </>
            ) : (
              "Try two IELTS practice questions. Find your next focus, your coaching style and a teacher who fits your budget."
            )}
          </p>
          <div className="hero-actions">
            <StartLink>{zh ? "开始匹配" : "Find my match"}</StartLink>
            <button
              type="button"
              className="button try-demo"
              onClick={() => {
                const section = document.getElementById("feedback");
                section?.focus({ preventScroll: true });
                section?.scrollIntoView({
                  block: "start",
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              <MessagesSquare size={19} />
              {zh ? "对比讲解" : "Compare feedback"}
            </button>
          </div>
          <div className="hero-facts">
            <span>
              <Clock3 />
              {zh ? "约 2–3 分钟 · 免费，无需注册" : "2–3 minutes · Free, no sign-up"}
            </span>
            <i aria-hidden="true" />
            <a href="#demo" className="hero-demo-link">
              <Play size={14} fill="currentColor" />
              {zh ? "查看演示" : "Try demo"}
            </a>
          </div>
        </div>
      </section>
      <HomeComparison onApply={onStyle} />
      <Featured />
      <section className="how" id="how-it-works" aria-labelledby="how-heading">
        <div className="wrap">
          <h2 id="how-heading">{zh ? "匹配流程" : "How it works"}</h2>
          <AssessmentGuide />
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
