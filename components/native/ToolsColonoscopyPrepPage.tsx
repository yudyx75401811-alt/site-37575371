// 肠镜准备清单工具页：页头（含撰稿人署名）→ 工具（左说明 + 右准备卡，与首页同一组件、同一 DOM 契约）→
// 三步说明 + 检查前 3 天/1 天/当天时间表（配清肠量杯实photo）→ 工具边界 → 红旗警示带（≥2 条条目成表格）→ 参考资料 → FAQ。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, ContentSection, AuthorByline } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PhotoFigure } from "@/components/site/figures";
import PrepPlanCard from "@/components/tools/PrepPlanCard";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function ToolsColonoscopyPrepPage({ content, config }: PageProps) {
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
          <AuthorByline />
          <CtaRow ctas={content.ctas} />
        </section>
        {toolSec ? (
          <section className="container tool-area" id="tool">
            <div className="tool-grid">
              <div className="tool-intro">
                <h2>{toolSec.title}</h2>
                <SectionBody sec={toolSec} />
              </div>
              <div className="tool-card-col">
                <PrepPlanCard s={s} />
              </div>
            </div>
          </section>
        ) : null}
        {howSec ? (
          <ContentSection
            sec={howSec}
            after={
              <PhotoFigure
                src="/images/prep-solution-jug.png"
                portrait
                alt="桌上量杯里的清肠溶液"
                caption="清肠剂按医院方案分次喝完；工具只排时间表，剂量以医嘱为准"
                credit="Darina Belonogova via Pexels"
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
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
