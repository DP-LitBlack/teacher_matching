# Bandwise usability review

These findings come from role-based walkthroughs, browser automation and generated cases. No participants were recruited. Conversion, teaching quality and score gains remain open questions.

For the examples with exact teachers and prices, start from **Presenter-Guide.html** or **Presenter-Guide.zh.html**. The guides use a labeled fictional date so the walkthrough still works when the presenter’s local time or calendar changes.

## 1. A student starting on a phone

**Task** — Find a teacher without a recent test result, leave halfway through and come back.

On a short phone the main action could sit below the visible screen. A reload could erase the answers. The quiz now keeps the action visible, numbers the learner’s priorities and resumes a draft in the same tab. Students can discard a draft. A learner without a starting score sees a priced level check before a provisional course.

**Repeat** — At 375 × 667, open **Find my match**, leave the current band unknown, choose a priority and proceed to the schedule. Set daily practice to 45 minutes. Reload, choose **Save & exit**, then **Resume quiz**. Check that the priority and study time stay selected.

## 2. A student deciding between similar teachers

**Task** — Understand whether a cheaper teacher can offer the kind of coaching the student wants.

**Help me choose** runs both possible replies through the directory before showing a question. The two teachers must be close and different replies must put different teachers first. The learner can inspect the price and fit, then apply or undo a change.

**Repeat** — From a fresh student demo, choose **See Maya’s matches → Help me choose**. Try **Written corrections** and **Mock interviews**. Compare Ellie at $384 with Daniel at $300 for the same twelve lessons. Verify that the skill targets, schedule and both feedback preferences survive the change.

## 3. A student with limits on time or money

**Task** — Stay under a total cap and find a repeatable weekly time.

A teacher who exceeded the course cap could still offer an affordable first lesson. The directory, comparison and profile now use the same offer rules. Course, sprint and individual prices are distinguished before booking. The calendar also handles a first day with no openings left after the 12-hour booking lead. The next two weeks must still meet the requested pace on separate local days.

**Repeat** — In **Match lab → Course budget**, set $210. Open the plan and compare the $20 individual lesson with an eight-lesson sprint for $200. The twelve-lesson course starts at $240 and requires explicit permission to raise the cap. In **Weekly schedule**, change **One day** to **Mon + Wed** to see the course become available.

## 4. A returning student

**Task** — Resume practice and check a new score without committing to a different teacher.

A completed activity follows the same task when the price or teacher changes. A score update previews a new course and can be undone. Practice marks never alter a band. Existing bookings retain their terms.

**Repeat** — In Maya’s original plan, complete the first week and open **Update scores after practice**. Change Writing from 5.0 to 6.0. Check the eight-lesson, $200 preview and dismiss it. The original recommendation and practice marks should remain.

## 5. A teacher and a presenter

**Task** — Understand which learners fit a profile and follow a request from both sides.

Teachers can order specialties, preview the listing and test its schedule and price with four sample learners. A demo request carries its chosen teacher, lesson type, appointment, brief and status between views. The tour stays separate from personal answers and bookings.

**Repeat** — Try a booking, switch to the teacher view and accept. Return to **Student** and check the status. Use **Teacher → Preview application** and move a skill up. At **Availability**, choose **Test a match**. Finish with **Reset demo**.

## 6. A student and a teacher working in different languages

**Task** — Start in Simplified Chinese, switch to English while reviewing an answer, then send a request in Chinese to a teacher who uses English.

The interface language and the languages a teacher speaks are separate choices. The directory shows the languages a teacher lists, offers an explicit filter and recognizes names in both scripts. The application accepts a teacher-written Chinese introduction alongside the main text. Both versions are reviewed together.

**Repeat** — In the student demo, mark an activity and open the first lesson. Switch languages in the dialog, review the selected start time and confirm. Open the teacher view, expand the learning brief and accept in English. Return to the student view in Chinese. Check the same price, time and accepted status. In the teacher demo, switch languages while editing the second introduction and verify the text in the student preview.

