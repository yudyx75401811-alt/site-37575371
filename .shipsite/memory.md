# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
- 2026-11-29 · 工具输入的 id 必须等于 tool-specs.json 的裸规范 id（pdate/ptype/panes、hplan/hdrug、ddate/dbr/ddiet），不许加组件前缀（如 pp-pdate）；jtbd-e2e 按 spec id 寻址，name 对了 id 错也会全部 tool_input_missing。导出隐私确认弹窗（.modal .modal-actions .btn-primary）是 P32 验收面，不得改 — why: run_18289ba9-092-infra-qa：/tools/colonoscopy-prep/ 实测 id 为 pp-pdate/pp-ptype/pp-panes（name 正确），四条路由全部 tool_input_missing；gut-journal 导出被改成行内提示后平台 real-use 与 checks/measure-gut-journal.mjs 双双等待 .modal 超时。 (from run_18289ba9-092-infra-qa)
- 2026-11-28 · 平台真实使用（real-use/e2e）的工具面选择器是 .capability[data-operation], [data-capability][data-operation]：每个工具面元素必须同时带 data-capability 与 data-operation 两属性，只补一个或用别的属性无效。 — why: run_3a8adffc-360-infra-qa：工具功能全可用但 / 上 [data-capability] 数为 0，D01–D03 全部被卡；QA 明确指出只补一个属性不够。 (from run_3a8adffc-360-infra-qa)

## Product decisions
- 2026-11-29 · Maker chose build: 上线门槛阻断项在本轮修复并可真实浏览器回放：①三个工具页与首页 / 的每个工具输入 id=tool-specs.json 裸规范 id（pdate/ptype/panes、hplan/hdrug、ddate/dbr/ddiet），name 同值，置于 [data-capability][data-operation] — why: QA run_18289ba9-092-infra-qa 的 11 个阻断项全部落在已建成页面前端代码层，且根因已实测定位：jtbd-e2e 按 tool-specs.json 的裸输入 id（pdate/hplan/ddate）寻址，而本站 DOM 实测为 pp-pdate 等带前缀 id（name 属性正确但 id 不是寻址目标），四条路由的 tool_input_missing 与 prep-plan/hp-timing 的 real-use「无结果返回」同源——样例填 (from run_18289ba9-092-infra-qa)
- 2026-11-28 · Maker chose build: 上线门槛的全部阻断项在本版本修复并可在真实浏览器回放：①首页 / 与各工具页的 prep-plan、hp-timing、gut-journal 三个工具面元素同时带 data-capability 与 data-operation 两属性（平台选择器 .capability[data-operation], [data — why: QA run_3a8adffc-360-infra-qa 全部 12 个阻断项（D01–D03 工具面标记缺失、首页闭环超一屏、刷新后清单不渲染、定价页零购买控件）与差异化核查的 2 个 missing（面诊摘要导出下载失败、医师核准块缺席）都定位在已建成页面的前端代码层：PrepPlanCard.tsx 的 useEffect 不重算 plan、工具面元素缺 data-capability+data-operation、首页 hero 纵向布局未按 1440/390 实测压 (from run_3a8adffc-360-infra-qa)
- 2026-11-28 · 定价页每张付费卡（随访版月付/年付）都要渲染真实购买按钮（data-shipsite-checkout，href=/api/pay/checkout?plan=<tier>），按钮旁注明 ¥25/月自动续费与退款取消方式链接；支付平台未接通时按钮显示明确的「支付尚未开通」状态，而不是整页没有购买入口。 — why: QA page.pricing.buy-cta：全页购买类元素为 0，D04 链路从第一步就断；owner-accounts 规定购买控件必须走站点自己的 /api/pay/ 路由。 (from run_3a8adffc-360-infra-qa)
- 2026-11-28 · 首页手机端（≤900px）首屏顺序是 h1 → 准备卡 → 导语 → 13px 小字：桌面是左 5 栏文字 / 右 7 栏准备卡的双栏，手机上必须把准备卡提到导语之前，否则 390×844 下主按钮会掉到屏幕中线以下。 — why: 平台原则 P4 与 QA 的「手机首屏能看到工具、主按钮在上半屏」是阻断项；按当前字号实算，导语留在卡上会把主按钮推到约 560px。 (from run_78f43078-43a-design)
- 2026-11-28 · 首页首屏不放任何照片：首屏只有标题块 + 准备卡（三段任务切换、日期/类型/麻醉三个字段、一个琥珀主按钮）与按钮按下后浮现的竖排日程轨；场景照只出现在首屏以下与内页。 — why: 工具优先（P2/P4）：1440×900 一屏内要放下输入、主按钮与结果；日程轨由代码绘制，替代了产品截图与装饰图。 (from run_78f43078-43a-design)

## Open issues
- 2026-11-29 · QA keeps finding: route-4:tool-loop-needs-scroll:at 1440x900 before the run, the loop is 315px tall but starts at 657px and ends at 972px, below the 900px fold; below the fold: result div.result-zone at 948-972px; above  — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_0451e510-978)
- 2026-11-29 · QA keeps finding: route-1:jtbd-e2e-failed:run,run,run:prep-plan:sample:ordinary-colonoscopy:tool_input_missing:pdate; hp-timing:sample:ppi-breath-test:tool_input_missing:hplan; gut-journal:sample:one-entry:tool_input_mis — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_0451e510-978)
- 2026-11-29 · QA keeps finding: route-4:jtbd-e2e-failed:run:gut-journal:sample:one-entry:tool_input_missing:ddate — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_0451e510-978)
- 2026-11-29 · QA keeps finding: jtbd-e2e:no-tool-route-completed-a-real-browser-action — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_0451e510-978)
- 2026-11-29 · QA keeps finding: real-use-run:prep-plan: no tool surface [data-capability="prep-plan"] on /, in Chromium — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_0451e510-978)

## Lessons
- 2026-11-28 · 从 localStorage 恢复工具输入时，必须同步重建并渲染结果（如 PrepPlanCard 恢复 last 后用 buildPrepPlan 重算 setPlan），只恢复表单 state 不算恢复。 — why: QA page.tools-colonoscopy-prep.job：刷新后 plan state 保持 null、rows=0，页面「下次打开页面还在」的承诺失守。 (from run_3a8adffc-360-infra-qa)
- 2026-11-28 · 首页首屏验收阈值（真实浏览器实测为准）：1440x900 下输入表单、主按钮与生成后结果首行必须全部落在 900px 内；390 宽手机上主按钮顶边 y<422（上半屏）。压缩 hero 或把结果区移近表单来满足，不许让访客生成后滚动才看到结果。 — why: run_3a8adffc-360-infra-qa 实测：表单 y=642、结果首行 y=930>900、手机主按钮 y=535>422，全部判为阻断。 (from run_3a8adffc-360-infra-qa)
- 2026-11-28 · 配色锁死为墨青 #143138 底 / #1b3a41 卡面 / #22474f 警示带 + 琥珀 #e2a33c 主色 + 薄荷 #9ed7c8 辅助，字体只有一个 Noto Sans SC 字族（标题靠字号与 700 字重分层）。 — why: 同工作区的另一站已用 Noto Serif SC + 深松绿 #0f2a23，两站并排不能像一个品牌；医疗站的白底蓝调也要避开。 (from run_78f43078-43a-design)
