# How Bandwise chooses a teacher

Version 2.3 is a transparent decision system for a marketplace without historical outcomes. The student’s score requirements determine what needs practice. The course recommendation determines how much teaching to compare. Prices, skill coverage and calendars determine what can be offered. The ranking then distinguishes among those offers.

The versioned rules run locally for immediate feedback. The server recalculates eligibility and price for a real request. The demo uses the same TypeScript functions as the main application.

## 1. Find the smallest feasible change in scores

The student may have one overall band, some section bands, all four, or no score. A complete set takes precedence over a manually supplied overall. For incomplete results, keep unknowns blank. A section-specific minimum overrides the shared minimum in that section.

[The IELTS scoring guide](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) describes how four section bands combine. At an average of 6.75, for example, the reported overall band is 7.0.

[lib/needs.ts](../lib/needs.ts) represents section scores as integers in half-band units. Each lower bound is twice the greater of the existing score and the appropriate minimum. The required sum in these units is the larger of the sum of those lower bounds and `8 × target − 2`. A dynamic program traverses sections in a fixed order, keeping the least costly route and the number of feasible routes to each subtotal. No section decreases or exceeds band 9.

For equal-size routes, each additional half step has a planning cost. Step k to a new half-band value v costs `priority × (1 + 0.18 × (k − 1) + 0.09 × max(0, v − 12))`. The priority multipliers are 0.72 for the first selected skill, 0.8 for the second, 1.22 for other skills, and 1 throughout if no focus is selected. These preferences favor the learner’s priorities while discouraging a large jump in a single skill. They are adjustable design choices. They have no clinical, psychometric or official scoring status.

For Maya, the inputs in Writing, Speaking, Reading and Listening order are 5, 6, 6.5 and 6.5. The goal is 7 overall with at least 6.5 in each section. Ten possible allocations meet both conditions with six total half steps. The selected route is 7, 7, 6.5 and 6.5.

## 2. Update the learning priorities

A skill starts with a focus weight of 2 for the first priority and 1.25 for the second. Unselected skills have zero starting weight, or all four start at 0.85 if the student picked no focus. Add 2.5 times the planned gain, 3 times the shortfall from a required minimum and 1.65 times the topic weight capped at 3. A required minimum with no reported section score adds 0.3 to prompt a check. Normalize the four results into shares.

[lib/questions.ts](../lib/questions.ts) contains two original items for each of 12 testable techniques. Pronunciation is available as a self-reported priority and requires assessment with a person. Listening questions use transcripts. A short strategy check cannot grade spoken or written production.

The optional check takes four responses and updates the shortlist after each. The engine chooses among unused, exam-appropriate items. A second example can confirm an error before the check moves on. Other choices favor high-priority skills, topics that have received less attention and items for which the leading teachers differ in expertise. A Beta(1,1) error prior gives expected variance reduction `a × b / ((a+b)² × (a+b+1)²)` where a is one plus misses and b is one plus correct answers. The distinction among leading teachers adds at most 45% to this selection priority. See [lib/advice.ts](../lib/advice.ts) for that calculation.

A student-selected challenge starts with weight 1. The additional error weight is `max(0, 3 × (misses − correct) / (2 + misses + correct))`. Skips carry no evidence. One miss and one correct answer cancel. An unconfirmed miss receives only one-third of the usual influence in the technique criterion. Checking the same technique twice cannot alter the reported band. The student must opt in before the result changes the plan.

## 3. Size and allocate a study block

[lib/course.ts](../lib/course.ts) sets the initial number of guided lessons. For a complete route, H is the required number of half steps. With only an overall score, use the midpoint of its rounding interval as a rough estimate and honor any known section shortfalls. With no starting band, begin with at least eight lessons including an assessment. A met target gets a short rehearsal block.

For positive H the base estimate is `max(4, 2 + 1.5 × H + concentrated shortfall)`. Concentrated shortfall is the greatest number of required half steps beyond two in any single section. Daily practice of 15, 30, 45 or 60 minutes multiplies the estimate by 1.18, 1, 0.94 or 0.87. Round up, limit the block to 24 lessons and fit whole weeks into the chosen pace and deadline. If the deadline truncates the block, label it as a sprint and ask the learner to reassess. Larger programs require a new review after the first block.

Give required minimums an initial lesson in priority order while capacity remains. Allocate the remaining sessions by highest averages, using `share / (2 × assigned + 1)`. Interleave the sessions by choosing the largest cumulative deficit at each position. [lib/tasks.ts](../lib/tasks.ts) changes practice material when a task recurs. Sections needing gains but receiving no lesson time are highlighted for independent practice.

The first option for a learner without a starting score is an individual level check. The suggested course is provisional. [Practice marks](../lib/progress.ts) identify each activity using its exam, topic, repetition and task stage. They carry over to equivalent activities after a rematch. Marking an exercise never implies a band change. A student can use a later teacher assessment or test result to preview changes to the lesson mix, duration, price and top match. Existing bookings retain their original terms.

## 4. Enforce availability and money limits

For each approved teacher check test type, explicitly required spoken language, per-lesson ceiling, total course ceiling, relevant skills and real openings. Exclusion counts use the first failing rule only. For an explicitly requested single skill, apply both spending limits to one lesson and search just that skill. A focused session cannot be submitted as a full course.

