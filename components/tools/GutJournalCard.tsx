"use client";
// 排便日记：日期 + 布里斯托型别 + 饮食 → 记录列表、统计与《面诊沟通摘要单》导出。
// 记录只写入本机 localStorage；首次写入前与导出前都给出行内明文提示（不再弹阻断式
// 弹窗：qa run_3a8adffc 里首次写入弹窗的背板挡住了 .journal-actions 的点击，导出
// 30 秒超时）。导出按钮点击后提示与下载同一次点击内完成，Chromium/WebKit 均真实落盘。
// 工具面：外层元素同时带 data-capability="gut-journal" 与 data-operation="run" 两属性。
import { useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import {
  addEntry,
  BRISTOL_OPTIONS,
  buildSummaryHtml,
  JOURNAL_SOURCE,
  shortType,
  summarize,
  type JournalEntry,
} from "@/lib/tools/gut-journal";
import { toISODate } from "@/lib/tools/prep-plan";
import {
  Modal,
  ensureStorageAck,
  fmt,
  markStorageAck,
  readJson,
  removeKeys,
  saveJson,
} from "./shared";
import { ApprovalBlock } from "@/components/site/ApprovalBlock";
import { track } from "@/lib/track";

const K_ENTRIES = "gi:journal:entries";

export default function GutJournalCard({ s }: { s: UiStrings }) {
  const [ddate, setDdate] = useState("");
  const [dbr, setDbr] = useState<string>("未记录");
  const [ddiet, setDdiet] = useState("");
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [ackNotice, setAckNotice] = useState(false);
  const [exportNotice, setExportNotice] = useState(false);
  const [modal, setModal] = useState<null | "wipe">(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const hydrated = useRef(false);

  useEffect(() => {
    setEntries(readJson<JournalEntry[]>(K_ENTRIES, []));
    if (!ddate) setDdate(toISODate(new Date()));
    hydrated.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function persistList(list: JournalEntry[]) {
    if (!ensureStorageAck()) {
      markStorageAck();
      setAckNotice(true);
    }
    saveJson(K_ENTRIES, list);
  }

  function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNote(null);
    track("task_start", { tool: "gut-journal" });
    const res = addEntry(entries, { ddate, dbr, ddiet });
    if (!res.ok) {
      setError(res.message);
      if (res.message === s.journal.errEmptyDate || res.message === s.journal.errBadDate) {
        dateRef.current?.focus();
      }
      return;
    }
    setError(null);
    setEntries(res.list);
    setDdiet("");
    track("task_complete", { tool: "gut-journal", entries: res.list.length });
    persistList(res.list);
  }

  function doExport() {
    // 导出前先展示本地隐私提示（行内，立即可见），同一次点击内完成下载；
    // 文件在浏览器本地生成，全程零网络请求。
    track("export", { tool: "gut-journal", format: "html" });
    setExportNotice(true);
    const html = buildSummaryHtml(entries, toISODate(new Date()));
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "面诊沟通摘要单.html";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  function confirmWipe() {
    setModal(null);
    removeKeys(K_ENTRIES);
    setEntries([]);
    setNote(s.journal.wipe);
  }

  function deleteRow(addedAt: number) {
    const next = entries.filter((e) => e.addedAt !== addedAt);
    setEntries(next);
    persistList(next);
  }

  const sum = summarize(entries);
  const state = entries.length > 0 ? "success" : error ? "error" : "empty";

  return (
    <div className="tool-surface" data-capability="gut-journal" data-operation="run">
      <form data-tool="gut-journal" noValidate onSubmit={add}>
        <div className="fields">
          <div className="field">
            <label htmlFor="gj-ddate">{s.journal.dateLabel}</label>
            <input
              ref={dateRef}
              id="gj-ddate"
              name="ddate"
              data-tool-input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={s.journal.datePh}
              value={ddate}
              onChange={(e) => setDdate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="gj-dbr">{s.journal.typeLabel}</label>
            <select
              id="gj-dbr"
              name="dbr"
              data-tool-input
              value={dbr}
              onChange={(e) => setDbr(e.target.value)}
            >
              {BRISTOL_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="field wide">
            <label htmlFor="gj-ddiet">{s.journal.dietLabel}</label>
            <textarea
              id="gj-ddiet"
              name="ddiet"
              data-tool-input
              rows={2}
              placeholder={s.journal.dietPh}
              value={ddiet}
              onChange={(e) => setDdiet(e.target.value)}
            />
          </div>
        </div>
        <button type="submit" className="btn-primary" data-tool-run="run-diary">
          {s.journal.run}
        </button>
        {!error && entries.length === 0 && !note ? <p className="hint">{s.journal.hint}</p> : null}
        {note ? (
          <p className="hint" role="status">
            {note}
          </p>
        ) : null}
      </form>
      {ackNotice ? (
        <p className="tool-notice" role="status">
          {s.modal.storageBody}
        </p>
      ) : null}
      <div className="result-zone" data-tool-output data-state={state} aria-live="polite">
        {error ? (
          <p className="err" role="alert">
            {error}
          </p>
        ) : null}
        {entries.length === 0 && !error ? <p className="hint">{s.journal.empty}</p> : null}
        {entries.length > 0 ? (
          <div className="result">
            <p className="stat-line">{fmt(s.journal.statsLine, { n: entries.length })}</p>
            <div className="dist">
              <span className="chip">
                {s.journal.rangeLabel}：{sum.from} 至 {sum.to}
              </span>
              {sum.distribution.map((d) => (
                <span className="chip" key={d.type}>
                  {fmt(s.journal.distLine, { t: shortType(d.type), n: d.count })}
                </span>
              ))}
            </div>
            <ul className="journal-list">
              {entries.map((e) => (
                <li className="journal-row" key={e.addedAt}>
                  <time dateTime={e.date}>{e.date}</time>
                  <span className="chip">{e.br}</span>
                  <span className="diet">{e.diet || "—"}</span>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => deleteRow(e.addedAt)}
                    aria-label={`${s.journal.delete}：${e.date}`}
                  >
                    {s.journal.delete}
                  </button>
                </li>
              ))}
            </ul>
            {exportNotice ? (
              <p className="tool-notice" role="status">
                {s.modal.exportTitle}：{s.modal.exportBody}
              </p>
            ) : null}
            <div className="journal-actions">
              <button type="button" className="btn-secondary" onClick={doExport}>
                {s.journal.exportBtn}
              </button>
              <button type="button" className="quiet" onClick={() => setModal("wipe")}>
                {s.journal.wipe}
              </button>
            </div>
            <p className="src">
              <strong>{s.journal.sourceTitle}：</strong>
              <a href={JOURNAL_SOURCE.url} target="_blank" rel="noopener noreferrer">
                {JOURNAL_SOURCE.name}
              </a>{" "}
              · {s.journal.updatedLabel}
            </p>
            <ApprovalBlock />
            <p className="privacy">{s.journal.privacy}</p>
          </div>
        ) : null}
      </div>
      <Modal
        open={modal === "wipe"}
        title={s.modal.wipeTitle}
        body={s.modal.wipeBody}
        okLabel={s.modal.wipeOk}
        onOk={confirmWipe}
        cancelLabel={s.modal.wipeCancel}
        onCancel={() => setModal(null)}
      />
    </div>
  );
}
