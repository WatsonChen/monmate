import { getLocale, getTranslations } from "next-intl/server";
import NextLink from "next/link";
import { Link } from "../../i18n/navigation";
import type { ReactNode } from "react";
import { htmlLang, type Locale } from "../../i18n/config";
import { localeUrl } from "../../i18n/seo";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { CONTACT_EMAIL } from "../lib/site-content";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.monmate.tw").replace(
  /\/$/,
  "",
);

export type Crumb = { name: string; href: string };

export function JsonLd({ data }: { data: unknown }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />
  );
}

export function breadcrumbJsonLd(crumbs: Crumb[], locale: Locale) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: localeUrl(locale, c.href),
    })),
  };
}

export function faqJsonLd(items: [string, string][]) {
  return {
    "@type": "FAQPage",
    mainEntity: items.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  };
}

import { contentDate, contentDates, formatContentDate } from "../lib/content-dates";

export function pageJsonLd({
  locale,
  siteName,
  path,
  name,
  description,
  crumbs,
  faq,
}: {
  locale: Locale;
  siteName: string;
  path: string;
  name: string;
  description: string;
  crumbs: Crumb[];
  faq?: [string, string][];
}) {
  const pageUrl = localeUrl(locale, path);
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": pageUrl,
        url: pageUrl,
        name,
        description,
        inLanguage: locale === "zh-TW" ? "zh-Hant-TW" : htmlLang[locale],
        ...(contentDate(path) ? { dateModified: contentDate(path) } : {}),
        isPartOf: { "@type": "WebSite", url: siteUrl, name: siteName },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      { ...breadcrumbJsonLd(crumbs, locale), "@id": `${pageUrl}#breadcrumb` },
      ...(faq ? [faqJsonLd(faq)] : []),
    ],
  };
}

export async function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  const t = await getTranslations("common");
  const updated = contentDates[crumbs[crumbs.length - 1]?.href ?? ""];
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
    <nav aria-label={t("breadcrumb")} className="text-xs font-semibold text-charcoal/55">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={c.href} className="flex items-center gap-2">
            {i < crumbs.length - 1 ? (
              <>
                <Link href={c.href} className="hover:text-charcoal">
                  {c.name}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            ) : (
              <span aria-current="page" className="text-charcoal/80">
                {c.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
    {updated ? (
      <p className="text-xs text-charcoal/50">
        {t.rich("lastUpdated", {
          date: formatContentDate(updated),
          time: (chunks) => <time dateTime={updated}>{chunks}</time>,
        })}
      </p>
    ) : null}
    </div>
  );
}

export async function SiteHeader() {
  const t = await getTranslations("common");
  const headerLinks = [
    { label: t("nav.pricing"), href: "/pricing" },
    { label: t("nav.guides"), href: "/guides" },
    { label: t("nav.cases"), href: "/cases/elementary-school" },
  ];
  return (
    <header className="sticky top-0 z-20 border-b border-charcoal/10 bg-paper/95 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center">
          <BrandLogo variant="horizontal" className="h-14 w-40 object-contain object-left" />
        </Link>
        <div className="hidden items-center gap-6 md:flex">
          {headerLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-sm font-bold text-charcoal/70 hover:text-charcoal"
            >
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <NextLink
            href="/admin/login"
            className="hidden h-10 items-center rounded-full border border-charcoal/15 px-4 text-sm font-semibold sm:flex"
          >
            {t("nav.login")}
          </NextLink>
          <NextLink
            href="/admin/login"
            className="flex h-10 items-center rounded-full bg-orange px-4 text-sm font-semibold text-white"
          >
            {t("nav.createEvent")}
          </NextLink>
        </div>
      </nav>
    </header>
  );
}

/** 頁尾的聯絡信箱，首頁與其他公開頁共用 */
export async function ContactLine({ className = "" }: { className?: string }) {
  const t = await getTranslations("common");
  return (
    <p className={className}>
      {t("footer.contact")}
      <a href={`mailto:${CONTACT_EMAIL}`} className="underline-offset-2 hover:text-charcoal hover:underline">
        {CONTACT_EMAIL}
      </a>
    </p>
  );
}

export async function SiteFooter() {
  const t = await getTranslations("common");
  const links = [
    { label: t("footer.home"), href: "/" },
    { label: t("footer.pricing"), href: "/pricing" },
    { label: t("footer.cases"), href: "/cases/elementary-school" },
    { label: t("footer.school"), href: "/scenarios/school" },
    { label: t("footer.seminar"), href: "/scenarios/seminar" },
    { label: t("footer.excelList"), href: "/scenarios/excel-list" },
    { label: t("footer.brandEvent"), href: "/scenarios/brand-event" },
    { label: t("footer.community"), href: "/scenarios/community" },
    { label: t("footer.guides"), href: "/guides" },
    { label: t("footer.about"), href: "/about" },
    { label: t("footer.privacy"), href: "/privacy" },
    { label: t("footer.refund"), href: "/refund" },
  ];
  return (
    <footer className="border-t border-charcoal/10 bg-white">
      <div className="mx-auto max-w-6xl px-5 py-8">
        <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-charcoal/65">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-charcoal">
              {l.label}
            </Link>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-col gap-1 text-xs font-semibold text-charcoal/50">
            <ContactLine />
            <p>© 2026 MonMate. All rights reserved.</p>
          </div>
          <LanguageSwitcher />
        </div>
      </div>
    </footer>
  );
}

export async function CtaButton({ children }: { children?: ReactNode }) {
  const t = await getTranslations("common");
  return (
    <NextLink
      href="/admin/login"
      className="inline-flex h-12 items-center rounded-full bg-orange px-6 text-sm font-semibold text-white shadow-soft"
    >
      {children ?? t("cta.freeTest")}
    </NextLink>
  );
}

export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-dvh bg-paper text-charcoal">
      <SiteHeader />
      {children}
      <SiteFooter />
    </main>
  );
}

export function Section({
  title,
  children,
  tone = "paper",
  id,
}: {
  title: string;
  children: ReactNode;
  tone?: "paper" | "white";
  id?: string;
}) {
  return (
    <section id={id} className={`${tone === "white" ? "bg-white" : "bg-paper"} scroll-mt-16`}>
      <div className="mx-auto max-w-4xl px-5 py-10">
        <h2 className="text-2xl font-bold">{title}</h2>
        <div className="mt-5 text-sm leading-7 text-charcoal/80">{children}</div>
      </div>
    </section>
  );
}
