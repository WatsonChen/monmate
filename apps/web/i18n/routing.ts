import { defineRouting } from "next-intl/routing";
import { defaultLocale, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, locales } from "./config";

// 行銷頁（首頁、價格、關於、指南、案例、情境、條款）用網址前綴區分語言：
//   繁中（預設）不帶前綴：/pricing　　其他語言：/en/pricing、/ja/pricing、/ko/pricing
// 這樣既有的繁中網址、外部連結與搜尋排名都不用動。
// 後台、活動報名／報到、工作人員頁面不在這套路由裡，語言仍由 cookie 決定（見 i18n/request.ts）。
export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "as-needed",
  // 瀏覽器語言偵測只發生在「沒有前綴、也沒有 cookie」的行銷頁請求；已有前綴的網址一律照網址
  localeDetection: true,
  localeCookie: { name: LOCALE_COOKIE, maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" },
  // hreflang 由各頁的 metadata 輸出，不再另外送 Link 標頭，避免重複
  alternateLinks: false
});
