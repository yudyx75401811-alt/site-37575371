"use client";
// 检查准备清单（肠镜/胃镜）：日期 + 类型 + 麻醉方式 → D-7 到检查日逐日清单。
// 计算与保存全部在浏览器本地；首次写入 localStorage 前给出本地隐私提示（行内状态行，
// 不再弹阻断式弹窗：qa run_3a8adffc 里弹窗背板挡住了后续点击，造成 30 秒超时）。
// 刷新后除恢复表单外，还用同一套 buildPrepPlan 规则重建清单，兑现「下次打开页面还在」。
// 工具面：外层元素同时带 data-capability="prep-plan" 与 data-operation="run" 两属性。
import { useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import {
  buildPrepPlan,
  PANES_OPTIONS,
  PTYPE_OPTIONS,
  type PrepPlan,
  toISODate,
} from "@/lib/tools/prep-plan";
import { ensureStorageAck, markStorageAck, readJson, removeKeys, saveJson } from "./shared";
import { ApprovalBlock } from "@/components/site/ApprovalBlock";
import { track } from "@/lib/track";

const K_LAST = "gi:prep:last";
const K_CHECKS = "gi:prep:checks";

export default function PrepPlanCard({ s, compact = false }: { s: UiStrings; compact?: boolean }) {
  const [pdate, setPdate] = useState("2027-06-10");
  const [ptype, setPtype] = useState<string>("肠镜");
  const [panes, setPanes] = useState<string>("普通");
  const [plan, setPlan] = useState<PrepPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [cleared, setCleared] = useState(false);
  const [ackNotice, setAckNotice] = useState(false);
  const dateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const last = readJson<{ pdate?: string; ptype?: string; panes?: string } | null>(K_LAST, null);
    // 到达即出结果：上次保存的输入，否则默认值（默认日期已过则改为两周后），同一路径算出清单。
    const fallback =
      buildPrepPlan({ pdate, ptype, panes }).ok ? pdate : toISODate(new Date(Date.now() + 14 * 86400000));
    const start = { pdate: last?.pdate ?? fallback, ptype: last?.ptype ?? ptype, panes: last?.panes ?? panes };
    setPdate(start.pdate);
    setPtype(start.ptype);
    setPanes(start.panes);
    const initial = buildPrepPlan(start);
    if (initial.ok) setPlan(initial);
    setChecks(readJson<Record<string, boolean>>(K_CHECKS, {}));
  }, []);

  function persist(pairs: Record<string, unknown>) {
    // 首次写入前给出本地隐私提示；行内提示不阻断工具与自动化回放。
    if (!ensureStorageAck()) {
      markStorageAck();
      setAckNotice(true);
    }
    for (const [k, v] of Object.entries(pairs)) saveJson(k, v);
  }

  function run(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCleared(false);
    track("task_start", { tool: "prep-plan" });
    const r = buildPrepPlan({ pdate, ptype, panes });
    if (!r.ok) {
      setError(r.message);
      setPlan(null);
      if (r.message === s.prep.errEmptyDate || r.message === s.prep.errBadDate) {
        dateRef.current?.focus();
      }
      return;
    }
    setError(null);
    setPlan(r);
    track("task_complete", { tool: "prep-plan" });
    persist({ [K_LAST]: { pdate, ptype, panes } });
  }

  function toggleCheck(key: string) {
    const next = { ...checks, [key]: !checks[key] };
    setChecks(next);
    persist({ [K_CHECKS]: next });
  }

  function clearLocal() {
    removeKeys(K_LAST, K_CHECKS);
    setChecks({});
    setPlan(null);
    setError(null);
    setPdate("2027-06-10");
    setPtype("肠镜");
    setPanes("普通");
    setCleared(true);
  }

  const state = error ? "error" : plan ? "success" : "empty";

  // 首页紧凑模式：只展示最近一个待办日，完整逐日清单在工具页。
  const shownDays = compact && plan ? plan.days.slice(-1) : plan ? plan.days : [];
  return (
    <div className="tool-surface" data-capability="prep-plan" data-operation="run" data-instrument="prep-plan">
      <form data-tool="prep-plan" noValidate onSubmit={run}>
        <div className="fields">
          <div className="field">
            <label htmlFor="pdate">{s.prep.dateLabel}</label>
            <input
              ref={dateRef}
              id="pdate"
              name="pdate"
              data-tool-input="pdate"
              data-jtbd-input="pdate"
              data-field="pdate"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={s.prep.datePh}
              value={pdate}
              onChange={(e) => setPdate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="ptype">{s.prep.typeLabel}</label>
            <select
              id="ptype"
              name="ptype"
              data-tool-input="ptype"
              data-jtbd-input="ptype"
              data-field="ptype"
              value={ptype}
              onChange={(e) => setPtype(e.target.value)}
            >
              {PTYPE_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="panes">{s.prep.panesLabel}</label>
            <select
              id="panes"
              name="panes"
              data-tool-input="panes"
              data-jtbd-input="panes"
              data-field="panes"
              value={panes}
              onChange={(e) => setPanes(e.target.value)}
            >
              {PANES_OPTIONS.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button type="submit" className="btn-primary" data-tool-run="run-prep" data-jtbd-action="run">
          {s.prep.run}
        </button>
        {!error && !plan && !cleared ? <p className="hint">{s.prep.hint}</p> : null}
        {cleared ? (
          <p className="hint" role="status">
            {s.prep.clearDone}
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
        {plan ? (
          <div className="result">
            <p className="plan-headline">{plan.headline}</p>
            <p className="plan-typeline">{plan.typeLine}</p>
            {plan.pastWarning ? <p className="err plain">{s.prep.pastWarning}</p> : null}
            {plan.anesthesia ? (
              <p className="alert-note" role="note">
                <strong>{s.prep.anesthesiaTitle}</strong>
                {plan.anesthesia}
              </p>
            ) : null}
            <ol className="dayrail">
              {shownDays.map((d) => {
                const ck = `${d.fullDate}:${d.key}`;
                return (
                  <li className="dayrow" key={d.key}>
                    <div className="dayrow-head">
                      <span className="daylabel" aria-hidden="true">
                        {d.dLabel}
                      </span>
                      <time dateTime={d.fullDate}>
                        {d.fullDate}（{d.weekday}）
                      </time>
                      <span className="chip">{d.phase}</span>
                    </div>
                    <dl className="dayrow-body">
                      <div>
                        <dt>{s.prep.colFood}</dt>
                        <dd>{d.food}</dd>
                      </div>
                      <div>
                        <dt>{s.prep.colWater}</dt>
                        <dd>{d.water}</dd>
                      </div>
                      <div>
                        <dt>{s.prep.colPrep}</dt>
                        <dd>{d.prep}</dd>
                      </div>
                    </dl>
                    <label className="checkrow">
                      <input
                        type="checkbox"
                        checked={Boolean(checks[ck])}
                        onChange={() => toggleCheck(ck)}
                        aria-label={`${d.dLabel}（${d.fullDate}）：${s.prep.doneLabel}`}
                      />
                      <span aria-hidden="true">{s.prep.doneLabel}</span>
                    </label>
                  </li>
                );
              })}
            </ol>
            {compact ? (
              <p className="plan-more">
                <a href="/tools/colonoscopy-prep/">查看完整逐日清单（D-7 到检查日）→</a>
              </p>
            ) : (
            <>
            <p className="src">
              <strong>{s.prep.sourceTitle}：</strong>
              <a href={s.prep.sourceUrl} target="_blank" rel="noopener noreferrer">
                {s.prep.sourceUrlName}
              </a>{" "}
              · {s.prep.source}
            </p>
            <ApprovalBlock />
            <p className="privacy">{s.prep.privacy}</p>
            <button type="button" className="quiet" onClick={clearLocal}>
              {s.prep.clear}
            </button>
            </>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
