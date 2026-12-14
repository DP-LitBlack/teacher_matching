# How Bandwise chooses a teacher

Version 2.5.1 is a transparent decision system for a marketplace without historical outcomes. The student’s score requirements determine what needs practice. The course recommendation determines how much teaching to compare. Prices, skill coverage and calendars determine what can be offered. The ranking then distinguishes among those offers.

The versioned rules run locally for immediate feedback. The server recalculates eligibility and price for a real request. The demo uses the same TypeScript functions as the main application.

The presenter guides pass `replay=proposal` to recreate Maya’s calendar at noon in Singapore on 13 December 2026. Only the sample student, teacher and match lab use this time. The student’s own plan and live bookings use the current clock.

## 1. Find the smallest feasible change in scores

The student may have one overall band, some section bands, all four, or no score. A complete set takes precedence over a manually supplied overall. For incomplete results, keep unknowns blank. A section-specific minimum overrides the shared minimum in that section.

[The IELTS scoring guide](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) describes how four section bands combine. At an average of 6.75, for example, the reported overall band is 7.0.

[lib/needs.ts](../lib/needs.ts) represents section scores as integers in half-band units. Each lower bound is twice the greater of the existing score and the appropriate minimum. The required sum in these units is the larger of the sum of those lower bounds and `8 × target − 2`. A dynamic program traverses sections in a fixed order, keeping the least costly route and the number of feasible routes to each subtotal. No section decreases or exceeds band 9.

For equal-size routes, each additional half step has a planning cost. Step k to a new half-band value v costs `priority × (1 + 0.18 × (k − 1) + 0.09 × max(0, v − 12))`. The priority multipliers are 0.72 for the first selected skill, 0.8 for the second, 1.22 for other skills, and 1 throughout if no focus is selected. These preferences favor the learner’s priorities while discouraging a large jump in a single skill. They are adjustable design choices. They have no clinical, psychometric or official scoring status.

For Maya, the inputs in Writing, Speaking, Reading and Listening order are 5, 6, 6.5 and 6.5. The goal is 7 overall with at least 6.5 in each section. Ten possible allocations meet both conditions with six total half steps. The selected route is 7, 7, 6.5 and 6.5.

## 2. Update the learning priorities

A skill starts with a focus weight of 2 for the first priority and 1.25 for the second. Unselected skills have zero starting weight, or all four start at 0.85 if the student picked no focus. Add 2.5 times the planned gain, 3 times the shortfall from a required minimum and 1.65 times the topic weight capped at 3. A required minimum with no reported section score adds 0.3 to prompt a check. Normalize the four results into shares.

The [question bank](../lib/questions.ts) contains two opening questions for each of 12 techniques. Each opening has a [paired follow-up](../lib/follow-ups.ts) about the same decision in a different context. For example, a learner who misses subject–verb agreement gets a new agreement question. Pronunciation is available as a self-reported priority and requires assessment with a person. Listening questions use transcripts. A short strategy check cannot grade spoken or written production.

The default [two-question round](../components/quick-round.tsx) starts in the first selected skill. A miss on the first question triggers its paired follow-up after feedback. After a hit, use the second priority if present or a new technique within the first skill. In a balanced plan, let the needs and shortlist choose the skills. [Immediate feedback](../lib/answer-feedback.ts) distinguishes each distractor. Only question IDs and outcomes enter the saved plan. An unfinished round stays separate in the same-tab draft. Skipping or abandoning a retake leaves the previous check intact.

After two answers, the learner sees [three examples](../lib/coaching-cues.ts) of how a teacher might approach the same problem. These are practice prompts written for Bandwise. A learner may decline to choose a style. The [coaching profile](../lib/coaching-profile.ts) combines the preferred explanation with the selected practice methods. Written correction and homework favor review, conversation and live feedback favor dialogue, and timed drills and mock interviews favor rehearsal. No method or a tie keeps the broader style unless the learner prioritizes one method. The name is descriptive, independent of the answers marked correct, and has no weight in ranking.

The [evidence view](../components/coaching-profile.tsx) reruns the same search with the same teachers, availability, schedule and limits, removing check results and teaching preferences for comparison. It reports both leaders, including unchanged matches. It distinguishes a declared technique from a demonstrated teaching style and can surface another teacher in the same offer category who demonstrated the requested style.

The optional longer check takes four responses and updates the shortlist between questions. If a learner misses an opening question with a turn left, the paired question comes next. After a correct answer, skip or paired question, the engine selects an exam-appropriate opening on a new topic. A missed final question never adds a turn. An open question keeps its original key even if the directory changes.

