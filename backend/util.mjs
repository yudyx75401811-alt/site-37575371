// 后端公共件：JSON 响应、Cookie 读取、内存限流、短 id。
// 全部无状态（除限流窗口表），便于每个 /api 路由复用。
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...headers,
    },
  });
}

export function getCookie(request, name) {
  const header = request.headers.get("cookie") ?? "";
  for (const part of header.split(/;\s*/)) {
    const eq = part.indexOf("=");
    if (eq > -1 && part.slice(0, eq) === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1));
      } catch {
        return part.slice(eq + 1);
      }
    }
  }
  return null;
}

// 内存限流：按访客键滑窗计数。QA 的 x-shipsite-qa-visit 请求头在场时用它当键（每访客独立）。
const buckets = new Map();

export function rateLimit(key, limit, windowMs) {
  const now = Date.now();
  const list = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    buckets.set(key, list);
    return false;
  }
  list.push(now);
  buckets.set(key, list);
  if (buckets.size > 5000) {
    const oldest = buckets.keys().next().value;
    buckets.delete(oldest);
  }
  return true;
}

export function visitorKey(request) {
  const qaVisit = request.headers.get("x-shipsite-qa-visit");
  if (qaVisit) return "qa:" + qaVisit.slice(0, 80);
  const ip = request.headers.get("cf-connecting-ip") ?? "local";
  return "ip:" + ip;
}

const HEX = "0123456789abcdef";

// 形如 msg_1a2b3c4d5e6f7788 的短 id（owner-accounts.md 的收件箱/事件表都按这个形状）。
export function shortId(prefix) {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const b of bytes) hex += HEX[b >> 4] + HEX[b & 15];
  return `${prefix}_${hex}`;
}
