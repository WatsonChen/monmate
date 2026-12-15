import type { Metadata } from "next";
import { Link } from "../../../i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  Breadcrumb,
  CtaButton,
  JsonLd,
  PageShell,
  Section,
  pageJsonLd,
  type Crumb
} from "../../components/SiteChrome";
import { ScenarioLinks } from "../../components/ScenarioLinks";
import { GUIDES } from "../../lib/site-content";
import { ogLocale, type Locale } from "../../../i18n/config";
import { localePath, localizedAlternates } from "../../../i18n/seo";

const path = "/guides";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("guides");
  const locale = (await getLocale()) as Locale;
  const title = t("meta.title");
  const description = t("meta.description");
  return {
    title: { absolute: title },
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) }
  };
}

export default async function GuidesIndexPage() {
  const t = await getTranslations("guides");
  const ts = await getTranslations("site");
  const tc = await getTranslations("common");
  const locale = (await getLocale()) as Locale;
  const crumbs: Crumb[] = [
    { name: t("chrome.home"), href: "/" },
    { name: t("index.crumb"), href: path }
  ];
  return (
    <PageShell>
      <JsonLd
        data={pageJsonLd({
          locale,
          siteName: tc("siteName"),
          path,
          name: t("meta.title"),
          description: t("meta.description"),
          crumbs
        })}
      />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <p className="mt-6 text-sm font-bold text-orange">{t("index.eyebrow")}</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{t("index.h1")}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-charcoal/75">{t("index.intro")}</p>
      </div>

      <Section id="guides" title={t("index.howtoTitle")} tone="white">
        <div className="grid gap-4 sm:grid-cols-2">
          {GUIDES.map((g) => (
            <Link
              key={g.href}
              href={g.href}
              className="rounded-lg border border-charcoal/10 bg-paper p-5 transition-colors hover:border-orange/40"
            >
              <h2 className="text-base font-bold text-charcoal">{ts(`guides.${g.key}.label`)}</h2>
              <p className="mt-2 text-[15px] leading-6">{ts(`guides.${g.key}.desc`)}</p>
              <span className="mt-3 block text-sm font-bold text-orange">{t("index.read")}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section id="scenarios" title={t("index.scenariosTitle")}>
        <p className="max-w-2xl">{t("index.scenariosBody")}</p>
        <div className="mt-5">
          <ScenarioLinks />
        </div>
      </Section>

      <Section id="pricing" title={t("index.pricingTitle")} tone="white">
        <p className="max-w-2xl">
          {t("index.pricingBody")}
          <Link href="/pricing" className="ml-1 font-bold text-orange">
            {t("index.pricingLink")}
          </Link>
        </p>
        <div className="mt-5">
          <CtaButton />
        </div>
      </Section>
    </PageShell>
  );
}
