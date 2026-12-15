export const locales = ["zh-TW", "en", "ja", "ko"] as const;
export type Locale = (typeof locales)[number];

// 繁體中文是預設語言：沒有 cookie、瀏覽器語言也對不上時就用它
export const defaultLocale: Locale = "zh-TW";

// 使用者選擇的語言存在這個 cookie（1 年）；沒有 cookie 時才看瀏覽器的 Accept-Language
export const LOCALE_COOKIE = "NEXT_LOCALE";
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

// 語言選單顯示用：一律用該語言自己的名字，不論目前介面是哪個語言
export const localeNames: Record<Locale, string> = {
  "zh-TW": "繁體中文",
  en: "English",
  ja: "日本語",
  ko: "한국어"
};

// <html lang>、og:locale、JSON-LD inLanguage
export const htmlLang: Record<Locale, string> = {
  "zh-TW": "zh-Hant",
  en: "en",
  ja: "ja",
  ko: "ko"
};
export const ogLocale: Record<Locale, string> = {
  "zh-TW": "zh_TW",
  en: "en_US",
  ja: "ja_JP",
  ko: "ko_KR"
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** 把 Accept-Language 標頭（如 "ja,en-US;q=0.8"）對應到支援的語言；對不上回傳 undefined */
export function matchAcceptLanguage(header: string | null | undefined): Locale | undefined {
  if (!header) return undefined;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, ...params] = part.trim().split(";");
      const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
      return { tag: tag.toLowerCase(), q: q ? Number(q.slice(2)) : 1 };
    })
    .filter((x) => x.tag && x.tag !== "*" && Number.isFinite(x.q) && x.q > 0)
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const lang = tag.split("-")[0];
    // 所有中文（含 zh-CN、zh-HK）都先給繁體中文：目前沒有簡體版，繁體是最接近的選擇
    if (lang === "zh") return "zh-TW";
    if (lang === "en") return "en";
    if (lang === "ja") return "ja";
    if (lang === "ko") return "ko";
  }
  return undefined;
}