[lib/routine.ts](../lib/routine.ts) checks day and time preferences in the student’s zone. The calendar source is the teacher’s recurring civil time. A weekday with custom hours uses just those starts. Closing a local date removes all starts on that date before converting them to the learner’s time zone. A 12-hour lead time and 15-day window apply, with occupied intervals removed. Teachers eligible for a course or sprint cover every assigned skill, have enough distinct study days in each of the next two weeks and have a start compatible with the deadline. The selection of a proposed routine favors repeated local times, spacing and convenience. An individual workshop favors an early practical opening.

If the 12-hour booking lead leaves no usable opening on its first local date, the planner can start its two seven-day windows on the following date. This happens only if the original first week was short and the shifted weeks both meet the requested pace. The 15-day horizon, occupied times, student preferences and test deadline still apply.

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

The score is the rounded sum of the earned points plus any small feedback adjustment, capped at 100. Ties use unrounded totals, then lower price and finally a stable teacher ID. Teachers able to cover the scheduled block rank before single-lesson options. The system does not use teacher name, photo, country, payment status, commission or paid placement as ranking features.

### When to ask one more question

[Help me choose](../lib/decision.ts) first checks that the two leaders can cover the planned block and are within five unrounded fit points. It looks for relevant feedback methods that distinguish them. For example, written corrections need Writing lessons and mock interviews need Speaking lessons. With no stated preferences, the answer adds one. With two, the chosen method receives twice the weight, so offering it earns two thirds of the approach points. A single preference or an existing priority suppresses this prompt.

The system reruns the whole eligible catalog for each answer. It offers a pair only if the two answers put two different leading teachers in first place. The preview shows the new teacher, points and total price. The learner can dismiss, apply or undo. Neither answer changes the deadline, days, budget, lesson allocation or scores. The five-point cutoff and weighting are hypotheses for a pilot.

### Compare study routines

For each comparison, the engine holds the teacher directory, occupied slots and time of search fixed. It reuses slot calculations and weekly routines within that comparison. Changing local days, deadline, time zone or preferred hours invalidates those calculations. A single session has its own availability score. Every alternative recalculates course start eligibility and ranking. The booking endpoint always checks a fresh schedule.

[lib/alternatives.ts](../lib/alternatives.ts) evaluates all 12 combinations of weekly pace and daily practice. Each combination takes its leading match and, when cheaper, the leading lower-cost match. Remove a candidate if another achieves at least as good a comparable fit, price, duration and weekly workload, with a strict improvement on at least one. Only present feasible, untruncated blocks. The student explicitly chooses a change and can undo it.

## 6. Learn cautiously from past bookings

A student can answer whether the first lesson clarified how to improve the relevant skill. [The feedback endpoint](../app/api/feedback/route.ts) checks the signed-in student, an accepted or paid booking, the end of the scheduled 50-minute lesson, a 90-day response window, a study plan and an attendance confirmation. Attendance is self-attested. There is no independent attendance verification.

One answer per booking may be changed or removed. [The aggregation query](../lib/feedback-server.ts) takes the latest eligible response per distinct student for each teacher, exam and skill in the last year. It suppresses groups under five on the server and publishes a size bucket and rounded adjustment only. The teacher never receives the individual answer or the learner’s private budget ceiling.

Treat Yes, Partly and No as 1, 0.5 and 0 success. Under a symmetric Beta(4,4) prior the signed adjustment is four times `(yes − no) / (count + 8)`, rounded symmetrically. A teacher with no eligible history receives zero adjustment. History cannot override eligibility. This measures reported clarity. It does not establish a causal effect on IELTS scores. The match lab uses hypothetical responses in memory only.

## 7. Language and matching

English and Simplified Chinese share the same student inputs, assessment items, course and teacher IDs, ranking rules and availability calculations. An interface switch changes labels, directions, feedback and explanations. Only the English source passages and answer choices are shown for the IELTS exercises. An explicit **Teacher speaks** requirement limits plans, comparisons and real requests to teachers who list the selected language. The student can preview and choose **Allow any language** to relax this requirement. Changing the directory filter alone has no effect on the plan. Language support earns no extra fit points. A Chinese introduction can be supplied independently of spoken-language support.

The synthetic run compares both versions for every generated profile. Each pair must agree on exclusions, skill priorities, target route, allocation, lesson IDs, every ranked teacher, unrounded and displayed fit scores, component weights and points, session counts, prices, candidate starts and recurring schedule. It also checks for Chinese text in the course rationale and factor explanations. The main population holds the language requirement open. A further 756 searches use explicit language requirements, including a language absent from the sample. The same eligible teacher IDs must remain in the same order. In 672 teacher-calendar changes, an independent subtraction of one local date and part of a second weekday must agree with every remaining start in both interfaces. The added cases include Shanghai and Hong Kong. These are parity checks. A person still needs to review the teaching advice and translations.

## 8. Verify and calibrate

Run `npm run verify` for checks against the model, an isolated Worker, database operations, simulated Stripe transactions, and browser journeys. Run `npm run evaluate` to regenerate the seeded stress test and its review. The evaluation separates complete blocks, deadline-limited sprints, partial matches and empty shortlists. It validates both answers to each optional question against a fresh search and checks that lesson counts, available starts and price ceilings agree. The results are engineering checks. They make no estimate of marketplace conversion or teaching effectiveness.

For a pilot, decide the primary decision and evaluation criterion before changing weights. Have instructors independently rank anonymized teacher options for the same profiles. Compare the algorithm with those judgments and a simpler baseline. With learner permission, measure attended introductions, repeat lessons, teacher acceptance, satisfaction, refunds and section progress. Separate self-reports from verified exam results. Evaluate missed opportunities for new teachers and over-concentration by price, schedule and specialty. Recheck all hard-limit invariants before releasing any changed weights.
