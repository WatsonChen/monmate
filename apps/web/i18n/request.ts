import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE, matchAcceptLanguage, type Locale } from "./config";
import { NAMESPACES } from "./namespaces";

export async function resolveLocale(): Promise<Locale> {
  const fromCookie = (await cookies()).get(LOCALE_COOKIE)?.value;
  if (isLocale(fromCookie)) return fromCookie;
  return matchAcceptLanguage((await headers()).get("accept-language")) ?? defaultLocale;
}

export async function loadMessages(locale: Locale) {
  const parts = await Promise.all(
    NAMESPACES.map(async (ns) => {
      const mod = await import(`../messages/${locale}/${ns}.json`);
      return [ns, mod.default] as const;
    })
  );
  return Object.fromEntries(parts);
}

export default getRequestConfig(async ({ requestLocale }) => {
  // 行銷頁：proxy 依網址前綴決定語言；其他頁面（後台、活動頁…）沒有前綴，改看 cookie／瀏覽器語言
  const fromUrl = await requestLocale;
  const locale = isLocale(fromUrl) ? fromUrl : await resolveLocale();
  return {
    locale,
    messages: await loadMessages(locale),
    // 缺字時退回字串本身的 key 路徑，不讓整頁壞掉；開發時 check-messages 會先抓出來
    onError: (error) => {
      if (process.env.NODE_ENV !== "production") console.warn(`[i18n] ${error.message}`);
    },
    getMessageFallback: ({ namespace, key }) => `${namespace}.${key}`
  };
});
