// 独立核对「停药间隔」：脚本内置与公开患者指南一致的期望值
// （抗生素/铋剂约 4 周，质子泵抑制剂/H2 受体拮抗剂约 2 周），与页面渲染对比。
// 用法：SHIPSITE_URL=https://… node checks/measure-hp-timing.mjs
import { chromium } from "playwright";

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

const RULES = [
  ["尿素呼气试验", "抗生素", "4"],
  ["尿素呼气试验", "铋剂", "4"],
  ["尿素呼气试验", "质子泵抑制剂", "2"],
  ["尿素呼气试验", "H2受体拮抗剂", "2"],
  ["粪便抗原检测", "抗生素", "4"],
  ["胃镜活检", "质子泵抑制剂", "2"],
  ["尿素呼气试验", "都没有", ""],
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  let acked = false;
  for (const [plan, drug, weeks] of RULES) {
    await page.goto(BASE + "/tools/hp-med-timing/", { waitUntil: "domcontentloaded" });
    await page.locator('form[data-tool="hp-timing"]').waitFor({ timeout: 15000 });
    await page.selectOption("#hp-hplan", plan);
    await page.selectOption("#hp-hdrug", drug);
    await page.locator('[data-tool-run="run-med"]').click();
    if (!acked) {
      try {
        await page.waitForSelector(".modal .modal-actions .btn-primary", { timeout: 1500 });
        await page.click(".modal .modal-actions .btn-primary");
        acked = true;
      } catch {}
    }
    await page.waitForSelector(".hp-interval", { timeout: 8000 });
    const txt = ((await page.locator(".hp-interval").textContent()) ?? "").trim();
    measure(
      `hp ${plan}×${drug}: 停药间隔${weeks ? `含「${weeks}」周` : "有说明"}`,
      weeks ? txt.includes(weeks) : txt.length > 0,
      txt.slice(0, 24),
      "",
      weeks ? `期望含 ${weeks}` : "无药也应有说明"
    );
    const note = ((await page.locator(".plan-note").textContent().catch(() => "")) ?? "").trim();
    measure(`hp ${plan}×${drug}: 检测计划说明可见`, note.length > 0, note.slice(0, 24), "", "plan-note");
    const reasons = await page.locator(".hp-note").count();
    measure(`hp ${plan}×${drug}: 原因说明可见`, reasons > 0, reasons, "条", "hp-note");
  }
  const src = await page.locator('a[href*="medlineplus.gov"]').count();
  measure("hp: 参考来源链接（MedlinePlus）", src > 0, src, "个", "页面结果区来源链接");
  // 未选计划 → 明确报错
  await page.selectOption("#hp-hplan", "");
  await page.locator('[data-tool-run="run-med"]').click();
  const err = await page.locator(".result-zone .err").count();
  measure("hp 未选计划: 明确报错", err > 0, err, "条", "err visible");
} finally {
  await browser.close();
}
for (const r of results) console.log("MEASURE " + JSON.stringify(r));
process.exit(ok ? 0 : 1);