## 7. Student navigation on a phone

**Task** — Compare a teacher’s price with the number of lessons, find the course and get back to practice quickly.

In a 390 × 844 English Chromium viewport the first button to try a booking in Maya’s original walkthrough began 974 pixels from the document top. It now begins at 746 pixels. The full button fits before the first scroll. The eight-teacher directory fell from 4,794 to 2,649 pixels in total page height with the same teachers and filters. These measurements describe the layouts. They do not measure conversion or speed of use.

**Repeat** — Open Maya’s plan. Jump to **Practice**, **Compare**, **Course** and **Match**. Each jump places keyboard focus on the destination. On a wide display the match and course sit together. After a booking, use **Lessons** to find its time. Available times for a new request are identified separately, and the practice list stops suggesting competing lesson times.

## 8. A student who needs to discuss feedback in Mandarin

**Task** — Choose an English-language test, find a teacher who speaks Mandarin and switch the interface without changing the requirement.

The language requirement is now part of the quiz, refinement screen and server-side eligibility check. It applies to full courses, sprints and individual lessons. Students can browse the wider directory without changing the saved requirement. When there is no match, only an explicit change can remove the language requirement.

**Repeat** — Start an Academic quiz, choose Reading and select **Mandarin** in **Teacher speaks** on the last step. Switch to Chinese before viewing matches. Check Sophia Chen’s profile, clear the directory filter, then reopen the plan. The requirement should remain.

## 9. A teacher interrupted during registration

**Task** — Edit a profile, set a price and continue after a reload without losing work.

The application now shows named steps with a persistent next action. An applicant can return to earlier sections. A same-tab draft remembers incomplete fields and the prepared photo. A different account cannot resume it. Consent always starts unchecked after a reload. The demo keeps its draft in memory and never submits it. An unlisted teacher sees application status and a refresh option above their profile. The inbox appears if there are existing lessons or the profile is approved.

**Repeat** — In the teacher demo, choose **Preview application**. Change the rate and go to **Availability**. Exit and switch between Student and Teacher. Choose **Resume application** and check the rate on step two. **Discard draft** asks for confirmation. The signed-in browser check also covers a reload, a blank number field and a different account.

## 10. A teacher managing time and several students

**Task** — Find the most urgent request, prepare the student and take a day off without losing the listing.

The teacher inbox sorts unanswered requests by reply deadline. A filtered list confirms an action even if the request moves to a different tab. The student sees the next lesson first. The teacher sees both local times when the student’s selected booking zone differs. The app checks the deadline as time passes, including while a reply is being written. The schedule editor keeps confirmed lessons and pending requests intact, warns about commitments outside new hours, and lets approved owners change availability without resubmitting profile details.

**Repeat** — In **Teacher → Edit availability**, remove one Saturday start and check that Monday is unchanged. Open **Days off** and close the date of Maya’s request. Check the warning and save. Review **Preview profile**, then check that Maya’s request is still present. Reset the demo. The [browser suite](../tests/journeys.spec.ts) also uses a seven-record inbox with overlapping reply windows. The [Worker checks](../tests/lesson-notes.integration.mjs) cover concurrent replies, stale schedules and attempts to change reviewed fields through the availability form.

## 11. A student preparing for the first lesson

**Task** — Make sure a real learning need reaches the teacher and get something useful to do before class.

An optional booking note keeps the student’s own words. When accepting, the teacher can add one preparation instruction. Both appear on the original appointment. The warm-up uses the first topic from the same brief the teacher sees. When both related questions have already been seen or the topic is pronunciation, the app offers a guided exercise with a self-check. The warm-up does not change the placement.

**Repeat** — In Maya’s Writing example, send a note about finding good examples. Ask for a paragraph in the teacher’s reply. Choose **See student update → Writing warm-up**. Select a response, switch the interface and confirm that the feedback follows the interface and the two notes keep their original text.

## 12. A student and teacher in different time zones

**Task** — Keep a lesson easy to recognize after sign-in, on another device or when a teacher works in a different country.

