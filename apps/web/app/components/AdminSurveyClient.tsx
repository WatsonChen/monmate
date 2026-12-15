"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { apiFetch } from "../lib/api";
import { Send, Plus, Trash2, ClipboardList } from "lucide-react";
import { DotsLoading } from "./DotsLoading";
import { LogoSpinner } from "./LogoSpinner";

type Question = { id?: string; question: string; type: string; options: string[]; order: number };
type Survey = { id: string; title: string; sentAt: string | null; questions: Question[] };
type EventSummary = { id: string; name: string; endAt: string | null };

export function AdminSurveyClient({ initialEventId }: { initialEventId?: string }) {
  const t = useTranslations("adminSurvey");
  const locale = useLocale();
  const [token, setToken] = useState("");
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [selectedId, setSelectedId] = useState(initialEventId ?? "");
  const [survey, setSurvey] = useState<Survey | null>(null);
  const [loading, setLoading] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [confirmSend, setConfirmSend] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const tok = window.localStorage.getItem("monmate.token") ?? "";
    setToken(tok);
    if (!tok) return;
    void apiFetch<EventSummary[]>("/events", { token: tok }).then((res) => {
      if (res.success && res.data) {
        const fetchedEvents = res.data;
        setEvents(fetchedEvents);
        // /events is sorted by start date (latest first) — default to the
        // most recent event unless one was already requested via URL.
        setSelectedId((current) => current || fetchedEvents[0]?.id || "");
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedId || !token) return;
    setLoading(true);
    setSurvey(null);
    setMessage("");
    void apiFetch<Survey>(`/events/${selectedId}/survey`, { token }).then((res) => {
      setLoading(false);
      if (res.success && res.data) {
        setSurvey(res.data);
        setTitle(res.data.title);
        setQuestions(res.data.questions);
      } else {
        setMessage(res.error?.message ?? t("loadFailed"));
      }
    });
  }, [selectedId, token, t]);

  async function save() {
    if (!selectedId) return;
    setSaving(true);
    const res = await apiFetch<Survey>(`/events/${selectedId}/survey`, {
      method: "PUT",
      token,
      body: JSON.stringify({ title, questions: questions.map((q, i) => ({ ...q, order: i + 1 })) })
    });
    setSaving(false);
    if (res.success && res.data) { setSurvey(res.data); setMessage(t("saved")); }
    else setMessage(res.error?.message ?? t("saveFailed"));
  }

  async function sendSurvey() {
    if (!selectedId) return;
    setSending(true);
    const res = await apiFetch<{ sent: number; failed: number }>(`/events/${selectedId}/survey/send`, {
      method: "POST",
      token
    });
    setSending(false);
    setConfirmSend(false);
    if (!res.success || !res.data) { setMessage(res.error?.message ?? t("sendFailed")); return; }
    setMessage(t("sentTo", { count: res.data.sent }));
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, { question: "", type: "text", options: [], order: prev.length + 1 }]);
  }

  function removeQuestion(index: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  }

  function updateQuestion(index: number, updates: Partial<Question>) {
    setQuestions((prev) => prev.map((q, i) => i === index ? { ...q, ...updates } : q));
  }

  const selectedEvent = events.find((e) => e.id === selectedId);
  const hoursUntilAutoSend = selectedEvent?.endAt
    ? Math.round((new Date(selectedEvent.endAt).getTime() + 3 * 60 * 60 * 1000 - Date.now()) / (1000 * 60 * 60))
    : null;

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
            className="mt-2 h-10 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint accent-orange"
          >
            <option value="">{t("pleaseChoose")}</option>
            {events.map((ev) => <option key={ev.id} value={ev.id}>{ev.name}</option>)}
          </select>
        </label>
      </section>

      {!selectedId && (
        <section className="mt-4 rounded-lg border border-dashed border-charcoal/15 bg-white p-10 text-center">
          <ClipboardList size={36} className="mx-auto mb-3 text-charcoal/25" />
          <p className="text-sm font-semibold text-charcoal/50">{t("emptyHint")}</p>
        </section>
      )}

      {selectedId && loading && (
        <section className="mt-4 flex items-center justify-center rounded-lg border border-charcoal/10 bg-white py-14">
          <LogoSpinner size={80} />
        </section>
      )}

      {message && (
        <div className="mt-4 rounded-lg border border-mint/30 bg-mint/10 p-3 text-sm font-semibold">{message}</div>
      )}

      {survey && (
        <>
          <section className="mt-4 rounded-lg border border-charcoal/10 bg-white p-5">
            <label className="text-sm font-semibold">
              {t("surveyTitle")}
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-2 h-10 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint"
              />
            </label>
          </section>

          <section className="mt-4 space-y-3">
            {questions.map((q, i) => (
              <div key={i} className="rounded-lg border border-charcoal/10 bg-white p-4">
                <div className="flex items-start gap-2">
                  <div className="flex-1 space-y-2">
                    <input
                      value={q.question}
                      onChange={(e) => updateQuestion(i, { question: e.target.value })}
                      placeholder={t("questionN", { n: i + 1 })}
                      className="h-9 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint"
                    />
                    <select
                      value={q.type}
                      onChange={(e) => updateQuestion(i, { type: e.target.value })}
                      className="h-9 rounded-lg border border-charcoal/15 bg-paper px-2 text-xs outline-none"
                    >
                      <option value="text">{t("type.text")}</option>
                      <option value="rating">{t("type.rating")}</option>
                      <option value="choice">{t("type.choice")}</option>
                    </select>
                  </div>
                  <button type="button" onClick={() => removeQuestion(i)} className="text-charcoal/30 hover:text-red-500">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </section>

          <button
            type="button"
            onClick={addQuestion}
            className="mt-3 flex h-9 items-center gap-2 rounded-lg border border-dashed border-charcoal/20 px-3 text-xs font-semibold text-charcoal/50"
          >
            <Plus size={14} /> {t("addQuestion")}
          </button>

          <div className="mt-4 flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void save()}
              className="flex h-10 items-center gap-2 rounded-lg bg-mint/30 px-4 text-sm font-bold text-charcoal disabled:opacity-40"
            >
              {saving ? <>{t("saving")}<DotsLoading /></> : t("save")}
            </button>
            <button
              type="button"
              onClick={() => setConfirmSend(true)}
              className="flex h-10 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white"
            >
              <Send size={14} /> {t("sendManual")}
            </button>
          </div>

          {hoursUntilAutoSend !== null && hoursUntilAutoSend > 0 && (
            <p className="mt-3 text-xs text-charcoal/50">
              {t("autoSend", { hours: hoursUntilAutoSend })}
            </p>
          )}
          {survey.sentAt && (
            <p className="mt-2 text-xs text-charcoal/50">
              {t("lastSent", { date: new Date(survey.sentAt).toLocaleString(locale) })}
            </p>
          )}
        </>
      )}

      {confirmSend && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/30 p-6">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{t("confirm.title")}</h2>
            <p className="mt-2 text-sm text-charcoal/70">
              {t("confirm.body")}
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmSend(false)}
                className="flex-1 rounded-lg border border-charcoal/15 py-2.5 text-sm font-semibold">{t("confirm.cancel")}</button>
              <button type="button" disabled={sending} onClick={() => void sendSurvey()}
                className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-white disabled:opacity-40">
                {sending ? <>{t("confirm.sending")}<DotsLoading /></> : t("confirm.send")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
