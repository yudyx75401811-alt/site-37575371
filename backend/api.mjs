// /api 路由总入口：auth（Google 登录）、pay（免费优先，平台未接入时如实回答）、
// 站点自己的 contact 与 events。worker.mjs 把 /api/* 交给这里。
import { json } from "./util.mjs";
import { handleAuth } from "./auth.mjs";
import { handlePay } from "./pay.mjs";
import { handleContact } from "./contact.mjs";
import { handleEvents } from "./events.mjs";

export async function handleApi(request, env, ctx) {
  const path = new URL(request.url).pathname;
  try {
    if (path.startsWith("/api/auth/")) return await handleAuth(request, env);
    if (path.startsWith("/api/pay/")) return await handlePay(request, env);
    if (path === "/api/_site/contact") return await handleContact(request, env);
    if (path === "/api/_site/events") return await handleEvents(request, env, ctx);
    return json({ error: "not_found" }, 404);
  } catch (err) {
    return json({ error: "internal_error", detail: String(err?.message ?? err) }, 500);
  }
}
