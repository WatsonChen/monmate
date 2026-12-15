import type { Locale } from "../../i18n/config";

// Hand-rolled instead of Date#toLocaleString: ICU in Node and in the browser format
// weekday+date combos with different spacing (e.g. narrow no-break space before "PM"),
// which fails hydration on any page that SSRs this. Reading via getUTC* after shifting
// by a fixed +8h also sidesteps whatever local timezone the server process happens to
// run in (commonly UTC on Vercel), so events always render true Taiwan wall-clock time
// on both sides — in every language.
const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

const WEEKDAYS: Record<Locale, string[]> = {
  "zh-TW": ["日", "一", "二", "三", "四", "五", "六"],
  en: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  ja: ["日", "月", "火", "水", "木", "金", "土"],
  ko: ["일", "월", "화", "수", "목", "금", "토"]
};
const MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function toTaipei(date: Date) {
  return new Date(date.getTime() + TAIPEI_OFFSET_MS);
}

/** 活動日期＋時間，例：2026年12月15日週二 下午2:30 / Tue, Dec 15, 2026, 2:30 PM / 2026年12月15日(火) 14:30 / 2026년 12월 15일 (화) 오후 2:30 */
export function formatEventDate(date: Date, locale: Locale = "zh-TW") {
  const d = toTaipei(date);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + 1;
  const day = d.getUTCDate();
  const weekday = WEEKDAYS[locale][d.getUTCDay()];
  const time = formatEventTime(date, locale);
  switch (locale) {
    case "en":
      return `${weekday}, ${MONTHS_EN[m - 1]} ${day}, ${y}, ${time}`;
    case "ja":
      return `${y}年${m}月${day}日(${weekday}) ${time}`;
    case "ko":
      return `${y}년 ${m}월 ${day}일 (${weekday}) ${time}`;
    default:
      return `${y}年${m}月${day}日週${weekday} ${time}`;
  }
}

/** 只有時間，例：下午2:30 / 2:30 PM / 14:30 / 오후 2:30 */
export function formatEventTime(date: Date, locale: Locale = "zh-TW") {
  const d = toTaipei(date);
  const hours24 = d.getUTCHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = String(d.getUTCMinutes()).padStart(2, "0");
  switch (locale) {
    case "en":
      return `${hours12}:${minutes} ${hours24 < 12 ? "AM" : "PM"}`;
    case "ja":
      return `${String(hours24).padStart(2, "0")}:${minutes}`;
    case "ko":
      return `${hours24 < 12 ? "오전" : "오후"} ${hours12}:${minutes}`;
    default:
      return `${hours24 < 12 ? "上午" : "下午"}${hours12}:${minutes}`;
  }
}
