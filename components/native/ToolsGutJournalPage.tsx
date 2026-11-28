// 排便日记工具页：页头 → 居中的窄说明 → 日记卡（本页唯一主角，居中 780px）→
// 四步 → 布里斯托七型对照表（how-it-works 的证据）→ 边界（窄阅读栏）→ 红旗警示带 → FAQ。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, ContentSection } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import GutJournalCard from "@/components/tools/GutJournalCard";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function ToolsGutJournalPage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
  const toolSec = content.sections.find((sec) => sec.id === "tool");
  const howSec = content.sections.find((sec) => sec.id === "how-it-works");
  const rest = content.sections.filter((sec) => sec.id !== "tool" && sec.id !== "how-it-works");
  return (
    <>
      <SkipLink label={s.chrome.skip} />
      <SiteHeader config={config} />
      <main id="main">
        <article>
        <section className="page-hero container">
          <h1>{content.h1}</h1>
          <p className="lede"><RichText text={content.heroText} /></p>
          <CtaRow ctas={content.ctas} />
        </section>
        {toolSec ? (
          <section className="container tool-area journal-tool" id="tool">
            <div className="tool-intro tool-intro-narrow">
              <h2>{toolSec.title}</h2>
              <SectionBody sec={toolSec} />
            </div>
            <div className="tool-card-col">
              <GutJournalCard s={s} />
            </div>
          </section>
        ) : null}
        {howSec ? <ContentSection sec={howSec} /> : null}
        {rest.map((sec) => (
          <ContentSection sec={sec} band={sec.id === "disclaimer"} key={sec.id} />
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
