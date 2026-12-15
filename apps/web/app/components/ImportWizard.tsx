"use client";

import type {
  ImportConfirmDTO,
  ImportDecisionDTO,
  ImportHistoryItemDTO,
  ImportPreviewDTO,
  ImportResultDTO,
  ImportSessionDTO,
  InsufficientCreditsDetails,
  PaymentStatusDTO
} from "@monmate/types";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, History, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { apiFetch } from "../lib/api";
import { DotsLoading } from "./DotsLoading";
import { TopUpDialog } from "./TopUpDialog";

type Props = {
  eventId: string;
  token: string;
  onCompleted?: () => void;
  onClose?: () => void;
};

type PaymentNotice = { tone: "info" | "ok" | "warn"; text: string; canRetryPay?: boolean; canRecheck?: boolean };

const POLL_INTERVAL_MS = 2000;
const POLL_MAX_TRIES = 30;

function csvCell(value: string | number) {
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadErrorCsv(errors: ImportPreviewDTO["errors"], fileName: string, headers: string[], downloadName: string) {
  const lines = [headers, ...errors.map((e) => [e.rowNumber, e.field, e.reason])];
  const blob = new Blob(["﻿" + lines.map((l) => l.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = downloadName;
  a.click();
  URL.revokeObjectURL(url);
}

function Stat({ label, value, hint, tone }: { label: string; value: string | number; hint?: string; tone?: "warn" | "ok" }) {
  return (
    <div className="rounded-lg border border-charcoal/10 bg-white px-3 py-2.5">
      <p className="text-xs text-charcoal/55">{label}</p>
      <p className={`mt-0.5 text-lg font-bold ${tone === "warn" ? "text-red-600" : tone === "ok" ? "text-green-700" : ""}`}>{value}</p>
      {hint ? <p className="text-[11px] text-charcoal/45">{hint}</p> : null}
    </div>
  );
}

function formatDate(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function ImportWizard({ eventId, token, onCompleted, onClose }: Props) {
  const t = useTranslations("importWizard");
  const locale = useLocale();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreviewDTO | null>(null);
  const [result, setResult] = useState<ImportResultDTO | null>(null);
  const [busy, setBusy] = useState<"" | "upload" | "decide" | "confirm">("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<PaymentNotice | null>(null);
  const [pendingPaymentId, setPendingPaymentId] = useState<string | null>(null);
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<ImportHistoryItemDTO[] | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const resumedRef = useRef(false);
  const base = `/events/${eventId}/attendees`;

  const loadSession = useCallback(async (sessionId: string) => {
    const res = await apiFetch<ImportSessionDTO>(`${base}/import/${sessionId}`, { token });
    if (!res.success || !res.data) {
      setPreview(null);
      setError(res.error?.code === "IMPORT_SESSION_EXPIRED" || res.error?.code === "IMPORT_SESSION_NOT_FOUND"
        ? t("sessionExpired")
        : res.error?.message ?? t("loadSessionFailed"));
      return;
    }
    if (res.data.status === "CONFIRMED") {
      setResult(res.data.result);
      setPreview(null);
    } else {
      setPreview(res.data.preview);
    }
  }, [base, token, t]);

  const pollPayment = useCallback(async (paymentId: string) => {
    setPaymentNotice({ tone: "info", text: t("payment.checking") });
    for (let i = 0; i < POLL_MAX_TRIES; i += 1) {
      const res = await apiFetch<PaymentStatusDTO>(`/billing/payments/${paymentId}`, { token });
      if (res.success && res.data) {
        const p = res.data;
        if (p.status === "PAID") {
          window.dispatchEvent(new CustomEvent("credits-changed"));
          setPendingPaymentId(null);
          setPaymentNotice({ tone: "ok", text: t("payment.paid") });
          return "PAID" as const;
        }
        if (p.status === "FAILED" || p.status === "CANCELED" || p.status === "EXPIRED") {
          setPendingPaymentId(null);
          setPaymentNotice({ tone: "warn", text: t("payment.failed"), canRetryPay: true });
          return "FAILED" as const;
        }
        if (p.stale) break;
      }
      await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
    }
    setPendingPaymentId(paymentId);
    setPaymentNotice({
      tone: "warn",
      text: t("payment.pending"),
      canRetryPay: true,
      canRecheck: true
    });
    return "PENDING" as const;
  }, [token, t]);

  // 從付款頁回來：用網址上的付款編號向後端確認，再回到同一份預覽並依最新餘額重算
  useEffect(() => {
    if (!token || resumedRef.current) return;
    resumedRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("importSession");
    const paymentId = params.get("paymentId");
    if (!sessionId) return;
    void (async () => {
      if (paymentId) await pollPayment(paymentId);
      await loadSession(sessionId);
      ["importSession", "paymentId", "payment"].forEach((k) => params.delete(k));
      const query = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (query ? `?${query}` : ""));
    })();
  }, [token, loadSession, pollPayment]);

  async function upload() {
    if (!file) return;
    setBusy("upload");
    setError("");
    setNotice("");
    setPaymentNotice(null);
    const form = new FormData();
    form.append("file", file);
    const res = await apiFetch<ImportPreviewDTO>(`${base}/import/preview`, { method: "POST", token, body: form });
    setBusy("");
    if (!res.success || !res.data) {
      setError(res.error?.message ?? t("readFileFailed"));
      return;
    }
    setPreview(res.data);
    setFile(null);
  }

  async function decide(body: { decisions?: Record<string, ImportDecisionDTO>; bulk?: "ALL_NEW" | "ALL_SKIP" }) {
    if (!preview) return;
    setBusy("decide");
    setError("");
    const res = await apiFetch<ImportPreviewDTO>(`${base}/import/${preview.sessionId}/decisions`, {
      method: "PUT",
      token,
      body: JSON.stringify(body)
    });
    setBusy("");
    if (!res.success || !res.data) {
      setError(res.error?.message ?? t("saveDecisionFailed"));
      return;
    }
    setPreview(res.data);
  }

  async function confirmImport() {
    if (!preview) return;
    setBusy("confirm");
    setError("");
    setNotice("");
    const res = await apiFetch<ImportConfirmDTO>(`${base}/import/${preview.sessionId}/confirm`, {
      method: "POST",
      token,
      body: JSON.stringify({ expectedCost: preview.billableHeadcount })
    });
    setBusy("");
    if (!res.success || !res.data) {
      if (res.error?.code === "INSUFFICIENT_ATTENDEE_CREDITS") {
        // 預覽後餘額被用掉：以後端回報的數字更新畫面並開啟儲值
        const d = res.error.details as InsufficientCreditsDetails | undefined;
        if (d) setPreview({ ...preview, wallet: { ...preview.wallet, balance: d.balance, balanceAfter: d.balanceAfter, needsTopUp: true, minTopUp: Math.max(0, d.floor - d.balanceAfter) } });
        setTopUpOpen(true);
        return;
      }
      setError(res.error?.message ?? t("importFailed"));
      return;
    }
    if (res.data.status === "CHANGED") {
      setPreview(res.data.preview);
      setNotice(t("changedNotice"));
      return;
    }
    setResult(res.data.result);
    setPreview(null);
    setPaymentNotice(null); // 付款後的「請確認」提示在匯入完成後就不適用了
    window.dispatchEvent(new CustomEvent("credits-changed"));
    onCompleted?.();
  }

  async function loadHistory() {
    const res = await apiFetch<ImportHistoryItemDTO[]>(`${base}/imports`, { token });
    if (res.success && res.data) setHistory(res.data);
  }

  // 取消或關閉時立刻刪除暫存的預覽資料（含名單個資）；失敗也不阻擋使用者，最慢 24 小時後仍會自動清除
  function discardPreview() {
    if (!preview) return;
    void apiFetch(`${base}/import/${preview.sessionId}`, { method: "DELETE", token }).catch(() => undefined);
  }

  function cancelPreview() {
    discardPreview();
    reset();
  }

  function closeWizard() {
    discardPreview();
    onClose?.();
  }

  function reset() {
    setPreview(null);
    setResult(null);
    setFile(null);
    setError("");
    setNotice("");
    setPaymentNotice(null);
  }

  const returnTo = preview ? `/admin/events/${eventId}?importSession=${preview.sessionId}` : `/admin/events/${eventId}`;
  const c = preview?.counts;
  const nothingToDo = !!c && c.toCreate + c.toUpdate === 0;

  return (
    <div className="mb-4 rounded-lg border border-charcoal/10 bg-paper p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold">{t("title")}</p>
          <p className="mt-0.5 text-xs text-charcoal/50">
            {t("intro")}
          </p>
        </div>
        {onClose ? (
          <button type="button" onClick={closeWizard} aria-label={t("closeAria")} className="rounded-lg p-1.5 text-charcoal/50 hover:bg-white">
            <X size={16} />
          </button>
        ) : null}
      </div>

      {paymentNotice ? (
        <div className={`mt-3 rounded-lg border p-3 text-sm ${
          paymentNotice.tone === "ok" ? "border-green-200 bg-green-50 text-green-800"
            : paymentNotice.tone === "warn" ? "border-orange/30 bg-orange/10" : "border-charcoal/10 bg-white"
        }`} role="status">
          <p>{paymentNotice.text}</p>
          {(paymentNotice.canRetryPay || paymentNotice.canRecheck) ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {paymentNotice.canRecheck && pendingPaymentId ? (
                <button type="button" onClick={() => void pollPayment(pendingPaymentId)} className="h-8 rounded-lg border border-charcoal/20 bg-white px-3 text-xs font-bold">{t("recheck")}</button>
              ) : null}
              {paymentNotice.canRetryPay && preview ? (
                <button type="button" onClick={() => setTopUpOpen(true)} className="h-8 rounded-lg bg-orange px-3 text-xs font-bold text-white">{t("payAgain")}</button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {error ? <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm font-semibold text-red-700" role="alert">{error}</p> : null}
      {notice ? <p className="mt-3 rounded-lg border border-orange/30 bg-orange/10 p-3 text-sm font-semibold" role="status">{notice}</p> : null}

      {/* 1. 選檔 */}
      {!preview && !result ? (
        <div className="mt-3">
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click(); }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files?.[0]; if (f) setFile(f); }}
            className={`cursor-pointer rounded-lg border border-dashed p-6 text-center text-sm font-semibold transition-colors ${
              isDragging ? "border-mint bg-mint/10" : "border-charcoal/20 bg-white text-charcoal/65 hover:border-mint/50"
            }`}
          >
            <FileSpreadsheet size={22} className="mx-auto mb-1.5 text-charcoal/40" />
            {file ? file.name : t("dropzone")}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv,.numbers,.ods"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!file || busy === "upload"}
              onClick={() => void upload()}
              className="flex h-10 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40"
            >
              <Upload size={15} />
              {busy === "upload" ? <>{t("analyzing")}<DotsLoading /></> : t("uploadPreview")}
            </button>
          </div>
        </div>
      ) : null}

      {/* 2. 預覽 */}
      {preview && c ? (
        <div className="mt-3 space-y-4">
          <p className="text-sm text-charcoal/70">
            {t.rich("file", { name: preview.fileName, strong: (ch) => <strong>{ch}</strong> })}
            {preview.previouslyImported ? <span className="ml-2 rounded bg-charcoal/10 px-1.5 py-0.5 text-xs">{t("previouslyImported")}</span> : null}
          </p>

          <div>
            <p className="mb-1.5 text-xs font-bold text-charcoal/60">{t("compare.title")}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label={t("compare.totalRows")} value={c.totalRows} />
              <Stat label={t("compare.toCreate")} value={c.toCreate} hint={t("compare.rowsUnit")} tone={c.toCreate > 0 ? "ok" : undefined} />
              <Stat label={t("compare.toUpdate")} value={c.toUpdate} hint={t("compare.existingRecords")} />
              <Stat label={t("compare.duplicates")} value={c.unchanged + c.duplicateInFile} hint={c.duplicateInFile > 0 ? t("compare.duplicatesInFile", { count: c.duplicateInFile }) : t("compare.sameAsExisting")} />
              <Stat label={t("compare.suspect")} value={c.suspect} hint={c.suspectPending > 0 ? t("compare.suspectPending", { count: c.suspectPending }) : t("compare.suspectDone")} tone={c.suspectPending > 0 ? "warn" : undefined} />
              <Stat label={t("compare.errorRows")} value={c.errorRows} hint={t("compare.errorHint")} tone={c.errorRows > 0 ? "warn" : undefined} />
              {c.skippedByUser > 0 ? <Stat label={t("compare.skippedByUser")} value={c.skippedByUser} /> : null}
            </div>
          </div>

          <div>
            <p className="mb-1.5 text-xs font-bold text-charcoal/60">{t("cost.title")}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat label={t("cost.billable")} value={t("cost.billableValue", { count: preview.billableHeadcount })} hint={t("cost.billableHint")} />
              <Stat
                label={t("cost.charge")}
                value={preview.costIsFinal ? t("cost.chargeValue", { count: preview.billableHeadcount }) : t("cost.notFinal")}
                hint={preview.costIsFinal ? undefined : t("cost.pendingSuspects")}
              />
              <Stat label={t("cost.balance")} value={t("cost.chargeValue", { count: preview.wallet.balance })} />
              <Stat
                label={t("cost.balanceAfter")}
                value={t("cost.chargeValue", { count: preview.wallet.balanceAfter })}
                tone={preview.wallet.needsTopUp ? "warn" : undefined}
                hint={preview.wallet.balanceAfter < 0 && !preview.wallet.needsTopUp ? t("cost.tempAllowance", { floor: preview.wallet.floor }) : undefined}
              />
            </div>
            {!preview.costIsFinal ? <p className="mt-1.5 text-xs text-charcoal/55">{t("cost.estimateNote")}</p> : null}
          </div>

          {preview.warnings.length > 0 ? (
            <ul className="space-y-1 rounded-lg border border-orange/30 bg-orange/10 p-3 text-xs">
              {preview.warnings.map((w) => (
                <li key={w} className="flex gap-1.5"><AlertTriangle size={13} className="mt-0.5 shrink-0 text-orange" />{w}</li>
              ))}
            </ul>
          ) : null}

          {/* 疑似重複 */}
          {preview.suspects.length > 0 ? (
            <div className="rounded-lg border border-charcoal/10 bg-white p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold">{t("suspects.title", { count: preview.suspects.length })}</p>
                <div className="flex gap-2">
                  <button type="button" disabled={busy === "decide"} onClick={() => void decide({ bulk: "ALL_NEW" })}
                    className="h-8 rounded-lg border border-charcoal/20 px-2.5 text-xs font-semibold hover:bg-paper">{t("suspects.allNew")}</button>
                  <button type="button" disabled={busy === "decide"} onClick={() => void decide({ bulk: "ALL_SKIP" })}
                    className="h-8 rounded-lg border border-charcoal/20 px-2.5 text-xs font-semibold hover:bg-paper">{t("suspects.allSkip")}</button>
                </div>
              </div>
              <p className="mt-1 text-xs text-charcoal/55">{t("suspects.note")}</p>
              <ul className="mt-2 divide-y divide-charcoal/10">
                {preview.suspects.map((s) => {
                  const action = s.decision?.action;
                  return (
                    <li key={s.rowNumber} className="py-2.5 text-sm">
                      <p>
                        <span className="text-xs text-charcoal/45">{t("suspects.row", { n: s.rowNumber })}</span>{" "}
                        <strong>{s.name}</strong>・{s.phone}
                        {s.capacity > 1 ? <span className="text-xs text-charcoal/55">{t("suspects.people", { count: s.capacity })}</span> : null}
                      </p>
                      <p className="mt-0.5 text-xs text-charcoal/55">
                        {t("suspects.existing", { list: s.candidates.map((cand) => `${cand.name} (${cand.phone})`).join(t("suspects.listSeparator")) })}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
                        {s.candidates.map((cand) => (
                          <label key={cand.id} className="flex items-center gap-1">
                            <input type="radio" name={`d-${s.rowNumber}`} className="accent-orange"
                              checked={action === "UPDATE" && s.decision?.targetId === cand.id}
                              onChange={() => void decide({ decisions: { [s.rowNumber]: { action: "UPDATE", targetId: cand.id } } })} />
                            {t("suspects.updateOne", { name: cand.name })}
                          </label>
                        ))}
                        <label className="flex items-center gap-1">
                          <input type="radio" name={`d-${s.rowNumber}`} className="accent-orange" checked={action === "NEW"}
                            onChange={() => void decide({ decisions: { [s.rowNumber]: { action: "NEW" } } })} />
                          {t("suspects.asNew")}
                        </label>
                        <label className="flex items-center gap-1">
                          <input type="radio" name={`d-${s.rowNumber}`} className="accent-orange" checked={action === "SKIP"}
                            onChange={() => void decide({ decisions: { [s.rowNumber]: { action: "SKIP" } } })} />
                          {t("suspects.skip")}
                        </label>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {/* 錯誤列 */}
          {preview.errors.length > 0 ? (
            <details className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
              <summary className="cursor-pointer font-bold text-red-700">{t("errors.summary", { count: c.errorRows })}</summary>
              <ul className="mt-2 max-h-48 space-y-1 overflow-y-auto text-xs">
                {preview.errors.map((e, i) => (
                  <li key={`${e.rowNumber}-${i}`}>{t("errors.item", { n: e.rowNumber, field: e.field, reason: e.reason })}</li>
                ))}
              </ul>
              {preview.errorsTruncated ? <p className="mt-1 text-xs text-charcoal/55">{t("errors.truncated")}</p> : null}
              <button type="button" onClick={() => downloadErrorCsv(preview.errors, preview.fileName, t.raw("errorCsv.headers") as string[], t("errorCsv.fileName", { name: preview.fileName.replace(/\.[^.]+$/, "") }))}
                className="mt-2 flex h-8 items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 text-xs font-bold text-red-700">
                <Download size={13} />{t("errors.download")}
              </button>
            </details>
          ) : null}

          <div className="flex flex-wrap items-center gap-2">
            {preview.wallet.needsTopUp ? (
              <button type="button" onClick={() => setTopUpOpen(true)} disabled={!preview.costIsFinal}
                className="h-10 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
                {t("actions.topUpContinue")}
              </button>
            ) : (
              <button type="button" onClick={() => void confirmImport()}
                disabled={busy !== "" || !preview.costIsFinal || preview.capacity.blocked || nothingToDo}
                className="h-10 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
                {busy === "confirm" ? <>{t("actions.importing")}<DotsLoading /></> : preview.billableHeadcount > 0 ? t("actions.confirmAndCharge", { count: preview.billableHeadcount }) : t("actions.confirm")}
              </button>
            )}
            <button type="button" onClick={cancelPreview} className="h-10 rounded-lg border border-charcoal/15 bg-white px-4 text-sm font-semibold hover:bg-paper">
              {t("actions.cancel")}
            </button>
            {nothingToDo && c.suspectPending === 0 ? <span className="text-xs text-charcoal/55">{t("actions.nothingToDo")}</span> : null}
          </div>
          <p className="text-xs text-charcoal/45">{t("actions.cancelNote")}</p>
        </div>
      ) : null}

      {/* 3. 結果 */}
      {result ? (
        <div className="mt-3 space-y-3">
          <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-bold">{t("result.title")}</p>
              <p className="mt-0.5">
                {t("result.summary", { created: result.created, updated: result.updated, skipped: result.unchanged + result.duplicateInFile + result.skippedByUser })}
                {result.errorRows > 0 ? t("result.errors", { count: result.errorRows }) : ""}{t("result.charged", { billed: result.billedHeadcount, balance: result.balanceAfter })}
              </p>
            </div>
          </div>
          {result.balanceAfter < 0 && !reminderDismissed ? (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-orange/30 bg-orange/10 p-3 text-sm" role="status">
              <p>
                {t.rich("result.lowBalance", { balance: result.balanceAfter, strong: (ch) => <strong>{ch}</strong> })}
                <Link href="/admin/billing" className="ml-1 font-bold text-orange underline">{t("result.goTopUp")}</Link>
              </p>
              <button type="button" onClick={() => setReminderDismissed(true)} aria-label={t("result.dismissAria")} className="rounded p-1 hover:bg-white/60"><X size={14} /></button>
            </div>
          ) : null}
          <div className="flex gap-2">
            <button type="button" onClick={reset} className="h-9 rounded-lg border border-charcoal/15 bg-white px-4 text-sm font-semibold hover:bg-paper">{t("result.importAnother")}</button>
            {onClose ? <button type="button" onClick={onClose} className="h-9 rounded-lg bg-orange px-4 text-sm font-bold text-white">{t("result.done")}</button> : null}
          </div>
        </div>
      ) : null}

      {/* 匯入歷史 */}
      <div className="mt-4 border-t border-charcoal/10 pt-3">
        <button type="button" onClick={() => { const next = !showHistory; setShowHistory(next); if (next) void loadHistory(); }}
          className="flex items-center gap-1.5 text-xs font-bold text-charcoal/60 hover:text-charcoal">
          <History size={14} />{t("history.title")}
        </button>
        {showHistory ? (
          history === null ? <p className="mt-2 text-xs text-charcoal/50">{t("history.loading")}</p>
            : history.length === 0 ? <p className="mt-2 text-xs text-charcoal/50">{t("history.empty")}</p>
              : (
                <ul className="mt-2 divide-y divide-charcoal/10 rounded-lg border border-charcoal/10 bg-white text-xs">
                  {history.map((h) => (
                    <li key={h.id} className="px-3 py-2">
                      <p className="font-semibold">{h.fileName}<span className="ml-2 font-normal text-charcoal/50">{h.confirmedAt ? formatDate(h.confirmedAt, locale) : ""}</span></p>
                      {h.result ? (
                        <p className="mt-0.5 text-charcoal/60">
                          {t("history.line", { created: h.result.created, updated: h.result.updated, skipped: h.result.unchanged + h.result.duplicateInFile + h.result.skippedByUser, billed: h.result.billedHeadcount, balance: h.result.balanceAfter })}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )
        ) : null}
      </div>

      <TopUpDialog
        open={topUpOpen}
        token={token}
        onClose={() => setTopUpOpen(false)}
        needed={preview?.billableHeadcount ?? 0}
        balance={preview?.wallet.balance ?? 0}
        returnTo={returnTo}
      />
    </div>
  );
}
