// 端到端可用性验证（本站自己的真实路径脚本）。
// 用法：SHIPSITE_URL=https://… SHIPSITE_BROWSER=chromium|webkit node checks/verify-live.mjs
// 覆盖：9 个页面每个控件的真实驱动、可见结果核对、下载文件核对、手机 390 核心流程、
// 溢出测量、控制台错误与同源失败请求。只报告真实所见，不打折。
import { chromium, webkit } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";

const BASE = (process.env.SHIPSITE_URL || "").replace(/\/$/, "");
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";
if (!BASE) {
  console.error("SHIPSITE_URL not set");
  process.exit(1);
}

const PAGES = [
  "/",
  "/tools/colonoscopy-prep/",
  "/tools/hp-med-timing/",
  "/tools/gut-journal/",
  "/pricing/",
  "/disclaimer/",
  "/contact/",
  "/privacy/",
  "/terms/",
];

const controls = [];
const downloads = [];
const overflow = [];
const consoleErrors = [];
const failedRequests = [];

let ok = true;
function check(name, good, detail) {
  controls.push({ name, ok: Boolean(good), detail: String(detail ?? "").slice(0, 120) });
  if (!good) ok = false;
}

function wire(page) {
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (/report.only|delivered in report-only/i.test(t)) return;
    consoleErrors.push(t.slice(0, 180));
  });
  page.on("requestfailed", (r) => {
    if (!r.url().startsWith(BASE) || r.url().includes("/favicon")) return;
    failedRequests.push(`${r.url().slice(BASE.length)} ${r.failure()?.errorText ?? ""}`);
  });
  page.on("response", (res) => {
    if (!res.url().startsWith(BASE) || res.url().includes("/favicon")) return;
    if (res.status() >= 400) failedRequests.push(`${res.url().slice(BASE.length)} ${res.status()}`);
  });
}

async function noOverflow(page, tag) {
  const m = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  if (m.sw > m.iw + 1) {
    overflow.push(`${tag} scrollWidth=${m.sw} > ${m.iw}`);
    ok = false;
  }
}

// P26 首次写入本地前的存储提示；只在第一次出现，确认后不再弹。
async function ackIfModal(page) {
  try {
    await page.waitForSelector(".modal .modal-actions .btn-primary", { timeout: 2500 });
    await page.click(".modal .modal-actions .btn-primary");
    await page.waitForSelector(".modal", { state: "detached", timeout: 2500 });
    return true;
  } catch {
    return false;
  }
}

async function checkStaticPages(page) {
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("main", { timeout: 15000 });
    const h1 = ((await page.locator("h1").first().textContent().catch(() => "")) ?? "").trim();
    check(`h1 ${p}`, h1.length > 0, h1.slice(0, 40));
    const skip = await page.locator('a[href="#main"]').count();
    check(`skip-link ${p}`, skip > 0, `count=${skip}`);
    const dt = await page
      .locator(".footer-updated time")
      .first()
      .getAttribute("datetime")
      .catch(() => null);
    check(`content-updated ${p}`, /^\d{4}-\d{2}-\d{2}$/.test(dt ?? ""), `datetime=${dt}`);
    await noOverflow(page, `${p} (1440)`);
  }
}

async function chromeFlow(page) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const cta = page.locator("a.header-cta");
  await cta.waitFor({ timeout: 10000 });
  const href = await cta.getAttribute("href");
  check("header: 主行动指向准备工具", href === "/tools/colonoscopy-prep/", href ?? "");
  await cta.click();
  await page.waitForURL("**/tools/colonoscopy-prep/", { timeout: 10000 });
  check("header: CTA 可达工具页", page.url().endsWith("/tools/colonoscopy-prep/"), "");
  for (const p of ["/privacy/", "/disclaimer/", "/contact/"]) {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.click(`.site-footer a[href="${p}"]`);
    await page.waitForURL(`**${p}`, { timeout: 10000 });
    check(`footer: ${p} 可达`, page.url().endsWith(p), "");
  }
}