[Selection](../lib/needs.ts) ranks eligible openings by `(0.15 + 2 × skill share + priority) × coverage × (1 + 0.45 × contrast)`. The priority bonus is 1.2 for a selected topic and zero otherwise. Coverage is 1, 0.64 or 0.18 when the skill has been sampled zero, one or more times respectively. [Contrast](../lib/advice.ts) reflects how much leading teachers differ on that topic. A retake favours an opening that the previous round did not use when other factors tie. These weights are design choices. Questions have no calibrated difficulty.

A student-selected challenge starts with weight 1. The additional error weight is `max(0, 3 × (misses − correct) / (2 + misses + correct))`. Skips carry no evidence. One miss and one correct answer cancel. An unconfirmed miss receives only one-third of the usual influence in the technique criterion. Checking the same technique twice cannot alter the reported band. The student must opt in before the result changes the plan. A correct answer after feedback shows recognition with support, leaving independent performance to check. The [optional self-check and separate first-lesson task](../lib/independent-practice.ts) contribute zero points. See [assessment research and limits](assessment-research.md) or [中文说明](assessment-research.zh.md) for sources and the proposed study with learners.

## 3. Size and allocate a study block

[lib/course.ts](../lib/course.ts) sets the initial number of guided lessons. For a complete route, H is the required number of half steps. With only an overall score, use the midpoint of its rounding interval as a rough estimate and honor any known section shortfalls. With no starting band, begin with at least eight lessons including an assessment. A met target gets a short rehearsal block.

For positive H the base estimate is `max(4, 2 + 1.5 × H + concentrated shortfall)`. Concentrated shortfall is the greatest number of required half steps beyond two in any single section. Daily practice of 15, 30, 45 or 60 minutes multiplies the estimate by 1.18, 1, 0.94 or 0.87. Round up, limit the block to 24 lessons and fit whole weeks into the chosen pace and deadline. If the deadline truncates the block, label it as a sprint and ask the learner to reassess. Larger programs require a new review after the first block.

Give required minimums an initial lesson in priority order while capacity remains. Allocate the remaining sessions by highest averages, using `share / (2 × assigned + 1)`. Interleave the sessions by choosing the largest cumulative deficit at each position. [lib/tasks.ts](../lib/tasks.ts) changes practice material when a task recurs. Sections needing gains but receiving no lesson time are highlighted for independent practice.

The first option for a learner without a starting score is an individual level check. The suggested course is provisional. [Practice marks](../lib/progress.ts) identify each activity using its exam, topic, repetition and task stage. They carry over to equivalent activities after a rematch. Marking an exercise never implies a band change. A student can use a later teacher assessment or test result to preview changes to the lesson mix, duration, price and top match. Existing bookings retain their original terms.

## 4. Enforce availability and money limits

For each approved teacher check test type, explicitly required spoken language, per-lesson ceiling, total course ceiling, relevant skills and real openings. Exclusion counts use the first failing rule only. For an explicitly requested single skill, apply both spending limits to one lesson and search just that skill. A focused session cannot be submitted as a full course.

[lib/routine.ts](../lib/routine.ts) checks day and time preferences in the student’s zone. The calendar source is the teacher’s recurring civil time. A weekday with custom hours uses just those starts. Closing a local date removes all starts on that date before converting them to the learner’s time zone. A 12-hour lead time and 15-day window apply, with occupied intervals removed. Course and sprint candidates must cover every assigned skill, have enough distinct study days in each of the next two weeks and pass a full calendar check from at least one bookable start. The selection of a proposed routine favors repeated local times, spacing and convenience. An individual workshop favors an early practical opening.

If the 12-hour booking lead leaves no usable opening on its first local date, the planner can start its two seven-day windows on the following date. This happens only if the original first week was short and the shifted weeks both meet the requested pace. The 15-day horizon, occupied times, student preferences and test deadline still apply.

[The course calendar](../lib/course-calendar.ts) treats each seven local dates from a possible start as one study week. It projects later times from published hours in the teacher’s time zone and converts each opening separately. Days off, known busy intervals, local time windows, the requested weekdays and the end of the last 50-minute lesson are checked through the full course or sprint. Every week needs the requested number of distinct learner dates. Each opening is tested from its own start date, even when the last lesson would finish exactly at the deadline. A teacher without a usable start can still offer an individual lesson. The two-week time score measures convenience and repetition. Whole-course feasibility is a separate requirement.

