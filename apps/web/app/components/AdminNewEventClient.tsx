"use client";

import type { BillingStatusDTO, EventDTO, RegistrationField } from "@monmate/types";
import { CalendarPlus, Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DateTimePicker } from "./DateTimePicker";
import { apiFetch } from "../lib/api";
import { LogoUploadField } from "./LogoUploadField";
import { CoverImageUploadField } from "./CoverImageUploadField";
import { RichEditor } from "./RichEditor";
import { RegistrationFieldsEditor } from "./RegistrationFieldsEditor";

function toDatetimeLocal(date: Date) {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000;
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 16);
}

const CREDIT_PRESETS = [50, 100, 200, 500] as const;

export function AdminNewEventClient() {
  const t = useTranslations("adminNewEvent");
  const tc = useTranslations("common");
  const router = useRouter();
  const [token, setToken] = useState("");
  const [credits, setCredits] = useState(0);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [startAt, setStartAt] = useState(() => toDatetimeLocal(new Date()));
  const [endAt, setEndAt] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [content, setContent] = useState("");
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [coverImageUrl, setCoverImageUrl] = useState<string | null>(null);
  const [registrationRequired, setRegistrationRequired] = useState(false);
  const [openRegistration, setOpenRegistration] = useState(false);
  const [allowOverCapacity, setAllowOverCapacity] = useState(false);
  const [selfCheckInBufferMinutes, setSelfCheckInBufferMinutes] = useState("");
  const [regFields, setRegFields] = useState<RegistrationField[]>([]);
  const [selectedLimit, setSelectedLimit] = useState<number>(50);
  const [customLimit, setCustomLimit] = useState("");
  const [isCustom, setIsCustom] = useState(false);
  const [message, setMessage] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const attendeeLimit = isCustom
    ? (parseInt(customLimit, 10) || 0)
    : selectedLimit;

  useEffect(() => {
    const storedToken = window.localStorage.getItem("monmate.token") ?? "";
    setToken(storedToken);
    if (!storedToken) return;
    void apiFetch<BillingStatusDTO>("/billing/status", { token: storedToken }).then((res) => {
      if (res.success && res.data) setCredits(res.data.attendeeCredits);
    });
  }, []);

  async function createEvent() {
    if (!name.trim()) { setMessage(t("errName")); return; }
    if (attendeeLimit <= 0) { setMessage(t("errLimit")); return; }

    setIsCreating(true);
    setMessage("");
    const response = await apiFetch<EventDTO>("/events", {
      method: "POST",
      token,
      body: JSON.stringify({
        name: name.trim(),
        slug: slug.trim() || undefined,
        startAt: new Date(startAt).toISOString(),
        endAt: endAt ? new Date(endAt).toISOString() : undefined,
        location: location.trim() || undefined,
        description: description.trim() || undefined,
        content: content || undefined,
        logoUrl: logoUrl || undefined,
        coverImageUrl: coverImageUrl || undefined,
        attendeeLimit,
        allowOverCapacity,
        registrationRequired,
        openRegistration,
        selfCheckInBufferMinutes: selfCheckInBufferMinutes.trim() === "" ? undefined : parseInt(selfCheckInBufferMinutes, 10),
        registrationFields: registrationRequired ? regFields : []
      })
    });
    setIsCreating(false);
    if (!response.success || !response.data) {
      setMessage(response.error?.message ?? t("createFailed"));
      return;
    }
    const ev = response.data;
    router.push(`/admin/events/${ev.id}?created=1`);
  }


  return (
    <>
      <div>
        <p className="text-sm font-bold text-orange">{t("kicker")}</p>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
      </div>

      {!token && (
        <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
          <p className="text-sm font-semibold text-charcoal/70">{t("pleaseLogin")}</p>
        </section>
      )}

      {message && (
        <section className={`mt-5 rounded-lg border p-4 text-sm font-semibold ${
          "border-orange/20 bg-orange/10"
        }`}>
          {message}
        </section>
      )}

      <div className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
        <div className="flex items-center gap-3 mb-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-mint/30">
            <CalendarPlus size={20} />
          </span>
          <div>
            <h2 className="text-lg font-bold">{t("basicInfo")}</h2>
            <p className="text-sm text-charcoal/60">
              {t.rich("creditsLeft", { credits, b: (c) => <span className="font-bold text-orange">{c}</span> })}
              <span className="text-charcoal/50">・{t("creditsHint")}</span>
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-semibold">
            {t("eventName")}
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint"
            />
          </label>
          <label className="text-sm font-semibold">
            <span className="flex items-center gap-1.5">
              {t("slug")}
              <div className="group relative inline-flex">
                <Info size={13} className="text-charcoal/40 cursor-help" />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  <p className="text-white/80">{t("slugHint")}</p>
                </div>
              </div>
            </span>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder={t("slugPlaceholder")}
              className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint"
            />
          </label>
          <label className="text-sm font-semibold">
            {t("startTime")}
            <DateTimePicker value={startAt} onChange={setStartAt} />
          </label>
          <label className="text-sm font-semibold">
            {t("endTime")}
            <DateTimePicker value={endAt} onChange={setEndAt} placeholder={t("endTimePlaceholder")} />
          </label>
          <label className="sm:col-span-2 text-sm font-semibold">
            {t("location")}
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint"
            />
          </label>
        </div>

        <label className="mt-4 block text-sm font-semibold">
          {t("shortDescription")}
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="mt-2 w-full rounded-lg border border-charcoal/15 bg-paper p-3 text-sm outline-none focus:border-mint"
          />
        </label>

        <div className="mt-4">
          <LogoUploadField value={logoUrl} onChange={setLogoUrl} token={token} unlocked={false} />
        </div>

        <div className="mt-4">
          <CoverImageUploadField value={coverImageUrl} onChange={setCoverImageUrl} token={token} unlocked={false} />
        </div>

        <div className="mt-4">
          <p className="mb-2 text-sm font-semibold">{t("contentLabel")}</p>
          <RichEditor value={content} onChange={setContent} token={token} placeholder={t("contentPlaceholder")} />
        </div>

        {/* 人數上限選擇 */}
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold">
            {t("limit")}
            <span className="ml-2 text-xs font-normal text-charcoal/55">{t("limitHint")}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {CREDIT_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => { setIsCustom(false); setSelectedLimit(preset); }}
                className={`h-10 rounded-lg border px-4 text-sm font-bold transition-colors ${
                  !isCustom && selectedLimit === preset
                    ? "border-orange bg-orange/10 text-orange"
                    : "border-charcoal/15 bg-paper hover:border-charcoal/30"
                }`}
              >
                {tc("people", { count: preset })}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setIsCustom(true)}
              className={`h-10 rounded-lg border px-4 text-sm font-bold transition-colors ${
                isCustom
                  ? "border-orange bg-orange/10 text-orange"
                  : "border-charcoal/15 bg-paper hover:border-charcoal/30"
              }`}
            >
              {t("custom")}
            </button>
          </div>
          {isCustom && (
            <input
              type="number"
              value={customLimit}
              onChange={(e) => setCustomLimit(e.target.value)}
              placeholder={t("customPlaceholder")}
              min={1}
              className="mt-2 h-11 w-48 rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint"
            />
          )}
        </div>

        {/* 公開報名開關 */}
        <div className="mt-4">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={openRegistration}
              onChange={(e) => setOpenRegistration(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-orange"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold">{t("openRegistration")}</p>
                <div className="group relative inline-flex">
                  <Info size={13} className="text-charcoal/40 cursor-help" />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    <p className="font-semibold mb-1">{t("openRegOnTitle")}</p>
                    <p className="text-white/80 mb-2">{t("openRegOnBody")}</p>
                    <p className="font-semibold mb-1">{t("openRegOffTitle")}</p>
                    <p className="text-white/80">{t("openRegOffBody")}</p>
                  </div>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-charcoal/55">{t("openRegHint")}</p>
            </div>
          </label>
        </div>

        {/* 進階設定：多數活動不需要動，預設收起來 */}
        <details className="group mt-5 rounded-lg border border-charcoal/10 bg-paper/60 px-4 py-3">
          <summary className="cursor-pointer select-none text-sm font-bold">{t("advanced")}<span className="ml-2 text-xs font-normal text-charcoal/55">{t("advancedHint")}</span></summary>
        {/* 報名欄位 */}
        <div className="mt-5">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={registrationRequired}
              onChange={(e) => setRegistrationRequired(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-orange"
            />
            <div>
              <p className="text-sm font-semibold">{t("requireInfo")}</p>
              <p className="mt-0.5 text-xs text-charcoal/55">{t("requireInfoHint")}</p>
            </div>
          </label>

          {registrationRequired && (
            <div className="mt-3 ml-6">
              <RegistrationFieldsEditor fields={regFields} onChange={setRegFields} />
            </div>
          )}
        </div>

        {/* 允許超額報名開關 */}
        <div className="mt-4">
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={allowOverCapacity}
              onChange={(e) => setAllowOverCapacity(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded accent-orange"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="text-sm font-semibold">{t("overCapacity")}</p>
                <div className="group relative inline-flex">
                  <Info size={13} className="text-charcoal/40 cursor-help" />
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                    <p className="font-semibold mb-1">{t("overOnTitle")}</p>
                    <p className="text-white/80 mb-2">{t("overOnBody")}</p>
                    <p className="font-semibold mb-1">{t("overOffTitle")}</p>
                    <p className="text-white/80">{t("overOffBody")}</p>
                  </div>
                </div>
              </div>
              <p className="mt-0.5 text-xs text-charcoal/55">{t("overHint")}</p>
            </div>
          </label>
        </div>

        {/* 自助報到開放時間 */}
        <div className="mt-4">
          <label className="text-sm font-semibold">
            <span className="flex items-center gap-1.5">
              {t("bufferLabel")}
              <div className="group relative inline-flex">
                <Info size={13} className="text-charcoal/40 cursor-help" />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-72 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                  <p className="text-white/80">
                    {t("buffer1")}
                  </p>
                  <p className="mt-1 text-white/80">
                    {t("buffer2")}
                  </p>
                  <p className="mt-1 text-white/80">
                    {t("buffer3")}
                  </p>
                </div>
              </div>
            </span>
            <input
              type="number"
              min={0}
              value={selfCheckInBufferMinutes}
              onChange={(e) => setSelfCheckInBufferMinutes(e.target.value)}
              placeholder={t("bufferPlaceholder")}
              className="mt-2 h-11 w-full max-w-xs rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint sm:w-48"
            />
          </label>
          <p className="mt-1 text-xs leading-5 text-charcoal/55">
            {t("bufferHelp")}
          </p>
        </div>
        </details>

        <button
          type="button"
          disabled={!token || isCreating}
          onClick={() => void createEvent()}
          className="mt-5 flex h-11 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40"
        >
          <CalendarPlus size={18} />
          {isCreating ? t("creating") : t("create")}
        </button>
      </div>

    </>
  );
}