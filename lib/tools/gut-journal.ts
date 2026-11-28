// 排便日记与布里斯托大便分类记录工具 — 记录只写入浏览器 localStorage，
// 导出《面诊沟通摘要单》在本地生成，导出前有明文导出提示。

export type BristolOption = { value: string; label: string };

export const BRISTOL_OPTIONS: BristolOption[] = [
  { value: "未记录", label: "未记录" },
  { value: "1型：颗粒硬块", label: "1型：颗粒硬块" },
  { value: "2型：块状", label: "2型：块状" },
  { value: "3型：干裂条状", label: "3型：干裂条状" },
  { value: "4型：光滑条状", label: "4型：光滑条状" },
  { value: "5型：软团块", label: "5型：软团块" },
  { value: "6型：糊状", label: "6型：糊状" },
  { value: "7型：水样", label: "7型：水样" },
];

export const JOURNAL_SOURCE = {
  name: "布里斯托大便分类法（Bristol Stool Form Scale）",
  url: "https://en.wikipedia.org/wiki/Bristol_stool_scale",
  updated: "2026-11-28",
} as const;

export type JournalEntry = { date: string; br: string; diet: string; addedAt: number };

export type JournalFailure = { ok: false; message: string };
export type JournalSuccess = { ok: true; list: JournalEntry[] };
export type JournalResult = JournalSuccess | JournalFailure;

import { parseLocalDate } from "./prep-plan";

export function shortType(br: string): string {
  return br.split("：")[0] ?? br;
}

export function typeNumber(br: string): number {
  const n = Number(shortType(br).replace(/[^0-9]/g, ""));
  return Number.isFinite(n) ? n : 99;
}

export function addEntry(
  list: JournalEntry[],
  raw: { ddate: string; dbr: string; ddiet: string },
): JournalResult {
  const date = (raw.ddate ?? "").trim();
  if (date === "") return { ok: false, message: "请先选择记录日期" };
  if (!parseLocalDate(date)) {
    return { ok: false, message: "日期格式不对：请按 2027-01-05 这样的格式填写记录日期" };
  }
  const br = (raw.dbr ?? "").trim();
  if (br === "" || br === "未记录") return { ok: false, message: "请先选择当天最接近的型别" };
  const next: JournalEntry = { date, br, diet: (raw.ddiet ?? "").trim(), addedAt: Date.now() };
  return {
    ok: true,
    list: [next, ...list].sort((a, b) =>
      a.date < b.date ? 1 : a.date > b.date ? -1 : b.addedAt - a.addedAt,
    ),
  };
}

export type Distribution = { type: string; count: number };

export type JournalSummary = {
  total: number;
  from: string;
  to: string;
  distribution: Distribution[];
};

export function summarize(list: JournalEntry[]): JournalSummary {
  const total = list.length;
  const dates = list.map((e) => e.date).sort();
  const counts = new Map<string, number>();
  for (const e of list) counts.set(e.br, (counts.get(e.br) ?? 0) + 1);
  const distribution = [...counts.entries()]
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => typeNumber(a.type) - typeNumber(b.type));
  return { total, from: dates[0] ?? "", to: dates[dates.length - 1] ?? "", distribution };
}

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function buildSummaryHtml(list: JournalEntry[], generatedOn: string): string {
  const s = summarize(list);
  const distRows = s.distribution
    .map((d) => `<tr><td>${esc(shortType(d.type))}</td><td>${d.count} 条</td></tr>`)
    .join("");
  const dayRows = list
    .map(
      (e) =>
        `<tr><td>${esc(e.date)}</td><td>${esc(e.br)}</td><td>${esc(e.diet || "—")}</td></tr>`,
    )
    .join("");
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>面诊沟通摘要单</title>
<style>
  body{font-family:"Noto Sans SC","PingFang SC","Microsoft YaHei",sans-serif;margin:0;padding:32px 20px;background:#fff;color:#223;}
  main{max-width:720px;margin:0 auto;}
  h1{font-size:22px;margin:0 0 4px;}
  h2{font-size:16px;margin:24px 0 8px;}
  p,.muted{font-size:13px;line-height:1.7;}
  .muted{color:#556;}
  table{border-collapse:collapse;width:100%;font-size:13px;}
  td,th{border:1px solid #d5dde0;padding:8px 10px;text-align:left;vertical-align:top;}
  th{background:#f2f6f7;}
  .foot{margin-top:28px;color:#556;font-size:12px;}
  @media print{ body{padding:0;} }
</style>
</head>
<body>
<main>
<h1>面诊沟通摘要单</h1>
<p class="muted">本摘要单由浏览器本地生成，只包含你记录的内容；它是明文文件，任何拿到文件的人都能读到，请自行妥善保管。</p>
<p>记录时段：${esc(s.from)} 至 ${esc(s.to)}（共 ${s.total} 条记录）</p>
<h2>型别分布</h2>
<table><tr><th>型别</th><th>条数</th></tr>${distRows}</table>
<h2>逐日记录</h2>
<table><tr><th>日期</th><th>型别</th><th>饮食 / 饮水 / 感受</th></tr>${dayRows}</table>
<p class="foot">仅供面诊沟通参考，不构成医学诊断、处方或治疗建议。生成日期：${esc(generatedOn)}。</p>
</main>
</body>
</html>`;
}
