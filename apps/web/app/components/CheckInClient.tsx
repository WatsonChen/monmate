"use client";

import type { CheckInResultDTO } from "@monmate/types";
import Link from "next/link";
import {
  Check,
  Keyboard,
  QrCode,
  Search,
  XCircle
} from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { apiFetch } from "../lib/api";
import { BrandLogo } from "./BrandLogo";
import { DotsLoading } from "./DotsLoading";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SuccessCracker } from "./SuccessCracker";

type Method = "qr" | "manual";

const statusCopy = {
  SUCCESS: {
    titleKey: "statusSuccess",
    tone: "bg-mint/25 border-mint text-charcoal",
    icon: Check
  },
  ALREADY_CHECKED_IN: {
    titleKey: "statusAlready",
    tone: "bg-orange/10 border-orange/30 text-charcoal",
    icon: Check
  },
  NOT_FOUND: {
    titleKey: "statusNotFound",
    tone: "bg-orange/10 border-orange/30 text-charcoal",
    icon: Search
  },
  INVALID: {
    titleKey: "statusInvalid",
    tone: "bg-red-50 border-red-200 text-red-900",
    icon: XCircle
  },
  // 工作人員現場報到不受開放時間限制，此狀態實際上不會出現，僅為型別完整性保留
  NOT_STARTED: {
    titleKey: "statusNotStarted",
    tone: "bg-orange/10 border-orange/30 text-charcoal",
    icon: XCircle
  }
} as const;

type CheckInClientProps = {
  initialEventId?: string;
  eventName?: string;
  eventLocation?: string | null;
  allowEventIdInput?: boolean;
};

