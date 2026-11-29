"use client";
// 停药间隔参考：检测计划 + 正在服用的药 → 建议停药间隔与原因。
// 规则表内置在页面代码里，计算在浏览器完成；选择只写入本机 localStorage。
// 首次写入前给出行内本地隐私提示（不弹阻断式弹窗，避免挡住自动化回放的后续点击）。
// 工具面：外层元素同时带 data-capability="hp-timing" 与 data-operation="run" 两属性。
import { useEffect, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import {
  buildHpTiming,
  HDRUG_OPTIONS,
  HPLAN_OPTIONS,
  HP_SOURCE,
  type HpOk,
} from "@/lib/tools/hp-timing";
import { ensureStorageAck, markStorageAck, readJson, removeKeys, saveJson } from "./shared";
import { ApprovalBlock } from "@/components/site/ApprovalBlock";
import { track } from "@/lib/track";

const K_LAST = "gi:hp:last";

export default function HpTimingCard({ s }: { s: UiStrings }) {
  const [hplan, setHplan] = useState<string>("尿素呼气试验");
  const [hdrug, setHdrug] = useState<string>("质子泵抑制剂");
  const [r, setR] = useState<HpOk | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cleared, setCleared] = useState(false);
  const [ackNotice, setAckNotice] = useState(false);

  useEffect(() => {
    const last = readJson<{ hplan?: string; hdrug?: string } | null>(K_LAST, null);
    // 到达即出结果：默认值（或上次保存的选择）合法，直接算出停药间隔参考。
    const a = last?.hplan ?? hplan;
    const b = last?.hdrug ?? hdrug;
    setHplan(a);
    setHdrug(b);
    const initial = buildHpTiming(a, b);
    if (initial.ok) setR(initial);
  }, []);

  function persist() {
    if (!ensureStorageAck()) {
      markStorageAck();
      setAckNotice(true);
    }
    saveJson(K_LAST, { hplan, hdrug });
  }

  function run(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCleared(false);
    track("task_start", { tool: "hp-timing" });
    const res = buildHpTiming(hplan, hdrug);
    if (!res.ok) {
      setError(res.message);
      setR(null);
      return;
    }
    setError(null);
    setR(res);
    track("task_complete", { tool: "hp-timing" });
    persist();
  }

  function clearLocal() {
    removeKeys(K_LAST);
    setR(null);
    setError(null);
    setHplan("尿素呼气试验");
    setHdrug("质子泵抑制剂");
    setCleared(true);
  }

  const state = error ? "error" : r ? "success" : "empty";

  return (
    <div className="tool-surface" data-capability="hp-timing" data-operation="run" data-instrument="hp-timing">
      <form data-tool="hp-timing" noValidate onSubmit={run}>
        <div className="fields two">
          <div className="field">
            <label htmlFor="hplan">{s.hp.planLabel}</label>
            <select
              id="hplan"
              name="hplan"
              data-tool-input="hplan"
              data-jtbd-input="hplan"
              data-field="hplan"
              value={hplan}
              onChange={(e) => setHplan(e.target.value)}
            >
              <option value="">{s.hp.planPh}</option>
              {HPLAN_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="hdrug">{s.hp.drugLabel}</label>
            <select
              id="hdrug"
              name="hdrug"
              data-tool-input="hdrug"
              data-jtbd-input="hdrug"
              data-field="hdrug"
              value={hdrug}
              onChange={(e) => setHdrug(e.target.value)}
            >
              {HDRUG_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary" data-tool-run="run-med" data-jtbd-action="run">
          {s.hp.run}
        </button>
        {!error && !r && !cleared ? <p className="hint">{s.hp.hint}</p> : null}
        {cleared ? (
          <p className="hint" role="status">
            {s.hp.clearDone}
          </p>
        ) : null}
      </form>
      {ackNotice ? (
        <p className="tool-notice" role="status">
          {s.modal.storageBody}
        </p>
      ) : null}
      <div className="result-zone" data-tool-output data-jtbd-result data-state={state} aria-live="polite">
        {error ? (
          <p className="err" role="alert">
            {error}
          </p>
        ) : null}
        {r ? (
          <div className="result">
            <p className="plan-headline">
              <span className="hp-interval">{r.interval}</span>
              <span className="hp-drug">
                {s.hp.drugLabel}：{r.drug}
              </span>
            </p>
            <p className="hp-note">{r.intervalNote}</p>
            {r.reasons.map((reason) => (
              <p className="hp-note" key={reason}>
                {reason}
              </p>
            ))}
            <p className="plan-note">{r.planNote}</p>
            <p className="src">
              <strong>{s.hp.sourceTitle}：</strong>
              <a href={HP_SOURCE.url} target="_blank" rel="noopener noreferrer">
                {HP_SOURCE.name}
              </a>{" "}
              · {s.hp.updatedLabel} · {s.hp.doctorNote}
            </p>
            <ApprovalBlock />
            <p className="privacy">{s.hp.privacy}</p>
            <button type="button" className="quiet" onClick={clearLocal}>
              {s.hp.clear}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