The preview keeps the chosen start, then favors repeated local hours, convenient times and evenly spaced days. The weekly practice plan uses the same sequence. The booking API recomputes it before saving a copy for the two participants in the same transaction as the first request. Changes during review require a new review. Only lesson one is held. The later dates are suggested, and a calendar change never silently rewrites them.

After booking, each side checks the saved proposal against current hours and visible occupied times. When a later time is lost, the planner searches that study week in the original learner zone. It keeps the first appointment and all unaffected dates fixed, preserves lesson order and maximizes the number of feasible replacements. Ties favor nearby days and convenient local hours. A suggestion needs agreement. A week with no suitable alternative gets an explicit message.

Only the first session is requested online. The remaining schedule is indicative. The server checks the live teacher, prices, the two calendars and course eligibility before inserting an atomic hold. Student and teacher identities cannot be double-booked across roles.

[Profile offers](../lib/offers.ts), directory badges and teacher comparisons apply the same eligibility checks. The directory evaluates the entire list before it sorts or divides the results into pages. When a course exceeds a limit, a separate search may still find a 50-minute focused lesson within both caps. A student who wants to book outside the plan must explicitly choose that separate path. The separate request omits the study plan. Suggestions to adjust the budget or availability show terms before the learner opts in. Short sprints show the number of sessions that fit before the deadline and the original estimate.

## 5. Rank the feasible options

[lib/match.ts](../lib/match.ts) uses these relative weights. Normalize the active criteria to 100 using largest remainders. Missing learner dimensions such as an unspecified feedback style are excluded. When all required information is absent for a teacher, the interface encourages confirmation with the teacher.

| Priority | Skill | Technique | Approach | Starting level | Time | Price |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Best fit | 44 | 24 | 15 | 9 | 17 | 8 |
| Specialist | 47 | 41 | 19 | 11 | 9 | 3 |
| Regular times | 31 | 14 | 10 | 5 | 45 | 5 |
| Lower cost | 29 | 15 | 10 | 5 | 12 | 36 |
| Single lesson, best fit | 60 | 34 | 15 | 9 | 12 | 6 |

- Skill fit sums each learning share times the teacher’s declared depth. In listed order, the multipliers are 1, 0.76, 0.64 and 0.57. An absent skill scores zero.
- Technique fit measures weighted coverage of requested and observed difficulties. Approach fit is the share of requested methods offered, weighted equally unless the learner gives one method extra priority.
- Starting level uses coverage of the learner’s reported bands. An unspecified teacher range receives partial credit of 0.35. This is an assumption to review with teachers who have sparse profiles.
- Weekly fit uses 50% coverage, 30% recurring local times and 20% convenience. For a single session use 74% convenience and 26% proximity.
- Price utility at rate r with effective ceiling C is `1 − 0.66 × (r/C)²`. Without a ceiling, use `1 / (1 + (r/35)²)`. A new expensive teacher cannot inflate an existing teacher’s fit.

Apply the bounded history adjustment to the precise weighted sum and clamp to 0–100. Add the explicit teaching preference when applicable, clamp again and round. Each visible adjustment equals the difference between successive rounded totals. Ties use unrounded totals, then lower price and finally a stable teacher ID. Teachers able to cover the scheduled block rank before single-lesson options. The system does not use teacher name, photo, country, payment status, commission or paid placement as ranking features.

### How a reply reaches students

The three ways to explain a task are [worked examples, guided questions and step-by-step practice](../lib/teaching-samples.ts). The [quiz alternatives](../lib/coaching-cues.ts) are written by Bandwise. The names of the [student profiles](../lib/coaching-profile.ts) combine the student's preferred explanation with their practice choices. Teachers never have to choose among those names. A student may also express a preference through a blind comparison. Each choice refers to one skill.

Teachers separately describe what they teach, the starting bands they work with and how they give feedback. They may demonstrate an approach by answering a common learner question in 20–220 English characters, with an optional Chinese translation. The writing prompt helps teachers get started while leaving the response entirely to them. Selecting an approach without writing a reply creates no evidence. A bilingual introduction is independent of the teacher's declared spoken languages.

