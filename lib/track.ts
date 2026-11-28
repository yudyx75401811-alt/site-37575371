// 全站事件埋点：事件先入 window.__shipsiteEvents 队列（QA 与脚本可读），
// 推给已加载的分析平台（Plausible），并 POST 到站点自己的 /api/_site/events。
// 事件只带页面路径与计数类 props，绝不带用户的输入内容（本站原则 P26）。

type ShipEvent = { name: string; path: string; props?: Record<string, unknown> };

declare global {
  interface Window {
    __shipsiteEvents?: ShipEvent[];
    plausible?: (name: string, options?: { props?: Record<string, unknown> }) => void;
  }
}

export function track(name: string, props?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  const path = window.location.pathname;
  const event: ShipEvent = { name, path, ...(props ? { props } : {}) };
  window.__shipsiteEvents = window.__shipsiteEvents ?? [];
  window.__shipsiteEvents.push(event);
  try {
    window.plausible?.(name, props ? { props } : undefined);
  } catch {
    /* 分析脚本缺席时不影响页面 */
  }
  const body = JSON.stringify({ name, path, props: props ?? {} });
  try {
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
      return;
    }
  } catch {
    /* 落到 keepalive fetch */
  }
  void fetch("/api/_site/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function pageView(): void {
  if (typeof window === "undefined") return;
  let entrance = false;
  try {
    if (!sessionStorage.getItem("wc_seen")) {
      sessionStorage.setItem("wc_seen", "1");
      entrance = true;
    }
    if (document.referrer) {
      const from = new URL(document.referrer);
      if (from.host !== window.location.host) entrance = true;
    }
  } catch {
    /* 存储被拒用时按新会话处理 */
  }
  const props: Record<string, unknown> = { entrance };
  // returning 只在生产构建上记录（与分析一起运行）；预览不带该标记。
  if (process.env.NEXT_PUBLIC_BUILD_ENV === "production") {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const first = localStorage.getItem("wc_first_day");
      if (!first) {
        localStorage.setItem("wc_first_day", today);
        props.returning = false;
      } else {
        props.returning = first < today;
      }
    } catch {
      /* localStorage 拒用时省略 returning */
    }
  }
  track("page_view", props);
}
