import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

// 只處理行銷頁：沒有前綴的網址依 cookie／瀏覽器語言導向（繁中維持原網址），
// 有前綴的網址照網址。後台、活動、報到、工作人員、API 與靜態檔不在 matcher 內。
// 新增行銷頁時，記得在這裡加上路徑（也要加進 app/sitemap.ts）。
export default createMiddleware(routing);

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
