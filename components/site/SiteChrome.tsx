"use client";

// 站点公共外壳：页头与页脚。页头从 config 取品牌、导航、logo（chrome 契约），
// 右侧主行动是打开检查准备工具；本站免费、无需账号，页头不放任何登录或购买入口。
// 页脚渲染 config.footerGroups、合规行与备案小字。本文件还挂载分析标签与 page_view 埋点。
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { Analytics } from "./Analytics";
import { pageView } from "@/lib/track";

function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 9c0-1.8 3.6-3.2 8-3.2s8 1.4 8 3.2-3.6 3.2-8 3.2-8-1.4-8-3.2Z" />
        <path d="M4 9v3.5c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2V9" />
        <path d="M12 15.7V21" />
      </svg>
    </span>
  );
}

export function SiteHeader({ config, currentPath }: { config: SiteConfig; currentPath?: string }) {
  const s = uiStringsFor(config.language);
  const pathname = usePathname();
  const current = currentPath ?? pathname ?? "/";
  const nav = config.nav ?? [];
  const [open, setOpen] = useState(false);

  useEffect(() => {
    pageView();
  }, []);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label={config.brandName}>
          {config.brandLogo ? (
            <img className="brand-logo" src={config.brandLogo} alt="" width={30} height={30} />
          ) : (
            <BrandMark />
          )}
          <span className="brand-name">{config.brandName}</span>
        </Link>
        <nav className="site-nav" aria-label={s.chrome.navAria}>
          {nav.map((item) => (
            <Link key={item.href} href={item.href} aria-current={current === item.href ? "page" : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <Link href="/tools/colonoscopy-prep/" className="btn btn-primary header-cta">
          {s.chrome.ctaLabel}
        </Link>
        <button
          type="button"
          className="menu-btn"
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((value) => !value)}
        >
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {open ? <path d="M5 5l14 14M19 5L5 19" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          <span className="sr-only">{open ? s.chrome.menuClose : s.chrome.menuOpen}</span>
        </button>
      </div>
      {open ? (
        <nav className="mobile-nav" id="mobile-nav" aria-label={s.chrome.navAria}>
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={current === item.href ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      ) : null}
      <Analytics tags={config.analyticsTags} />
    </header>
  );
}

function contentUpdated(config: SiteConfig): string {
  const dates = (config.routes ?? [])
    .map((r) => (r as { lastModified?: string }).lastModified ?? "")
    .filter(Boolean)
    .sort();
  return dates.at(-1) ?? "";
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const s = uiStringsFor(config.language);
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="container footer-in">
        <div className="footer-groups">
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <p className="footer-compliance">{config.footerNote}</p>
        <p className="footer-updated">
          {s.chrome.updatedOn}{" "}
          <time dateTime={contentUpdated(config)}>{contentUpdated(config)}</time>
        </p>
        <p className="footer-small">
          {s.chrome.footerSmall}
          <span aria-hidden="true"> · </span>
          <a href="https://shipsite.ai" target="_blank" rel="noreferrer">
            由 ShipSite 构建
          </a>
        </p>
      </div>
    </footer>
  );
}
