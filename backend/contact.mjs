// 联系留言（/api/_site/contact，后端合同 contact-create）：
// 写进 owner-accounts.md 固定的收件箱表 shipsite_contact_messages（id/path/payload/created_at），
// 每个访客每小时最多 5 条（QA 的 x-shipsite-qa-visit 头在场时按它限流）。
import { json, visitorKey, rateLimit, shortId } from "./util.mjs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RETENTION_DAYS = 365;

// 表结构兜底：远程库由 migrations/0002 建表；本地或新环境首次写入时自动建同一张表。
let contactSchemaReady = false;
async function ensureContactSchema(db) {
  if (contactSchemaReady) return;
  await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT, created_at TEXT)`).run();
  contactSchemaReady = true;
}

export async function handleContact(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "db_unavailable" }, 503);
  if (!rateLimit(visitorKey(request), 5, 60 * 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_input" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name.trim().slice(0, 120) : "";
  const email = typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "";
  const message = typeof body?.message === "string" ? body.message.trim().slice(0, 4000) : "";
  const path = typeof body?.path === "string" ? body.path.slice(0, 256) : "/contact/";
  if (!EMAIL_RE.test(email) || !message) {
    return json({ error: "invalid_input" }, 400);
  }
  await ensureContactSchema(env.DB);
  const id = shortId("msg");
  const createdAt = new Date().toISOString();
  await env.DB
    .prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?1, ?2, ?3, ?4)")
    .bind(id, path, JSON.stringify({ name, email, message }), createdAt)
    .run();
  // 顺手清掉一年前的旧留言（合同：保留 12 个月）。
  if (Math.random() < 0.05) {
    await env.DB
      .prepare("DELETE FROM shipsite_contact_messages WHERE created_at < ?1")
      .bind(new Date(Date.now() - RETENTION_DAYS * 86400000).toISOString())
      .run();
  }
  return json({ ok: true, id });
}
