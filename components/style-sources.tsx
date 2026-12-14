"use client";

import { styleBonus } from "@/lib/match";
import { useLanguage } from "./language";

export function StyleSources() {
  const { zh } = useLanguage();
  return (
    <details className="style-sources">
      <summary>{zh ? "教法标签从哪里来？" : "Where do the styles come from?"}</summary>
      <dl>
        <div>
          <dt>{zh ? "学生的选择" : "Student preference"}</dt>
          <dd>
            {zh
              ? "小测里有三种由 Bandwise 编写的讲解。盲选则让你对比老师的回复。选中的教法与练习偏好共同形成学习画像，画像名称不参与评分。"
              : "The quick check offers three examples written by Bandwise. A blind comparison uses teacher replies. Your choice and practice preferences shape your coaching profile. Its name adds no points."}
          </dd>
        </div>
        <div>
          <dt>{zh ? "老师填写的资料" : "Teacher’s description"}</dt>
          <dd>
            {zh
              ? "老师自行选择专长、常用反馈方式和学生起点分数，用于对应条件的匹配。仅勾选“书面批改”无法证明老师擅长“提问引导”。"
              : "Teachers list specialties, feedback methods and starting bands. These count separately. Offering written corrections, for example, tells us little about how a teacher explains a mistake."}
          </dd>
        </div>
        <div>
          <dt>{zh ? "老师的实际讲解" : "Teacher’s own reply"}</dt>
          <dd>
            {zh
              ? `老师针对一道题撰写回复，并标注采用的教法，审核员核对后才上线。只有计划内单项的讲解符合偏好，才会增加教法匹配分，最多 ${styleBonus} 分。没提供讲解不扣分。演示使用模拟资料。`
              : `Teachers answer a sample question and label their approach. A reviewer checks the reply before publication. A matching example for a planned skill adds up to ${styleBonus} fit points. Missing examples carry no penalty. The demo uses simulated profiles.`}
          </dd>
        </div>
      </dl>
    </details>
  );
}