async function prepFlow(page) {
  await page.goto(BASE + "/tools/colonoscopy-prep/", { waitUntil: "domcontentloaded" });
  const form = page.locator('form[data-tool="prep-plan"]');
  await form.waitFor({ timeout: 15000 });
  await page.fill("#pp-pdate", "2027-06-10");
  await page.selectOption("#pp-ptype", "肠镜");
  await page.selectOption("#pp-panes", "普通");
  await page.locator('[data-tool-run="run-prep"]').click();
  await ackIfModal(page);
  await page.waitForSelector(".plan-headline", { timeout: 8000 });
  const times = await page.$$eval(".dayrail .dayrow time", (els) =>
    els.map((e) => e.getAttribute("datetime"))
  );
  check("prep: 8 天日程轨（D-7 至当天）", times.length === 8, `rows=${times.length}`);
  check("prep: 日期推算正确", times[0] === "2027-06-03" && times[7] === "2027-06-10", `${times[0]}..${times[7]}`);

  await page.locator(".checkrow input[type=checkbox]").first().click();
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="prep-plan"]').waitFor({ timeout: 15000 });
  await page.locator('[data-tool-run="run-prep"]').click();
  await page.locator(".checkrow input[type=checkbox]").first().waitFor({ timeout: 8000 });
  const checked = await page.locator(".checkrow input[type=checkbox]").first().isChecked();
  check("prep: 勾选跨重载保留（localStorage）", checked, `checked=${checked}`);

  const fs = await page.evaluate(() => {
    const vh = window.innerHeight;
    const bottom = (sel) => {
      const el = document.querySelector(sel);
      return el ? Math.round(el.getBoundingClientRect().bottom) : null;
    };
    return {
      vh,
      form: bottom('form[data-tool="prep-plan"]'),
      btn: bottom('[data-tool-run="run-prep"]'),
      head: bottom(".plan-headline"),
      row1: bottom(".dayrail .dayrow"),
    };
  });
  check(
    "prep: 首屏闭环（输入/按钮/结果/首行都在 900px 内）",
    [fs.form, fs.btn, fs.head, fs.row1].every((v) => v !== null && v <= fs.vh),
    JSON.stringify(fs)
  );

  await page.fill("#pp-pdate", "");
  await page.locator('[data-tool-run="run-prep"]').click();
  const err1 = ((await page.locator(".result-zone .err").textContent().catch(() => "")) ?? "").trim();
  check("prep: 空日期明确报错", err1.includes("请先"), err1.slice(0, 40));

  await page.fill("#pp-pdate", "2027-02-30");
  await page.locator('[data-tool-run="run-prep"]').click();
  const err2 = ((await page.locator(".result-zone .err").textContent().catch(() => "")) ?? "").trim();
  check("prep: 非法日期明确报错", err2.includes("格式"), err2.slice(0, 40));

  await page.fill("#pp-pdate", "2027-06-10");
  await page.selectOption("#pp-panes", "无痛");
  await page.locator('[data-tool-run="run-prep"]').click();
  await page.waitForSelector(".alert-note", { timeout: 8000 });
  check("prep: 无痛麻醉提醒出现", true, "alert-note visible");

  await page.locator(".result button.quiet").click();
  await page.waitForSelector(".plan-headline", { state: "detached", timeout: 5000 });
  const hint = ((await page.locator('form p[role="status"]').textContent().catch(() => "")) ?? "").trim();
  check("prep: 一键清除恢复空态", hint.length > 0, hint.slice(0, 30));
}

