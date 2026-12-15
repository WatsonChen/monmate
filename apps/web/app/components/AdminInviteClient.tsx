"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { apiFetch } from "../lib/api";
import { Send } from "lucide-react";

type EventSummary = { id: string; name: string; slug: string };

export function AdminInviteClient() {
  const t = useTranslations("adminInvite");
  const [token, setToken] = useState("");
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [template, setTemplate] = useState<"with-registration" | "without-registration">("without-registration");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null);
  const [message, setMessage] = useState("");
  const [confirmSend, setConfirmSend] = useState(false);

  useEffect(() => {
    const tok = window.localStorage.getItem("monmate.token") ?? "";
    setToken(tok);
    if (!tok) return;
    void apiFetch<EventSummary[]>("/events", { token: tok }).then((res) => {
      if (res.success && res.data) setEvents(res.data);
    });
  }, []);

  async function sendInvites() {
    if (!selectedId) { setMessage(t("chooseFirst")); return; }
    setSending(true);
    setMessage("");
    setResult(null);
    const res = await apiFetch<{ sent: number; failed: number }>(`/events/${selectedId}/invite`, {
      method: "POST",
      token,
      body: JSON.stringify({ template })
    });
    setSending(false);
    setConfirmSend(false);
    if (!res.success || !res.data) { setMessage(res.error?.message ?? t("sendFailed")); return; }
    setResult(res.data);
  }

  const selectedEvent = events.find((e) => e.id === selectedId);

  const TEMPLATES = [
    {
      id: "without-registration" as const,
      label: t("tpl.without.label"),
      desc: t("tpl.without.desc")
    },
    {
      id: "with-registration" as const,
      label: t("tpl.with.label"),
      desc: t("tpl.with.desc")
    }
  ];

  return (
    <div>
      <p className="text-sm font-bold text-orange">{t("eyebrow")}</p>
      <h1 className="text-2xl font-bold">{t("title")}</h1>

      <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
        <label className="text-sm font-semibold">
          {t("chooseEvent")}
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="mt-2 h-10 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint"
          >
            <option value="">{t("pleaseChoose")}</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
          </select>
        </label>
      </section>

      <section className="mt-4 rounded-lg border border-charcoal/10 bg-white p-5">
        <p className="text-sm font-semibold">{t("chooseTemplate")}</p>
        <div className="mt-3 space-y-3">
          {TEMPLATES.map((tpl) => (
            <label
              key={tpl.id}
              className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${
                template === tpl.id ? "border-orange bg-orange/5" : "border-charcoal/15"
              }`}
            >
              <input
                type="radio"
                name="template"
                value={tpl.id}
                checked={template === tpl.id}
                onChange={() => setTemplate(tpl.id)}
                className="mt-0.5"
              />
              <div>
                <p className="text-sm font-bold">{tpl.label}</p>
                <p className="mt-0.5 text-xs text-charcoal/60">{tpl.desc}</p>
              </div>
            </label>
          ))}
        </div>
      </section>

      <section className="mt-4 rounded-lg border border-charcoal/10 bg-white p-5">
        <p className="mb-2 text-sm font-semibold">{t("previewTitle")}</p>
        <p className="mb-2 text-xs text-charcoal/50">{t("previewNote")}</p>
        <div className="rounded-lg bg-charcoal/5 p-3 text-xs text-charcoal/70">
          {template === "without-registration" ? t("sample.without") : t("sample.with")}
        </div>
      </section>

      {message && (
        <div className="mt-3 rounded-lg border border-orange/20 bg-orange/10 p-3 text-sm">{message}</div>
      )}
      {result && (
        <div className="mt-3 rounded-lg border border-green-200 bg-green-50 p-3 text-sm font-semibold text-green-800">
          {t("result", { sent: result.sent, failed: result.failed })}
        </div>
      )}

      <button
        type="button"
        disabled={!selectedId || sending}
        onClick={() => setConfirmSend(true)}
        className="mt-4 flex h-11 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40"
      >
        <Send size={16} />
        {sending ? t("sending") : t("send")}
      </button>

      {confirmSend && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/30 p-6">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{t("confirm.title")}</h2>
            <p className="mt-2 text-sm text-charcoal/70">
              {t("confirm.body", { name: selectedEvent?.name ?? t("confirm.thisEvent") })}
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmSend(false)}
                className="flex-1 rounded-lg border border-charcoal/15 py-2.5 text-sm font-semibold">{t("confirm.cancel")}</button>
              <button type="button" disabled={sending} onClick={() => void sendInvites()}
                className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-white disabled:opacity-40">
                {sending ? t("sending") : t("confirm.send")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
