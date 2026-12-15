"use client";

import { ChevronDown, Calculator } from "lucide-react";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { BRANDING_CREDITS, cheapestPlan, describePlan, formatTwdRef, type PricingTier } from "../lib/pricing";
import { signupBonusCopy } from "../lib/signup-bonus";

const MAX_HEADCOUNT = 100000;

export function CreditEstimator({ tiers }: { tiers: PricingTier[] }) {
  const t = useTranslations("pricing");
  const tc = useTranslations("common");
  const locale = useLocale();
  const bold = (c: React.ReactNode) => <span className="font-bold">{c}</span>;
  const [isOpen, setIsOpen] = useState(false);
  const [headcount, setHeadcount] = useState("100");
  const [branding, setBranding] = useState(false);

  const people = Math.min(MAX_HEADCOUNT, Math.max(0, Math.floor(Number(headcount) || 0)));
  const brandingCost = branding ? BRANDING_CREDITS : 0;
  const needed = people + brandingCost;
  const plan = needed > 0 ? cheapestPlan(needed, tiers) : null;

  return (
    <div className="overflow-hidden rounded-lg border border-charcoal/10 bg-paper">
      <button
        type="button"
        data-ga-event="estimator_toggle"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2">
          <Calculator size={18} className="shrink-0 text-orange" />
          <span className="text-base font-bold">{t("estimator.toggle")}</span>
        </span>
        <ChevronDown
          size={18}
          className={`shrink-0 text-charcoal/40 transition-transform duration-300 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      <div
        className="grid transition-[grid-template-rows] duration-300 ease-out"
        style={{ gridTemplateRows: isOpen ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="px-5 pb-5">
            <p className="text-xs leading-5 text-charcoal/60">
              {t("estimator.intro", { bonus: signupBonusCopy(tc).exampleNote })}
            </p>
            <div className="mt-4 flex flex-wrap items-end gap-4">
              <label className="block">
                <span className="text-sm font-semibold">{t("estimator.headcount")}</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={MAX_HEADCOUNT}
                  value={headcount}
                  onChange={(e) => setHeadcount(e.target.value)}
                  className="mt-1 block h-11 w-40 rounded-lg border border-charcoal/15 bg-white px-3 text-base"
                />
              </label>
              <label className="flex h-11 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={branding}
                  onChange={(e) => setBranding(e.target.checked)}
                  className="h-4 w-4 accent-orange"
                />
                {t("estimator.branding", { credits: BRANDING_CREDITS })}
              </label>
            </div>

            <div className="mt-5 rounded-lg bg-white p-4 text-sm" aria-live="polite">
              {plan ? (
                <>
                  <p>
                    {branding ? (
                      <>{t.rich("estimator.breakdown", { people, branding: brandingCost, b: bold })}</>
                    ) : null}
                    {t.rich("estimator.needed", { count: needed, b: (c) => <span className="font-bold text-orange">{c}</span> })}
                  </p>
                  <p className="mt-2 text-charcoal/70">
                    {t.rich("estimator.best", {
                      plan: describePlan(plan.counts, tc, tiers),
                      total: formatTwdRef(plan.total, locale),
                      b: (c) => <span className="font-bold text-charcoal">{c}</span>,
                    })}
                  </p>
                  <p className="mt-1 text-xs text-charcoal/50">
                    {t("estimator.keep")}
                  </p>
                </>
              ) : (
                <p className="text-charcoal/60">{t("estimator.empty")}</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
