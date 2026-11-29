"use client";
// 工具共用的小件：localStorage 存取、占位符替换、P26 要求的本地提示/导出提示/清空确认弹窗。
import { useEffect, useRef } from "react";

export const STORAGE_ACK = "gi:storage-ack";

export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, k: string) => String(vars[k] ?? ""));
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeKeys(...keys: string[]): void {
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      /* 忽略：隐私模式下写入本就不可用 */
    }
  }
}

// P26：首次写入本地前必须弹出本地隐私提示；确认后写入 gi:storage-ack=1。
export function ensureStorageAck(): boolean {
  try {
    return localStorage.getItem(STORAGE_ACK) === "1";
  } catch {
    return false;
  }
}

export function markStorageAck(): void {
  try {
    localStorage.setItem(STORAGE_ACK, "1");
  } catch {
    /* 忽略 */
  }
}

type ModalProps = {
  open: boolean;
  title: string;
  body: string;
  okLabel: string;
  onOk: () => void;
  cancelLabel?: string;
  onCancel?: () => void;
};

export function Modal({ open, title, body, okLabel, onOk, cancelLabel, onCancel }: ModalProps) {
  const okRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") (onCancel ?? onOk)();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onOk, onCancel]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={() => (onCancel ?? onOk)()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <h2>{title}</h2>
        <p>{body}</p>
        <div className="modal-actions">
          {cancelLabel ? (
            <button type="button" className="btn-secondary" onClick={onCancel}>
              {cancelLabel}
            </button>
          ) : null}
          <button type="button" ref={okRef} className="btn-primary" onClick={onOk}>
            {okLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
