"use client";

import type {
  BillingStatusDTO,
  PaymentStatusDTO,
  CheckoutSessionDTO,
  CreditTransactionReason,
  PricingTierDTO
} from "@monmate/types";
import { CreditCard, RefreshCcw, Receipt, History } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { perPointPrice } from "../lib/pricing";
import { REFUND_TERMS_VERSION } from "../lib/refund-terms";
import { PurchaseConsentDialog } from "./PurchaseConsentDialog";
import { DotsLoading } from "./DotsLoading";
import { signupBonusCopy } from "../lib/signup-bonus";

// 狀態與異動項目的文字在 messages/<locale>/adminBilling.json 的 status.* / reason.*
const STATUS_KEYS = ["PENDING", "PAID", "FAILED", "EXPIRED", "CANCELED", "REFUNDED"];

const statusColor: Record<string, string> = {
  PAID: "text-green-600",
  PENDING: "text-yellow-600",
  FAILED: "text-red-500",
  EXPIRED: "text-charcoal/40",
  CANCELED: "text-charcoal/40",
  REFUNDED: "text-blue-500"
};

const REASON_KEYS: CreditTransactionReason[] = [
  "PAYMENT_TOPUP",
  "ATTENDEE_CREATE",
  "ATTENDEE_IMPORT",
  "MANUAL_ADJUSTMENT",
  "SIGNUP_BONUS",
  "FEATURE_UNLOCK"
];

