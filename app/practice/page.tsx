import type { Metadata } from "next";
import Link from "next/link";
import { isPreviewDeployment, siteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { SkipLink } from "@/components/site/PageBits";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

// 医师与执业信息页（/practice/）：首页首屏与三个工具结果区的「医师与执业信息」链接都指向这里。
// 页面只陈述已成立的事实；执业证号、执业机构等须院内报备后才可公开标注的信息
// 由业主完成报备后经文案/配置车道补充，本页不虚构、不预填任何执业信息。
const title = "经何亮医师核准 — 医师与执业信息";
const description =
  "本站全部科普内容与工具输出经何亮医师核准；执业证号与执业机构等信息待院内报备流程完成后在本页公示。";

export const metadata: Metadata = {
  title,
  description,
  robots: isPreviewDeployment() ? { index: false, follow: false } : { index: true, follow: true },
};

export default function PracticePage() {
  const s = uiStringsFor(siteConfig.language);
  return (
    <html lang={siteConfig.language}>
      <body>
      <SkipLink label={s.chrome.skip} />
      <SiteHeader config={siteConfig} />
      <main id="main">
        <article>
          <section className="page-hero container">
            <h1>医师核准与执业信息</h1>
            <p className="lede">{description}</p>
          </section>
          <div className="container doc-flow">
            <section id="approval">
              <h2>内容核准</h2>
              <p>
                本站的科普文章与三个就医准备工具（检查准备清单、停药间隔参考、排便日记）的内容与输出，经何亮医师核准后发布。工具结果随结果标注指南来源与更新日期；工具输出为科普性参考，不构成医学诊断、处方或治疗建议，请以面诊医生的意见为准。
              </p>
            </section>
            <section id="practice-info">
              <h2>执业信息</h2>
              <p>
                执业证号、执业机构与互联网医院备案等须院内报备后才可公开标注的信息，目前不在本页展示；待报备流程完成后将在此处公示。本页不虚构、不预填任何执业信息。
              </p>
            </section>
            <section id="feedback">
              <h2>疑问与反馈</h2>
              <p>
                对内容准确性有疑问，或发现工具输出与你的医嘱不一致，欢迎通过
                <Link href="/contact/">联系页</Link>
                留言；急重症请立即线下急诊，也可先阅读
                <Link href="/disclaimer/">免责声明与急重症警示</Link>。
              </p>
            </section>
          </div>
        </article>
      </main>
      <SiteFooter config={siteConfig} />
      </body>
    </html>
  );
}