A student booking in Shanghai time on a Chicago laptop used to see a different clock time after leaving the booking dialog. The selected time zone now stays with the appointment, independently of the learner’s recurring study preferences. The student sees the chosen time first and the device time underneath if different. The teacher sees their own device time first and the student’s choice underneath. Calendar downloads still use the same UTC instant. Earlier records fall back to the original plan time zone or the current device.

**Repeat** — On a device outside China, choose Asia / Shanghai in Maya’s booking, review the time, send the request and open the teacher view. Accept and return to the student view. Check the dates as well as the times, then switch languages.

## 13. Navigating with larger text or a keyboard

**Task** — Open the teacher area using a keyboard and switch between the two demo roles at a larger reading size.

On a narrow phone the demo badge could cover part of the name. With enlarged desktop text the navigation could push the plan button past the right edge. The header now moves links to a separate line or keeps the logo icon alone when needed. Opening the mobile menu by keyboard takes focus to the first link. Escape closes the menu and restores focus to its button.

At 200% text size on a 320-pixel phone, the teacher’s **Save hours** action and the Chinese booking confirmation could extend past the screen. Fixed headers and footers also left little room for the form. At the largest text sizes these controls now stack and scroll with the fields. The score table keeps each skill’s current band, goal and lesson count together. The date picker uses two columns of dates when space is limited.

**Repeat** — At 360 pixels wide, set the text size to 125%, focus **Open menu** and press Enter. Tab to the next link, press Escape and open the menu again. Select **Become a teacher**. Try both demo roles in each language. At 320 pixels and 200% text size, open **All 12 dates** with Enter, use Escape to return to the trigger, then open the dates again and choose a start. Check that inserting a draft puts the cursor in the message field on both sides.

## 14. A learner choosing how they want an error explained

A profile introduction and a score can both leave a learner guessing what a lesson will feel like. A student can now compare two explanations of a common IELTS answer, reveal the authors without voting, try a second question and open a named profile. On a personal shortlist, the comparison shows just one booking tier. It previews a replacement’s total and price difference before the decision. In the simulated replay, switches sometimes cost more.

At 411 pixels both hero buttons initially wrapped. Around 741 pixels, the paper plane crowded the second button. The narrower controls preserve the illustration and keep the calls to action together. Check the 320-pixel, 390-pixel and small-tablet states in both languages. Use spoken labels that include the visible author or price.

## 15. A teacher explaining their work

Teachers can add a short example per skill and optionally a Chinese translation. A half-written example can stay in an application draft. Before continuing, the form opens the offending field and lets the teacher repair or remove it. Unticking and reselecting a skill within the form restores its reply. In practice mode the submitted profile affects the student simulation until exit or reset. The reviewer sees both texts. Only approved examples are available to visitors.

## 16. A student deciding whether the whole course fits

A student could receive a six-week price after a two-week timetable check. A fifth-week day off or a clock change could leave too few acceptable study days. Each possible start now needs enough days in every study week. **All 12 dates** shows Maya’s complete proposed timetable, the skill for each session and any change from the first week. The practice roadmap and booking preview use that same sequence. A new first date updates the remaining suggestions.

**Repeat** — Open **Try demo → See Maya’s matches → All 12 dates**. Switch between clocks where available. Choose the start, change the date, select another opening and review the schedule. In the isolated marketplace test, the instructor closes a later date while a learner is reviewing a request. The student sees the new dates before sending, keeps their note and must confirm again. No request was recorded for the stale schedule.

## 17. A teacher preparing a first lesson

Both people had to write a message from a blank field. The first-lesson preview now divides the 50 minutes between a goal, guided review, practice and a check. The activity follows the recommended topic, the learner’s chosen feedback style and what the teacher offers. Each person can start from an optional English or Chinese draft, edit it, or remove it. A draft never replaces a typed message.

