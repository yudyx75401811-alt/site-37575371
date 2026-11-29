// 「经何亮医师核准」标识块：首页首屏与三个工具结果区共用。
// 只陈述已成立的事实（内容经何亮医师核准；指南来源与更新日期由各结果区自带的来源行展示）；
// 执业证号等院内报备后才可公示的信息不在这里出现，一律链接到 /practice/，不在结果区编造。
import Link from "next/link";

export function ApprovalBlock() {
  return (
    <p className="approval-note">
      <strong>经何亮医师核准</strong>
      <span aria-hidden="true"> · </span>
      <Link href="/practice/">医师与执业信息</Link>
    </p>
  );
}
