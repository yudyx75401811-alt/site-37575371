// 页面共用的小件：跳转链接、带链接的正文渲染、区块内容（步骤/条目/数据表）、
// CTA 行与 FAQ 的逐字渲染。每个页面的骨架由它自己的页面组件负责；这里只放渲染件，不放布局。
import Link from "next/link";
import type { ReactNode } from "react";
import { siteConfig as config } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageCta, PageSection } from "@/lib/content";

export function SkipLink({ label, target = "main" }: { label: string; target?: string }) {
  return (
    <a className="skip-link" href={`#${target}`}>
      {label}
    </a>
  );
}

// 批准稿正文里的 [文字](链接) 渲染成真链接；站外链接新窗口打开，站内链接走站内路由。
// 真实撰稿人署名：页面署名与结构化数据 author（Person 何亮医师）一致；发布方仍是机构。
// 站内既有的医师身份写法是「何亮医师」（核准块、执业信息页），此处沿用，不新造资质。
export function AuthorByline({ className }: { className?: string }) {
  return (
    <p className={className ? `doc-byline ${className}` : "doc-byline"}>
      撰稿：<strong>何亮医师</strong>
      <span className="byline-sep" aria-hidden="true">
        ·
      </span>
      发布：胃肠道健康知识
    </p>
  );
}

export function RichText({ text }: { text: string }): ReactNode {
  const parts = text.split(/(\[[^\]]*\]\([^)]*\))/g);
  return (
    <>
      {parts.map((part, i) => {
        const m = /^\[([^\]]*)\]\(([^)]*)\)$/.exec(part);
        if (!m) return <span key={i}>{part}</span>;
        const href = m[2];
        // [数字](链接) 是文末参考文献的角标：渲染成上标引注，点击打开原文。
        if (/^\d{1,2}$/.test(m[1])) {
          return (
            <sup key={i} className="cite">
              <a href={href} target="_blank" rel="noopener noreferrer">
                [{m[1]}]
              </a>
            </sup>
          );
        }
        if (/^https?:\/\//i.test(href)) {
          return (
            <a key={i} href={href} target="_blank" rel="noopener noreferrer">
              {m[1]}
            </a>
          );
        }
        return (
          <Link key={i} href={href}>
            {m[1]}
          </Link>
        );
      })}
    </>
  );
}

