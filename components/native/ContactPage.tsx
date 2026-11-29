// 联系页：页头 → 左侧留言卡（表单，访客的主任务）+ 右侧「可以写什么 / 多久回复 / 无法帮忙的事」。
// 手机上表单在最前。急重症提示在页头导语与页脚合规条中都有。
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageContent, Route } from "@/lib/content";
import type { SiteConfig } from "@/lib/site-config";
import { SkipLink, RichText, SectionBody, CtaRow, AuthorByline } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { PhotoFigure } from "@/components/site/figures";
import ContactForm from "@/components/site/ContactForm";

type PageProps = { route: Route; content: PageContent; config: SiteConfig };

export default function ContactPage({ content, config }: PageProps) {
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
          <AuthorByline />
          <CtaRow ctas={content.ctas} />
        </section>
        <section className="container contact-grid" id="contact">
          <div className="contact-form-col">
            <div className="contact-card">
              <h2>{s.contact.formTitle}</h2>
              <ContactForm s={s} />
            </div>
          </div>
          <div className="contact-info">
            {content.sections.map((sec) => (
              <section className="sec" id={sec.id} key={sec.id}>
                <h2>{sec.title}</h2>
                <SectionBody sec={sec} />
                {sec.id === "response-time" ? (
                  <PhotoFigure
                    src="/images/contact-desk.png"
                    alt="台灯下的便签与书桌"
                    caption="留言时写清出问题的页面与想改的地方，我们核对后回复"
                    credit="cottonbro studio via Pexels"
                  />
                ) : null}
              </section>
            ))}
          </div>
        </section>
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
