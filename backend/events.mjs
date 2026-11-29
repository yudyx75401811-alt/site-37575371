// 全站事件（/api/_site/events，owner-accounts.md 的固定表形状）：
// shipsite_events(id, name, path, props, occurred_at)，id 形如 evt_<16位小写hex>。
// 每访客每分钟至多 120 条；90 天前的旧行低频清理。
import { json, visitorKey, rateLimit, shortId } from "./util.mjs";

const NAME_RE = /^[a-z][a-z0-9_]{1,39}$/;

// 表结构兜底：远程库由 migrations/0001 建表；本地或新环境（还没跑迁移的 D1）
// 首次写入时自动建同一张表，保证埋点这条真实路径在任何环境都能落库。
let evtSchemaReady = false;
async function ensureEvtSchema(db) {
  if (evtSchemaReady) return;
  await db.prepare(`CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT, path TEXT, props TEXT, occurred_at TEXT)`).run();
  evtSchemaReady = true;
}

export async function handleEvents(request, env, ctx) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "db_unavailable" }, 503);
  if (!rateLimit("evt:" + visitorKey(request), 120, 60 * 1000)) {
    return json({ error: "rate_limited" }, 429);
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_input" }, 400);
  }
  const name = typeof body?.name === "string" ? body.name : "";
  const path = typeof body?.path === "string" ? body.path.slice(0, 256) : "/";
  const props = body?.props ?? {};
  if (typeof props !== "object" || Array.isArray(props)) {
    return json({ error: "invalid_input" }, 400);
  }
  let propsJson;
  try {
    propsJson = JSON.stringify(props);
  } catch {
    return json({ error: "invalid_input" }, 400);
  }
  if (propsJson.length > 2048) return json({ error: "invalid_input" }, 400);
  if (!NAME_RE.test(name)) return json({ error: "invalid_input" }, 400);

  await ensureEvtSchema(env.DB);
  const id = shortId("evt");
  const occurredAt = new Date().toISOString();
  await env.DB
    .prepare("INSERT INTO shipsite_events (id, name, path, props, occurred_at) VALUES (?1, ?2, ?3, ?4, ?5)")
    .bind(id, name, path, propsJson, occurredAt)
    .run();
  if (Math.random() < 0.02) {
    const cutoff = new Date(Date.now() - 90 * 86400 * 1000).toISOString();
    ctx.waitUntil(env.DB.prepare("DELETE FROM shipsite_events WHERE occurred_at < ?1").bind(cutoff).run());
  }
  return json({ ok: true, id });
}
