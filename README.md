# Bandwise

Bandwise helps IELTS students choose a teacher by comparing two explanations of the same answer. Students can reveal both teachers and their prices, try a follow-up question and see the effect on their shortlist. The five-step intake works without a score or account. Two adaptive questions give immediate feedback, followed by a choice of three coaching replies. Students get a coaching profile, course, weekly schedule and price. They can skip the practice round or try a longer four-question check.

Start with the [commercial review and pilot economics](docs/market-research.md), [matching specification](docs/matching.md) and [bilingual demo](docs/walkthrough.zh.md).

## English and 简体中文

Choose **中文** or **English** (**EN** on phones) from the header or an open dialog. The same control works for students, teachers, reviewers and both sides of the demo. Switching keeps the current question, filter, plan, comparison, practice marks, booking and application draft in place. The exercise passages, answer choices and transcript excerpts stay in English. The directions, feedback and next steps follow the interface. Rates stay in USD.

在网页顶部或弹窗中点击**中文**，即可切换为简体中文。首页选择**查看演示 → 体验讲解盲选**，也可进入**匹配实验室**，或从**成为老师 → 体验教师端演示**进入教师工作台。切换语言会保留学习计划、答题进度和预约信息。英文题目材料和选项保留原文，操作说明与解析使用中文。详见[中文演示指南](docs/walkthrough.zh.md)。

- To share a language-specific link, add `?lang=zh` or `?lang=en` before the fragment, for example `/?lang=zh#teach`, `/?lang=en#demo`, `Bandwise-Demo.html?lang=zh#feedback` or `Bandwise-Demo.html?lang=zh#lab`. Shared links take priority over saved choices. Otherwise Bandwise follows the browser’s supported language preferences, with English as the fallback. Chinese variants use Simplified Chinese.
- A manual choice is stored in this browser. The hosted app also uses a first-party `bw.language` cookie for the initial HTML and page metadata. It contains only the language code. The standalone file works offline without cookies or a translation service.
- Teachers can leave the introduction empty for an editable English and Chinese draft. The [template](lib/teacher-onboarding.ts) uses the tests, skills, specialties and methods the teacher selected. It makes no inference about languages spoken, qualifications, style or results. A custom introduction appears in both languages unless the teacher adds a separate Chinese version. A reviewer sees both texts.
- Apply the migrations through [0005_teaching_replies.sql](drizzle/0005_teaching_replies.sql) before opening the account or reviewer area on an existing database. After the build, `npm run db:local` updates the local D1 database. The offline demo has no database.
- **Teacher speaks** in the last quiz step or **Refine match** sets a language requirement for a plan. The directory starts with that language selected. Changing the directory filter leaves the plan untouched. Search accepts English and Chinese skills, known language names and aliases such as **Mandarin** and **普通话**. The teacher’s own list determines language support.
- [Localization resources](lib/i18n) are bundled with the app. Keep evaluation IDs, skill keys, prices, time zones and database fields stable. [Language checks](tests/bilingual.test.ts) cover assessment, lesson progress, descriptions, profiles and lab scenarios. [Browser checks](tests/bilingual.spec.ts) exercise live switching, form validation, storage, presentation and server rendering.

## Try a new teacher registration

Open **Become a teacher → Try teacher signup** or use the matching link in either presenter guide. Direct links are `/?lang=en&replay=proposal#apply-demo` and `/?lang=zh&replay=proposal#apply-demo`. Start blank or use the fictional Alex Lin. Continue twice and check the editable bilingual listing before simulating submission. Compare the student's view before and after adding a reply. Resetting, leaving the demo or refreshing the page clears this exercise.

