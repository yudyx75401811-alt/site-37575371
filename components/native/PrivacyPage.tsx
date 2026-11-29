// 隐私政策页：页头 → 居中的阅读栏（五节，纯文档排版，与其他法律页不同的骨架）。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, CtaRow } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function PrivacyPage({ content, config }: PageProps) {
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
        <div className="container doc-flow">
          {content.sections.map((sec) => (
            <section id={sec.id} key={sec.id}>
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