**Repeat** — Add a Chinese draft at review and switch to English. Edit the last sentence, confirm the demo and check the teacher’s copy. Open **View learning brief → Suggested 50-minute lesson**. Choose **Accept request → Preparation for the student** and edit an English draft. Confirm, then check the reply and proposed schedule on the student side.

## 18. A teacher taking a later day off

Teachers could only close dates in the initial booking window. The calendar now covers the current month and seven more months. A filter shows first lessons and later proposals, with a warning about each kind before saving changes. Both parties retain the submitted schedule and can inspect a possible alternative for a conflict. The alternative is for discussion. It never moves or reserves a lesson.

**Repeat** — In the teacher demo, open **Edit availability → Days off**. Choose **First and proposed lessons** and close the ninth date, in week five. Save, then compare the flagged lesson and replacement on both sides. Reopen it with **Selected days off**. Neither action cancels the request. The automated test repeats this on a 320-pixel phone and changes languages during editing.

## 19. A presenter switching languages and reversing a decision

The comparison was difficult to find on a phone and a change made on the opening screen lacked the undo control available in the plan. It is now the first action. The original match, quiz and lab are still accessible. **Try a blind comparison → I prefer B → Apply to my matches** shows the change from Ellie at $384 to Daniel at $300. Switching languages and choosing **Undo change** restores Ellie with the same goals.

## 20. Explaining the course decision in the Match Lab

A scorecard with a price could leave a presenter explaining why a lower scoring teacher was a better choice for the course. Select **Weekly schedule → Mon + Wed → Week 5 off**. The two sides keep the same weekday requirement, scores, course and budget. The leading teacher takes seven days off in the fifth week. The six weekly counts show where the original teacher falls short. Open the plan to confirm that the other teacher’s timetable works.

A separate simulation checked 90 dates in each of 10 time zones. The original leader had openings for the first two weeks in all 900 cases. Every fifth week was short of the two required days. The number of available dates may vary by time zone. The teacher names come from recomputing the match.

## 21. Reviewing a booking after sign-in

The student could review a course, sign in and see a different schedule without warning. A booking now retains its original subjects, price and dates through sign-in. A change to a later date prompts a new review. An edited plan, a different price or a teacher dropping the first skill requires a new choice. Two occurrences of the same local hour display their UTC offsets, even if only one is still available.

**Repeat** — The [booking tests](../tests/booking-review.spec.ts) switch between English and Chinese, select the second 1 am in New York, close a week-five date during sign-in and change a plan in another tab. They also change a rate and remove a subject from an approved listing. No request gets sent by the redirect.

## 22. Finding every start that fits a sprint

A cutoff based on the current week could hide a Sunday start when a student had time to finish the final lesson on the morning of the deadline. The matcher now checks the complete course from each possible start. The final 50-minute lesson can end exactly at the deadline.

The [independent calendar check](../tests/sprint-starts.test.ts) enumerates 127 teaching weekday combinations, three weekly paces, seven student time zones and four starting clocks. Across these 10,668 synthetic cases, the previous cutoff excluded 7,271 of 116,207 valid options. The revised selection matched the independent calendar and produced 422,562 valid lesson dates across the options. These counts describe generated timetables. They do not estimate real student demand.

A short sprint can allocate every lesson to sections below their minimum scores. When that puts Speaking first for a learner who prefers Writing, the booking, feedback question and teacher history now use Speaking. An explicitly chosen focus session keeps its own subject.

## 23. Editing a busy teacher calendar

Both **Edit availability** and **Edit profile → Availability** now show both labels on a date that has one student's first lesson and another student's proposed date. The teacher sees which commitments would fall outside new hours and which proposals need discussion. The original first lesson stays in place. If the teacher opens a request outside the revised hours, the confirmation step reminds them of the conflict.

Once the first lesson ends, a course with future proposals appears near the top of **History**. The [account test](../tests/course-dates.integration.mjs) checks that 210 more recent cancellations cannot hide the proposal for either participant. Only a real hold blocks a new booking.

## 24. Choosing a teacher for a single lesson

