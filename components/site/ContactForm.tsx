"use client";
// 联系表单：发到本站自己的 Worker（/api/_site/contact），留言存进站点自己的 D1。
// 表单结构按合同：form[data-shipsite-contact] + email + message + 提交按钮 + 状态行。
import { useState, type FormEvent } from "react";
import type { UiStrings } from "@/lib/ui-strings";

type SendState = "idle" | "sending" | "sent" | "error";

export default function ContactForm({ s }: { s: UiStrings }) {
  const [state, setState] = useState<SendState>("idle");
  const [msg, setMsg] = useState("");

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    setState("sending");
    setMsg(s.contact.sending);
    try {
      const res = await fetch("/api/_site/contact", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          name: String(data.get("name") ?? "").trim(),
          email: String(data.get("email") ?? ""),
          message: String(data.get("message") ?? ""),
        }),
      });
      const out = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && out.ok !== false) {
        setState("sent");
        setMsg(s.contact.success);
        form.reset();
      } else {
        setState("error");
        setMsg(out.error ? `${s.contact.error}（${out.error}）` : s.contact.error);
      }
    } catch {
      setState("error");
      setMsg(s.contact.error);
    }
  }

  return (
    <form className="contact-form" data-shipsite-contact noValidate onSubmit={onSubmit}>
      <div className="form-field">
        <label htmlFor="cf-name">{s.contact.nameLabel}</label>
        <input id="cf-name" name="name" type="text" autoComplete="name" />
      </div>
      <div className="form-field">
        <label htmlFor="cf-email">{s.contact.emailLabel}</label>
        <input id="cf-email" name="email" type="email" autoComplete="email" />
      </div>
      <div className="form-field">
        <label htmlFor="cf-message">{s.contact.messageLabel}</label>
        <textarea id="cf-message" name="message" rows={6} />
      </div>
      <button className="btn-primary" type="submit" disabled={state === "sending"}>
        {state === "sending" ? s.contact.sending : s.contact.send}
      </button>
      <p
        data-shipsite-status
        role="status"
        aria-live="polite"
        className={`form-status${state === "error" ? " is-error" : ""}`}
      >
        {msg}
      </p>
      <p className="hint">{s.contact.privacy}</p>
    </form>
  );
}