async function hpFlow(page) {
  await page.goto(BASE + "/tools/hp-med-timing/", { waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="hp-timing"]').waitFor({ timeout: 15000 });
  const rules = [
    ["尿素呼气试验", "抗生素", "4"],
    ["尿素呼气试验", "铋剂", "4"],
    ["尿素呼气试验", "质子泵抑制剂", "2"],
    ["尿素呼气试验", "H2受体拮抗剂", "2"],
    ["尿素呼气试验", "都没有", ""],
  ];
  let acked = false;
  for (const [plan, drug, weeks] of rules) {
    await page.selectOption("#hp-hplan", plan);
    await page.selectOption("#hp-hdrug", drug);
    await page.locator('[data-tool-run="run-med"]').click();
    if (!acked) acked = await ackIfModal(page);
    await page.waitForSelector(".hp-interval", { timeout: 8000 });
    const txt = ((await page.locator(".hp-interval").textContent()) ?? "").trim();
    const good = weeks ? txt.includes(weeks) : txt.length > 0;
    check(`hp: ${drug} 停药间隔${weeks ? `含「${weeks}」周` : "有说明"}`, good, txt.slice(0, 30));
    const note = ((await page.locator(".plan-note").textContent().catch(() => "")) ?? "").trim();
    check(`hp: ${drug} 计划说明可见`, note.length > 0, note.slice(0, 30));
  }
  await page.selectOption("#hp-hplan", "");
  await page.locator('[data-tool-run="run-med"]').click();
  const err = ((await page.locator(".result-zone .err").textContent().catch(() => "")) ?? "").trim();
  check("hp: 未选计划明确报错", err.includes("请先"), err.slice(0, 30));
  await page.selectOption("#hp-hplan", "尿素呼气试验");
  await page.locator('[data-tool-run="run-med"]').click();
  await page.waitForSelector(".hp-interval", { timeout: 8000 });
  await page.locator(".result button.quiet").click();
  await page.waitForSelector(".hp-interval", { state: "detached", timeout: 5000 });
  check("hp: 清除恢复空态", true, "result detached");
}

async function journalFlow(page, outDir) {
  await page.goto(BASE + "/tools/gut-journal/", { waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="gut-journal"]').waitFor({ timeout: 15000 });
  let acked = false;
  const entries = [
    ["2026-11-10", "4型：光滑条状", "低纤维饮食"],
    ["2026-11-12", "2型：块状", "辛辣外卖"],
    ["2026-11-13", "7型：水样", "出差旅行"],
    ["2026-11-08", "1型：颗粒硬块", "坚果偏多"],
  ];
  for (const [d, br, diet] of entries) {
    await page.fill("#gj-ddate", d);
    await page.selectOption("#gj-dbr", br);
    await page.fill("#gj-ddiet", diet);
    await page.locator('[data-tool-run="run-diary"]').click();
    if (!acked) acked = await ackIfModal(page);
    await page.waitForSelector(".journal-row", { timeout: 8000 });
  }
  const stat = ((await page.locator(".stat-line").textContent()) ?? "").trim();
  check("journal: 记录数=4", stat.includes("4"), stat.slice(0, 40));
  const chips = await page.$$eval(".dist .chip", (els) => els.map((e) => (e.textContent ?? "").trim()));
  check(
    "journal: 日期范围正确",
    (chips[0] ?? "").includes("2026-11-08") && (chips[0] ?? "").includes("2026-11-13"),
    chips[0] ?? ""
  );
  check("journal: 分布 4 类", chips.length - 1 === 4, `chips=${chips.length}`);

  await page.locator(".journal-row button.quiet").first().click();
  await page.waitForFunction(
    (n) => document.querySelectorAll(".journal-row").length === n,
    3,
    { timeout: 5000 }
  );
  const stat3 = ((await page.locator(".stat-line").textContent()) ?? "").trim();
  check("journal: 删除后=3", stat3.includes("3"), stat3.slice(0, 30));

  const dlPromise = page.waitForEvent("download", { timeout: 20000 });
  await page.locator(".journal-actions .btn-secondary").click();
  await page.locator(".modal .modal-actions .btn-primary").click();
  const dl = await dlPromise;
  const path = `${outDir}/journal-export-${BROWSER}.html`;
  await dl.saveAs(path);
  const html = readFileSync(path, "utf8");
  const good = html.length > 300 && html.includes("2026-11-12") && html.includes("2026-11-13") && !html.includes("2026-11-10");
  downloads.push({ name: "面诊沟通摘要单.html", ok: good, type: "text/html", bytes: html.length });
  if (!good) ok = false;

  await page.locator(".journal-actions button.quiet").click();
  await page.locator(".modal .modal-actions .btn-secondary").click();
  const still = await page.locator(".journal-row").count();
  check("journal: 取消清空保留记录", still === 3, `rows=${still}`);
  await page.locator(".journal-actions button.quiet").click();
  await page.locator(".modal .modal-actions .btn-primary").click();
  await page.waitForSelector(".journal-row", { state: "detached", timeout: 5000 });
  check("journal: 一键清空本机记录", true, "rows=0");

  await page.locator(".journal-actions .btn-secondary").click();
  const note = (
    (await page
      .locator('form p[role="status"], .result-zone p[role="status"]')
      .first()
      .textContent()
      .catch(() => "")) ?? ""
  ).trim();
  check("journal: 空态导出给出提示", note.length > 0, note.slice(0, 30));
}

async function contactFlow(page) {
  await page.goto(BASE + "/contact/", { waitUntil: "domcontentloaded" });
  const form = page.locator("form[data-shipsite-contact]");
  await form.waitFor({ timeout: 15000 });
  await page.fill("#cf-name", "自动化验证");
  await page.fill("#cf-email", "qa-check@example.com");
  await page.fill("#cf-message", "端到端验证留言：检查工具与表单是否可用。");
  const respPromise = page.waitForResponse(
    (r) => r.url().includes("/api/_site/contact") && r.request().method() === "POST",
    { timeout: 15000 }
  );
  await form.locator('button[type="submit"]').click();
  const resp = await respPromise;
  const out = await resp.json().catch(() => ({}));
  check("contact: 留言存入站点 D1", resp.ok() && out.ok !== false, `status=${resp.status()}`);
  const status = ((await page.locator("[data-shipsite-status]").textContent()) ?? "").trim();
  check("contact: 状态行有反馈", status.length > 0, status.slice(0, 30));

  await page.fill("#cf-email", "not-an-email");
  await page.fill("#cf-message", "格式错误测试");
  const resp2Promise = page.waitForResponse((r) => r.url().includes("/api/_site/contact"), {
    timeout: 15000,
  });
  await form.locator('button[type="submit"]').click();
  await resp2Promise;
  await page.waitForSelector(".form-status.is-error", { timeout: 8000 });
  check("contact: 无效邮箱明确报错", true, "is-error visible");
}

async function homeFlow(page) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const tabs = page.locator(".home-mode-tabs [role=tab]");
  await tabs.first().waitFor({ timeout: 15000 });
  const n = await tabs.count();
  check("home: 三个工具切换", n === 3, `tabs=${n}`);
  await tabs.nth(1).click();
  await page.locator('form[data-tool="hp-timing"]').waitFor({ timeout: 5000 });
  await tabs.nth(2).click();
  await page.locator('form[data-tool="gut-journal"]').waitFor({ timeout: 5000 });
  await tabs.nth(0).click();
  await page.locator('form[data-tool="prep-plan"]').waitFor({ timeout: 5000 });
  check("home: 面板随标签切换", true, "prep/hp/journal");
  await page.fill("#pp-pdate", "2027-09-01");
  await page.locator('[data-tool-run="run-prep"]').click();
  await page.locator(".plan-headline").waitFor({ timeout: 8000 });
  const times = await page.$$eval(".dayrail .dayrow time", (els) =>
    els.map((e) => e.getAttribute("datetime"))
  );
  check("home: 首页工具可出结果", times.length === 8 && times[7] === "2027-09-01", `rows=${times.length}`);
}

async function phoneFlow(browser) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await ctx.addInitScript(() => {
    try {
      delete Navigator.prototype.gpu;
    } catch {}
  });
  const page = await ctx.newPage();
  wire(page);
  for (const p of PAGES) {
    await page.goto(BASE + p, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("main", { timeout: 15000 });
    await noOverflow(page, `${p} (390)`);
  }
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  const runLoc = page.locator('[data-tool-run="run-prep"]');
  await runLoc.waitFor({ timeout: 15000 });
  const box = await runLoc.boundingBox();
  check(
    "phone: 首屏主按钮在上半屏",
    Boolean(box) && box.y >= 0 && box.y + box.height <= 450,
    `y=${Math.round(box?.y ?? -1)} h=${Math.round(box?.height ?? -1)}`
  );
  const menu = page.locator(".menu-btn");
  await menu.click();
  const expanded = await menu.getAttribute("aria-expanded");
  check("phone: 菜单可打开", expanded === "true", `aria-expanded=${expanded}`);
  await page.locator('.mobile-nav a[href="/pricing/"]').click();
  await page.waitForURL("**/pricing/", { timeout: 10000 });
  check("phone: 菜单导航可达", page.url().endsWith("/pricing/"), "");
  await page.goto(BASE + "/tools/colonoscopy-prep/", { waitUntil: "domcontentloaded" });
  await page.locator('form[data-tool="prep-plan"]').waitFor({ timeout: 15000 });
  await page.fill("#pp-pdate", "2027-03-15");
  await page.locator('[data-tool-run="run-prep"]').click();
  await ackIfModal(page);
  await page.locator(".plan-headline").waitFor({ timeout: 8000 });
  const rows = await page.locator(".dayrail .dayrow").count();
  check("phone: 工具可出结果", rows === 8, `rows=${rows}`);
  await noOverflow(page, "/tools/colonoscopy-prep/ 运行后 (390)");
  await ctx.close();
}

async function main() {
  const outDir = ".cache/verify";
  mkdirSync(outDir, { recursive: true });
  const browser = BROWSER === "webkit" ? await webkit.launch() : await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    wire(page);
    const steps = [
      ["static-pages", () => checkStaticPages(page)],
      ["chrome-links", () => chromeFlow(page)],
      ["prep-tool", () => prepFlow(page)],
      ["hp-tool", () => hpFlow(page)],
      ["journal-tool", () => journalFlow(page, outDir)],
      ["contact-form", () => contactFlow(page)],
      ["home-panel", () => homeFlow(page)],
    ];
    for (const [name, fn] of steps) {
      try {
        await fn();
      } catch (e) {
        check(`${name}: 步骤异常`, false, String(e).slice(0, 140));
      }
    }
    await ctx.close();
    try {
      await phoneFlow(browser);
    } catch (e) {
      check("phone-flow: 步骤异常", false, String(e).slice(0, 140));
    }
  } finally {
    await browser.close();
  }

  console.log(
    "VERIFY_LIVE " +
      JSON.stringify({ controls, downloads, overflow, consoleErrors, failedRequests })
  );
  const bad =
    !ok ||
    overflow.length > 0 ||
    consoleErrors.length > 0 ||
    failedRequests.length > 0 ||
    downloads.some((d) => !d.ok);
  process.exit(bad ? 1 : 0);
}

main().catch((e) => {
  console.error("VERIFY_LIVE_RUN_ERROR", e);
  process.exit(1);
});
