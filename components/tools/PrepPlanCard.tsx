"use client";
// 检查准备清单（肠镜/胃镜）：日期 + 类型 + 麻醉方式 → D-7 到检查日逐日清单。
// 计算与保存全部在浏览器本地；首次写入 localStorage 前弹出本地隐私提示。
import { useEffect, useRef, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";
import {
  buildPrepPlan,
  PANES_OPTIONS,
  PTYPE_OPTIONS,
  type PrepPlan,
} from "@/lib/tools/prep-plan";
import { Modal, ensureStorageAck, markStorageAck, readJson, removeKeys, saveJson } from "./shared";
import { track } from "@/lib/track";

const K_LAST = "gi:prep:last";
const K_CHECKS = "gi:prep:checks";

export default function PrepPlanCard({ s }: { s: UiStrings }) {
  const [pdate, setPdate] = useState("2027-06-10");
  const [ptype, setPtype] = useState<string>("肠镜");
  const [panes, setPanes] = useState<string>("普通");
  const [plan, setPlan] = useState<PrepPlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [cleared, setCleared] = useState(false);
  const [ackOpen, setAckOpen] = useState(false);
  const pending = useRef<Record<string, unknown> | null>(null);
  const dateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const last = readJson<{ pdate?: string; ptype?: string; panes?: string } | null>(K_LAST, null);
    if (last?.pdate) {
      setPdate(last.pdate);
      if (last.ptype) setPtype(last.ptype);
      if (last.panes) setPanes(last.panes);
    }
    setChecks(readJson<Record<string, boolean>>(K_CHECKS, {}));
  }, []);

  function persist(pairs: Record<string, unknown>) {
    if (!ensureStorageAck()) {
      pending.current = pairs;
      setAckOpen(true);
      return;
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

  function confirmAck() {
    markStorageAck();
    setAckOpen(false);
    if (pending.current) {
      for (const [k, v] of Object.entries(pending.current)) saveJson(k, v);
      pending.current = null;
    }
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

  return (
    <>
      <form data-tool="prep-plan" noValidate onSubmit={run}>
        <div className="fields">
          <div className="field">
            <label htmlFor="pp-pdate">{s.prep.dateLabel}</label>
            <input
              ref={dateRef}
              id="pp-pdate"
              name="pdate"
              data-tool-input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={s.prep.datePh}
              value={pdate}
              onChange={(e) => setPdate(e.target.value)}
            />
          </div>
          <div className="field">
            <label htmlFor="pp-ptype">{s.prep.typeLabel}</label>
            <select
              id="pp-ptype"
              name="ptype"
              data-tool-input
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
            <label htmlFor="pp-panes">{s.prep.panesLabel}</label>
            <select
              id="pp-panes"
              name="panes"
              data-tool-input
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
        <button type="submit" className="btn-primary" data-tool-run="run-prep">
          {s.prep.run}
        </button>
        {!error && !plan && !cleared ? <p className="hint">{s.prep.hint}</p> : null}
        {cleared ? (
          <p className="hint" role="status">
            {s.prep.clearDone}
          </p>
        ) : null}
      </form>
      <div className="result-zone" data-tool-output data-state={state} aria-live="polite">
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
              {plan.days.map((d) => {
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
            <p className="src">
              <strong>{s.prep.sourceTitle}：</strong>
              <a href={s.prep.sourceUrl} target="_blank" rel="noopener noreferrer">
                {s.prep.sourceUrlName}
              </a>{" "}
              · {s.prep.source}
            </p>
            <p className="privacy">{s.prep.privacy}</p>
            <button type="button" className="quiet" onClick={clearLocal}>
              {s.prep.clear}
            </button>
          </div>
        ) : null}
      </div>
      <Modal
        open={ackOpen}
        title={s.modal.storageTitle}
        body={s.modal.storageBody}
        okLabel={s.modal.storageOk}
        onOk={confirmAck}
      />
    </>
  );
}