1. **Check the profile.** An authorized reviewer checks the submitted identity, credentials, price, schedule, biography, photo and examples. For each reply, check anonymity, accuracy, fit with its label and any translation. A worked example should model a change, a guided question should help the learner find the next step, and a drill should ask them to practise it.
2. **Decide what can go live.** Approve a complete application or decline a profile that needs work. If only a reply needs work, choose **Approve profile, return replies**, select a reason and confirm **List without replies**. The listing goes live and the author receives the full set privately for revision. This decision and publication share one database transaction.
3. **Keep the calendar open.** A listed teacher can add, revise or remove examples through **Teaching replies**. The current public set remains available for matching until a reviewer approves its replacement. Only the submitted set can be published. Returning it to the author keeps it private. The author can withdraw it. Changing hours preserves a pending review. Hiding or resubmitting the whole listing cancels that review.
4. **Show the evidence.** The student's **See the evidence** panel counts eligible teachers who teach the selected skill within the leading booking category. It distinguishes a matching demonstration from a missing reply. The profile shows the question, answer and teacher's words. The three quiz choices, anonymous comparisons and self-reported methods are explained in **Where do the styles come from?**

The [review queue](../drizzle/0005_teaching_replies.sql) is private. [Version and ownership checks](../app/api/teaching-replies/route.ts) guard against stale approvals and competing edits. The [offline exercise](../components/registration-demo.tsx) simulates approval in memory and uses the same scoring function for a flexible single lesson. Opening the student profile uses the student's actual demo constraints.

### Compare actual teaching examples

Each approved teacher can supply [one reply per taught skill](../components/reply-editor.tsx). A common learner answer makes the explanations comparable. The author labels their approach as a worked example, guided questions or step-by-step practice. The optional Chinese translation stays paired with its English original. Reviewers should verify accuracy, anonymity, the stated approach and translation. Missing examples remain neutral.

The homepage chooses public authors outside the visitor’s own listing. When two usable approaches are unavailable, it labels a separate fictional pair. For a study plan, the comparison only uses the highest available booking tier. It never introduces a fictional alternative to a live plan. Take the first eligible teacher with an example for the planned skill, then the next eligible different author with another approach and a distinct reply. The search is linear in directory size. In public comparisons the initial author rotates. The personalized view starts from rank order. Both vary the side used for live authors. The walkthrough keeps the order fixed.

Before revealing identities, students can choose an explanation or skip. They may inspect both prices and try a fresh, ungraded question. Only applying the preference passes a skill and an approach into the quiz or plan. There is one active preference. A later selection replaces it. This is a learner preference, independent of exam evidence and the methods used in the optional tie question. A plan can remove the preference or undo a change.

A listed teacher receives up to six points if they demonstrate the selected approach for that planned skill. An explicit focused lesson requires the exact same skill. The choice applies equally to other eligible authors with matching examples. It does not modify any hard requirement, teacher rate, course size, availability or student band. The preview reuses the plan, eligible offers and each teacher’s precise score before the preference adjustment. It recalculates the bonus for all eligible teachers and sorts them using the same tie rules. It shows each author’s score and the cost of the first option. Applying the preference runs a fresh search, and the server checks availability again at booking. If the learner needs an introductory assessment or only single lessons fit, it compares one lesson. A higher price is called out before application. Six is a pilot assumption. One preferred example offers limited evidence about an entire teaching relationship.

The simulation replays both styles on every opening comparison for every planned skill. It checks that budgets, eligibility, schedules, instructor-level quotes and lesson allocations are unchanged, that additions reconcile, and that the two interface languages agree. Each preference preview and its reversal must agree with independent searches, including the exact order, unrounded scores and prices.

The supply check holds all eight listings fixed. For each of the 256 possible groups of contributors, only those teachers' examples are available. The check counts learners with at least one eligible pair. Zero and one contributor must give zero comparisons. Adding a contributor must never remove a comparison. With all eight contributing, coverage must agree with the full run. The `submissionCoverage` section of the evaluation JSON gives the minimum, mean and maximum counts for each group size. See the [market review](market-research.md) for the pilot proposal.

### When to ask one more question

[Help me choose](../lib/decision.ts) first checks that the two leaders can cover the planned block and are within five unrounded fit points. It looks for relevant feedback methods that distinguish them. For example, written corrections need Writing lessons and mock interviews need Speaking lessons. With no stated preferences, the answer adds one. With two, the chosen method receives twice the weight, so offering it earns two thirds of the approach points. A single preference or an existing priority suppresses this prompt.

The system reruns the whole eligible catalog for each answer. It offers a pair only if the two answers put two different leading teachers in first place. The preview shows the new teacher, points and total price. The learner can dismiss, apply or undo. Neither answer changes the deadline, days, budget, lesson allocation or scores. The five-point cutoff and weighting are hypotheses for a pilot.

