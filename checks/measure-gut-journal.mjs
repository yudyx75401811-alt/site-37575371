// 独立复算「排便日记」统计：脚本自己算记录数、日期范围、型别分布，
// 与页面渲染对比；导出的《面诊沟通摘要单》按内容核对。
// 用法：SHIPSITE_URL=https://… node checks/measure-gut-journal.mjs
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
if (!BASE) {
  console.error("SHIPSITE_URL not set");
  process.exit(1);
}

const results = [];
let ok = true;
function measure(name, good, value, unit, detail) {
  results.push({ name, ok: Boolean(good), value, unit, detail: String(detail ?? "").slice(0, 100) });
  if (!good) ok = false;
}

// 输入：4 条记录（日期、型别、饮食）。脚本独立算期望值。
const ENTRIES = [
  ["2026-11-10", "4型：光滑条状", "低纤维饮食"],
  ["2026-11-12", "2型：块状", "辛辣外卖"],
  ["2026-11-13", "7型：水样", "出差旅行"],
  ["2026-11-08", "1型：颗粒硬块", "坚果偏多"],
];
const MIN_D = ENTRIES.map((e) => e[0]).reduce((a, b) => (a < b ? a : b));
const MAX_D = ENTRIES.map((e) => e[0]).reduce((a, b) => (a > b ? a : b));
const TYPES = new Set(ENTRIES.map((e) => e[1])).size;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.goto(BASE + "/tools/gut-journal/", { waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="gut-journal"]').waitFor({ timeout: 15000 });
  let acked = false;
  for (const [d, br, diet] of ENTRIES) {
    await page.fill("#gj-ddate", d);
    await page.selectOption("#gj-dbr", br);
    await page.fill("#gj-ddiet", diet);
    await page.locator('[data-tool-run="run-diary"]').click();
    if (!acked) {
      try {
        await page.waitForSelector(".modal .modal-actions .btn-primary", { timeout: 1500 });
        await page.click(".modal .modal-actions .btn-primary");
        acked = true;
      } catch {}
    }
    await page.waitForSelector(".journal-row", { timeout: 8000 });
  }
  await page.waitForFunction(
    (n) => document.querySelectorAll(".journal-row").length === n,
    ENTRIES.length,
    { timeout: 5000 }
  );

  const stat = ((await page.locator(".stat-line").textContent()) ?? "").trim();
  measure("journal: 记录数=4", stat.includes("4"), stat.slice(0, 30), "", "stat-line");
  const chips = await page.$$eval(".dist .chip", (els) => els.map((e) => (e.textContent ?? "").trim()));
  const range = chips[0] ?? "";
  measure(
    "journal: 日期范围独立重算一致",
    range.includes(MIN_D) && range.includes(MAX_D),
    range.slice(0, 30),
    "",
    `期望 ${MIN_D} 至 ${MAX_D}`
  );
  measure(
    "journal: 型别分布类数=4",
    chips.length - 1 === TYPES,
    chips.length - 1,
    "类",
    `期望 ${TYPES}`
  );
  // 分布计数合计 = 记录数
  const distSum = chips
    .slice(1)
    .map((c) => Number((c.match(/(\d+)\s*$/) || [])[1] ?? 0))
    .reduce((a, b) => a + b, 0);
  measure("journal: 分布计数合计=4", distSum === ENTRIES.length, distSum, "条", "chips 计数");

  // 删除一条 → 3，统计跟随
  await page.locator(".journal-row button.quiet").first().click();
  await page.waitForFunction((n) => document.querySelectorAll(".journal-row").length === n, 3, {
    timeout: 5000,
  });
  const stat3 = ((await page.locator(".stat-line").textContent()) ?? "").trim();
  measure("journal: 删除后统计=3", stat3.includes("3"), stat3.slice(0, 30), "", "stat-line");

  // 导出《面诊沟通摘要单》→ HTML 文件，内容含剩余记录、不含已删记录
  mkdirSync(".cache/measure", { recursive: true });
  const dlPromise = page.waitForEvent("download", { timeout: 20000 });
  await page.locator(".journal-actions .btn-secondary").click();
  await page.locator(".modal .modal-actions .btn-primary").click();
  const dl = await dlPromise;
  const path = ".cache/measure/journal-export.html";
  await dl.saveAs(path);
  const html = readFileSync(path, "utf8");
  const goodHtml =
    html.length > 300 &&
    html.includes("2026-11-12") &&
    html.includes("2026-11-13") &&
    html.includes("2026-11-08") &&
    !html.includes("2026-11-10");
  measure(
    "journal: 导出 HTML 内容正确",
    goodHtml,
    html.length,
    "字节",
    "含剩余 3 条、不含已删 1 条"
  );

  // 一键清空 → 空态
  await page.locator(".journal-actions button.quiet").click();
  await page.locator(".modal .modal-actions .btn-primary").click();
  await page.waitForSelector(".journal-row", { state: "detached", timeout: 5000 });
  const rows = await page.locator(".journal-row").count();
  measure("journal: 一键清空后=0", rows === 0, rows, "条", "清空本机记录");
} finally {
  await browser.close();
}
for (const r of results) console.log("MEASURE " + JSON.stringify(r));
process.exit(ok ? 0 : 1);
