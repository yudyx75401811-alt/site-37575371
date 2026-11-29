// 排便日记工具页：页头（含撰稿人署名，置于文末以免推挤工具闭环）→ 居中的窄说明 → 日记卡（本页唯一主角，居中 780px）→
// 四步 → 布里斯托七型对照表（how-it-works 的证据，配晨间记录实photo）→ 边界（窄阅读栏）→ 红旗警示带 → FAQ → 署名。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, ContentSection, AuthorByline } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PhotoFigure } from "@/components/site/figures";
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
        <section className="page-hero container journal-hero">
          <h1>{content.h1}</h1>
          <p className="lede">{content.ledeShort}</p>
        </section>
        {toolSec ? (
          <section className="container tool-area journal-tool journal-page" id="tool">
            <div className="tool-card-col">
              <GutJournalCard s={s} />
            </div>
            {/* 说明与入口放在工具下方：首屏只留标题、一句导语和工具闭环。 */}
            <div className="tool-intro tool-intro-narrow journal-after">
              <h2>{toolSec.title}</h2>
              <p className="prose"><RichText text={content.heroText} /></p>
              <SectionBody sec={toolSec} />
              <CtaRow ctas={content.ctas} />
            </div>
          </section>
        ) : null}
        {howSec ? (
          <ContentSection
            sec={howSec}
            after={
              <PhotoFigure
                src="/images/journal-morning-table.png"
                portrait
                alt="早餐桌上的笔记本与记录"
                caption="每天早餐后花一分钟记录，日记统计会替你记住这段时间的整体走向"
                credit="cottonbro studio via Pexels"
              />
            }
          />
        ) : null}
        {rest.map((sec) => (
          <ContentSection sec={sec} band={sec.id === "disclaimer"} key={sec.id} />
        ))}
        <div className="container">
          <FaqBlock title={s.chrome.faqTitle} faq={content.faq ?? []} />
        </div>
        {/* 撰稿人署名放在文末：本页工具闭环紧贴首屏，署名不占首屏高度。 */}
        <div className="container article-end-byline">
          <AuthorByline />
        </div>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