### Compare study routines

For each comparison, the engine holds the teacher directory, occupied slots and time of search fixed. It reuses slot calculations, weekly routines and the set of feasible starts for each pace and duration within that comparison. Changing local days, deadline, time zone or preferred hours invalidates those calculations. A single session has its own availability score. Every alternative checks skill coverage and the applicable schedule before ranking. The booking endpoint always checks a fresh schedule.

[lib/alternatives.ts](../lib/alternatives.ts) evaluates all 12 combinations of weekly pace and daily practice. Each combination takes its leading match and, when cheaper, the leading lower-cost match. Remove a candidate if another achieves at least as good a comparable fit, price, duration and weekly workload, with a strict improvement on at least one. Only present feasible, untruncated blocks. The student explicitly chooses a change and can undo it.

## 6. Learn cautiously from past bookings

A student can answer whether the first lesson clarified how to improve the skill scheduled for that lesson. The feedback form, saved response and ranking all use that skill. A section minimum can take precedence over a stated preference in a short sprint. A focused lesson uses the chosen skill or the session assigned to the specialist. [The feedback endpoint](../app/api/feedback/route.ts) checks the signed-in student, an accepted or paid booking, the end of the scheduled 50-minute lesson, a 90-day response window, a study plan and an attendance confirmation. Attendance is self-attested. There is no independent attendance verification.

One answer per booking may be changed or removed. [The aggregation query](../lib/feedback-server.ts) takes the latest eligible response per distinct student for each teacher, exam and skill in the last year. It suppresses groups under five on the server and publishes a size bucket and rounded adjustment only. The teacher never receives the individual answer or the learner’s private budget ceiling.

Treat Yes, Partly and No as 1, 0.5 and 0 success. Under a symmetric Beta(4,4) prior the signed adjustment is four times `(yes − no) / (count + 8)`, rounded symmetrically. A teacher with no eligible history receives zero adjustment. History cannot override eligibility. This measures reported clarity. It does not establish a causal effect on IELTS scores. The match lab uses hypothetical responses in memory only.

## 7. Language and matching

English and Simplified Chinese share the same student inputs, assessment items, course and teacher IDs, ranking rules and availability calculations. An interface switch changes labels, directions, feedback and explanations. Only the English source passages and answer choices are shown for the IELTS exercises. An explicit **Teacher speaks** requirement limits plans, comparisons and real requests to teachers who list the selected language. The student can preview and choose **Allow any language** to relax this requirement. Changing the directory filter alone has no effect on the plan. Language support earns no extra fit points. A Chinese introduction can be supplied independently of spoken-language support.

The synthetic run compares both versions for every generated profile. Each pair must agree on exclusions, skill priorities, target route, allocation, lesson IDs, every ranked teacher, unrounded and displayed fit scores, component weights and points, session counts, prices, candidate starts and recurring schedule. It also checks for Chinese text in the course rationale and factor explanations. The main population holds the language requirement open. A further 756 searches use explicit language requirements, including a language absent from the sample. The same eligible teacher IDs must remain in the same order. In 672 teacher-calendar changes, an independent subtraction of one local date and part of a second weekday must agree with every remaining start in both interfaces. The added cases include Shanghai and Hong Kong. These are parity checks. A person still needs to review the teaching advice and translations.

## 8. Verify and calibrate

Run `npm run verify` for checks against the model, an isolated Worker, database operations, simulated Stripe transactions, and browser journeys. Run `npm run evaluate` to regenerate the seeded stress test and its review. The evaluation separates complete blocks, deadline-limited sprints, partial matches and empty shortlists. It validates both answers to each optional question against a fresh search and checks that lesson counts, available starts and price ceilings agree. Each eligible timetable is checked from start to finish and then one later opening is blocked to test the proposed replacement. The results are engineering checks. They make no estimate of marketplace conversion or teaching effectiveness.

For a pilot, decide the primary decision and evaluation criterion before changing weights. Have instructors independently rank anonymized teacher options for the same profiles. Compare the algorithm with those judgments and a simpler baseline. With learner permission, measure attended introductions, repeat lessons, teacher acceptance, satisfaction, refunds and section progress. Separate self-reports from verified exam results. Evaluate missed opportunities for new teachers and over-concentration by price, schedule and specialty. Recheck all hard-limit invariants before releasing any changed weights.
