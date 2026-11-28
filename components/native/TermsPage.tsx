// 使用条款页：页头 → 四节各成一张面卡（与隐私政策的阅读栏、免责声明的栅格都不同）。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, CtaRow } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function TermsPage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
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
        <div className="container">
          {content.sections.map((sec) => (
            <section className="legal-card" id={sec.id} key={sec.id}>
              <h2>{sec.title}</h2>
              <SectionBody sec={sec} />
            </section>
          ))}
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
