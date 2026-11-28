// 首页：首屏 = 左侧标题块（h1/导语/小字/工具链接）+ 右侧三工具准备卡（批准稿的双栏）。
// 手机（≤900px）顺序：h1 → 准备卡 → 导语 → 小字 → 工具链接（网格 order 控制，主按钮留在上半屏）。
// 首屏以下按批准稿区块顺序铺开：tools 三张卡各带一段按该工具真实输出形状画的示意，
// redflag 走全宽警示带，usage 带流程衔接图，FAQ 前放本机数据链路图。
import { uiStringsFor } from "@/lib/ui-strings";
import type { UiStrings } from "@/lib/ui-strings";
import type { PageContent, PageSection, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, ContentSection } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PrepMini, HpMini, BristolMini, FlowFigure } from "@/components/site/figures";
import HomeToolPanel from "@/components/tools/HomeToolPanel";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function HomePage({ content, config }: PageProps) {
  const s = uiStringsFor(config.language);
  return (
    <>
      <SkipLink label={s.chrome.skip} />
      <SiteHeader config={config} />
      <main id="main">
        <section className="first">
          <div className="container hero-grid">
            <div className="hero-copy">
              <h1>{content.h1}</h1>
              <p className="lede"><RichText text={content.heroText} /></p>
              <p className="fineprint">{s.chrome.fineprint}</p>
              <div className="hero-ctas">
                <CtaRow ctas={content.ctas} />
              </div>
            </div>
            <HomeToolPanel s={s} />
          </div>
        </section>
        <div className="home-body">
          {content.sections.map((sec) => {
            if (sec.id === "tools") return <ToolsShowcase sec={sec} s={s} key={sec.id} />;
            if (sec.id === "usage") {
              return (
                <ContentSection
                  sec={sec}
                  lead={<FlowFigure nodes={s.figures.usageNodes} caption={s.figures.usageCaption} />}
                  key={sec.id}
                />
              );
            }
            return <ContentSection sec={sec} band={sec.id === "redflag"} key={sec.id} />;
          })}
          <div className="container">
            <FaqBlock
              title={s.chrome.faqTitle}
              faq={content.faq ?? []}
              lead={<FlowFigure nodes={s.figures.flowNodes} caption={s.figures.flowCaption} />}
            />
          </div>
        </div>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

// tools 区：批准稿三条目逐字渲染，每条附一段按该工具真实输出形状画的示意（代码绘制，非装饰图）。
function ToolsShowcase({ sec, s }: { sec: PageSection; s: UiStrings }) {
  const minis = [
    <PrepMini s={s} key="prep" />,
    <HpMini s={s} key="hp" />,
    <BristolMini s={s} key="journal" />,
  ];
  return (
    <section className="container sec sec-tools" id="tools">
      <h2>{sec.title}</h2>
      <div className="sec-body">
        <div className="prose">
          <RichText text={sec.body} />
        </div>
        <ul className="items-grid tools-grid">
          {sec.items?.map((it, i) => (
            <li className="item tool-item" key={i}>
              <h3>{it.title}</h3>
              <p>
                <RichText text={it.body} />
              </p>
              <div className="tool-item-fig">{minis[i]}</div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