export function AdminBillingClient() {
  const t = useTranslations("adminBilling");
  const tc = useTranslations("common");
  const format = useFormatter();
  const formatDate = (value: string) =>
    format.dateTime(new Date(value), { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
  // 金額一律是新台幣；語系只影響數字的千分位格式
  const twd = (n: number) => `NT$ ${format.number(n)}`;
  const [token, setToken] = useState("");
  const [billing, setBilling] = useState<BillingStatusDTO | null>(null);
  const [pricingTiers, setPricingTiers] = useState<PricingTierDTO[]>([]);
  const [selectedTierId, setSelectedTierId] = useState("SMALL");
  const [message, setMessage] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function loadBilling(nextToken = token) {
    if (!nextToken) return;
    const res = await apiFetch<BillingStatusDTO>("/billing/status", { token: nextToken });
    if (res.success && res.data) setBilling(res.data);
  }

  async function loadPricingTiers(nextToken = token) {
    if (!nextToken) return;
    const res = await apiFetch<PricingTierDTO[]>("/billing/pricing-tiers", { token: nextToken });
    if (res.success && res.data) {
      setPricingTiers(res.data);
      setSelectedTierId(res.data[0]?.id ?? "SMALL");
    }
  }

  useEffect(() => {
    const storedToken = window.localStorage.getItem("monmate.token") ?? "";
    setToken(storedToken);
    const params = new URLSearchParams(window.location.search);
    const paymentId = params.get("paymentId");
    // 返回網址上的狀態只用來決定顯示什麼，是否入帳一律向後端確認（後端驗簽金流通知後才會加點）
    if (paymentId && storedToken) {
      void confirmPayment(paymentId, storedToken);
    } else if (params.get("payment") === "failed") {
      setMessage(t("paymentFailedRetry"));
    }
    void loadBilling(storedToken);
    void loadPricingTiers(storedToken);
  }, []);

  async function confirmPayment(paymentId: string, authToken: string) {
    setMessage(t("confirming"));
    for (let i = 0; i < 30; i += 1) {
      const res = await apiFetch<PaymentStatusDTO>(`/billing/payments/${paymentId}`, { token: authToken });
      if (res.success && res.data) {
        const p = res.data;
        if (p.status === "PAID") {
          setMessage(t("paymentDone"));
          void loadBilling(authToken);
          window.dispatchEvent(new CustomEvent("credits-changed"));
          return;
        }
        if (p.status === "FAILED" || p.status === "CANCELED" || p.status === "EXPIRED") {
          setMessage(t("paymentCanceled"));
          return;
        }
        if (p.stale) break;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    setMessage(t("paymentPending"));
  }

  async function checkout() {
    setIsCheckingOut(true);
    setMessage("");
    const res = await apiFetch<CheckoutSessionDTO>("/billing/checkout-session", {
      method: "POST",
      token,
      // 同時把「使用者同意了哪一版退款條款」送給後端留存
      body: JSON.stringify({ tierId: selectedTierId, acceptedRefundTerms: true, termsVersion: REFUND_TERMS_VERSION })
    });
    setIsCheckingOut(false);
    if (!res.success || !res.data) {
      setMessage(res.error?.message ?? t("checkoutFailed"));
      return;
    }
    const form = document.createElement("form");
    form.method = res.data.method;
    form.action = res.data.action;
    Object.entries(res.data.fields).forEach(([n, v]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = n;
      input.value = v;
      form.append(input);
    });
    document.body.append(form);
    form.submit();
  }

  const credits = billing?.attendeeCredits ?? 0;
  const selectedTier = pricingTiers.find((t) => t.id === selectedTierId);

  return (
    <>
      <div>
        <p className="text-sm font-bold text-orange">{t("kicker")}</p>
        <h1 className="text-2xl font-bold">{t("title")}</h1>
      </div>

      {message && (
        <section className={`mt-5 rounded-lg border p-4 text-sm font-semibold ${
          message === t("paymentDone") ? "border-green-200 bg-green-50 text-green-700" : "border-orange/20 bg-orange/10"
        }`}>
          {message}
        </section>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1fr]">
        {/* 餘額卡片 */}
        <section className="rounded-lg border border-charcoal/10 bg-white p-5">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange/15 text-orange">
              <CreditCard size={20} />
            </span>
            <div>
              <h2 className="text-lg font-bold">{t("currentCredits")}</h2>
              <p className="text-sm text-charcoal/60">{t("currentCreditsHint")}</p>
            </div>
            <button
              type="button"
              onClick={() => void loadBilling()}
              className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-charcoal/15 hover:bg-paper"
            >
              <RefreshCcw size={14} />
            </button>
          </div>
          <div className="mt-5 flex items-end gap-2">
            <span className="text-5xl font-bold text-orange">{credits}</span>
            <span className="mb-1 text-lg font-semibold text-charcoal/60">{t("unit")}</span>
          </div>
          <p className="mt-2 text-xs text-charcoal/50">
            {t("deductNote")}
          </p>
          <p className="mt-1 text-xs text-charcoal/50">{signupBonusCopy(tc).rules}</p>
        </section>

        {/* 購買方案 */}
        <section className="rounded-lg border border-charcoal/10 bg-white p-5">
          <h2 className="text-lg font-bold">{t("buyCredits")}</h2>
          <p className="mt-1 text-sm text-charcoal/60">{t("buyHint")}</p>
          <p className="mt-1 text-xs text-charcoal/50">{tc("currencyNote")}</p>

          <div className="mt-4 space-y-2">
            {pricingTiers.map((tier) => (
              <label
                key={tier.id}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-3 text-sm transition-colors ${
                  selectedTierId === tier.id
                    ? "border-orange bg-orange/10"
                    : "border-charcoal/10 bg-paper hover:border-charcoal/20"
                }`}
              >
                <span>
                  <span className="block font-bold">{tier.label}</span>
                  <span className="text-xs text-charcoal/55">
                    {tc("credits", { count: tier.attendeeCredits })} · {tier.attendeeRange}
                  </span>
                </span>
                <span className="flex items-center gap-2 font-bold">
                  <span className="flex flex-col items-end">
                    <span className="text-xs font-normal text-charcoal/40 line-through">
                      {twd(tier.amount * 5)}
                    </span>
                    {twd(tier.amount)}
                  </span>
                  <input
                    type="radio"
                    name="pricingTier"
                    value={tier.id}
                    checked={selectedTierId === tier.id}
                    onChange={(e) => setSelectedTierId(e.target.value)}
                    className="accent-orange"
                  />
                </span>
              </label>
            ))}
          </div>

          {selectedTier && (
            <div className="mt-4 rounded-lg bg-paper p-3 text-sm">
              <div className="flex justify-between">
                <span className="text-charcoal/60">{t("summaryCredits")}</span>
                <span className="font-bold">{tc("credits", { count: selectedTier.attendeeCredits })}</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-charcoal/60">{t("unitPrice")}</span>
                <span className="flex flex-col items-end font-semibold">
                  <span className="text-xs font-normal text-charcoal/40 line-through">
                    {t("perCredit", { price: `NT$ ${(selectedTier.amount * 5 / selectedTier.attendeeCredits).toFixed(2)}` })}
                  </span>
                  {t("perCredit", { price: `NT$ ${perPointPrice({ credits: selectedTier.attendeeCredits, price: selectedTier.amount })}` })}
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-charcoal/10 pt-2">
                <span className="font-semibold">{t("total")}</span>
                <span className="flex flex-col items-end">
                  <span className="text-xs font-normal text-charcoal/40 line-through">
                    {twd(selectedTier.amount * 5)}
                  </span>
                  <span className="text-lg font-bold text-orange">
                    {twd(selectedTier.amount)}
                  </span>
                </span>
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={!token || isCheckingOut || pricingTiers.length === 0}
            onClick={() => setConfirmOpen(true)}
            className="mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-orange text-sm font-bold text-white disabled:opacity-40"
          >
            <CreditCard size={16} />
            {isCheckingOut ? <>{t("goingToPay")}<DotsLoading /></> : t("buyNow")}
          </button>
          <PurchaseConsentDialog
            open={confirmOpen}
            planLabel={selectedTier ? t("planLabel", { label: selectedTier.label, credits: selectedTier.attendeeCredits }) : ""}
            priceText={selectedTier ? twd(selectedTier.amount) : ""}
            busy={isCheckingOut}
            onCancel={() => setConfirmOpen(false)}
            onConfirm={() => void checkout()}
          />
        </section>
      </div>

      {/* 付款紀錄 */}
      {billing && billing.recentPayments.length > 0 && (
        <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
          <div className="flex items-center gap-2">
            <Receipt size={18} />
            <h2 className="text-lg font-bold">{t("paymentHistory")}</h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[560px] overflow-hidden rounded-lg border border-charcoal/10">
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr] bg-cloud px-4 py-3 text-sm font-bold">
                <span>{t("colPlan")}</span>
                <span>{t("colCredits")}</span>
                <span>{t("colAmount")}</span>
                <span>{t("colStatus")}</span>
                <span>{t("colDate")}</span>
              </div>
              {billing.recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr] items-center border-t border-charcoal/10 px-4 py-3 text-sm"
                >
                  <span className="font-semibold">{p.pricingTier ?? "—"}</span>
                  <span>{p.creditsGranted > 0 ? `+${p.creditsGranted}` : "—"}</span>
                  <span>{p.amountTotal != null ? twd(p.amountTotal) : "—"}</span>
                  <span className={`font-bold ${statusColor[p.status] ?? ""}`}>
                    {STATUS_KEYS.includes(p.status) ? t(`status.${p.status}`) : p.status}
                  </span>
                  <span className="text-charcoal/60">{p.paidAt ? formatDate(p.paidAt) : formatDate(p.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 點數異動明細 */}
      {billing && billing.recentTransactions.length > 0 && (
        <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
          <div className="flex items-center gap-2">
            <History size={18} />
            <h2 className="text-lg font-bold">{t("transactions")}</h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[560px] overflow-hidden rounded-lg border border-charcoal/10">
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr] bg-cloud px-4 py-3 text-sm font-bold">
                <span>{t("colItem")}</span>
                <span>{t("colChange")}</span>
                <span>{t("colBalanceAfter")}</span>
                <span>{t("colDate")}</span>
              </div>
              {billing.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr] items-center border-t border-charcoal/10 px-4 py-3 text-sm"
                >
                  <span className="font-semibold">
                    {REASON_KEYS.includes(tx.reason) ? t(`reason.${tx.reason}`) : tx.reason}
                    {tx.note && <span className="block text-xs font-normal text-charcoal/50">{tx.note}</span>}
                  </span>
                  <span className={`font-bold ${tx.amount > 0 ? "text-green-600" : "text-red-500"}`}>
                    {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                  </span>
                  <span>{tx.balanceAfter}</span>
                  <span className="text-charcoal/60">{formatDate(tx.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}