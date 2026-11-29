# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-11-28 · 首页手机端（≤900px）首屏顺序是 h1 → 准备卡 → 导语 → 13px 小字：桌面是左 5 栏文字 / 右 7 栏准备卡的双栏，手机上必须把准备卡提到导语之前，否则 390×844 下主按钮会掉到屏幕中线以下。 — why: 平台原则 P4 与 QA 的「手机首屏能看到工具、主按钮在上半屏」是阻断项；按当前字号实算，导语留在卡上会把主按钮推到约 560px。 (from run_78f43078-43a-design)
- 2026-11-28 · 首页首屏不放任何照片：首屏只有标题块 + 准备卡（三段任务切换、日期/类型/麻醉三个字段、一个琥珀主按钮）与按钮按下后浮现的竖排日程轨；场景照只出现在首屏以下与内页。 — why: 工具优先（P2/P4）：1440×900 一屏内要放下输入、主按钮与结果；日程轨由代码绘制，替代了产品截图与装饰图。 (from run_78f43078-43a-design)

## Open issues
- 2026-11-28 · 首页草稿已存但从未被浏览器画出来：本轮及前两轮共 12 次 render_draft 全部返回 site_browser_busy:no_free_browser，构建阶段必须自己在 1440 与 390 宽实测首屏（主按钮在手机上半屏、未输入前无结果占位、日程轨不撑出屏幕）。 — why: 设计阶段的浏览器池持续被占，实测数据缺失；草稿经 self_check_draft 源检零缺陷，但仍需真实渲染核对。 (from run_78f43078-43a-design)

## Lessons
- 2026-11-28 · 配色锁死为墨青 #143138 底 / #1b3a41 卡面 / #22474f 警示带 + 琥珀 #e2a33c 主色 + 薄荷 #9ed7c8 辅助，字体只有一个 Noto Sans SC 字族（标题靠字号与 700 字重分层）。 — why: 同工作区的另一站已用 Noto Serif SC + 深松绿 #0f2a23，两站并排不能像一个品牌；医疗站的白底蓝调也要避开。 (from run_78f43078-43a-design)
