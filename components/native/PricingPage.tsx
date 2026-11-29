// 定价页：页头（h1/导语/主按钮）→ 方案卡（免费版 / 随访版月付 / 随访版年付，年付大字是折合月价）
// → 对比表 → 放心订阅 → FAQ。本站免费优先上线（支付平台未接入，业主步骤 S2）：页面不放
// 任何结算入口（平台 free_first_entry_points 构建检查会阻断发布）；付费卡渲染「开通随访版」
// 按钮，点击后行内明示「支付尚未开通」，按钮旁注明自动续费与退款取消方式；免费卡直达免费工具。
// 业主接入支付平台后，把 PlanActions 的付费分支替换为真实结账控件即可。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, DataTable, ContentSection } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PhotoFigure } from "@/components/site/figures";
import PlanActions from "@/components/native/PlanActions";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function PricingPage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
  const plansSec = content.sections.find((sec) => sec.id === "plans");
  const rest = content.sections.filter((sec) => sec.id !== "plans");
  const items = plansSec?.items ?? [];
  // 大字价格 = 买家今天付的钱；年付的大字是折合月价，按年计费的金额写在小字里。
  const plans = [
    { name: "免费版", fig: "$0", per: "", note: "永久免费", body: items[0]?.body ?? "", kind: "free" as const, cycle: undefined },
    { name: "随访版", fig: "$3.50", per: "/月", note: "按月计费 · 随时可取消", body: items[1]?.body ?? "", kind: "paid" as const, cycle: "monthly" as const },
    {
      name: "随访版（年付）",
      fig: "$2.92",
      per: "/月",
      note: "按年 $35 计费 · 比月付省 17%",
      body: items[2]?.body ?? "",
      kind: "paid" as const,
      cycle: "yearly" as const,
    },
  ];
  return (
    <>
      <SkipLink label={s.chrome.skip} />
      <SiteHeader config={config} />
      <main id="main">
        <section className="page-hero container">
          <h1>{content.h1}</h1>
          <p className="lede"><RichText text={content.heroText} /></p>
          <CtaRow ctas={content.ctas} buttons />
        </section>
        {plansSec ? (
          <section className="container sec sec-plans" id="plans">
            <h2>{plansSec.title}</h2>
            <div className="sec-body">
              <div className="prose">
                <RichText text={plansSec.body} />
              </div>
              <div className="pricing-grid">
                {plans.map((p) => (
                  <div className="plan-card" key={p.name}>
                    <h3 className="plan-name">{p.name}</h3>
                    <div className="plan-price">
                      <span className="price-fig">{p.fig}</span>
                      {p.per ? <span className="per">{p.per}</span> : null}
                    </div>
                    <p className="price-note">{p.note}</p>
                    <p className="plan-desc">{p.body}</p>
                    <PlanActions kind={p.kind} cycle={p.cycle} />
                  </div>
                ))}
              </div>
              {plansSec.table ? <DataTable table={plansSec.table} /> : null}
            </div>
          </section>
        ) : null}
        {rest.map((sec) => (
          <ContentSection
            sec={sec}
            after={
              sec.id === "trust" ? (
                <PhotoFigure
                  src="/images/family-kitchen.png"
                  alt="家长与孩子在厨房一起揉面团"
                  caption="随访版的家庭档案按最多 8 位家庭成员的共同记录设计，支付开通前暂不可购"
                  credit="Arina Krasnikova via Pexels"
                />
              ) : undefined
            }
            key={sec.id}
          />
        ))}
        <div className="container">
          <FaqBlock title={s.chrome.faqTitle} faq={content.faq ?? []} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
