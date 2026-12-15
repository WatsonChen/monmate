"use client";

import type {
  BillingStatusDTO,
  PaymentStatusDTO,
  CheckoutSessionDTO,
  CreditTransactionReason,
  PricingTierDTO
} from "@monmate/types";
import { CreditCard, RefreshCcw, Receipt, History } from "lucide-react";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { perPointPrice } from "../lib/pricing";
import { REFUND_TERMS_VERSION } from "../lib/refund-terms";
import { PurchaseConsentDialog } from "./PurchaseConsentDialog";
import { DotsLoading } from "./DotsLoading";
import { SIGNUP_BONUS_RULES } from "../lib/signup-bonus";

function formatDate(value: string) {
  return new Date(value).toLocaleString("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
}

const statusLabel: Record<string, string> = {
  PENDING: "待付款",
  PAID: "已付款",
  FAILED: "付款失敗",
  EXPIRED: "已過期",
  CANCELED: "已取消",
  REFUNDED: "已退款"
};

const statusColor: Record<string, string> = {
  PAID: "text-green-600",
  PENDING: "text-yellow-600",
  FAILED: "text-red-500",
  EXPIRED: "text-charcoal/40",
  CANCELED: "text-charcoal/40",
  REFUNDED: "text-blue-500"
};

const reasonLabel: Record<CreditTransactionReason, string> = {
  PAYMENT_TOPUP: "購買加值",
  ATTENDEE_CREATE: "新增報名者",
  ATTENDEE_IMPORT: "匯入報名者",
  MANUAL_ADJUSTMENT: "人工調整",
  SIGNUP_BONUS: "註冊贈點",
  FEATURE_UNLOCK: "解鎖進階功能"
};

export function AdminBillingClient() {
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
      setMessage("付款失敗，請重試。");
    }
    void loadBilling(storedToken);
    void loadPricingTiers(storedToken);
  }, []);

  async function confirmPayment(paymentId: string, authToken: string) {
    setMessage("正在確認付款結果…");
    for (let i = 0; i < 30; i += 1) {
      const res = await apiFetch<PaymentStatusDTO>(`/billing/payments/${paymentId}`, { token: authToken });
      if (res.success && res.data) {
        const p = res.data;
        if (p.status === "PAID") {
          setMessage("付款完成！點數已入帳。");
          void loadBilling(authToken);
          window.dispatchEvent(new CustomEvent("credits-changed"));
          return;
        }
        if (p.status === "FAILED" || p.status === "CANCELED" || p.status === "EXPIRED") {
          setMessage("付款失敗或已取消，沒有扣款也沒有加點，可以重新購買。");
          return;
        }
        if (p.stale) break;
      }
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
    setMessage("尚未收到付款結果。若你已付款，點數會在金流通知到達後自動入帳，請稍後重新整理本頁。");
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
      setMessage(res.error?.message ?? "建立付款連結失敗");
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
        <p className="text-sm font-bold text-orange">儲值</p>
        <h1 className="text-2xl font-bold">點數管理</h1>
      </div>

      {message && (
        <section className={`mt-5 rounded-lg border p-4 text-sm font-semibold ${
          message.includes("完成") ? "border-green-200 bg-green-50 text-green-700" : "border-orange/20 bg-orange/10"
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
              <h2 className="text-lg font-bold">目前點數</h2>
              <p className="text-sm text-charcoal/60">可用於新增報到名額，或解鎖活動的進階功能</p>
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
            <span className="mb-1 text-lg font-semibold text-charcoal/60">點</span>
          </div>
          <p className="mt-2 text-xs text-charcoal/50">
            新增或匯入報名者時依實際人數扣點，活動的人數上限僅作為容量設定
          </p>
          <p className="mt-1 text-xs text-charcoal/50">{SIGNUP_BONUS_RULES}</p>
        </section>

        {/* 購買方案 */}
        <section className="rounded-lg border border-charcoal/10 bg-white p-5">
          <h2 className="text-lg font-bold">購買點數</h2>
          <p className="mt-1 text-sm text-charcoal/60">選擇方案後前往藍新金流付款</p>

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
                    {tier.attendeeCredits} 點 · {tier.attendeeRange}
                  </span>
                </span>
                <span className="flex items-center gap-2 font-bold">
                  <span className="flex flex-col items-end">
                    <span className="text-xs font-normal text-charcoal/40 line-through">
                      NT$ {(tier.amount * 5).toLocaleString()}
                    </span>
                    NT$ {tier.amount.toLocaleString()}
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
                <span className="text-charcoal/60">購買點數</span>
                <span className="font-bold">{selectedTier.attendeeCredits} 點</span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-charcoal/60">單價</span>
                <span className="flex flex-col items-end font-semibold">
                  <span className="text-xs font-normal text-charcoal/40 line-through">
                    NT$ {(selectedTier.amount * 5 / selectedTier.attendeeCredits).toFixed(2)} / 點
                  </span>
                  NT$ {perPointPrice({ credits: selectedTier.attendeeCredits, price: selectedTier.amount })} / 點
                </span>
              </div>
              <div className="mt-2 flex justify-between border-t border-charcoal/10 pt-2">
                <span className="font-semibold">總計</span>
                <span className="flex flex-col items-end">
                  <span className="text-xs font-normal text-charcoal/40 line-through">
                    NT$ {(selectedTier.amount * 5).toLocaleString()}
                  </span>
                  <span className="text-lg font-bold text-orange">
                    NT$ {selectedTier.amount.toLocaleString()}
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
            {isCheckingOut ? <>前往付款<DotsLoading /></> : "立即購買"}
          </button>
          <PurchaseConsentDialog
            open={confirmOpen}
            planLabel={selectedTier ? `${selectedTier.label}（${selectedTier.attendeeCredits} 點）` : ""}
            priceText={selectedTier ? `NT$ ${selectedTier.amount.toLocaleString()}` : ""}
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
            <h2 className="text-lg font-bold">付款紀錄</h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[560px] overflow-hidden rounded-lg border border-charcoal/10">
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr] bg-cloud px-4 py-3 text-sm font-bold">
                <span>方案</span>
                <span>點數</span>
                <span>金額</span>
                <span>狀態</span>
                <span>日期</span>
              </div>
              {billing.recentPayments.map((p) => (
                <div
                  key={p.id}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr_1fr] items-center border-t border-charcoal/10 px-4 py-3 text-sm"
                >
                  <span className="font-semibold">{p.pricingTier ?? "—"}</span>
                  <span>{p.creditsGranted > 0 ? `+${p.creditsGranted}` : "—"}</span>
                  <span>NT$ {p.amountTotal?.toLocaleString() ?? "—"}</span>
                  <span className={`font-bold ${statusColor[p.status] ?? ""}`}>
                    {statusLabel[p.status] ?? p.status}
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
            <h2 className="text-lg font-bold">點數異動明細</h2>
          </div>
          <div className="mt-4 overflow-x-auto">
            <div className="min-w-[560px] overflow-hidden rounded-lg border border-charcoal/10">
              <div className="grid grid-cols-[1fr_1fr_1fr_1fr] bg-cloud px-4 py-3 text-sm font-bold">
                <span>項目</span>
                <span>異動</span>
                <span>異動後餘額</span>
                <span>日期</span>
              </div>
              {billing.recentTransactions.map((t) => (
                <div
                  key={t.id}
                  className="grid grid-cols-[1fr_1fr_1fr_1fr] items-center border-t border-charcoal/10 px-4 py-3 text-sm"
                >
                  <span className="font-semibold">
                    {reasonLabel[t.reason] ?? t.reason}
                    {t.note && <span className="block text-xs font-normal text-charcoal/50">{t.note}</span>}
                  </span>
                  <span className={`font-bold ${t.amount > 0 ? "text-green-600" : "text-red-500"}`}>
                    {t.amount > 0 ? `+${t.amount}` : t.amount}
                  </span>
                  <span>{t.balanceAfter}</span>
                  <span className="text-charcoal/60">{formatDate(t.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}