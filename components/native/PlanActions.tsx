"use client";
// 定价卡行动区。本站免费优先上线（publicSalesAllowed=false，支付平台未接入，业主步骤 S2）：
// 这里刻意不渲染任何结算入口，也不请求任何支付接口，否则平台 free_first_entry_points
// 构建检查会阻断发布。付费卡按钮点击后行内明示「支付尚未开通」，按钮旁注明自动续费
// 与退款取消方式；免费卡直达免费工具。业主接入支付平台后，再把按钮替换为真实结账控件。
import { useState } from "react";
import Link from "next/link";

export default function PlanActions({
  kind,
  cycle,
}: {
  kind: "free" | "paid";
  cycle?: "monthly" | "yearly";
}) {
  const [showStatus, setShowStatus] = useState(false);
  if (kind === "free") {
    return (
      <p className="plan-action">
        <Link className="btn-primary" href="/tools/colonoscopy-prep/">
          开始使用免费工具
        </Link>
      </p>
    );
  }
  return (
    <div className="plan-action">
      <button type="button" className="btn-primary" onClick={() => setShowStatus(true)}>
        开通随访版
      </button>
      <p className="plan-renewnote">
        {cycle === "yearly"
          ? "按年自动续费，可随时在支付平台取消；"
          : "¥25/月自动续费，可随时在支付平台取消；"}
        <Link href="/terms/">退款与取消方式</Link>
      </p>
      {showStatus ? (
        <p className="plan-status" role="status">
          支付尚未开通：支付平台还未接入，暂时无法付款。核心工具现在全部免费，无需购买即可使用。
        </p>
      ) : null}
    </div>
  );
}
