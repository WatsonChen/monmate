"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import type { Locale } from "../../../../i18n/config";
import { apiFetch } from "../../../lib/api";
import { formatEventDate } from "../../../lib/eventDate";
import type { EventDTO } from "@monmate/types";
import { Check, MapPin, QrCode, Search } from "lucide-react";
import { EventCoverBanner } from "../../../components/EventCoverBanner";
import { LanguageSwitcher } from "../../../components/LanguageSwitcher";
import { LogoLoading } from "../../../components/LogoLoading";
import { ShareToLine } from "../../../components/ShareToLine";
import { makeQrDataUrl } from "../../../lib/qr";

type AttendeeTicket = {
  id: string;
  name: string;
  phone: string;
  checkInCode: string;
  qrToken: string;
  checkInStatus: string;
};

type TicketData = {
  event: EventDTO;
  attendee: AttendeeTicket | null;
};

export default function TicketPage() {
  const locale = useLocale() as Locale;
  const t = useTranslations("ticket");
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const [data, setData] = useState<TicketData | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [loading, setLoading] = useState(true);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!params.slug || !token) { setLoading(false); return; }
    void apiFetch<TicketData>(`/events/ticket/${params.slug}?token=${token}`)
      .then((res) => { if (res.success && res.data) setData(res.data); })
      .finally(() => setLoading(false));
  }, [params.slug, token]);

  // 在瀏覽器內產生 QR：現場網路差也能顯示，票券代碼也不會傳給第三方
  const qrValue = data?.attendee?.qrToken;
  useEffect(() => {
    if (!qrValue) return;
    let cancelled = false;
    void makeQrDataUrl(qrValue, 440).then((url) => { if (!cancelled) setQrImageUrl(url); });
    return () => { cancelled = true; };
  }, [qrValue]);

  if (loading) return <LogoLoading />;
  if (!data?.attendee) return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <Search size={36} className="mx-auto text-charcoal/25" />
        <p className="mt-2 font-semibold">{t("notFound")}</p>
        <p className="mt-1 text-sm text-charcoal/60">{t("notFoundHint")}</p>
      </div>
    </main>
  );

  const { event, attendee } = data;
  const checkedIn = attendee.checkInStatus === "CHECKED_IN";
  const ticketUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <main className="min-h-dvh bg-paper">
      <EventCoverBanner seed={event.slug} imageUrl={event.coverImageUrl} />
      <div className="mx-auto max-w-sm space-y-4 p-4">
        <div className="flex justify-end">
          <LanguageSwitcher className="h-9" />
        </div>
        <div className="rounded-xl border border-charcoal/10 bg-white p-5 text-center shadow-soft">
          <p className="text-xs font-semibold uppercase tracking-widest text-charcoal/40">{t("title")}</p>
          <h1 className="mt-1 text-xl font-bold">{event.name}</h1>
          {event.location && (
            <p className="mt-1 flex items-center justify-center gap-1 text-sm text-charcoal/60">
              <MapPin size={14} className="shrink-0" />
              {event.location}
            </p>
          )}
          <p className="mt-1 text-sm text-charcoal/60">
            {formatEventDate(new Date(event.startAt), locale)}
          </p>

          <div className="mt-4 border-t border-charcoal/10 pt-4">
            <p className="font-bold text-lg">{attendee.name}</p>
            {checkedIn && (
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-green-100 px-3 py-0.5 text-xs font-semibold text-green-700">
                <Check size={12} />
                {t("checkedIn")}
              </span>
            )}
          </div>

          {!showCode ? (
            <div className="mt-4">
              {qrImageUrl ? (
                <img src={qrImageUrl} alt="QR Code" className="mx-auto h-52 w-52 rounded-lg" />
              ) : (
                <div className="mx-auto h-52 w-52 animate-pulse rounded-lg bg-charcoal/5" />
              )}
              <p className="mt-2 font-mono text-sm tracking-widest text-charcoal/60">{attendee.checkInCode}</p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-charcoal/5 p-6">
              <p className="text-xs font-semibold text-charcoal/40">{t("codeLabel")}</p>
              <p className="mt-2 font-mono text-3xl font-bold tracking-widest">{attendee.checkInCode}</p>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowCode(!showCode)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-charcoal/15 py-2.5 text-sm font-semibold"
          >
            <QrCode size={16} />
            {showCode ? t("showQr") : t("showCodeOnly")}
          </button>
        </div>

        {!checkedIn && (
          <div className="rounded-xl border border-orange/30 bg-orange/5 p-5 text-center">
            <p className="text-sm font-bold">{t("saveTitle")}</p>
            <p className="mt-1 text-xs leading-5 text-charcoal/65">
              {t("saveBody")}
            </p>
            <ShareToLine
              url={ticketUrl}
              text={t("shareText", { name: event.name })}
              label={t("saveToLine")}
              className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#06C755] px-4 text-sm font-bold text-white hover:brightness-95"
            />
          </div>
        )}

        {!checkedIn && (
          <div className="rounded-xl border border-charcoal/10 bg-white p-5 shadow-soft text-center">
            <p className="text-sm font-semibold text-charcoal">{t("noStaffTitle")}</p>
            <p className="mt-1 text-xs text-charcoal/50">{t("noStaffBody")}</p>
          </div>
        )}

        {!event.unlockedFeatures?.includes("BRANDING") && (
          <a
            href="https://monmate.tw"
            target="_blank"
            rel="noopener noreferrer"
            className="block text-center text-xs text-charcoal/40 hover:text-charcoal/60 transition-colors"
          >
            {t("poweredBy")}
          </a>
        )}
      </div>
    </main>
  );
}
