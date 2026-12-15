import { defaultLocale, locales, type Locale } from "./config";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.monmate.tw").replace(/\/$/, "");

/** 某語言版本的路徑：繁中不帶前綴，其他語言加 /en、/ja、/ko。path 以 "/" 開頭（首頁是 "/"）。 */
export function localePath(locale: Locale, path: string): string {
  if (locale === defaultLocale) return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}

/** 絕對網址（JSON-LD、sitemap 用） */
export function localeUrl(locale: Locale, path: string): string {
  return `${siteUrl}${localePath(locale, path)}`;
}

/** metadata.alternates：自己指向自己的 canonical，加上四個語言與 x-default（指向繁中）的 hreflang */
export function localizedAlternates(path: string, locale: Locale) {
  return {
    canonical: localePath(locale, path),
    languages: {
      ...Object.fromEntries(locales.map((l) => [l === "zh-TW" ? "zh-Hant-TW" : l, localePath(l, path)])),
      "x-default": localePath(defaultLocale, path)
    }
  };
}

// 用網址前綴區分語言的行銷頁（proxy.ts 的 matcher 要與這裡一致）；其他頁面語言存在 cookie
const MARKETING_PREFIXES = ["/pricing", "/about", "/privacy", "/refund", "/guides", "/cases", "/scenarios"];
export function isMarketingPath(pathname: string): boolean {
  return pathname === "/" || MARKETING_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
