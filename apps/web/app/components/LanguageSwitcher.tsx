"use client";

import { Globe } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter as useNextRouter } from "next/navigation";
import { useTransition } from "react";
import {
  isLocale,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  localeNames,
  locales
} from "../../i18n/config";
import { usePathname } from "../../i18n/navigation";
import { isMarketingPath, localePath } from "../../i18n/seo";

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const router = useNextRouter();
  // 不含語言前綴的路徑（/ja/pricing → /pricing）
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  function change(next: string) {
    if (!isLocale(next) || next === locale) return;
    // 記住選擇：後台、活動頁等沒有前綴的頁面由伺服器端 i18n/request.ts 讀這個 cookie
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    if (isMarketingPath(pathname)) {
      // 行銷頁：換到另一個語言的網址（繁中不帶前綴），保留查詢字串與錨點。
      // 用整頁載入而不是 client 端導覽：根 layout 的語言（<html lang>、翻譯 provider）要跟著重新產生
      const { search, hash } = window.location;
      window.location.assign(`${localePath(next, pathname)}${search}${hash}`);
    } else {
      startTransition(() => router.refresh());
    }
  }

  return (
    <label
      className={`relative inline-flex h-10 items-center gap-1.5 rounded-full border border-charcoal/15 bg-white pl-3 pr-2 text-sm font-semibold text-charcoal/80 ${
        pending ? "opacity-60" : ""
      } ${className}`}
    >
      <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span className="sr-only">{t("language")}</span>
      <select
        value={locale}
        onChange={(e) => change(e.target.value)}
        disabled={pending}
        className="cursor-pointer appearance-none bg-transparent pr-1 text-sm font-semibold focus:outline-none"
      >
        {locales.map((l) => (
          <option key={l} value={l} lang={l}>
            {localeNames[l]}
          </option>
        ))}
      </select>
    </label>
  );
}