For real applications, sign in to **Become a teacher**. The form asks for a public name, location, languages, qualification, years taught, price, exam, skills and weekly availability. Step two keeps examples, specialties, feedback methods and levels optional. Drafts are local to this tab and account. Consent is never saved. See [the review workflow](docs/matching.md#how-a-reply-reaches-students) for checking a new submission and updating replies without interrupting bookings.

## Present the product

Choose **Try demo → Try Maya’s two questions** to see the short assessment. In the proposal replay, try **A → A → Guided questions → See my matches → See the evidence**. Compare it with **A → B → Guided questions**. The first run favors Daniel’s explanations. The second favors Ellie’s experience with essay development. The [English](docs/walkthrough.md) and [Chinese](docs/walkthrough.zh.md) guides include both paths.

Open **outputs/Presenter-Guide.html** or **outputs/Presenter-Guide.zh.html** and choose **Start student demo → Try a blind comparison → I prefer B**. In Maya’s initial case, guided questions move Daniel’s fit from 81 to 87. The projected course changes from $384 with Ellie to $300 with Daniel, keeping 12 lessons over six weeks. Choose **Apply to my matches** to carry the style into the lesson brief. **Undo change** restores the original teacher and quote. **Keep current results** closes the comparison without changing anything.

The guides use `?lang=en&replay=proposal#demo` or `?lang=zh&replay=proposal#demo` to reproduce the proposal at noon in Singapore on 13 December 2026. This simulated date applies only in the student and teacher demos and the match lab. Opening **outputs/Bandwise-Demo.html** directly uses the current clock and your time zone, so availability, fit scores and rankings can vary.

For a deeper look choose **Try demo → Explore the match lab**. Try the six experiments for section scores, skill-check responses, the total budget, simulated student feedback, weekly availability and teaching style. Under **Weekly schedule**, select **Mon + Wed → Week 5 off** to demonstrate a course that fits the first two weeks and fails later. The six-week view uses the original teacher’s calendar. **Explore this plan** takes the chosen example into the student view. The sample data stays in memory. Switch between **Student**, **Match lab** and **Teacher** to follow one request through acceptance. **Reset demo** starts over without changing your personal plan.

To test a separate preference for the type of coaching, open the guide and choose **Start student demo → See Maya’s matches → Help me choose → Mock interviews**. The preview changes the recommended teacher from Ellie to Daniel, keeps the 12 lessons, and takes the course price from $384 to $300. Choose **Use my answer** or **Keep my match**.

For the full walkthrough, extract **outputs/Bandwise-Presentation.zip** and open **Presenter-Guide.html** or **Presenter-Guide.zh.html**. The package contains the bilingual website, both guides, 88 screenshots, matching reviews in English and Chinese, and the synthetic evaluation results. Keep the files together when sharing a guide. **Bandwise-Demo.html** also works on its own without a network connection. See the [English notes](docs/walkthrough.md) or [中文讲解稿](docs/walkthrough.zh.md) for repeatable demonstrations.

Use `npm run demo` to rebuild the standalone website or `npm run kit` to regenerate and check the complete presentation with Chrome and the `zip` utility. The kit contains no production records, account secrets or source archive.

Eight fictional teachers in [lib/examples.ts](lib/examples.ts) fill the directory until the first real profile is approved. The student demo, teacher demo, match lab and Maya’s homepage story always use the sample catalog. Public feedback comparisons use two approved authors with contrasting approaches, or a labeled fictional pair when unavailable. Personal results only offer comparisons from eligible matches. Demonstrations never request live bookings, post lesson feedback or collect money.

Read the [usability review](docs/review.md) for the student, teacher and presenter walkthroughs, the issues found and the checks that cover them.

## Review a lesson from both sides

From the plan, **All 12 dates** opens Maya’s six-week schedule. The learner can check another time zone, start with the selected time, or change the first day and see the remaining dates adjust. A live course request holds only the first session. Later dates are proposals. Teachers can check the effect of a day off before saving. If a later time no longer fits, the shared calendar suggests a replacement in that study week when possible.

When a guest signs in from the booking review, the tab temporarily keeps the selected teacher ID, rate, time zone, dates and attached study goals. The site checks them again after sign-in. A different quote or plan requires a new selection. If a later date changes, the student can inspect the revised schedule before agreeing. Returning to the offer clears the temporary copy. The tab never saves a name, note or consent in this draft.

On the student’s booking review screen, **Note to your teacher** adds an optional question. Both sides can adapt a topic-specific draft in either language. Both can see a suggested 50-minute lesson agenda. In **Teacher space**, open **View learning brief**, choose **Accept request**, include **Preparation for the student** and select **Confirm lesson**. Students can see the reply in **My plan** and open a short warm-up on the same topic. Edited preferences and practice answers leave their booked terms intact.

The inbox shows unanswered requests in deadline order for a teacher. Students see upcoming lessons first. Their chosen time zone follows the appointment, with device time underneath when different. Teachers see their device time first. Both views support status filters, refresh and confirmation before cancellation. Active requests and lessons take priority over history in the account response. After thirty seconds away from the tab, signed-in visits refresh on return when there is no open form or decision. There is no automated email.

Unsubmitted teacher drafts, including the processed photo, are kept in session storage for the same signed-in email and profile revision. Consent is never restored. The owner can discard a draft. Submitting or signing out clears it. A demo draft lives only in memory. Real booking notes use [0002_lesson_notes.sql](drizzle/0002_lesson_notes.sql). The selected appointment time zone uses [0003_booking_zones.sql](drizzle/0003_booking_zones.sql). For multi-lesson requests the server verifies the schedule and stores the agreed preview in [0004_course_proposals.sql](drizzle/0004_course_proposals.sql). All three stay out of public and reviewer views. Older requests have no saved timetable. Common contact details and links are rejected as input guidance. Users should leave personal details out of free text.

## Run locally

On the prepared Mac, double-click **Start Bandwise.command** in the project folder. Keep the Terminal window open while using the local site and press Control-C to stop it. This launcher binds to the Mac’s loopback address. It uses installed dependencies and applies the local schema on launch. For a demo without a server, double-click the offline HTML file instead.

For a clean checkout, use Node.js 22.13+ and npm. The local server uses the Cloudflare runtime and SQLite-backed D1 emulator.

```sh
npm ci
npm run setup
npm run dev
```

Open [the local preview](http://127.0.0.1:5173/). The setup command builds the app and applies the schema to `.wrangler/state`. The schema files are idempotent. After adding migrations, run `npm run setup` again. For subsequent edits run `npm run dev`. Use `npm start` for a local preview of the last production build. Local sign-in simulation is available on the development server only.

For local reviewer testing, add the following line to an untracked `.dev.vars` file before starting the development server.

```dotenv
BANDWISE_REVIEWER_EMAIL=seedy@sites.test
```

Choose **Become a teacher**, then **Sign in to apply** to use the development identity. The reviewer can reach **Review applications** in the footer. To exercise the full booking lifecycle across separate identities use the automated suite. Teachers cannot book their own lessons.

## Verify changes

```sh
npx playwright install chromium
npm run verify
```

The browser suite uses installed Chrome on macOS when present. You can omit the Chromium installation in that case. Set `PLAYWRIGHT_CHANNEL` to override the browser channel. Tests bind to loopback and create isolated, in-memory databases. The development server and hosted database are untouched.

For an additional layout pass, use `npx playwright install webkit firefox`, then run `PLAYWRIGHT_BROWSER=webkit npm run test:layout` and `PLAYWRIGHT_BROWSER=firefox npm run test:layout`. The default is Chromium. Firefox uses the same viewport sizes without mobile-device emulation and uses a temporary application data folder on macOS.

| Command | Coverage |
| --- | --- |
| `npm run check` | TypeScript checks |
| `npm test` | Planning rules, time windows, daylight saving, input schemas and booking transitions |
| `npm run evaluate` | 4,096 profiles in both languages, 11,740 preference previews, 6,751 whole-course schedules with a simulated time conflict for each, 256 combinations of teacher contributions, 72 controlled score swaps, 756 explicit language searches and 672 changed calendars. Produces `outputs/Matching-Review.html`, `outputs/Matching-Review.zh.html` and `outputs/Matching-evaluation.json` |
| `npm run review:pilot` | Synthetic Singapore evening coverage, all 495 ways to fill four of 12 weekly openings, capacity for a group of ten referrals, and the proposed first-lesson economics. Prints JSON and reads no customer data. See the [business review](docs/market-research.md). |
| `npm run benchmark` | Optional local timing for 1,000 fictional teachers, including a preference preview, a fresh search and a repeatability check |
| `npm run test:layout` | Offline checks of 2,784 English and Chinese layouts from 320 to 1,600 pixels, 1,152 enlarged text cases and 1,152 header checks up to 200% text size |
| `npm run build` | Production Worker, static assets and D1 migration package |
| `npm run test:integration` | Built Worker with schedule editing, verified proposal snapshots, booking notes, booking-linked feedback, privacy checks, group thresholds and simulated Stripe events, invalid amounts, retries and expiry |
| `npm run test:e2e` | Offline bundle, browser flows, accessibility scans, public and private profile access, simultaneous requests and multi-role acceptance |

Build before running the integration suites. The full verification command covers type checking, unit tests, evaluation, production build, integration tests and browser tests. Run the optional timing and layout checks separately.

## Operate the site

| Location | Behavior |
| --- | --- |
| `/#quiz` and `/#plan` | A five-step quiz with same-tab resume, a printable plan and weekly practice tracking. The latest plan, practice marks and saved teacher IDs live in the current browser. Sign-in is required to request a live lesson. |
| `/#teachers` and `/#saved` | Filter by plan fit and compare two teachers by lesson type, cost, upcoming times and expertise. See when an option exceeds your limits. |
| `/#teach` | Resume a same-tab draft, rank strengths, test example matches, preview the listing, apply and manage requests. Listed teachers can update hours directly and send separate teaching replies for review while remaining bookable. Submitting a full profile edit, including rate changes, hides the listing until review. |
| `/#review` | Reviewer-only queue. Check identity, qualifications, pricing, biography, photo and schedule before approving. Return a reply privately for a correction if needed. The product does not verify credentials automatically. |
| `/#lab` | Live side-by-side experiments with fictional inputs and a direct link to the resulting student plan. |
| `/#demo`, `/#teacher-demo` and `/#apply-demo` | Repeatable walkthroughs with no real bookings, charges or applications. |

The app uses Vinext, React, TypeScript and a Cloudflare Worker with D1 binding `DB`. Fresh clones build with [.openai/hosting.example.json](.openai/hosting.example.json). A linked hosting project can supply its own `.openai/hosting.json`, which takes precedence and stays out of Git. Ordered schema files live in [drizzle](drizzle/). Append migrations for subsequent changes.

The hosted identity layer handles sign-in. It supplies the authenticated ID and email used by server routes. Keep the Worker behind the Sites identity boundary. For other hosts, provide a trusted equivalent that authenticates users, strips client-supplied identity headers and injects server-verified values. Never expose the test fixture publicly.

Configure `BANDWISE_REVIEWER_EMAIL` as a server secret matching the authorized reviewer's signed-in email. Missing configuration disables review. Local and hosted accounts, files and databases are separate.

## How recommendations work

[The matching specification](docs/matching.md) explains the inputs, optimization, weights, assumptions and evaluation. [lib/needs.ts](lib/needs.ts) searches for a low-effort allocation of section targets that satisfies the overall goal and each stated minimum. It never fills in missing test results. [lib/course.ts](lib/course.ts) uses the size of the gap, independent practice, deadline and pace to construct a one-to-one course and weekly tasks.

[The short check](lib/coaching-profile.ts) starts from the student’s first priority. A miss on the first question triggers a second example of the same decision after feedback. A correct response opens a second skill or a new technique. A coaching profile combines the preferred reply and chosen practice format. The profile name carries no score. Expand **See the evidence** to inspect the decisions and compare live rankings with and without practice results and coaching preferences.

Each of the [24 opening questions](lib/questions.ts) has a [paired follow-up](lib/follow-ups.ts). On the results page, **Try it without choices** opens a private, unscored practice task. A separate prompt in the teacher’s learning brief checks whether the student can use the same skill independently. See [Research and limits](docs/assessment-research.md) or [研究依据与适用范围](docs/assessment-research.zh.md) for primary sources and the proposed validation study.

The longer check selects four items from the same bank. It updates the shortlist between answers, follows up a miss with a different example when possible and lets the student apply or discard the result. A separate 30-second practice exercise on the roadmap offers feedback without modifying the plan. Listening uses text transcripts. Spoken production and pronunciation need human assessment.

[lib/match.ts](lib/match.ts) enforces test type, any required spoken language, budgets and time preferences before scoring. A course requires coverage of every assigned skill and enough distinct study days in **every week** from the selected start. [Course calendars](lib/course-calendar.ts) use the teacher’s local hours and closures, known commitments, and the student’s zone and deadline. Students can inspect all fit points, compare alternatives, change priorities and explore [other feasible schedules](lib/alternatives.ts). **Start with one skill** runs a separate search for one 50-minute lesson. The per-lesson price and total cap both apply to that purchase. When two eligible authors have contrasting examples, **Compare lesson feedback** lets a learner select either author for that one session. This keeps the study plan, saved style and rankings unchanged.

[Teaching examples](lib/teaching-samples.ts) are short, teacher-authored replies to one prompt per skill. At step two of a teacher application, choose **Show how you teach**. Add an English reply and an optional Chinese translation. The profile preview and reviewer show the submitted example. After approval, its declared approach can contribute up to six fit points when the learner explicitly chooses that approach for a skill in the plan. The score remains capped at 100. The skill and approach live in the student’s goals. Pending teacher replies are held separately and require migration 0005.

[Help me choose](lib/decision.ts) asks one additional question when the two leading teachers are close and the answers can change who comes first. Both previews use the full catalog. A shortened sprint is labeled separately from the full suggested block throughout the booking flow. [Practice progress](lib/progress.ts) follows the activity across changes in teacher and price. Updating self-reported scores shows the effect before the student applies it. Existing reservations keep their agreed terms.

Optional [post-lesson feedback](lib/feedback.ts) contributes only a small, bounded adjustment after five different learners with accepted or paid bookings report on the same teacher, test and skill from the first lesson. The measure captures whether students knew what to practice next. No outcome data is fabricated or seeded into the real database.

All course durations and weights are planning hypotheses. Calibrate them with academic reviewers and real outcomes before making performance claims. The [official scoring guide](https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail) explains the overall-band calculation.

[lib/schedule.ts](lib/schedule.ts) converts teacher-local hours into UTC instants and then into student-local dates. A custom weekday replaces the regular hours on that day. Days off close the teacher’s local date. [The availability endpoint](app/api/availability/route.ts) validates the listed owner and current revision. It updates only schedule fields. Accepted lessons and unanswered requests keep their original times. Both schedule editors flag affected commitments and proposals separately. Teachers see a reminder before accepting a time that falls outside their updated hours. Openings start at least 12 hours ahead and cover the next 15 days. The database rejects overlapping active slots and self-bookings. A pending request expires after 48 hours or four hours before the lesson, whichever is sooner. Acceptance reveals contact details to the two participants. They arrange the video link and remaining course sessions directly. There is no automated email or video provider.

## Optional payments

Online card collection is disabled by default. Without an online checkout provider, accepted students and teachers discuss payment directly. The site never asks for a card number itself.

To configure Stripe, set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` as secrets and `BANDWISE_ORIGIN` to the canonical HTTPS origin. Configure a reachable `/api/stripe/webhook` endpoint for `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `checkout.session.expired`. A private site behind a sign-in gate cannot receive a normal Stripe callback. Keep payments disabled until the hosting setup allows signed callbacks.

Only the student can open checkout for an accepted request. The Worker calculates the total from the saved order, uses a repeatable key for each attempt and verifies the session ID, metadata, amount, currency and payment status before fulfillment. The checkout opens on Stripe. A successful browser return also triggers server verification. See [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment) and [idempotent requests](https://docs.stripe.com/api/idempotent_requests).

## Before selling live courses

- Replace illustrative inventory by approving real teachers. Confirm their authorization to use public profile details.
- Decide on the merchant of record, teacher payouts, refund and cancellation terms, tax treatment, support contact and record retention. The current checkout collects for one merchant. It does not split payouts or issue refunds.
- Update the editable [privacy and booking information](components/information.tsx) for your operator, policies and launch market. The current copy describes the implemented workflow.
- Confirm teacher contact exchange, hosting audience and access roles. Configure external notifications if students and teachers should receive email reminders.
- Validate the checkout in a provider test account with reachable callbacks before enabling charges. A local simulated provider is included in the test suite.
- Back up D1 and monitor requests, conflicts and application approvals as the directory grows.

Original visual assets and their generation prompts are listed in [docs/artwork.md](docs/artwork.md).