export function CheckInClient({
  initialEventId = "",
  eventName,
  eventLocation,
  allowEventIdInput = false
}: CheckInClientProps) {
  const t = useTranslations("checkin");
  const format = useFormatter();
  const formatTime = (value: string) => format.dateTime(new Date(value), { dateStyle: "short", timeStyle: "medium" });
  const [eventId, setEventId] = useState(initialEventId);
  const [method, setMethod] = useState<Method>("qr");
  const [credential, setCredential] = useState("");
  const [result, setResult] = useState<CheckInResultDTO | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitCheckIn() {
    setIsSubmitting(true);
    setError("");
    setResult(null);

    const path =
      method === "qr"
        ? `/events/${eventId}/check-in/qr`
        : `/events/${eventId}/check-in/manual`;
    const body =
      method === "qr" ? { qrToken: credential } : { checkInCode: credential };

    try {
      const response = await apiFetch<CheckInResultDTO>(path, {
        method: "POST",
        body: JSON.stringify(body)
      });

      if (!response.success || !response.data) {
        setError(response.error?.message ?? t("errFailed"));
        return;
      }

      setResult(response.data);
      setCredential("");
    } catch {
      setError(t("errNetwork"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const ResultIcon = result ? statusCopy[result.status].icon : null;
  const isSuccess = result?.status === "SUCCESS";

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <BrandLogo
          variant="horizontal"
          className="h-14 w-40 object-contain object-left"
        />
        <div className="flex items-center gap-2">
          <LanguageSwitcher className="h-9" />
          <span className="rounded-full bg-mint/30 px-3 py-1 text-xs font-semibold text-charcoal">
            {t("badge")}
          </span>
        </div>
      </header>

      {isSuccess ? (
        <section className="relative mt-8 overflow-hidden rounded-lg border border-charcoal/10 bg-white px-5 py-8 text-center shadow-soft">
          <SuccessCracker />

          <div className="relative z-10">
            <BrandLogo
              variant="horizontal"
              className="mx-auto h-16 w-48 object-contain"
            />
            <h1 className="mt-8 text-2xl font-bold">{t("guestCheckin")}</h1>
            <p className="mt-2 text-sm font-semibold text-charcoal/60">
              {eventName ?? t("defaultEventName")}
            </p>

            <div className="mx-auto mt-10 flex h-36 w-36 items-center justify-center rounded-full bg-mint shadow-soft">
              <Check className="text-white" size={88} strokeWidth={2.6} />
            </div>

            <h2 className="mt-8 text-3xl font-bold">{t("statusSuccess")}</h2>
            {result.attendee ? (
              <p className="mt-3 text-sm font-semibold text-charcoal/60">
                {t("attendeeLine", { name: result.attendee.name, last3: result.attendee.phoneLastThree })}
              </p>
            ) : null}
            {result.attendee?.checkedInAt ? (
              <p className="mt-2 text-xs font-semibold text-charcoal/50">
                {formatTime(result.attendee.checkedInAt)}
              </p>
            ) : null}

            <div className="mt-9 grid gap-3">
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError("");
                  setCredential("");
                }}
                className="flex h-14 w-full items-center justify-center rounded-lg bg-orange text-base font-bold text-white shadow-soft"
              >
                {t("nextGuest")}
              </button>
              <Link
                href="/admin"
                className="flex h-14 w-full items-center justify-center rounded-lg border border-orange/35 bg-white text-base font-bold text-charcoal/70"
              >
                {t("viewRecords")}
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-8 rounded-lg border border-charcoal/10 bg-white p-4 shadow-soft">
            {eventName ? (
              <div className="mb-5 rounded-lg bg-mint/15 px-4 py-3">
                <p className="text-xs font-semibold text-charcoal/60">{t("eventLabel")}</p>
                <h1 className="mt-1 text-xl font-bold text-charcoal">{eventName}</h1>
                {eventLocation ? (
                  <p className="mt-1 text-sm font-semibold text-charcoal/60">
                    {eventLocation}
                  </p>
                ) : null}
              </div>
            ) : null}

            {allowEventIdInput ? (
              <>
                <label className="text-sm font-semibold text-charcoal" htmlFor="eventId">
                  {t("eventId")}
                </label>
                <input
                  id="eventId"
                  value={eventId}
                  onChange={(event) => setEventId(event.target.value)}
                  className="mt-2 h-12 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-base outline-none focus:border-mint"
                  placeholder={t("eventIdPlaceholder")}
                />
              </>
            ) : null}

            <div className={allowEventIdInput ? "mt-5 grid grid-cols-2 gap-2 rounded-lg bg-cloud p-1" : "grid grid-cols-2 gap-2 rounded-lg bg-cloud p-1"}>
              <button
                type="button"
                onClick={() => setMethod("qr")}
                className={`flex h-12 items-center justify-center gap-2 rounded-md text-sm font-semibold ${
                  method === "qr" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/70"
                }`}
              >
                <QrCode size={18} />
                QR Code
              </button>
              <button
                type="button"
                onClick={() => setMethod("manual")}
                className={`flex h-12 items-center justify-center gap-2 rounded-md text-sm font-semibold ${
                  method === "manual" ? "bg-white text-charcoal shadow-sm" : "text-charcoal/70"
                }`}
              >
                <Keyboard size={18} />
                {t("manualCode")}
              </button>
            </div>

            <label className="mt-5 block text-sm font-semibold text-charcoal" htmlFor="credential">
              {method === "qr" ? t("qrToken") : t("checkInCode")}
            </label>
            <input
              id="credential"
              value={credential}
              onChange={(event) => setCredential(event.target.value)}
              className="mt-2 h-14 w-full rounded-lg border border-charcoal/15 bg-paper px-4 text-lg font-semibold tracking-wide outline-none focus:border-mint"
              placeholder={method === "qr" ? t("qrPlaceholder") : t("codePlaceholder")}
            />

            <button
              type="button"
              disabled={!eventId || !credential || isSubmitting}
              onClick={submitCheckIn}
              className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-orange text-base font-bold text-white shadow-soft disabled:cursor-not-allowed disabled:bg-charcoal/25"
            >
              <QrCode size={20} />
              {isSubmitting ? <>{t("processing")}<DotsLoading /></> : t("start")}
            </button>
          </section>

          {error ? (
            <section className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-900">
              {error}
            </section>
          ) : null}

          {result ? (
            <section className={`mt-4 rounded-lg border p-4 ${statusCopy[result.status].tone}`}>
              <div className="flex items-center gap-3">
                {ResultIcon ? (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange">
                    <ResultIcon className="text-white" size={24} strokeWidth={2.5} />
                  </span>
                ) : null}
                <div>
                  <p className="text-lg font-bold">{t(statusCopy[result.status].titleKey)}</p>
                  {result.attendee ? (
                    <p className="text-sm text-charcoal/70">
                      {t("attendeeLine", { name: result.attendee.name, last3: result.attendee.phoneLastThree })}
                    </p>
                  ) : null}
                </div>
              </div>
              {result.attendee?.checkedInAt ? (
                <p className="mt-3 rounded-md bg-white/75 px-3 py-2 text-sm">
                  {t("checkedInAt", { time: formatTime(result.attendee.checkedInAt) })}
                </p>
              ) : null}
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
