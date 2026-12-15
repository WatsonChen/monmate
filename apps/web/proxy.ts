import { NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { isLocale, LOCALE_COOKIE } from "./i18n/config";
import { routing } from "./i18n/routing";

const intlMiddleware = createMiddleware(routing);

// 只處理行銷頁：有前綴的網址照網址；沒有前綴時，有語言 cookie（使用者在切換器選過）就導向該語言，
// 否則一律是繁中，不依瀏覽器語言（Accept-Language）自動導向。
// 後台、活動、報到、工作人員、API 與靜態檔不在 matcher 內。
// 新增行銷頁時，記得在這裡加上路徑（也要加進 app/sitemap.ts）。
export default function proxy(request: NextRequest) {
  if (!isLocale(request.cookies.get(LOCALE_COOKIE)?.value)) {
    const headers = new Headers(request.headers);
    headers.delete("accept-language");
    return intlMiddleware(new NextRequest(request, { headers }));
  }
  return intlMiddleware(request);
}

export const config = {
  matcher: [
    "/",
    "/(zh-TW|en|ja|ko)/:path*",
    "/pricing",
    "/about",
    "/privacy",
    "/refund",
    "/guides/:path*",
    "/cases/:path*",
    "/scenarios/:path*"
  ]
};
