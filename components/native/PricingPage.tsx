// 定价页：页头（h1/导语/主按钮）→ 方案卡（免费版 / 随访版月付 / 随访版年付，年付大字是折合月价）
// → 对比表 → 放心订阅 → FAQ。站长暂停了公开售卖（publicSalesAllowed=false），页面不放结算入口。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, DataTable, ContentSection } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function PricingPage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
  const plansSec = content.sections.find((sec) => sec.id === "plans");
  const rest = content.sections.filter((sec) => sec.id !== "plans");
  const items = plansSec?.items ?? [];
  // 大字价格 = 买家今天付的钱；年付的大字是折合月价，按年计费的金额写在小字里。
  const plans = [
    { name: "免费版", fig: "$0", per: "", note: "永久免费", body: items[0]?.body ?? "" },
    { name: "随访版", fig: "$3.50", per: "/月", note: "按月计费 · 随时可取消", body: items[1]?.body ?? "" },
    {
      name: "随访版（年付）",
      fig: "$2.92",
      per: "/月",
      note: "按年 $35 计费 · 比月付省 17%",
      body: items[2]?.body ?? "",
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
                  </div>
                ))}
              </div>
              {plansSec.table ? <DataTable table={plansSec.table} /> : null}
            </div>
          </section>
        ) : null}
        {rest.map((sec) => (
          <ContentSection sec={sec} key={sec.id} />
        ))}
        <div className="container">
          <FaqBlock title={s.chrome.faqTitle} faq={content.faq ?? []} />
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
