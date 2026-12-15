import type { MetadataRoute } from "next";
import { locales } from "../i18n/config";
import { localeUrl } from "../i18n/seo";
import { contentDate } from "./lib/content-dates";

type Entry = { path: string; changeFrequency: "weekly" | "monthly" | "yearly"; priority: number; zhOnly?: boolean };

// 新增行銷頁時，也要加進 proxy.ts 的 matcher
const PAGES: Entry[] = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/pricing", changeFrequency: "monthly", priority: 0.8 },
  { path: "/scenarios/school", changeFrequency: "monthly", priority: 0.7 },
  { path: "/scenarios/seminar", changeFrequency: "monthly", priority: 0.7 },
  { path: "/scenarios/excel-list", changeFrequency: "monthly", priority: 0.7 },
  { path: "/scenarios/brand-event", changeFrequency: "monthly", priority: 0.7 },
  { path: "/scenarios/community", changeFrequency: "monthly", priority: 0.7 },
  { path: "/guides", changeFrequency: "monthly", priority: 0.7 },
  { path: "/about", changeFrequency: "yearly", priority: 0.5 },
  { path: "/guides/offline-check-in", changeFrequency: "monthly", priority: 0.6 },
  { path: "/guides/export-attendance-report", changeFrequency: "monthly", priority: 0.6 },
  { path: "/cases/elementary-school", changeFrequency: "monthly", priority: 0.6 },
  // 條款只有繁中版，不列出其他語言
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3, zhOnly: true },
  { path: "/refund", changeFrequency: "yearly", priority: 0.3, zhOnly: true }
];

// 每個語言版本各一筆，並用 alternates.languages 互相標示（hreflang）
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ path, changeFrequency, priority, zhOnly }) => {
    const langs = zhOnly ? (["zh-TW"] as const) : locales;
    const languages = {
      ...Object.fromEntries(langs.map((l) => [l === "zh-TW" ? "zh-Hant-TW" : l, localeUrl(l, path)])),
      "x-default": localeUrl("zh-TW", path)
    };
    return langs.map((l) => ({
      url: localeUrl(l, path),
      lastModified: contentDate(path),
      changeFrequency,
      priority,
      ...(zhOnly ? {} : { alternates: { languages } })
    }));
  });
}
