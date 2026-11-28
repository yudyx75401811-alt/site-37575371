// 免责声明页：页头 → 本站做什么/不做什么（三卡）→ 红旗警示带（六条急症成「情况/说明」表，
// 页面最重的视觉块）→ 工具定位与数据边界 → 内容来源 → 执业信息边界 → FAQ。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, FaqBlock, CtaRow, ContentSection } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function DisclaimerPage({ content, config }: PageProps) {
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
        {content.sections.map((sec) => (
          <ContentSection sec={sec} band={sec.id === "redflag"} key={sec.id} />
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
