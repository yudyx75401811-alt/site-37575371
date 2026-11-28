"use client";

// 站点分析：id 只来自 lib/site-config.json 的 analyticsTags（平台随版本维护的公开标识，
// 这里不写死任何第三方域名或脚本）。仅生产构建加载第三方脚本；预览一律不加载。
import { useEffect } from "react";

type Tags = Record<string, Record<string, string>> | null | undefined;

export function Analytics({ tags, buildEnv }: { tags: Tags; buildEnv?: string }) {
  useEffect(() => {
    const production = (buildEnv ?? process.env.NEXT_PUBLIC_BUILD_ENV) === "production";
    if (!production || !tags) return;
    const plausible = tags.plausible;
    if (
      plausible?.script &&
      plausible?.domain &&
      !document.querySelector('script[data-shipsite-analytics="plausible"]')
    ) {
      const el = document.createElement("script");
      el.defer = true;
      el.dataset.domain = plausible.domain;
      el.dataset.shipsiteAnalytics = "plausible";
      el.src = plausible.script;
      document.head.appendChild(el);
    }
    const clarity = tags.clarity;
    if (clarity?.id && !document.querySelector('script[data-shipsite-analytics="clarity"]')) {
      const el = document.createElement("script");
      el.async = true;
      el.dataset.shipsiteAnalytics = "clarity";
      el.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarity.id)}`;
      document.head.appendChild(el);
    }
  }, [tags, buildEnv]);
  return null;
}