// 数据表：批准稿 table（caption/columns/rows/lastCheckedAt）逐字渲染；核查日期在表旁只标一次。
type PageTable = NonNullable<PageSection["table"]>;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function DataTable({ table }: { table: PageTable }) {
  const rows = table.rows ?? [];
  // 行里带 sourceUrl 的表（停药间隔、布里斯托对照）在核查日期旁给出原文链接，
  // 让「核查日期」始终伴着可点开的外部来源，而不是一句无法求证的话。
  const sourceUrl = rows.find((r) => r.sourceUrl)?.sourceUrl;
  return (
    <figure className="tablewrap">
      <div className="table-scroll">
        <table className="doc-table">
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {table.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.cells.map((cell, j) => (
                  <td key={j}>
                    <RichText text={String(cell)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sourceUrl || table.lastCheckedAt ? (
        <figcaption className="doc-meta">
          {sourceUrl ? (
            <>
              {uiStringsFor(config.language).figures.tableSourceLabel}
              {"："}
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                {hostOf(sourceUrl)}
              </a>
              {"　"}
            </>
          ) : null}
          {table.lastCheckedAt ? (
            <>
              核查日期{" "}
              <time dateTime={String(table.lastCheckedAt).slice(0, 10)}>
                {String(table.lastCheckedAt).slice(0, 10)}
              </time>
            </>
          ) : null}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function SectionBody({
  sec,
  wide = false,
  lead,
  after,
  itemsTable = false,
  bandCols,
}: {
  sec: PageSection;
  wide?: boolean;
  lead?: ReactNode;
  after?: ReactNode;
  itemsTable?: boolean;
  bandCols?: readonly string[];
}) {
  return (
    <div className="sec-body">
      {sec.body ? (
        <div className="prose">
          <RichText text={sec.body} />
        </div>
      ) : null}
      {lead}
      {sec.steps?.length ? (
        <ol className="steps">
          {sec.steps.map((st, i) => (
            <li key={i}>
              <h3>{st.title}</h3>
              <p>
                <RichText text={st.body} />
              </p>
            </li>
          ))}
        </ol>
      ) : null}
      {itemsTable && sec.items?.length ? (
        <div className="tablewrap band-table">
          <div className="table-scroll">
            <table className="doc-table">
              <thead>
                <tr>
                  <th scope="col">{bandCols?.[0]}</th>
                  <th scope="col">{bandCols?.[1]}</th>
                </tr>
              </thead>
              <tbody>
                {sec.items.map((it, i) => (
                  <tr key={i}>
                    <th scope="row">{it.title}</th>
                    <td>
                      <RichText text={it.body} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : !itemsTable && sec.items?.length ? (
        <ul className={sec.id === "limits" || sec.items.length < 3 ? "items-list" : "items-grid"}>
          {sec.items.map((it, i) => (
            <li key={i} className="item">
              <h3>{it.title}</h3>
              <p>
                <RichText text={it.body} />
              </p>
            </li>
          ))}
        </ul>
      ) : null}
      {sec.table ? <DataTable table={sec.table} /> : null}
      {sec.references?.length ? (
        <ol className="refs">
          {sec.references.map((r) => (
            <li key={r.url}>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                {r.label}
              </a>
              {r.note ? <span className="ref-note">（{r.note}）</span> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {after}
    </div>
  );
}

// 区块的统一骨架：普通区块 = 标题在上、内容在下（纯文字区块收窄成居中阅读栏，标题与正文同栏）；
// 警示带区块 = 全宽色带，≥2 条条目时渲染成表格（既是扫描锚点也更好读）。
export function ContentSection({
  sec,
  band = false,
  lead,
  after,
}: {
  sec: PageSection;
  band?: boolean;
  lead?: ReactNode;
  after?: ReactNode;
}) {
  if (band) {
    const s = uiStringsFor(config.language);
    const cols = [s.figures.bandColWhen, s.figures.bandColNote] as const;
    return (
      <div className="band-wrap" id={sec.id}>
        <section className="band-warn">
          <h2>{sec.title}</h2>
          <SectionBody sec={sec} lead={lead} itemsTable={(sec.items?.length ?? 0) >= 2} bandCols={cols} />
        </section>
      </div>
    );
  }
  const narrow = !(sec.items?.length || sec.steps?.length || sec.table || sec.references?.length);
  return (
    <section className={`container sec${narrow ? " sec-narrow" : ""} sec-${sec.id}`} id={sec.id}>
      <h2>{sec.title}</h2>
      <SectionBody sec={sec} lead={lead} after={after} />
    </section>
  );
}

// CTA 行：默认全部渲染成安静链接（首屏与工具页不与工具的主按钮抢主色）；
// buttons=true 时 primary 渲染成实心主按钮（定价这类没有工具主按钮的页面用）。
export function CtaRow({ ctas, buttons = false }: { ctas: readonly PageCta[]; buttons?: boolean }) {
  if (!ctas?.length) return null;
  return (
    <div className="cta-row">
      {ctas.map((c) => {
        const key = `${c.href} ${c.label}`;
        if (buttons && c.primary) {
          return (
            <Link key={key} className="btn-primary" href={c.href}>
              {c.label}
            </Link>
          );
        }
        return (
          <Link key={key} className="quiet" href={c.href}>
            {c.label}
          </Link>
        );
      })}
    </div>
  );
}

export function FaqBlock({
  title,
  faq,
  lead,
}: {
  title: string;
  faq: readonly { question: string; answer: string }[];
  lead?: ReactNode;
}) {
  if (!faq.length) return null;
  return (
    <section className="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">{title}</h2>
      {lead}
      <div className="faq-list">
        {faq.map((f, i) => (
          <div className="faq-item" key={i}>
            <h3>{f.question}</h3>
            <p>
              <RichText text={f.answer} />
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
