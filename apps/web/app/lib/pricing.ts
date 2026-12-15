import { FEATURE_UNLOCK_COSTS } from "@monmate/types";
import type { Translate } from "../components/RegistrationFieldsFieldset";

// 適用情境的簡短說明放在 messages/<locale>/common.json 的 tierFit.c<credits>，用 tierFit() 取
export type PricingTier = { credits: number; price: number };

// 與後端 billing.service.ts 的 pricingTiers 一致；不要在這裡調整價格
export const PRICING_TIERS: PricingTier[] = [
  { credits: 199, price: 590 },
  { credits: 599, price: 790 },
  { credits: 999, price: 990 },
];

export const BRANDING_CREDITS = FEATURE_UNLOCK_COSTS.BRANDING;

export const EXAMPLE_HEADCOUNTS = [50, 100, 300, 500, 1000];

// 以最低總價湊足所需點數（方案可重複購買）
export function cheapestPlan(needed: number, tiers: PricingTier[] = PRICING_TIERS) {
  const maxCredits = Math.max(...tiers.map((t) => t.credits));
  const limit = needed + maxCredits;
  const best: number[] = Array(limit + 1).fill(Infinity);
  const pick: number[] = Array(limit + 1).fill(-1);
  best[0] = 0;
  for (let c = 1; c <= limit; c++) {
    tiers.forEach((t, i) => {
      const prev = Math.max(0, c - t.credits);
      if (best[prev] + t.price < best[c]) {
        best[c] = best[prev] + t.price;
        pick[c] = i;
      }
    });
  }
  let target = needed;
  let bestCost = Infinity;
  for (let c = needed; c <= limit; c++) {
    if (best[c] < bestCost) {
      bestCost = best[c];
      target = c;
    }
  }
  const counts = tiers.map(() => 0);
  let c = target;
  while (c > 0) {
    counts[pick[c]] += 1;
    c = Math.max(0, c - tiers[pick[c]].credits);
  }
  const credits = counts.reduce((sum, n, i) => sum + n * tiers[i].credits, 0);
  return { total: bestCost, counts, credits };
}

/** 方案描述，例如「199 點 × 2、599 點 × 1」；t 是 common 命名空間的翻譯函式 */
export function describePlan(counts: number[], t: Translate, tiers: PricingTier[] = PRICING_TIERS) {
  return tiers
    .map((tier, i) => (counts[i] ? t("plan.item", { credits: tier.credits, count: counts[i] }) : null))
    .filter(Boolean)
    .join(t("plan.join"));
}

/** 方案的適用情境說明（小型講座首選…） */
export function tierFit(t: Translate, tier: Pick<PricingTier, "credits">) {
  return t(`tierFit.c${tier.credits}`);
}

export function estimateCost(headcount: number, withBranding = false) {
  const needed = headcount + (withBranding ? BRANDING_CREDITS : 0);
  return { needed, ...cheapestPlan(needed) };
}

// 每點價格：由方案價格與點數計算，四捨五入到兩位小數（全站共用，避免各處手寫不一致）
export function perPointPrice(tier: Pick<PricingTier, "credits" | "price">) {
  return (tier.price / tier.credits).toFixed(2);
}

// 金額一律是新台幣（NT$）：付款與扣款都以新台幣計，語系只影響千分位等數字格式
export function formatNumber(value: number, locale = "zh-TW") {
  return new Intl.NumberFormat(locale).format(value);
}

export function formatTwd(amount: number, locale = "zh-TW") {
  return `NT$${formatNumber(amount, locale)}`;
}

// 外幣「參考」換算：實際付款一律是新台幣，這只是讓海外使用者有個概念。
// 匯率是約略值（2026 年 11 月前後 1 TWD ≈ 0.031 USD／4.8 JPY／44 KRW），不即時更新；
// 匯率明顯變動時請調整這裡，並在頁面上維持「僅供參考」的說明（messages common.currencyNote）。
const REF_RATES = { en: 0.031, ja: 4.8, ko: 44 } as const;

/** 參考換算字串，如 "≈ US$19"、"約 ¥2,800"、"약 ₩26,000"；繁中沒有（回傳空字串） */
export function foreignRef(amount: number, locale = "zh-TW") {
  if (locale === "en") return `≈ US$${formatNumber(Math.round(amount * REF_RATES.en), locale)}`;
  if (locale === "ja") return `約 ¥${formatNumber(Math.round((amount * REF_RATES.ja) / 10) * 10, locale)}`;
  if (locale === "ko") return `약 ₩${formatNumber(Math.round((amount * REF_RATES.ko) / 100) * 100, locale)}`;
  return "";
}

/** 新台幣加外幣參考：用在表格與句子裡，如 "NT$590 (≈ US$18)"；繁中與 formatTwd 相同 */
export function formatTwdRef(amount: number, locale = "zh-TW") {
  const ref = foreignRef(amount, locale);
  return ref ? `${formatTwd(amount, locale)} (${ref})` : formatTwd(amount, locale);
}
