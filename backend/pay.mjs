// 支付路由（后端合同 pay-*）：本站上线时免费优先（publicSalesAllowed=false，页面无购买按钮）。
// 随访版（$3.5/月、$35/年，权益见 FREE/SUIFANG_ENTITLEMENTS）在业主通过 Connections 接入
// 支付平台后经这里结账；平台未接入时按合同返回 503 payments_not_set_up。
// 收银台地址由 Connections 交付、不在此固定命名，所以接入前的分支只如实回答「未接入」。
import { json, getCookie } from "./util.mjs";
import { credsReady, sessionFor, subscriptionFor } from "./auth.mjs";

export const FREE_ENTITLEMENTS = {
  max_family_profiles: 1,
  print_batch_export: false,
  long_term_trends: false,
};

export const SUIFANG_ENTITLEMENTS = {
  max_family_profiles: 8,
  print_batch_export: true,
  long_term_trends: true,
};

function notConnected() {
  return json({ error: "google_not_connected" }, 503);
}

function notSetUp() {
  return json({ error: "payments_not_set_up" }, 503);
}

function paymentsReady(env) {
  return Boolean(env.WAFFO_MERCHANT_ID && env.WAFFO_PRIVATE_KEY);
}

// 浏览器打开（地址栏 / 点击链接）与脚本调用（Accept: application/json）分开对待：
// 浏览器给页面或跳转，脚本才给 JSON 错误。
function isBrowser(request) {
  const accept = request.headers.get("accept") ?? "";
  const mode = request.headers.get("sec-fetch-mode") ?? "";
  return accept.includes("text/html") || mode === "navigate";
}

function redirect(location) {
  return new Response(null, { status: 302, headers: { location } });
}

async function handleCheckoutPost(request, env) {
  const session = await sessionFor(request, env);
  if (!session) return json({ error: "sign_in_required" }, 401);
  if (!paymentsReady(env)) return notSetUp();
  // 业主接入支付平台后：按 billing_period（monthly/annual）在平台建单并回收银台地址。
  return notSetUp();
}

async function handleLicense(request, env) {
  if (!credsReady(env)) return notConnected();
  const session = await sessionFor(request, env);
  if (!session) return json({ error: "sign_in_required" }, 401);
  const sub = await subscriptionFor(env, session.account_id);
  return json({
    active: sub.active,
    plan: sub.plan,
    billing_period: sub.billing_period,
    entitlements: sub.active ? SUIFANG_ENTITLEMENTS : FREE_ENTITLEMENTS,
  });
}

function planDocument(sub, signedIn) {
  const active = Boolean(sub && sub.active);
  return {
    model: "paid_product",
    currency: "USD",
    visitor: {
      signed_in: Boolean(signedIn),
      plan: active ? sub.plan : "free",
      entitlements: active ? SUIFANG_ENTITLEMENTS : FREE_ENTITLEMENTS,
    },
    plans: [
      {
        id: "free",
        name: "免费版",
        price_usd: 0,
        billing_period: "none",
        entitlements: FREE_ENTITLEMENTS,
      },
      {
        id: "suifang",
        name: "随访版",
        monthly: { price_usd: 3.5 },
        annual: { price_usd: 35, monthly_equivalent_usd: 2.92, save_percent: 17 },
        entitlements: SUIFANG_ENTITLEMENTS,
      },
    ],
  };
}

async function handlePlan(request, env) {
  const session = credsReady(env) ? await sessionFor(request, env) : null;
  const sub = session ? await subscriptionFor(env, session.account_id) : null;
  return json(planDocument(sub, session));
}

async function handlePortal(request, env) {
  const browser = isBrowser(request);
  if (!credsReady(env)) return browser ? redirect("/pricing/") : notConnected();
  const session = await sessionFor(request, env);
  if (!session) {
    return browser ? redirect("/api/auth/google/start") : json({ error: "sign_in_required" }, 401);
  }
  if (!paymentsReady(env)) return browser ? redirect("/pricing/") : notSetUp();
  return browser ? redirect("/pricing/") : notSetUp();
}

function handleReturn(request) {
  return redirect(`${new URL(request.url).origin}/pricing/?return=1`);
}

async function handleWebhook(request, env) {
  if (!paymentsReady(env)) return json({ error: "payments_not_set_up" }, 400);
  // 业主接入支付平台后：校验平台签名，处理 purchase/refund（写 licenses / pay_orders，
  // 并按 owner-accounts.md 的 revenue 约定记 purchase / refund 事件）。
  // 密钥未配置时一律拒绝，不发放任何权益。
  return json({ error: "payments_not_set_up" }, 400);
}

export async function handlePay(request, env) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  if (path === "/api/pay/checkout") {
    return method === "POST" ? handleCheckoutPost(request, env) : redirect(`${new URL(request.url).origin}/pricing/`);
  }
  if (path === "/api/pay/license" && method === "GET") return handleLicense(request, env);
  if (path === "/api/pay/plan" && method === "GET") return handlePlan(request, env);
  if (path === "/api/pay/portal") return handlePortal(request, env);
  if (path === "/api/pay/return" && method === "GET") return handleReturn(request);
  if (path === "/api/pay/webhook" && method === "POST") return handleWebhook(request, env);
  return json({ error: "not_found" }, 404);
}

// sessionFor / getCookie 复用（保持 import 被打包器接受）。
void getCookie;
