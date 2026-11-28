// Google 登录（后端合同 auth-*）：业主在 Connections 里存好 GOOGLE_CLIENT_ID /
// GOOGLE_CLIENT_SECRET 后，start → Google 授权 → callback 建会话 → me 读会话。
// 未配置时按合同返回 503 {"error":"google_not_connected"}，页面显示「登录尚未接入」。
import { json, getCookie } from "./util.mjs";

const SESSION_COOKIE = "gid";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 天
const SCOPE = "openid email profile";

export function credsReady(env) {
  return Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
}

function notConnected() {
  return json({ error: "google_not_connected" }, 503);
}

export async function sessionFor(request, env) {
  if (!env.DB) return null;
  const sid = getCookie(request, SESSION_COOKIE);
  if (!sid) return null;
  const row = await env.DB
    .prepare("SELECT session_id, account_id, expires_at FROM google_sessions WHERE session_id = ?1")
    .bind(sid)
    .first();
  if (!row) return null;
  if (row.expires_at <= Math.floor(Date.now() / 1000)) {
    await env.DB.prepare("DELETE FROM google_sessions WHERE session_id = ?1").bind(sid).run();
    return null;
  }
  return row;
}

export async function subscriptionFor(env, accountId) {
  if (!env.DB) return { active: false, plan: "free", billing_period: "none", active_until: 0 };
  const row = await env.DB
    .prepare("SELECT plan, billing_period, active_until FROM licenses WHERE account_id = ?1")
    .bind(accountId)
    .first();
  const now = Math.floor(Date.now() / 1000);
  if (!row || !row.active_until || row.active_until <= now) {
    return { active: false, plan: "free", billing_period: "none", active_until: 0 };
  }
  return {
    active: true,
    plan: row.plan ?? "suifang",
    billing_period: row.billing_period ?? "monthly",
    active_until: row.active_until,
  };
}

function origin(request) {
  return new URL(request.url).origin;
}

async function handleStart(request, env) {
  if (!credsReady(env)) return notConnected();
  const state = crypto.randomUUID();
  const auth = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  auth.searchParams.set("client_id", env.GOOGLE_CLIENT_ID);
  auth.searchParams.set("redirect_uri", `${origin(request)}/api/auth/google/callback`);
  auth.searchParams.set("response_type", "code");
  auth.searchParams.set("scope", SCOPE);
  auth.searchParams.set("state", state);
  auth.searchParams.set("prompt", "select_account");
  return new Response(null, {
    status: 302,
    headers: {
      location: auth.toString(),
      "set-cookie": `${SESSION_COOKIE}_state=${state}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=600`,
    },
  });
}

async function handleCallback(request, env) {
  if (!credsReady(env)) return notConnected();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookieState = getCookie(request, `${SESSION_COOKIE}_state`);
  const backToHome = () =>
    new Response(null, {
      status: 302,
      headers: { location: `${origin(request)}/?auth=failed` },
    });
  if (!code || !state || !cookieState || state !== cookieState) return backToHome();

  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      code,
      grant_type: "authorization_code",
      redirect_uri: `${origin(request)}/api/auth/google/callback`,
    }),
  });
  if (!tokenRes.ok) return backToHome();
  const token = await tokenRes.json();
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { authorization: `Bearer ${token.access_token}` },
  });
  if (!infoRes.ok) return backToHome();
  const info = await infoRes.json();
  if (!info?.sub) return backToHome();

  const sessionId = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_TTL_SECONDS;
  await env.DB
    .prepare("INSERT INTO google_sessions (session_id, account_id, created_at, expires_at) VALUES (?1, ?2, ?3, ?4)")
    .bind(sessionId, info.sub, now, expiresAt)
    .run();
  return new Response(null, {
    status: 302,
    headers: {
      location: `${origin(request)}/`,
      "set-cookie": `${SESSION_COOKIE}=${sessionId}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${SESSION_TTL_SECONDS}`,
    },
  });
}

async function handleMe(request, env) {
  if (!credsReady(env)) return notConnected();
  const session = await sessionFor(request, env);
  if (!session) return json({ signed_in: false, plan: "free" });
  const sub = await subscriptionFor(env, session.account_id);
  return json({
    signed_in: true,
    account_id: session.account_id,
    subscription: {
      plan: sub.plan,
      billing_period: sub.billing_period,
      active: sub.active,
      active_until: sub.active_until,
    },
  });
}

async function handleLogout(request, env) {
  const sid = getCookie(request, SESSION_COOKIE);
  if (sid && env.DB) {
    await env.DB.prepare("DELETE FROM google_sessions WHERE session_id = ?1").bind(sid).run();
  }
  return json(
    { ok: true },
    200,
    { "set-cookie": `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0` },
  );
}

export async function handleAuth(request, env) {
  const path = new URL(request.url).pathname;
  const method = request.method;
  if (path === "/api/auth/google/start" && method === "GET") return handleStart(request, env);
  if (path === "/api/auth/google/callback" && method === "GET") return handleCallback(request, env);
  if (path === "/api/auth/me" && method === "GET") return handleMe(request, env);
  if (path === "/api/auth/logout" && method === "POST") return handleLogout(request, env);
  return json({ error: "not_found" }, 404);
}
