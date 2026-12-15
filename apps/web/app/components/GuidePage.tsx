import type { Metadata } from "next";
import { Link } from "../../i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2 } from "lucide-react";
import {
  Breadcrumb,
  CtaButton,
  JsonLd,
  PageShell,
  Section,
  pageJsonLd,
  type Crumb,
} from "./SiteChrome";
import { FaqAccordion } from "./FaqAccordion";
import { ogLocale, type Locale } from "../../i18n/config";
import { localePath, localizedAlternates } from "../../i18n/seo";

export type GuideSection = {
  id: string;
  title: string;
  paragraphs?: string[];
  items?: string[];
  steps?: string[];
  /** 需要特別提醒的一句話 */
  note?: string;
};

export type GuideId = "offlineCheckIn" | "exportReport";

/** 指南頁的結構設定（網址與相關連結）；文字都在 messages/<locale>/guides.json */
export const GUIDE_CONFIG: Record<GuideId, { path: string; relatedHrefs: string[] }> = {
  offlineCheckIn: {
    path: "/guides/offline-check-in",
    relatedHrefs: ["/scenarios/seminar", "/scenarios/excel-list", "/pricing"],
  },
  exportReport: {
    path: "/guides/export-attendance-report",
    relatedHrefs: ["/scenarios/seminar", "/scenarios/excel-list", "/pricing"],
  },
};

export async function guideMetadata(id: GuideId): Promise<Metadata> {
  const t = await getTranslations("guides");
  const locale = (await getLocale()) as Locale;
  const path = GUIDE_CONFIG[id].path;
  const title = t(`${id}.metaTitle`);
  const description = t(`${id}.description`);
  return {
    // 標題已自帶品牌名，不再套用全站的標題模板
    title: { absolute: title },
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) },
  };
}

export async function GuidePage({ id }: { id: GuideId }) {
  const t = await getTranslations("guides");
  const tc = await getTranslations("common");
  const locale = (await getLocale()) as Locale;
  const cfg = GUIDE_CONFIG[id];
  const c = {
    path: cfg.path,
    metaTitle: t(`${id}.metaTitle`),
    description: t(`${id}.description`),
    h1: t(`${id}.h1`),
    eyebrow: t(`${id}.eyebrow`),
    crumbName: t(`${id}.crumbName`),
    intro: t.raw(`${id}.intro`) as string[],
    sections: t.raw(`${id}.sections`) as GuideSection[],
    faq: t.raw(`${id}.faq`) as [string, string][],
    related: (t.raw(`${id}.related`) as { label: string; desc: string }[]).map((r, i) => ({
      ...r,
      href: cfg.relatedHrefs[i] ?? "/",
    })),
  };
  const crumbs: Crumb[] = [
    { name: t("chrome.home"), href: "/" },
    { name: c.crumbName, href: c.path },
  ];
  let toneIndex = 0;
  const nextTone = (): "white" | "paper" => (toneIndex++ % 2 === 0 ? "white" : "paper");

  return (
    <PageShell>
      <JsonLd
        data={pageJsonLd({
          locale,
          siteName: tc("siteName"),
          path: c.path,
          name: c.metaTitle,
          description: c.description,
          crumbs,
          faq: c.faq,
        })}
      />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <p className="mt-6 text-sm font-bold text-orange">{c.eyebrow}</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{c.h1}</h1>
        <div className="mt-4 grid max-w-2xl gap-3 text-base leading-7 text-charcoal/75">
          {c.intro.map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <CtaButton />
          <Link href="/pricing" className="text-sm font-bold text-orange">
            {t("chrome.pricingLink")}
          </Link>
        </div>
        <nav aria-label={t("chrome.navAria")} className="mt-8 flex flex-wrap gap-2">
          {c.sections.map((s) => (
            <a
              key={s.id}
              href={`#${s.id}`}
              className="rounded-full border border-charcoal/10 bg-white px-4 py-1.5 text-sm font-semibold text-charcoal/70 transition-colors hover:border-orange/40 hover:text-orange"
            >
              {s.title.replace(/[？?]$/, "")}
            </a>
          ))}
          <a
            href="#faq"
            className="rounded-full border border-charcoal/10 bg-white px-4 py-1.5 text-sm font-semibold text-charcoal/70 transition-colors hover:border-orange/40 hover:text-orange"
          >
            {t("chrome.faq")}
          </a>
        </nav>
      </div>

      {c.sections.map((s) => (
        <Section key={s.id} id={s.id} title={s.title} tone={nextTone()}>
          <div className="grid max-w-2xl gap-4">
            {s.paragraphs?.map((t) => (
              <p key={t} className="text-[15px] leading-7">
                {t}
              </p>
            ))}
            {s.items ? (
              <ul className="grid gap-3">
                {s.items.map((t) => (
                  <li key={t} className="flex gap-2.5 text-[15px] leading-6">
                    <CheckCircle2 size={16} className="mt-1 shrink-0 text-mint" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            {s.steps ? (
              <ol className="grid gap-3">
                {s.steps.map((t, i) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-6">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-orange/12 text-sm font-bold text-orange">
                      {i + 1}
                    </span>
                    <span className="pt-0.5">{t}</span>
                  </li>
                ))}
              </ol>
            ) : null}
            {s.note ? (
              <p className="rounded-lg border-l-4 border-orange bg-white px-4 py-3 text-[15px] font-semibold leading-6 text-charcoal">
                {s.note}
              </p>
            ) : null}
          </div>
        </Section>
      ))}

      <Section id="faq" title={t("chrome.faq")} tone={nextTone()}>
        <FaqAccordion items={c.faq} />
      </Section>

      <Section id="related" title={t("chrome.related")} tone={nextTone()}>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {c.related.map((r) => (
            <Link
              key={r.href}
              href={r.href}
              className="rounded-lg border border-charcoal/10 bg-white p-4 transition-colors hover:border-orange/40"
            >
              <span className="text-sm font-bold text-charcoal">{r.label} →</span>
              <span className="mt-1 block text-[13px] leading-5 text-charcoal/65">{r.desc}</span>
            </Link>
          ))}
        </div>
      </Section>

      <section className="bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-12 text-center">
          <h2 className="text-2xl font-bold">{t("chrome.ctaTitle")}</h2>
          <p className="mt-3 text-sm text-charcoal/70">{t("chrome.ctaBody")}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <CtaButton />
            <Link href="/pricing" className="text-sm font-bold text-orange">
              {t("chrome.pricingLink")}
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
