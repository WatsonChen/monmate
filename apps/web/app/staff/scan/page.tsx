"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LanguageSwitcher } from "../../components/LanguageSwitcher";
import { apiFetch } from "../../lib/api";
import type { CheckInResultDTO, EventDTO, UserDTO } from "@monmate/types";
import { Info, Camera, CameraOff, Check, Search, XCircle, StickyNote, Users } from "lucide-react";
import { DotsLoading } from "../../components/DotsLoading";
import { SuccessCracker } from "../../components/SuccessCracker";

const resultConfig = {
  SUCCESS: { color: "bg-mint/20 border-mint/50", icon: Check, iconBg: "bg-mint" },
  ALREADY_CHECKED_IN: { color: "bg-orange/10 border-orange/30", icon: Check, iconBg: "bg-orange" },
  NOT_FOUND: { color: "bg-red-50 border-red-200", icon: Search, iconBg: "bg-orange" },
  INVALID: { color: "bg-red-50 border-red-200", icon: XCircle, iconBg: "bg-orange" },
  // 工作人員現場報到不受開放時間限制，此狀態實際上不會出現，僅為型別完整性保留
  NOT_STARTED: { color: "bg-orange/10 border-orange/30", icon: XCircle, iconBg: "bg-orange" }
} as const;

export default function StaffScanPage() {
  const t = useTranslations("staffScan");
  const router = useRouter();
  const [user, setUser] = useState<UserDTO | null>(null);
  const [events, setEvents] = useState<EventDTO[]>([]);
  // 自己建立（主辦）的活動；被指派的活動不在其中，所以不顯示「返回後台」
  const [ownedEventIds, setOwnedEventIds] = useState<Set<string>>(new Set());
  const [eventId, setEventId] = useState("");
  const [eventName, setEventName] = useState("");
  const [manualCode, setManualCode] = useState("");

  // lookup 預覽階段
  const [preview, setPreview] = useState<CheckInResultDTO | null>(null);
  const [pendingCount, setPendingCount] = useState(1);
  const [pendingCredential, setPendingCredential] = useState<{ type: "qr" | "phone" | "manual"; value: string } | null>(null);

  // 確認後結果
  const [result, setResult] = useState<CheckInResultDTO | null>(null);
  const [lastCount, setLastCount] = useState(1);
  const [message, setMessage] = useState("");
  const [isChecking, setIsChecking] = useState(false);

  // 備註
  const [note, setNote] = useState("");
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [noteMessage, setNoteMessage] = useState("");

  const [scannerOn, setScannerOn] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const scannerRef = useRef<any>(null);

  useEffect(() => {
    const token = window.localStorage.getItem("monmate.token");
    if (!token) { router.replace("/admin/login"); return; }
    void apiFetch<UserDTO>("/auth/me", { token }).then(async (res) => {
      if (!res.success || !res.data) { router.replace("/admin/login"); return; }
      const u = res.data;
      if (u.role !== "ADMIN" && u.role !== "OWNER" && u.role !== "STAFF") { router.replace("/admin/login"); return; }
      setUser(u);
      if (u.role === "STAFF") {
        const assignedIds = Array.from(new Set([...(u.assignedEventIds ?? []), u.assignedEventId].filter(Boolean) as string[]));
        if (assignedIds.length > 0) {
          const eventResults = await Promise.all(
            assignedIds.map((id) => apiFetch<EventDTO>(`/events/${id}`, { token }))
          );
          const assignedEvents = eventResults
            .map((eventRes) => eventRes.success ? eventRes.data : null)
            .filter((ev): ev is EventDTO => Boolean(ev));
          setEvents(assignedEvents);
          const stored = window.localStorage.getItem("monmate.staff.eventId");
          const selected = assignedEvents.find((e) => e.id === stored) ?? assignedEvents[0];
          if (selected) {
            setEventId(selected.id);
            setEventName(selected.name);
            window.localStorage.setItem("monmate.staff.eventId", selected.id);
          }
        }
      } else {
        // 主辦帳號：自己建立的活動，加上被指派為工作人員的別人的活動
        const evRes = await apiFetch<EventDTO[]>("/events/", { token });
        const own = evRes.success && evRes.data ? evRes.data : [];
        setOwnedEventIds(new Set(own.map((e) => e.id)));
        const extraIds = (u.assignedEventIds ?? []).filter((id) => !own.some((e) => e.id === id));
        const extra = (await Promise.all(extraIds.map((id) => apiFetch<EventDTO>(`/events/${id}`, { token }))))
          .map((r) => (r.success ? r.data : null))
          .filter((ev): ev is EventDTO => Boolean(ev));
        const all = [...own, ...extra];
        setEvents(all);
        const stored = window.localStorage.getItem("monmate.staff.eventId");
        const match = all.find((e) => e.id === stored);
        if (match) { setEventId(match.id); setEventName(match.name); }
      }
    });
  }, [router]);

  // Step 1: 掃碼/輸入 → lookup（只查詢，不報到）
  const lookup = useCallback(async (code: string) => {
    if (!eventId || !code.trim() || isChecking) return;
    setIsChecking(true);
    setResult(null);
    setPreview(null);
    setMessage("");
    const token = window.localStorage.getItem("monmate.token") ?? "";
    const trimmed = code.trim();
    const isQr = trimmed.length > 10 && !/^\d+$/.test(trimmed);
    const isPhone = !isQr && /^\d{9,12}$/.test(trimmed);
    const credType = isQr ? "qr" : isPhone ? "phone" : "manual";
    const body = isQr ? { qrToken: trimmed } : isPhone ? { phone: trimmed } : { checkInCode: trimmed };

    const res = await apiFetch<CheckInResultDTO>(`/events/${eventId}/check-in/lookup`, {
      method: "POST", token, body: JSON.stringify(body)
    });
    setIsChecking(false);

    if (!res.success || !res.data) {
      setMessage(res.error?.message ?? t("lookupFailed"));
      return;
    }

    if (res.data.status === "NOT_FOUND" || res.data.status === "INVALID" || res.data.status === "ALREADY_CHECKED_IN") {
      setResult(res.data);
      setNote(res.data.attendee?.note ?? "");
      setNoteSaved(false);
      setManualCode("");
      setTimeout(() => inputRef.current?.focus(), 100);
      return;
    }

    // 顯示預覽 + 人數選擇器
    setPendingCredential({ type: credType, value: trimmed });
    const remaining = (res.data.attendee?.checkInCapacity ?? 1) - (res.data.attendee?.checkInCount ?? 0);
    setPendingCount(Math.min(1, remaining));
    setPreview(res.data);
    setNote(res.data.attendee?.note ?? "");
    setNoteSaved(false);
    setNoteMessage("");
    setManualCode("");
  }, [eventId, isChecking, t]);

  // Step 2: 工作人員確認人數 → 實際報到
  async function confirmCheckIn() {
    if (!pendingCredential || !eventId || isChecking) return;
    setIsChecking(true);
    const token = window.localStorage.getItem("monmate.token") ?? "";

    // 自動儲存尚未儲存的備註
    const attendeeId = preview?.attendee?.id;
    if (attendeeId && !noteSaved) {
      void apiFetch(`/events/${eventId}/attendees/${attendeeId}`, {
        method: "PATCH", token, body: JSON.stringify({ note: note.trim() || null })
      }).then(() => setNoteSaved(true));
    }

    const { type, value } = pendingCredential;
    const endpoint = `/events/${eventId}/check-in/${type === "qr" ? "qr" : type === "phone" ? "phone" : "manual"}`;
    const attendee = preview?.attendee;
    const remaining = attendee
      ? Math.max(1, (attendee.checkInCapacity ?? 1) - (attendee.checkInCount ?? 0))
      : pendingCount;
    const countToCheckIn = Math.min(pendingCount, remaining);
    const credBody = type === "qr" ? { qrToken: value, count: countToCheckIn }
      : type === "phone" ? { phone: value, count: countToCheckIn }
      : { checkInCode: value, count: countToCheckIn };

    const res = await apiFetch<CheckInResultDTO>(endpoint, {
      method: "POST", token, body: JSON.stringify(credBody)
    });
    setIsChecking(false);
    setPreview(null);
    setPendingCredential(null);

    if (!res.success || !res.data) { setMessage(res.error?.message ?? t("checkInFailed")); return; }
    setLastCount(countToCheckIn);
    setResult(res.data);
    setNote(res.data.attendee?.note ?? "");
    setNoteSaved(false);
    setNoteMessage("");
    setTimeout(() => inputRef.current?.focus(), 100);
  }

  async function saveNote(attendeeId: string) {
    if (noteSaving) return;
    setNoteSaving(true);
    setNoteMessage("");
    const token = window.localStorage.getItem("monmate.token") ?? "";
    const trimmedNote = note.trim();
    const res = await apiFetch(`/events/${eventId}/attendees/${attendeeId}`, {
      method: "PATCH", token, body: JSON.stringify({ note: note.trim() || null })
    });
    setNoteSaving(false);
    if (!res.success) {
      setNoteSaved(false);
      setNoteMessage(res.error?.message ?? t("noteSaveFailed"));
      return;
    }
    const savedNote = trimmedNote || null;
    setPreview((current) => current?.attendee?.id === attendeeId
      ? { ...current, attendee: { ...current.attendee, note: savedNote } }
      : current);
    setResult((current) => current?.attendee?.id === attendeeId
      ? { ...current, attendee: { ...current.attendee, note: savedNote } }
      : current);
    setNoteSaved(true);
  }

  useEffect(() => {
    if (!scannerOn) {
      if (scannerRef.current) { void scannerRef.current.stop().catch(() => {}); scannerRef.current = null; }
      return;
    }
    let cancelled = false;
    void (async () => {
      const { Html5Qrcode } = await import("html5-qrcode");
      if (cancelled) return;
      const scanner = new Html5Qrcode("qr-reader");
      scannerRef.current = scanner;
      try {
        await scanner.start(
          { facingMode: "environment" },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          (decodedText) => { void lookup(decodedText); },
          undefined
        );
      } catch { setScannerOn(false); }
    })();
    return () => {
      cancelled = true;
      if (scannerRef.current) { void scannerRef.current.stop().catch(() => {}); scannerRef.current = null; }
    };
  }, [scannerOn, lookup]);

  function selectEvent(id: string) {
    const ev = events.find((e) => e.id === id);
    setEventId(id); setEventName(ev?.name ?? "");
    window.localStorage.setItem("monmate.staff.eventId", id);
  }

  const isStaff = user?.role === "STAFF";
  const displayAttendee = (preview ?? result)?.attendee;

  function renderCapacityBar(attendee: typeof displayAttendee, mode: "preview" | "result") {
    if (!attendee) return null;
    const cap = attendee.checkInCapacity ?? 1;
    const done = attendee.checkInCount ?? 0;
    const remaining = cap - done;
    if (cap <= 1) return null;
    return (
      <div className="rounded-lg bg-white/80 px-3 py-2.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-charcoal/60">
          <Users size={12} />
          <span>{t("capacity.title")}</span>
        </div>
        <div className="flex gap-3 text-sm font-semibold">
          <span className="text-charcoal/50">{t.rich("capacity.total", { count: cap, b: (c) => <span className="text-charcoal font-bold">{c}</span> })}</span>
          <span className="text-charcoal/30">·</span>
          <span className="text-charcoal/50">{t.rich("capacity.arrived", { count: done, b: (c) => <span className="text-green-600 font-bold">{c}</span> })}</span>
          <span className="text-charcoal/30">·</span>
          {mode === "result"
            ? <span className="text-charcoal/50">{t.rich("capacity.thisTime", { count: lastCount, b: (c) => <span className="text-orange font-bold">{c}</span> })}</span>
            : <span className="text-charcoal/50">{t.rich("capacity.remaining", { count: remaining, b: (c) => <span className="text-orange font-bold">{c}</span> })}</span>
          }
        </div>
      </div>
    );
  }

  return (
    <main className="min-h-dvh bg-paper p-4">
      <div className="mx-auto max-w-sm space-y-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">{t("header.title")}</h1>
            {user && <p className="text-sm text-charcoal/60">{user.name}</p>}
          </div>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <button type="button"
              onClick={() => { setScannerOn(false); window.localStorage.removeItem("monmate.token"); router.push("/admin/login"); }}
              className="rounded-lg border border-charcoal/15 bg-white px-3 py-1.5 text-xs font-semibold">
              {t("header.logout")}
            </button>
          </div>
        </div>

        {/* Event */}
        <div className="rounded-lg border border-charcoal/10 bg-white p-4 space-y-2">
          <p className="text-sm font-semibold">{t("event.title")}</p>
          {isStaff ? (
            <>
              {events.length > 1 ? (
                <select value={eventId} onChange={(e) => selectEvent(e.target.value)}
                  className="h-10 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint">
                  {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
                </select>
              ) : (
                <p className="text-sm font-medium text-charcoal">{eventName || <span className="text-charcoal/40">{t("event.loading")}<DotsLoading /></span>}</p>
              )}
              <div className="flex items-start gap-2 rounded-lg bg-mint/10 px-3 py-2 text-xs text-charcoal/70">
                <Info size={13} className="mt-0.5 shrink-0 text-mint" />
                <span>{t("event.staffNote")}</span>
              </div>
            </>
          ) : (
            <>
              <select value={eventId} onChange={(e) => selectEvent(e.target.value)}
                className="h-10 w-full rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint">
                <option value="">{t("event.choose")}</option>
                {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
              </select>
              <div className="flex items-start gap-2 rounded-lg bg-charcoal/5 px-3 py-2 text-xs text-charcoal/60">
                <Info size={13} className="mt-0.5 shrink-0" />
                <span>{t("event.ownerNote")}</span>
              </div>
            </>
          )}
        </div>

        {/* QR Scanner */}
        <div className="rounded-lg border border-charcoal/10 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">{t("scanner.title")}</p>
            <button type="button" disabled={!eventId} onClick={() => setScannerOn((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-charcoal/15 px-3 py-1.5 text-xs font-semibold disabled:opacity-40">
              {scannerOn ? <><CameraOff size={13} />{t("scanner.close")}</> : <><Camera size={13} />{t("scanner.open")}</>}
            </button>
          </div>
          <div id="qr-reader" className={scannerOn ? "overflow-hidden rounded-lg" : "hidden"} />
        </div>

        {/* Manual input */}
        <div className="rounded-lg border border-charcoal/10 bg-white p-4 space-y-3">
          <p className="text-sm font-semibold">{t("manual.title")}</p>
          <div className="flex gap-2">
            <input ref={inputRef} value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void lookup(manualCode)}
              placeholder={t("manual.placeholder")}
              className="h-12 flex-1 rounded-lg border border-charcoal/15 bg-paper px-3 text-sm outline-none focus:border-mint"
              autoFocus />
            <button type="button"
              disabled={!manualCode.trim() || !eventId || isChecking}
              onClick={() => void lookup(manualCode)}
              className="h-12 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
              {isChecking ? <DotsLoading /> : t("manual.lookup")}
            </button>
          </div>
          <p className="text-xs text-charcoal/50">{t("manual.hint")}</p>
        </div>

        {/* 預覽卡 + 人數選擇（lookup 階段） */}
        {preview && preview.attendee && (
          <div className="rounded-xl border-2 border-mint/40 bg-mint/10 p-5 space-y-4">
            {/* 姓名 */}
            <div>
              <p className="text-xs font-semibold text-charcoal/50 mb-1">{t("preview.found")}</p>
              <p className="text-2xl font-extrabold">{preview.attendee.name}</p>
              <p className="text-sm text-charcoal/60 mt-0.5">{t("preview.phoneSuffix", { suffix: preview.attendee.phoneLastThree })}</p>
            </div>

            {/* 人數名額條 */}
            {renderCapacityBar(preview.attendee, "preview")}

            {/* 額外欄位 */}
            {preview.attendee.customFields && Object.keys(preview.attendee.customFields).length > 0 && (
              <div className="rounded-lg bg-white/70 px-3 py-2 space-y-1">
                {Object.entries(preview.attendee.customFields).map(([k, v]) => (
                  <p key={k} className="text-sm text-charcoal/80"><span className="font-semibold">{k}{t("fieldSeparator")}</span>{v}</p>
                ))}
              </div>
            )}

            {/* 人數選擇 */}
            {(() => {
              const cap = preview.attendee.checkInCapacity ?? 1;
              const done = preview.attendee.checkInCount ?? 0;
              const remaining = cap - done;
              if (remaining <= 0) return null;
              return (
                <div className="rounded-lg bg-white/80 px-3 py-3 space-y-3">
                  <p className="text-sm font-bold">{t("preview.howMany")}</p>
                  <div className="flex flex-wrap gap-2">
                    {Array.from({ length: remaining }, (_, i) => i + 1).map((n) => (
                      <button key={n} type="button"
                        onClick={() => setPendingCount(n)}
                        className={`h-11 min-w-[2.75rem] px-3 rounded-xl text-sm font-bold border-2 transition-colors ${pendingCount === n ? "border-orange bg-orange text-white shadow-sm" : "border-charcoal/15 bg-white text-charcoal hover:border-orange/40"}`}>
                        {t("preview.countPeople", { count: n })}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 備註 */}
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-charcoal/60">
                <StickyNote size={12} />{t("note.label")}
              </label>
              <textarea rows={2} value={note}
                onChange={(e) => { setNote(e.target.value); setNoteSaved(false); setNoteMessage(""); }}
                placeholder={t("note.placeholder")}
                className="w-full resize-none rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-sm outline-none focus:border-mint" />
              <button type="button" onClick={() => void saveNote(preview.attendee!.id)}
                disabled={noteSaving}
                className="rounded-lg bg-mint px-3 py-1.5 text-xs font-bold text-charcoal shadow-sm hover:bg-mint/90 disabled:opacity-40">
                {noteSaving ? <>{t("note.saving")}<DotsLoading /></> : noteSaved ? t("note.saved") : t("note.save")}
              </button>
              {noteMessage && <p className="text-xs font-semibold text-red-600">{noteMessage}</p>}
            </div>

            {/* 確認按鈕 */}
            <div className="flex gap-2 pt-1">
              <button type="button"
                onClick={() => { setPreview(null); setPendingCredential(null); setTimeout(() => inputRef.current?.focus(), 50); }}
                className="h-12 flex-1 rounded-lg border border-charcoal/15 bg-white text-sm font-semibold text-charcoal/60">
                {t("actions.cancel")}
              </button>
              <button type="button"
                disabled={isChecking || (preview.attendee.checkInCapacity ?? 1) <= (preview.attendee.checkInCount ?? 0)}
                onClick={() => void confirmCheckIn()}
                className="h-12 flex-[2] rounded-lg bg-orange text-sm font-bold text-white disabled:opacity-40">
                {isChecking ? <>{t("actions.processing")}<DotsLoading /></> : t("actions.confirm", { count: pendingCount })}
              </button>
            </div>
          </div>
        )}

        {/* 結果卡 */}
        {result && !preview && (() => {
          const cfg = resultConfig[result.status];
          const Icon = cfg.icon;
          return (
            <div className={`relative overflow-hidden rounded-xl border-2 p-5 space-y-4 ${cfg.color}`}>
              {result.status === "SUCCESS" ? <SuccessCracker /> : null}
              <div className="flex items-center gap-3">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${cfg.iconBg}`}>
                  <Icon size={22} className="text-white" strokeWidth={2.5} />
                </span>
                <div>
                  <p className="text-lg font-extrabold tracking-tight">{t(`result.${result.status}`)}</p>
                  {result.attendee && (
                    <p className="text-sm font-semibold text-charcoal/70">
                      {t("result.nameWithSuffix", { name: result.attendee.name, suffix: result.attendee.phoneLastThree })}
                    </p>
                  )}
                </div>
              </div>

              {result.attendee && renderCapacityBar(result.attendee, "result")}

              {result.attendee?.customFields && Object.keys(result.attendee.customFields).length > 0 && (
                <div className="rounded-lg bg-white/60 px-3 py-2 space-y-1">
                  {Object.entries(result.attendee.customFields).map(([k, v]) => (
                    <p key={k} className="text-sm text-charcoal/80"><span className="font-semibold">{k}{t("fieldSeparator")}</span>{v}</p>
                  ))}
                </div>
              )}

              {result.attendee && (
                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-charcoal/60">
                    <StickyNote size={12} />{t("note.staffLabel")}
                  </label>
                  <textarea rows={2} value={note}
                    onChange={(e) => { setNote(e.target.value); setNoteSaved(false); setNoteMessage(""); }}
                    placeholder={t("note.placeholder")}
                    className="w-full resize-none rounded-lg border border-charcoal/15 bg-white px-3 py-2 text-sm outline-none focus:border-mint" />
                  <button type="button"
                    onClick={() => void saveNote(result.attendee!.id)}
                    disabled={noteSaving}
                    className="rounded-lg bg-mint px-3 py-1.5 text-xs font-bold text-charcoal shadow-sm hover:bg-mint/90 disabled:opacity-40">
                    {noteSaving ? <>{t("note.saving")}<DotsLoading /></> : noteSaved ? t("note.saved") : t("note.save")}
                  </button>
                  {noteMessage && <p className="text-xs font-semibold text-red-600">{noteMessage}</p>}
                </div>
              )}
            </div>
          );
        })()}

        {message && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{message}</div>
        )}

        {(user?.role === "ADMIN" || user?.role === "OWNER") && eventId && ownedEventIds.has(eventId) && (
          <button type="button"
            onClick={() => { setScannerOn(false); router.push(`/admin/events/${eventId}`); }}
            className="w-full rounded-lg border border-charcoal/15 bg-white py-2 text-sm font-semibold">
            {t("backToDashboard")}
          </button>
        )}
      </div>
    </main>
  );
}
