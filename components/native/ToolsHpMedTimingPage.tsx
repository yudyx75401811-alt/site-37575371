// 停药间隔参考工具页：页头 → 工具（卡片在左、说明在右，与肠镜页镜像）→ 同区块下方的
// 间隔对照表（行来源与核查日期由 DataTable 逐字带出）→ 四步说明 → 边界 → 红旗警示带 → FAQ。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, DataTable, ContentSection, AuthorByline } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PhotoFigure } from "@/components/site/figures";
import HpTimingCard from "@/components/tools/HpTimingCard";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function ToolsHpMedTimingPage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
  const toolSec = content.sections.find((sec) => sec.id === "tool");
  const rest = content.sections.filter((sec) => sec.id !== "tool");
  return (
    <>
      <SkipLink label={s.chrome.skip} />
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <section className="page-hero container">
          <h1>{content.h1}</h1>
          <p className="lede"><RichText text={content.heroText} /></p>
          <AuthorByline />
          <CtaRow ctas={content.ctas} />
        </section>
        {toolSec ? (
          <section className="container tool-area" id="tool">
            <div className="tool-grid flip">
              <div className="tool-card-col">
                <HpTimingCard s={s} />
              </div>
              <div className="tool-intro">
                <h2>{toolSec.title}</h2>
                <SectionBody sec={{ ...toolSec, table: undefined }} />
              </div>
            </div>
            {toolSec.table ? <DataTable table={toolSec.table} /> : null}
          </section>
        ) : null}
        {rest.map((sec) => (
          <ContentSection
            sec={sec}
            band={sec.id === "disclaimer"}
            after={
              sec.id === "how-it-works" ? (
                <PhotoFigure
                  src="/images/lab-sample-tube.png"
                  portrait
                  alt="试管架上贴好标签的采样管"
                  caption="按参考间隔停药再做检测，减少假阴性；具体停药日期以医生意见为准"
                  credit="Pavel Danilyuk via Pexels"
                />
              ) : undefined
            }
            key={sec.id}
          />
        ))}
        <div className="container">
          <FaqBlock title={s.chrome.faqTitle} faq={content.faq ?? []} />
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
