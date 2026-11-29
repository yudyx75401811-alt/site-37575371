// 首页：首屏 = 左侧标题块（h1/导语/核准块/小字/工具链接）+ 右侧检查准备卡。
// 首屏压实后，1440x900 内完成「填表 → 生成 → 结果首行」闭环；390 宽手机上主按钮
// 顶边进入上半屏（≤900px 时页头收进菜单按钮，小字/工具链接/核准块让位给工具）。
// 停药间隔与排便日记两张真工具卡渲染在首屏下方的双栏工具带里（真实可用、不隐藏），
// 三个工具面在 / 上同时带 data-capability + data-operation，可被真实浏览器定位并驱动。
// 首屏以下按批准稿区块顺序铺开：tools 三张卡各带示意，redflag 全宽警示带，
// usage 流程图，FAQ 前放本机数据链路图。
import { uiStringsFor } from "@/lib/ui-strings";
import type { UiStrings } from "@/lib/ui-strings";
import type { PageContent, PageSection, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, FaqBlock, CtaRow, ContentSection, AuthorByline } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PrepMini, HpMini, BristolMini, FlowFigure, PhotoFigure } from "@/components/site/figures";
import PrepPlanCard from "@/components/tools/PrepPlanCard";
import HpTimingCard from "@/components/tools/HpTimingCard";
import GutJournalCard from "@/components/tools/GutJournalCard";
import { ApprovalBlock } from "@/components/site/ApprovalBlock";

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
              <div className="hero-approval">
                <ApprovalBlock />
              </div>
              <p className="fineprint">{s.chrome.fineprint}</p>
              <div className="hero-ctas">
                <CtaRow ctas={content.ctas} />
              </div>
            </div>
            <div className="preparation-card hero-tool">
              <PrepPlanCard s={s} compact />
            </div>
          </div>
        </section>
        {/* 首屏下方：撰稿人署名 + 素材计划的宽幅横条（首屏本身不放照片，见设计决定）。 */}
        <div className="container home-banner">
          <AuthorByline />
          <PhotoFigure
            src="/images/prep-dayrail.png"
            alt="深夜台灯下的一碗清流食"
            caption="清肠前夜：进食、饮水与服药的时刻已由工具排进逐日清单，照着执行即可"
            credit="cottonbro studio via Pexels"
          />
        </div>
        <section className="container home-tools-band" id="home-tools" aria-label={s.chrome.tabsLabel}>
          <div className="band-grid">
            <div className="band-card">
              <h2>{s.hp.tab}</h2>
              <HpTimingCard s={s} />
            </div>
            <div className="band-card">
              <h2>{s.journal.tab}</h2>
              <GutJournalCard s={s} />
            </div>
          </div>
        </section>
        <div className="home-body">
          {content.sections.map((sec) => {
            if (sec.id === "tools") return <ToolsShowcase sec={sec} s={s} key={sec.id} />;
            if (sec.id === "answer") {
              return (
                <ContentSection
                  sec={sec}
                  after={
                    <PhotoFigure
                      src="/images/prep-list-hands.png"
                      portrait
                      alt="在纸上逐项勾选检查准备事项的手"
                      caption="把医院给的准备要求抄成一张能勾选的清单，比凭记忆可靠"
                      credit="Tima Miroshnichenko via Pexels"
                    />
                  }
                  key={sec.id}
                />
              );
            }
            if (sec.id === "usage") {
              return (
                <ContentSection
                  sec={sec}
                  lead={<FlowFigure nodes={s.figures.usageNodes} caption={s.figures.usageCaption} />}
                  after={
                    <PhotoFigure
                      src="/images/waiting-corridor.png"
                      alt="候诊区一排空椅子"
                      caption="从预约到检查当天的每一步都提前排好，到院只需按表执行"
                      credit="Leonell Mendoza via Pexels"
                    />
                  }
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
        <PhotoFigure
          src="/images/soft-diet-bowl.png"
          portrait
          alt="一碗少渣的鸡蛋粥"
          caption="检查前 2–3 天的低渣饮食：粥、蒸蛋、面条这类低纤维食物"
          credit="Anya Dunes via Pexels"
        />
      </div>
    </section>
  );
}
