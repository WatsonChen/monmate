"use client";

import type { EventDTO } from "@monmate/types";
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { useTranslations } from "next-intl";

export function AdminNotificationsClient() {
  const t = useTranslations("adminNotifications");
  const [token, setToken] = useState("");
  const [events, setEvents] = useState<EventDTO[]>([]);
  const [eventId, setEventId] = useState("");
  const [message, setMessage] = useState("");
  const [content, setContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);

  useEffect(() => {
    setToken(window.localStorage.getItem("monmate.token") ?? "");
  }, []);

  useEffect(() => {
    if (!token) {
      return;
    }

    async function loadEvents() {
      const response = await apiFetch<EventDTO[]>("/events", { token });

      if (!response.success || !response.data) {
        setMessage(response.error?.message ?? t("loadFailed"));
        return;
      }

      setEvents(response.data);
      setEventId(response.data[0]?.id ?? "");
    }

    void loadEvents();
  }, [token, t]);

  async function submit() {
    if (!eventId) {
      setMessage(t("chooseFirst"));
      return;
    }

    setIsSubmitting(true);
    setMessage("");

    const response = await apiFetch<{ message: string }>(
      `/events/${eventId}/notifications/pre-event`,
      {
        method: "POST",
        token,
        body: JSON.stringify({ content })
      }
    );

    setIsSubmitting(false);
    setConfirmSubmit(false);
    setMessage(
      response.success
        ? response.data?.message ?? t("created")
        : response.error?.message ?? t("createFailed")
    );
  }

  const selectedEvent = events.find((event) => event.id === eventId);

  return (
    <>
      <div>
        <p className="text-sm font-bold text-orange">{t("eyebrow")}</p>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
      </div>

      {message ? (
        <section className="mt-5 rounded-lg border border-orange/20 bg-orange/10 p-4 text-sm font-semibold">
          {message}
        </section>
      ) : null}

      <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint/30">
            <Send size={20} />
          </span>
          <div>
            <h2 className="text-lg font-bold">{t("task.title")}</h2>
            <p className="text-sm text-charcoal/60">{t("task.desc")}</p>
          </div>
        </div>

        <label className="mt-5 block text-sm font-semibold">
          {t("event")}
          <select
            value={eventId}
            onChange={(event) => setEventId(event.target.value)}
            className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint"
          >
            {events.map((event) => (
              <option key={event.id} value={event.id}>
                {event.name}
              </option>
            ))}
          </select>
        </label>
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="mt-5 min-h-40 w-full rounded-lg border border-charcoal/15 bg-paper p-3 text-sm outline-none focus:border-mint"
          placeholder={t("placeholder")}
        />
        <button
          type="button"
          disabled={!token || !eventId || isSubmitting}
          onClick={() => setConfirmSubmit(true)}
          className="mt-4 flex h-11 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-charcoal/25"
        >
          <Send size={18} />
          {isSubmitting ? t("creating") : t("create")}
        </button>
      </section>

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/30 p-6">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{t("confirm.title")}</h2>
            <p className="mt-2 text-sm text-charcoal/70">
              {t("confirm.body", { name: selectedEvent?.name ?? t("confirm.thisEvent") })}
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmSubmit(false)}
                className="flex-1 rounded-lg border border-charcoal/15 py-2.5 text-sm font-semibold">{t("confirm.cancel")}</button>
              <button type="button" disabled={isSubmitting} onClick={submit}
                className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-white disabled:opacity-40">
                {isSubmitting ? t("creating") : t("confirm.send")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}