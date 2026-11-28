"use client";
// 首屏准备卡：三个工具作为三段任务切换，同一张卡里一次只显示一个面板。
// 标签与状态字全部来自 uiStringsFor(config.language) 传入的字表。
import { useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import PrepPlanCard from "./PrepPlanCard";
import HpTimingCard from "./HpTimingCard";
import GutJournalCard from "./GutJournalCard";

type Tab = "prep" | "hp" | "journal";

export default function HomeToolPanel({ s }: { s: UiStrings }) {
  const [tab, setTab] = useState<Tab>("prep");
  const tabs: { id: Tab; label: string }[] = [
    { id: "prep", label: s.prep.tab },
    { id: "hp", label: s.hp.tab },
    { id: "journal", label: s.journal.tab },
  ];
  return (
    <div className="home-tools">
      <div className="mode-tabs home-mode-tabs" role="tablist" aria-label={s.chrome.tabsLabel}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={`home-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls="home-tool-panel"
            className={tab === t.id ? "is-active" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div
        id="home-tool-panel"
        role="tabpanel"
        aria-labelledby={`home-tab-${tab}`}
        className="home-tool-panel"
      >
        {tab === "prep" ? <PrepPlanCard s={s} /> : null}
        {tab === "hp" ? <HpTimingCard s={s} /> : null}
        {tab === "journal" ? <GutJournalCard s={s} /> : null}
      </div>
    </div>
  );
}