In Maya’s results, open **Start with one skill → Writing**, set **Practice topic** to **Essay development** and choose **Compare lesson feedback**. Reveal the authors and choose the second teacher. The selected teacher, price and practice topic should reach the booking screen. The original course recommendation should stay the same. Switch languages and try the journey again. If only one eligible author remains, or two authors have identical replies, the focused lesson still works without a comparison.

The [sign-in checks](../tests/booking-review.spec.ts) cover selecting a specific author, changed prices, subjects and proposed dates. The [calendar check](../tests/course-dates.integration.mjs) also confirms that pausing a listing removes its occupied times from the public directory while keeping the booking available to both participants. An active teacher studying with the paused teacher stays busy for that lesson.

See the [commercial review](market-research.md) for the effects of price, spoken language and overlapping availability on how often a choice is possible.

## 25. Availability changes during a decision

We advanced the browser clock across a change in teacher availability while a student was reading a question, choosing a coaching method or comparing prices. One refresh replaced a selected $400 course with a $512 course under the same heading. Another replaced a mock interview with homework.

The [browser tests](../tests/feedback-first.spec.ts) now check that the open question retains its answer key and that changed offers require a new choice. If the leading teachers are no longer close enough for the extra question, the student can return to the updated results without changing preferences. Switching languages preserves a valid selection.

## 26. A short sprint with competing goals

A learner has 6.5 overall and wants Writing practice. Speaking and Reading are both 6.0 against a 6.5 minimum. Only two lessons fit before the exam. The [course test](../tests/engine.test.ts) checks that the bilingual explanation acknowledges the overall target, starts with Speaking, and leaves Writing for independent practice. The first lesson and its feedback use the same skill.

## 27. What the second answer tells a teacher

We found that two questions under the same heading could test different decisions. For example, choosing a conjunction did little to confirm a learner’s difficulty with subject–verb agreement. The [paired question checks](../tests/assessment.test.ts) now cover all 24 opening questions, plus the 243 possible sequences of correct, incorrect and skipped answers over four turns and three test choices. They also check compatibility with saved answers from the earlier bank.

**Repeat** — In the student demo answer **A → A** on Maya’s questions and choose **Guided questions**. The first response misses the link between shade and safety. The second recognises the link between library hours and access after reading feedback. Open **Try it without choices**, write a sentence and compare it with the example. Close and reopen the exercise to check that the draft cleared. After a demo booking, open the teacher’s learning brief. The task about evening buses asks for a new response. Repeat with **A → B** to see how a second miss affects the match.

This walkthrough checks the software. The [research notes](assessment-research.md) and [Chinese version](assessment-research.zh.md) describe how to test whether a teacher independently confirms the suggested priority.

## 28. A teacher who wants to list without choosing a personality type

**Task** — Register a teacher, understand the style labels as a student, and add a reviewed example later without losing bookings.

On the 375-pixel phone the original second step occupied 1,772 pixels vertically. With specialties, methods and level choices folded away, it occupied 1,043 pixels using the same teacher. The first step fell from 1,208 to 797 pixels. The last step rose from 1,157 to 1,237 pixels with a listing check that explains the 15-day booking window and 12-hour notice. A new teacher can skip the biography and review a draft in both languages. Experience and price need an explicit answer. A preset has an undo action. A returning teacher with different hours on individual days keeps the full calendar controls.

**Repeat** — Start **Try teacher signup**, use the fictional details and skip all optional examples. Check that changing a preference earns no points. Add a Writing reply using guided questions and simulate approval. Compare that choice with a worked example and then with Speaking. Open the profile, book, accept as the teacher and verify the student update. Reset and check that the form is empty.

The [browser journeys](../tests/teacher-signup.spec.ts) also use separate student, reviewer and teacher accounts. A returned reply stays private. The author can fix the translation or approach and resubmit. The test also saves a separate $38 price draft while the public price is $26. Approval updates only the reply, and the price draft remains available in the original tab. A reviewer can list a qualified teacher while sending the initial replies back for revision. [Database checks](../tests/teaching-replies.integration.mjs) cover private storage, competing submissions, stale approval attempts and an actual booking against a temporary database while a review is pending.

