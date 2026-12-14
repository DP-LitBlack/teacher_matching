import { useLanguage } from "./language";
export function Information({ privacy, payments }: { privacy: boolean; payments: boolean }) {
  const { zh } = useLanguage();

  return (
    <div className="wrap page-space prose">
      <h1>
        {zh
          ? privacy
            ? "隐私说明"
            : "课程与预约条款"
          : privacy
            ? "Your privacy"
            : "Lessons and booking terms"}
      </h1>
      {privacy ? (
        <>
          <h2>{zh ? "匹配与收藏" : "Matching and saved teachers"}</h2>
          <p>
            {zh
              ? "我们会根据问卷答案、单项成绩和可选小测的结果，推荐学习计划和老师。小测只记录题目编号以及答对、答错或跳过。未完成的问卷会暂存在当前标签页，刷新后可继续填写。返回时选择「重新开始」或「放弃修改」即可清除草稿。当前学习计划、已完成练习的编号和收藏的老师编号保存在此浏览器中。练习记录仅供自己查看，不会发给老师。你可以在「我的计划」中选择「删除计划」，也可以再次点击爱心取消收藏。清除网站数据也会删除这些信息。"
              : "We use your quiz answers, any section scores and your optional skill check to recommend a study schedule and teachers. We store a skill check as question IDs and correct, incorrect or skipped results. An unfinished quiz is saved in this tab so you can resume it after a refresh. Use “Start over” or “Discard edits” when you return to clear the draft. Your current plan, completed practice activity IDs and favorite teacher IDs are stored in this browser. Practice marks are private and never sent to a teacher. Use “Remove plan” on My plan or tap a saved heart again to clear your choices. Clearing site data removes them too."}
          </p>
          <p>
            {zh
              ? "浏览器会记住你选择的界面语言。在网站上手动切换后，我们还会用一个有效期为一年的第一方 Cookie 保存语言选项，方便下次直接显示对应语言。切换语言不会更改匹配结果或翻译你自己填写的内容。"
              : "This browser remembers your language selection. On the hosted site, switching languages also sets a first-party cookie containing only that preference for up to one year. Switching language keeps your matches intact and leaves text you entered in its original language."}
          </p>
          <h2>{zh ? "对比讲解" : "Comparing replies"}</h2>
          <p>
            {zh
              ? "对比讲解时，只有你确认采用偏好后，所选单项和教法才会进入问卷或计划。我们不记录你选了哪位老师，也不会保存随堂小练习的答案。你可以在问卷或计划中清除教法偏好。预约时，偏好会随学习目标一同分享。"
              : "Applying a feedback choice adds the skill and teaching style to your quiz or plan. We don’t record which teacher you picked or your answer to the unscored practice question. Clear the style preference in the quiz or plan. Your preferences are shared with the teacher when you request a lesson with your study goals."}
          </p>
          <h2>{zh ? "登录后继续预约" : "Returning to a booking after sign-in"}</h2>
          <p>
            {zh
              ? "若你在预约时登录，当前标签页会暂存所选老师的编号、课价、时间、时区、建议课表及相关学习目标，用于登录后核对。姓名、留言和同意选项不会暂存。返回后，或删除计划或退出登录时，这些预约草稿信息会清除。"
              : "If you sign in during booking, this tab temporarily stores the teacher ID, price, time, time zone, proposed dates and any attached study goals so we can check for changes. We leave out your name, notes and consent. We clear the draft on your return, when you remove your plan or when you sign out."}
          </p>
          <h2>{zh ? "示例内容" : "Sample content"}</h2>
          <p>
            {zh
              ? "标记为示例的老师均为虚构人物，照片、经历和价格也仅供演示。入驻演示仅在当前页面内存中保留模拟资料，刷新、重置或退出演示后即会清除。演示不会提交申请、创建真实预约或扣款。"
              : "Teachers marked as samples are fictional, including their photos, experience, and prices. The signup demo keeps practice details in memory until you refresh, reset or leave the demo. No applications, bookings or payments are sent."}
          </p>
          <h2>{zh ? "教师申请与课程" : "Applications and lessons"}</h2>
          <p>
            {zh
              ? "未提交的教师资料和选填的头像暂存在当前标签页。请在教师工作台点击「删除草稿」清除，提交或退出登录也会清除。申请草稿不会发给审核员。"
              : "Your unfinished teacher profile and optional photo are saved in this tab. Use Discard draft in the teacher space to clear them, or submit the form or sign out. The reviewer can only see submitted applications."}
          </p>
          <p>
            {zh
              ? "申请入驻时，我们会保存你的账号编号、邮箱、个人资料、授课时间、选填的照片和审核状态。网站审核员可以查看这些信息。审核通过后，访客可以查看教师资料、每周授课时间以及暂停接受预约的日期。通过审核的讲解示例和译文也会公开，可用于对比。待审核和退回的讲解及修改意见仅你和审核员可见。可在教师工作台撤回送审的讲解。教师名录不会显示邮箱。"
              : "For a teacher application we store your account ID, email, profile, availability, optional photo, and review status. A site reviewer can view this information. Visitors see approved profiles, recurring lesson times and dates closed to new requests. Approved teaching examples and translations are public and may be used for comparisons. Only you and a reviewer can see pending or returned replies and revision requests. You can withdraw these submissions in your teacher space. Your email is excluded from the directory."}
          </p>
          <p>
            {zh
              ? "预约时，我们会保存账号编号、姓名、邮箱、课程、时间、建议课表、选定的时区、价格，以及随预约提交的学习目标。其中可能包括单项成绩、最低分要求、教学偏好、预算和小测结果。老师可以看到学习情况、建议课表、预约时区和约定价格，无法看到你的预算上限。接受预约后，双方可以查看彼此的邮箱以安排课程。"
              : "For a lesson request we store your account ID, name, email, course, time, proposed dates, selected time zone, price, and any study goals included with the request. These can include your section results, minimums, coaching preferences, budget and skill check results. The teacher sees your study details, proposed dates, lesson time zone and agreed price. Your spending limits stay private. Both people see each other’s email after acceptance to arrange the lesson."}
          </p>
          <p>
            {zh
              ? "学生可随预约附上首课留言，老师接受预约时也可补充准备建议。留言与预约一起保存，学生和老师均可查看。请勿在留言中填写个人联系方式和链接。"
              : "Students can include a first-lesson note. Teachers can add preparation instructions on acceptance. These notes are saved with the booking and visible to both participants. Leave out contact details and links."}
          </p>
          <p>
            {zh
              ? "账号记录将保存在网站数据库中，直至运营方删除。隐藏教师主页或在本地删除学习计划不会删除历史预约。如需查看、更正或删除数据，请联系网站所有者。"
              : "Account records stay in the site database until removed by its operator. Hiding a listing or removing a local plan doesn’t delete past requests. Contact the site owner for access, corrections, or deletion."}
          </p>
          <h2>{zh ? "课后反馈（选填）" : "Optional lesson feedback"}</h2>
          <p>
            {zh
              ? "反馈会关联到预约，方便你在「我的计划」中修改或删除。老师和其他访客看不到你的个人答案。对于同一老师、考试类别和单项，每位学生只统计过去一年内最近一次反馈。至少 5 位学生参与后，汇总结果才可能影响排名。对外仅展示参与人数范围和舍入后的分数调整值。"
              : "We link your response to your booking so you can change or remove it from My plan. Your individual answer is hidden from teachers and visitors. We count each student’s latest response for that teacher, test and skill over the last year. Groups of five or more can affect match rankings. Only a group size range and a rounded adjustment are published."}
          </p>
          <h2>{zh ? "付款信息" : "Payment information"}</h2>
          <p>
            {zh ? (
              `Bandwise 不收集银行卡号。${payments ? "在线付款由 Stripe 提供。Stripe 会收到订单金额和订单编号。我们会保存付款编号和支付状态。" : "本网站未启用在线付款。"}`
            ) : (
              <>
                Bandwise doesn’t collect card numbers.{" "}
                {payments
                  ? "Online checkout is provided by Stripe, which receives the order amount and reference. We store the checkout reference and payment status."
                  : "Online payment is disabled for this site."}
              </>
            )}
          </p>
        </>
      ) : (
        <>
          <h2>{zh ? "问卷用途" : "What the quiz provides"}</h2>
          <p>
            {zh ? (
              "Bandwise 是独立的备考服务。问卷只用于规划学习，无法评定正式雅思分数、认证语言水平或保证提分。有关评分规则，请查看"
            ) : (
              <>
                Bandwise is an independent preparation service. The questionnaire is a planning tool. It
                cannot determine an official IELTS score, certify ability, or promise a band improvement.
                Use the{" "}
              </>
            )}
            <a
              href="https://ielts.org/take-a-test/your-results/ielts-scoring-in-detail"
              target="_blank"
              rel="noreferrer"
            >
              {zh ? "雅思官方评分指南" : "official IELTS scoring guide"}
            </a>
            {zh ? "。" : <> for score information.</>}
          </p>
          <h2>{zh ? "示例老师" : "Sample teachers"}</h2>
          <p>
            {zh
              ? "示例资料和演示预约仅供体验，不会安排真实课程、收取费用或联系老师。"
              : "Sample profiles and guided bookings are illustrative. They do not arrange a lesson, collect payment, or contact a teacher."}
          </p>
          <h2>{zh ? "预约与价格" : "Requests and prices"}</h2>
          <p>
            {zh
              ? "每节在线课程为 50 分钟，以美元计价。课程总价为老师的单节价格乘以页面显示的节数。网站只预约首节课的时间，其余建议日期不会占用老师的时间。请与老师商定后续时间和上课链接。"
              : "Each online lesson lasts 50 minutes. Prices are in US dollars. A course is priced at the teacher’s lesson rate multiplied by the number of lessons shown. Only the first time is requested online. Later proposed dates remain open to other bookings. Agree on the remaining times and a video link directly with your teacher."}
          </p>
          <p>
            {zh
              ? "提交预约请求免费。老师接受后，首节课才会确认。请求将在提交 48 小时后或上课前 4 小时过期，以较早的时间为准。请在「我的计划」中查看进度。"
              : "Submitting a request is free. A teacher must accept before the first lesson is confirmed. Requests expire after 48 hours or four hours before the lesson, whichever is sooner. Check My plan for updates."}
          </p>
          <h2>{zh ? "变更与付款" : "Changes and payment"}</h2>
          <p>
            {zh ? (
              `可在「我的计划」中取消尚未确认的请求。对于已接受的预约，请在付款前与老师书面约定取消、改期和退款条款。${payments ? "老师接受预约后，请在「我的计划」中点击付款。如需变更已付款的预约，请联系老师和网站运营方。" : "本网站未启用在线付款。老师接受预约后，请直接与老师商定付款方式。"}`
            ) : (
              <>
                Cancel a pending request in My plan. For accepted lessons, agree on cancellation,
                rescheduling, and refund terms in writing with the teacher before paying.{" "}
                {payments
                  ? "Use the checkout button in My plan to pay after acceptance. Contact the teacher and site operator for changes to paid bookings."
                  : "Online checkout is disabled. Agree on payment arrangements directly with your teacher after acceptance."}
              </>
            )}
          </p>
          <h2>{zh ? "在 Bandwise 授课" : "Teaching on Bandwise"}</h2>
          <p>
            {zh
              ? "只提交本人真实的教学资料及有权使用的照片。网站所有者会在资料上线前进行审核。上线后可直接修改授课时间或单独设置停课日期。老师须自行撰写讲解。单独更新讲解时，审核期间原资料仍然上线。修改价格或重新提交完整资料，需再次审核通过后才会重新展示。更改时间或暂停展示不会取消已有预约。"
              : "Only submit your own accurate teaching information and a photo you have permission to use. The site owner reviews profiles before listing them. Listed teachers can update availability and days off immediately. Write your own teaching replies. You can send replies for review while your listing stays live. Resubmitting the full profile, including price changes, hides the listing until approval. Updating hours or hiding a listing keeps existing requests and lessons in place."}
          </p>
        </>
      )}
      <a className="button secondary" href="#home">
        {zh ? "返回首页" : "Back to home"}
      </a>
    </div>
  );
}
