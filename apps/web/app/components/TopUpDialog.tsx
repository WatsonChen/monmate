"use client";

import { CREDIT_FLOOR, type CheckoutSessionDTO, type PricingTierDTO } from "@monmate/types";
import { CreditCard, X } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { apiFetch } from "../lib/api";
import { REFUND_TERMS_VERSION } from "../lib/refund-terms";
import { DotsLoading } from "./DotsLoading";
import { RefundConsent } from "./RefundConsent";

type Props = {
  open: boolean;
  token: string;
  onClose: () => void;
  // 本次實際新增的計費人數（含攜伴），也就是這次操作需要的點數
  needed: number;
  // 目前餘額
  balance: number;
  // 付款完成後要回到的站內後台路徑（會原樣帶回付款結果與匯入作業編號）
  returnTo: string;
  title?: string;
  description?: string;
};

export function TopUpDialog({ open, token, onClose, needed, balance, returnTo, title, description }: Props) {
  const t = useTranslations("topUp");
  const tc = useTranslations("common");
  const format = useFormatter();
  const [tiers, setTiers] = useState<PricingTierDTO[]>([]);
  const [tierId, setTierId] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [accepted, setAccepted] = useState(false);

  const balanceAfter = balance - needed;
  // 至少要補到操作後餘額不低於臨時額度下限
  const minTopUp = Math.max(0, CREDIT_FLOOR - balanceAfter);

  useEffect(() => {
    if (!open || !token) return;
    void apiFetch<PricingTierDTO[]>("/billing/pricing-tiers", { token }).then((res) => {
      if (!res.success || !res.data) {
        setError(res.error?.message ?? t("loadFailed"));
        return;
      }
      setTiers(res.data);
      const sorted = [...res.data].sort((a, b) => a.attendeeCredits - b.attendeeCredits);
      const enough = sorted.find((t) => t.attendeeCredits >= minTopUp) ?? sorted[sorted.length - 1];
      setTierId(enough?.id ?? "");
    });
  }, [open, token, minTopUp]);

  if (!open) return null;
  const selected = tiers.find((t) => t.id === tierId);
  const afterPurchase = selected ? balanceAfter + selected.attendeeCredits : balanceAfter;

  async function checkout() {
    setIsCheckingOut(true);
    setError("");
    const res = await apiFetch<CheckoutSessionDTO>("/billing/checkout-session", {
      method: "POST",
      token,
      body: JSON.stringify({ tierId, returnTo, acceptedRefundTerms: true, termsVersion: REFUND_TERMS_VERSION })
    });
    if (!res.success || !res.data) {
      setIsCheckingOut(false);
      setError(res.error?.message ?? t("checkoutFailed"));
      return;
    }
    const form = document.createElement("form");
    form.method = res.data.method;
    form.action = res.data.action;
    Object.entries(res.data.fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.append(input);
    });
    document.body.append(form);
    form.submit();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-charcoal/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">{title ?? t("defaultTitle")}</h2>
            <p className="mt-1 text-sm text-charcoal/60">{description ?? t("defaultDescription")}</p>
          </div>
          <button type="button" onClick={onClose} aria-label={tc("close")} className="rounded-lg p-1.5 text-charcoal/50 hover:bg-paper">
            <X size={18} />
          </button>
        </div>

        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 rounded-lg bg-paper p-4 text-sm">
          <dt className="text-charcoal/60">{t("billedPeople")}</dt>
          <dd className="font-bold">{tc("people", { count: needed })}</dd>
          <dt className="text-charcoal/60">{t("neededCredits")}</dt>
          <dd className="font-bold">{tc("credits", { count: needed })}</dd>
          <dt className="text-charcoal/60">{t("balance")}</dt>
          <dd className="font-bold">{tc("credits", { count: balance })}</dd>
          <dt className="text-charcoal/60">{t("balanceAfter")}</dt>
          <dd className="font-bold text-red-600">{tc("credits", { count: balanceAfter })}</dd>
        </dl>
        <p className="mt-2 text-xs text-charcoal/50">
          {t.rich("floorNote", { allowance: Math.abs(CREDIT_FLOOR), floor: CREDIT_FLOOR, min: minTopUp, strong: (c) => <strong>{c}</strong> })}
        </p>

        <p className="mt-2 text-xs text-charcoal/50">{tc("currencyNote")}</p>

        <div className="mt-4 space-y-2">
          {tiers.map((tier) => {
            const enough = tier.attendeeCredits >= minTopUp;
            return (
              <label
                key={tier.id}
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-3 text-sm ${
                  tierId === tier.id ? "border-orange bg-orange/10" : "border-charcoal/10 hover:border-charcoal/20"
                }`}
              >
                <span>
                  <span className="block font-bold">{tc("credits", { count: tier.attendeeCredits })}</span>
                  <span className="text-xs text-charcoal/55">
                    {tier.label}{enough ? "" : t("notEnough")}
                  </span>
                </span>
                <span className="flex items-center gap-2 font-bold">
                  NT$ {format.number(tier.amount)}
                  <input
                    type="radio"
                    name="topup-tier"
                    checked={tierId === tier.id}
                    onChange={() => setTierId(tier.id)}
                    className="accent-orange"
                  />
                </span>
              </label>
            );
          })}
        </div>

        {selected ? (
          <p className="mt-3 text-sm">
            {t.rich("afterPurchase", {
              credits: tc("credits", { count: afterPurchase }),
              strong: (c) => <strong className={afterPurchase < CREDIT_FLOOR ? "text-red-600" : "text-green-700"}>{c}</strong>,
            })}
            {afterPurchase < CREDIT_FLOOR ? t("stillBelowFloor") : ""}
          </p>
        ) : null}

        <div className="mt-4">
          <RefundConsent checked={accepted} onChange={setAccepted} />
        </div>

        {error ? <p className="mt-3 text-sm font-semibold text-red-600">{error}</p> : null}

        <div className="mt-5 flex gap-2">
          <button type="button" onClick={onClose} className="h-11 flex-1 rounded-lg border border-charcoal/15 text-sm font-semibold hover:bg-paper">
            {t("later")}
          </button>
          <button
            type="button"
            disabled={!tierId || !accepted || isCheckingOut}
            onClick={() => void checkout()}
            className="flex h-11 flex-[2] items-center justify-center gap-2 rounded-lg bg-orange text-sm font-bold text-white disabled:opacity-40"
          >
            <CreditCard size={16} />
            {isCheckingOut ? <>{t("goingToPay")}<DotsLoading /></> : t("goToPay")}
          </button>
        </div>
      </div>
    </div>
  );
}
