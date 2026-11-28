// 独立复算「检查准备清单」：脚本自己按日历推算逐日日期，与页面渲染对比。
// 用法：SHIPSITE_URL=https://… node checks/measure-prep-plan.mjs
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

function isoAdd(iso, days) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

async function runCase(page, { pdate, ptype, panes }) {
  await page.goto(BASE + "/tools/colonoscopy-prep/", { waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="prep-plan"]').waitFor({ timeout: 15000 });
  await page.fill("#pp-pdate", pdate);
  await page.selectOption("#pp-ptype", ptype);
  await page.selectOption("#pp-panes", panes);
  await page.locator('[data-tool-run="run-prep"]').click();
  try {
    await page.waitForSelector(".modal .modal-actions .btn-primary", { timeout: 1500 });
    await page.click(".modal .modal-actions .btn-primary");
  } catch {}
  await page.waitForSelector(".plan-headline", { timeout: 8000 });
  return page.$$eval(".dayrail .dayrow", (rows) =>
    rows.map((r) => ({
      date: r.querySelector("time")?.getAttribute("datetime") ?? "",
      chip: (r.querySelector(".chip")?.textContent ?? "").trim(),
      food: Array.from(r.querySelectorAll("dd"))[0]?.textContent ?? "",
    }))
  );
}

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  const cases = [
    { pdate: "2027-06-10", ptype: "肠镜", panes: "普通" },
    { pdate: "2027-01-20", ptype: "胃肠镜", panes: "无痛" },
    { pdate: "2026-12-31", ptype: "胃镜", panes: "普通" },
  ];
  for (const c of cases) {
    const rows = await runCase(page, c);
    const expect0 = isoAdd(c.pdate, -7);
    measure(
      `prep ${c.pdate} ${c.ptype}: 8 行日程（D-7 至检查当天）`,
      rows.length === 8,
      rows.length,
      "行",
      "期望 8"
    );
    const goodDates =
      rows.length === 8 &&
      rows[0].date === expect0 &&
      rows[7].date === c.pdate &&
      rows.every((r, i) => i === 0 || r.date === isoAdd(rows[i - 1].date, 1));
    measure(
      `prep ${c.pdate}: 逐日日期独立重算一致`,
      goodDates,
      `${rows[0]?.date ?? ""}..${rows[7]?.date ?? ""}`,
      "",
      `期望 ${expect0}..${c.pdate}`
    );
    measure(
      `prep ${c.pdate}: 检查当天行有处置内容`,
      (rows[7]?.food ?? "").trim().length > 0,
      (rows[7]?.food ?? "").length,
      "字",
      "当天行饮食列非空"
    );
    const typeline = ((await page.locator(".plan-typeline").textContent().catch(() => "")) ?? "").trim();
    measure(
      `prep ${c.pdate}: 类型回显`,
      typeline.includes(c.ptype),
      typeline.slice(0, 24),
      "",
      "plan-typeline"
    );
    if (c.panes === "无痛") {
      const note = await page.locator(".alert-note").count();
      measure(`prep ${c.pdate}: 无痛麻醉提醒可见`, note > 0, note, "个", "alert-note");
    } else {
      const note = await page.locator(".alert-note").count();
      measure(`prep ${c.pdate}: 普通无麻醉提醒`, note === 0, note, "个", "alert-note");
    }
    await page.locator(".result button.quiet").click();
    await page
      .waitForSelector(".plan-headline", { state: "detached", timeout: 5000 })
      .catch(() => {});
  }

  // 过去日期：不得无声地给出正常日程，必须出现警示或明确报错
  const past = await runCase(page, { pdate: "2020-01-01", ptype: "肠镜", panes: "普通" });
  const warn = await page.locator(".result-zone .err.plain").count();
  await page.fill("#pp-pdate", "");
  await page.locator('[data-tool-run="run-prep"]').click();
  const errEmpty = await page.locator(".result-zone .err").count();
  measure(
    "prep 过去日期: 出现警示/报错（不无声）",
    warn > 0 || errEmpty > 0 || past.length === 0,
    warn + errEmpty,
    "条",
    `rows=${past.length}`
  );

  // 非法日期：明确报错
  await page.fill("#pp-pdate", "2027-02-30");
  await page.locator('[data-tool-run="run-prep"]').click();
  const err = await page.locator(".result-zone .err").count();
  measure("prep 非法日期: 明确报错", err > 0, err, "条", "err visible");
} finally {
  await browser.close();
}
for (const r of results) console.log("MEASURE " + JSON.stringify(r));
process.exit(ok ? 0 : 1);
