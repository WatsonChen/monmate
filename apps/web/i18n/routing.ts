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
  // cookie 偵測維持開啟：選過語言的使用者回到無前綴網址時，導向他選的語言。
  // 不依瀏覽器語言（Accept-Language）導向——這在 proxy.ts 裡把標頭拿掉，所以沒有 cookie 的請求一律是繁中
  localeDetection: true,
  localeCookie: { name: LOCALE_COOKIE, maxAge: LOCALE_COOKIE_MAX_AGE, sameSite: "lax" },
  // hreflang 由各頁的 metadata 輸出，不再另外送 Link 標頭，避免重複
  alternateLinks: false
});
