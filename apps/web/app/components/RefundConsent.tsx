"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "../../i18n/navigation";

// 購買前的退款條款重點與同意勾選。彈窗與儲值對話框共用，確保兩個購買入口說法一致。
export function RefundConsent({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const t = useTranslations("common");
  const locale = useLocale();
  const summary = t.raw("refund.summary") as string[];
  return (
    <div className="rounded-lg border border-charcoal/10 bg-paper p-4 text-sm">
      <p className="font-bold">{t("refund.summaryTitle")}</p>
      <ul className="mt-2 grid gap-1.5 pl-5 leading-6 text-charcoal/80">
        {summary.map((item) => (
          <li key={item} className="list-disc">
            {item}
          </li>
        ))}
      </ul>
      <label className="mt-3 flex cursor-pointer items-start gap-2.5 leading-6">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-orange"
        />
        <span>
          {t("refund.agreePrefix")}
          <Link href="/refund" target="_blank" rel="noopener" className="mx-0.5 font-bold text-orange underline">
            {t("refund.agreeLink")}
          </Link>
          {t("refund.agreeSuffix")}
        </span>
      </label>
      {locale !== "zh-TW" && <p className="mt-2 text-xs text-charcoal/50">{t("refund.zhOnlyNote")}</p>}
    </div>
  );
}