The smaller form and observed click paths describe the interface. A pilot with teachers should measure completion, time to list, the proportion contributing a first example, the reviewer’s reason for returning examples and whether students see two usable replies in their target skill.

## What the checks establish

- `npm run verify` covers the model, production build, a temporary database, bookings, simulated payment events, browser journeys and accessibility scans.
- `npm run evaluate` checks 4,096 synthetic learner profiles in 12 time zones. The full calendar check found 3,145 eligible courses or sprints at the learner level, 627 learners with only single lessons and 324 with no match. All 640 previews for the optional tie question agreed with independent searches. A further 11,740 choices of teaching style preserved eligibility and individual quotes. The supply check varies who submits examples across all 256 groups of contributors. The [matching specification](matching.md) explains the assumptions.
- We verified 51,778 proposed lessons in 6,751 teacher–student schedules. When we marked one later time in each schedule as occupied, the planner proposed an alternative in 6,486 cases and reported no option for the other 265. The exercise uses generated profiles and hours. It does not measure teacher acceptance or demand.
- `npm run test:layout` checks 2,784 English and Chinese combinations of screen, control and viewport, including 320-pixel phones. Every screen receives a second pass at 125%, 150% and 200% text on 320, 390 and 800-pixel viewports for 1,152 additional checks. The script also exercises both headers at 36 widths, eight text sizes from 100% to 200% and two languages for 1,152 checks of visibility and reachability. The same checks passed in Chrome, WebKit and Firefox. Keyboard checks covered the dates dialog and draft messages. Print preview in each engine showed all twelve proposed lesson dates and the course total. The checks use emulated viewports, with Firefox using desktop rendering at the smaller widths.
- A separate set of 756 explicit language searches and 672 teacher-calendar changes checks eligibility, 30,856 resulting starts and English/Chinese consistency. These cases include students in Shanghai and Hong Kong.
- The bilingual browser suite checks the first HTML with JavaScript disabled, language-specific links and navigation, localized validation and saved progress. A separate local walkthrough applied automated accessibility rules to 66 interface states in each language, including schedule changes, starter drafts and the teacher editor. An isolated database with fictional account activity enabled 30 additional signed-in layout checks, including accessibility scans of 12 mobile views. These checks still need to be complemented by native-speaker and assistive-technology testing.
- `npm run benchmark` times a single search, a preference preview, the corresponding fresh search, twelve study routines and eight score changes for 1,000 fictional listings. It checks for identical results across repetitions and reports median local computation times. Page loading and database latency are outside that measurement. In two paired local trials, using numeric minute keys within each time zone and skipping unnecessary flexible-hour conversions reduced median search time from 102.7–103.8 ms to 36.9–37.5 ms. The fixed-input digest and full synthetic evaluation stayed identical. These are machine-specific comparisons.
- The unpacked presentation was exercised offline in both languages in Chicago, Kolkata, Dublin, Auckland, Shanghai and Hong Kong time zones. The local Mac launcher was checked separately with development sign-in.

## Next evidence to collect

Two affordable teachers covering every section lead 2,696 of 3,145 synthetic course and sprint results. In 2,282 cases no teacher outside this pair qualified. In the 843 cases where at least one of the pair and another teacher qualified, the pair led 414 times. Only teachers outside the pair qualified in the remaining 20 cases. Across the full 3,145, just one teacher qualified in 829 cases. These counts come from the same eligibility lists as the [matching evaluation](../scripts/evaluate-matching.ts).

For the pilot, recruit several teachers with different specialties who can cover the same times and budgets. Ask students to find a teacher and explain the recommendation, cost and first appointment in their own words. Check whether they understood a shortened plan. Have teachers independently review anonymized placements before showing them the algorithm’s choice. Track attended lessons, repeat bookings and refunds alongside purchases.
