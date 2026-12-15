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
import { CONTACT_EMAIL } from "../../lib/site-content";
import { ogLocale, type Locale } from "../../../i18n/config";
import { localePath, localizedAlternates } from "../../../i18n/seo";

const path = "/about";
const linkClass = "mx-1 font-bold text-orange";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("aboutCase");
  const locale = (await getLocale()) as Locale;
  const title = t("about.meta.title");
  const description = t("about.meta.description");
  return {
    title: { absolute: title },
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) }
  };
}

export default async function AboutPage() {
  const t = await getTranslations("aboutCase");
  const tc = await getTranslations("common");
  const locale = (await getLocale()) as Locale;
  const crumbs: Crumb[] = [
    { name: t("about.crumbHome"), href: "/" },
    { name: t("about.crumb"), href: path }
  ];
  return (
    <PageShell>
      <JsonLd
        data={pageJsonLd({
          locale,
          siteName: tc("siteName"),
          path,
          name: t("about.meta.title"),
          description: t("about.meta.description"),
          crumbs
        })}
      />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <p className="mt-6 text-sm font-bold text-orange">{t("about.eyebrow")}</p>
        <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{t("about.h1")}</h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-charcoal/75">{t("about.intro")}</p>
      </div>

      <Section id="service" title={t("about.serviceTitle")} tone="white">
        <ul className="grid max-w-2xl gap-2 pl-5">
          {(t.raw("about.service") as string[]).map((item) => (
            <li key={item} className="list-disc">
              {item}
            </li>
          ))}
        </ul>
        <p className="mt-4 max-w-2xl">
          {t.rich("about.serviceNote", {
            link: (chunks) => (
              <Link href="/guides/offline-check-in" className={linkClass}>
                {chunks}
              </Link>
            )
          })}
        </p>
      </Section>

      <Section id="pricing" title={t("about.pricingTitle")}>
        <p className="max-w-2xl">
          {t.rich("about.pricing", {
            pricing: (chunks) => (
              <Link href="/pricing" className={linkClass}>
                {chunks}
              </Link>
            ),
            refund: (chunks) => (
              <Link href="/refund" className={linkClass}>
                {chunks}
              </Link>
            )
          })}
        </p>
      </Section>

      <Section id="trust" title={t("about.trustTitle")} tone="white">
        <ul className="grid max-w-2xl gap-2 pl-5">
          <li className="list-disc">
            {t.rich("about.privacy", {
              link: (chunks) => (
                <Link href="/privacy" className={linkClass}>
                  {chunks}
                </Link>
              )
            })}
          </li>
          <li className="list-disc">{t("about.payment")}</li>
        </ul>
      </Section>

      <Section id="contact" title={t("about.contactTitle")}>
        <p className="max-w-2xl">
          {t("about.contact")}
          <a href={`mailto:${CONTACT_EMAIL}`} className="ml-1 font-bold text-orange">
            {CONTACT_EMAIL}
          </a>
        </p>
        <p className="mt-3 max-w-2xl text-[13px] text-charcoal/60">
          {t("about.poweredBy")}
          <a href="https://www.weihui.io/" target="_blank" rel="noreferrer" className="ml-1 font-bold hover:text-orange">
            {t("about.company")}
          </a>
        </p>
        <div className="mt-6">
          <CtaButton />
        </div>
      </Section>
    </PageShell>
  );
}
