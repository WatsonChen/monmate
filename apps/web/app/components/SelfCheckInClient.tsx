"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { AlertTriangle, Check, Clock, Phone, Search, XCircle } from "lucide-react";
import type { CheckInResultDTO } from "@monmate/types";
import { apiFetch } from "../lib/api";
import { BrandLogo } from "./BrandLogo";
import { DotsLoading } from "./DotsLoading";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { SuccessCracker } from "./SuccessCracker";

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
  NOT_STARTED: {
    titleKey: "statusNotStarted",
    tone: "bg-orange/10 border-orange/30 text-charcoal",
    icon: Clock
  }
} as const;

type Props = {
  eventId: string;
  eventName?: string;
  eventLocation?: string | null;
  venueCode: string;
};

export function SelfCheckInClient({ eventId, eventName, eventLocation, venueCode }: Props) {
  const t = useTranslations("selfCheckin");
  const format = useFormatter();
  const formatTime = (value: string) =>
    format.dateTime(new Date(value), { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState<CheckInResultDTO | null>(null);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitCheckIn() {
    const trimmed = phone.trim();
    if (!trimmed) return;
    setIsSubmitting(true);
    setError("");
    setResult(null);

    try {
      const response = await apiFetch<CheckInResultDTO>(
        `/events/${eventId}/check-in/self`,
        { method: "POST", body: JSON.stringify({ phone: trimmed, venueCode }) }
      );

      if (!response.success || !response.data) {
        setError(response.error?.message ?? t("errFailed"));
        return;
      }

      setResult(response.data);
    } catch {
      setError(t("errNetwork"));
    } finally {
      setIsSubmitting(false);
    }
  }

  const isSuccess = result?.status === "SUCCESS";
  const isCapacityExceeded =
    result?.status === "ALREADY_CHECKED_IN" &&
    (result.attendee?.checkInCapacity ?? 1) > 1;
  const ResultIcon = result ? (isCapacityExceeded ? AlertTriangle : statusCopy[result.status].icon) : null;
  const checkInCapacity = result?.attendee?.checkInCapacity ?? 1;
  const checkInCount = result?.attendee?.checkInCount ?? 1;
  const canContinueCheckIn = isSuccess && checkInCount < checkInCapacity;

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 py-6">
      <header className="flex items-center justify-between">
        <BrandLogo variant="horizontal" className="h-14 w-40 object-contain object-left" />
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
            <BrandLogo variant="horizontal" className="mx-auto h-16 w-48 object-contain" />
            <h1 className="mt-8 text-2xl font-bold">{t("badge")}</h1>
            <p className="mt-2 text-sm font-semibold text-charcoal/60">
              {eventName ?? t("defaultEventName")}
            </p>

            <div className="mx-auto mt-10 flex h-36 w-36 items-center justify-center rounded-full bg-mint shadow-soft">
              <Check className="text-white" size={88} strokeWidth={2.6} />
            </div>

            <h2 className="mt-8 text-3xl font-bold">{t("statusSuccess")}</h2>
            {result.attendee ? (
              <>
                <p className="mt-3 text-sm font-semibold text-charcoal/60">
                  {t("welcome", { name: result.attendee.name })}
                </p>
                <p className="mt-1 text-sm font-bold text-mint">
                  {t("checkInCountDone", { count: checkInCount })}
                </p>
              </>
            ) : null}

            <div className="mt-9 flex flex-col gap-3">
              {canContinueCheckIn ? (
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setError("");
                  }}
                  className="flex h-14 w-full items-center justify-center rounded-lg bg-orange text-base font-bold text-white shadow-soft"
                >
                  {t("continue")}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => {
                  setResult(null);
                  setError("");
                  setPhone("");
                }}
                className={
                  canContinueCheckIn
                    ? "flex h-14 w-full items-center justify-center rounded-lg border border-charcoal/15 bg-white text-base font-bold text-charcoal shadow-soft"
                    : "flex h-14 w-full items-center justify-center rounded-lg bg-orange text-base font-bold text-white shadow-soft"
                }
              >
                {t("back")}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="mt-8 rounded-lg border border-charcoal/10 bg-white p-5 shadow-soft">
            {eventName ? (
              <div className="mb-5 rounded-lg bg-mint/15 px-4 py-3">
                <p className="text-xs font-semibold text-charcoal/60">{t("eventLabel")}</p>
                <h1 className="mt-1 text-xl font-bold text-charcoal">{eventName}</h1>
                {eventLocation ? (
                  <p className="mt-1 text-sm font-semibold text-charcoal/60">{eventLocation}</p>
                ) : null}
              </div>
            ) : null}

            <label className="block text-sm font-semibold text-charcoal" htmlFor="phone">
              {t("phoneLabel")}
            </label>
            <p className="mt-0.5 text-xs text-charcoal/50">
              {t("phoneHint")}
            </p>
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void submitCheckIn()}
              className="mt-3 h-16 w-full rounded-lg border border-charcoal/15 bg-paper px-4 text-center text-2xl font-bold tracking-widest outline-none focus:border-mint"
              placeholder="0912345678"
              autoFocus
              autoComplete="tel"
            />

            <button
              type="button"
              disabled={!phone.trim() || isSubmitting}
              onClick={() => void submitCheckIn()}
              className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-orange text-base font-bold text-white shadow-soft disabled:cursor-not-allowed disabled:bg-charcoal/25"
            >
              <Phone size={20} />
              {isSubmitting ? <>{t("processing")}<DotsLoading /></> : t("confirm")}
            </button>
          </section>

          {error ? (
            <section className="mt-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-900">
              {error}
            </section>
          ) : null}

          {result && !isSuccess ? (
            <section className={`mt-4 rounded-lg border p-4 ${statusCopy[result.status].tone}`}>
              <div className="flex items-center gap-3">
                {ResultIcon ? (
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange">
                    <ResultIcon className="text-white" size={24} strokeWidth={2.5} />
                  </span>
                ) : null}
                <div>
                  <p className="text-lg font-bold">
                    {isCapacityExceeded ? t("overCapacity") : t(statusCopy[result.status].titleKey)}
                  </p>
                  {result.attendee ? (
                    <p className="text-sm text-charcoal/70">{result.attendee.name}</p>
                  ) : null}
                  {result.status === "NOT_STARTED" && result.checkInOpensAt ? (
                    <p className="text-sm text-charcoal/70">
                      {t("opensAt", { time: formatTime(result.checkInOpensAt) })}
                    </p>
                  ) : null}
                </div>
              </div>
            </section>
          ) : null}
        </>
      )}
    </main>
  );
}
