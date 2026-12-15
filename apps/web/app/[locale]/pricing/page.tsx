import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { ogLocale, type Locale } from "../../../i18n/config";
import { localePath, localizedAlternates } from "../../../i18n/seo";
import { Link } from "../../../i18n/navigation";
import Image from "next/image";
import { CompanionDemo } from "../../components/CompanionDemo";
import { PricingPlayground } from "../../components/PricingPlayground";
import { ScenarioLinks } from "../../components/ScenarioLinks";
import { TierCards } from "../../components/TierCards";
import { FaqAccordion } from "../../components/FaqAccordion";
import { signupBonusCopy } from "../../lib/signup-bonus";
import {
  Breadcrumb,
  CtaButton,
  JsonLd,
  PageShell,
  Section,
  pageJsonLd,
  type Crumb,
} from "../../components/SiteChrome";
import {
  BRANDING_CREDITS,
  EXAMPLE_HEADCOUNTS,
  PRICING_TIERS,
  describePlan,
  tierFit,
  estimateCost,
  formatTwd,
  formatTwdRef,
  foreignRef,
  perPointPrice,
} from "../../lib/pricing";

const path = "/pricing";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pricing");
  const locale = (await getLocale()) as Locale;
  const title = t("meta.title");
  const description = t("meta.description");
  return {
    // 標題已自帶品牌名，不再套用全站的標題模板
    title: { absolute: title },
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) },
  };
}

// 範例答案由共用的試算邏輯算出，與上方費用表、試算器一致
const hundred = estimateCost(100);

const rows = EXAMPLE_HEADCOUNTS.map((n) => ({
  n,
  plain: estimateCost(n),
  branded: estimateCost(n, true),
}));

export default async function PricingPage() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("pricing");
  const tc = await getTranslations("common");
  const bonus = signupBonusCopy(tc);
  const title = t("meta.title");
  const description = t("meta.description");
  const strong = (chunks: ReactNode) => <strong>{chunks}</strong>;

  const crumbs: Crumb[] = [
    { name: t("crumbs.home"), href: "/" },
    { name: t("crumbs.pricing"), href: path },
  ];

  const faq: [string, string][] = [
    [t("faq.signupQ"), t("faq.signupA", { headline: bonus.headline, rules: bonus.rules })],
    [t("faq.createQ"), t("faq.createA")],
    [
      t("faq.hundredQ"),
      t("faq.hundredA", {
        needed: hundred.needed,
        headline: bonus.headline,
        plan: describePlan(hundred.counts, tc),
        total: formatTwdRef(hundred.total, locale),
        left: hundred.credits - hundred.needed,
      }),
    ],
    [t("faq.limitQ"), t("faq.limitA")],
    [t("faq.actualQ"), t("faq.actualA")],
    [t("faq.keepQ"), t("faq.keepA")],
    [t("faq.brandingQ"), t("faq.brandingA", { credits: BRANDING_CREDITS })],
    [t("faq.refundQ"), t("faq.refundA")],
  ];

  return (
    <PageShell>
      <JsonLd data={pageJsonLd({ locale, siteName: tc("siteName"), path, name: title, description, crumbs, faq })} />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <div className="mt-6 flex items-center gap-6">
          <div className="min-w-0 flex-1">
            <p className="pricing-rise text-sm font-bold text-orange">{t("hero.eyebrow")}</p>
            <h1
              className="pricing-rise mt-2 text-3xl font-bold leading-tight sm:text-4xl"
              style={{ "--d": "80ms" } as React.CSSProperties}
            >
              {t("hero.title")}
            </h1>
            <p
              className="pricing-rise mt-4 max-w-xl text-base leading-7 text-charcoal/75"
              style={{ "--d": "180ms" } as React.CSSProperties}
            >
              {t("hero.body")}
            </p>
            <p
              className="pricing-rise mt-3 inline-block rounded-full bg-orange/10 px-3 py-1 text-sm font-bold text-orange"
              style={{ "--d": "240ms" } as React.CSSProperties}
            >
              {bonus.headline}
            </p>
            <div className="pricing-rise mt-6" style={{ "--d": "300ms" } as React.CSSProperties}>
              <CtaButton />
            </div>
          </div>
          <Image
            src="/brand/mascot.png"
            alt=""
            width={200}
            height={200}
            className="mascot-float hidden h-[170px] w-[170px] shrink-0 object-contain sm:block"
            priority
          />
        </div>
      </div>

      <Section title={t("playground.title")}>
        <PricingPlayground />
      </Section>

      <Section title={t("rules.title")} tone="white">
        <div className="grid items-start gap-8 md:grid-cols-[1.1fr_1fr]">
        <ul className="grid gap-2 pl-5">
          <li className="list-disc">{t.rich("rules.perPerson", { strong })}</li>
          <li className="list-disc">{t.rich("rules.free", { strong })}</li>
          <li className="list-disc">{t.rich("rules.limit", { strong })}</li>
          <li className="list-disc">{t.rich("rules.branding", { credits: BRANDING_CREDITS, strong })}</li>
          <li className="list-disc">{t.rich("rules.crossEvent", { strong })}</li>
        </ul>
        <CompanionDemo />
        </div>
      </Section>

      <Section title={t("tiers.title")}>
        <p className="mb-4 max-w-2xl text-sm text-charcoal/60">{tc("currencyNote")}</p>
        <TierCards
          tiers={PRICING_TIERS.map((tier) => ({
            credits: tier.credits,
            price: formatTwd(tier.price, locale),
            priceRef: foreignRef(tier.price, locale),
            perPoint: perPointPrice(tier),
            fit: tierFit(tc, tier),
          }))}
        />
      </Section>

      <Section title={t("table.title")} tone="white">
        <p>{t("table.intro")}</p>
        <div className="mt-4 overflow-x-auto rounded-lg border border-charcoal/10 bg-white">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-paper text-xs text-charcoal/60">
              <tr>
                <th className="px-4 py-3 font-semibold">{t("table.colPeople")}</th>
                <th className="px-4 py-3 font-semibold">{t("table.colCredits")}</th>
                <th className="px-4 py-3 font-semibold">{t("table.colPlan")}</th>
                <th className="px-4 py-3 font-semibold">{t("table.colCost")}</th>
                <th className="px-4 py-3 font-semibold">{t("table.colLeft")}</th>
                <th className="px-4 py-3 font-semibold">{t("table.colBranded")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.n} className="border-t border-charcoal/10 transition-colors hover:bg-orange/[0.05]">
                  <td className="px-4 py-3 font-semibold">{t("table.people", { count: r.n.toLocaleString("en-US") })}</td>
                  <td className="px-4 py-3">{t("table.credits", { count: r.plain.needed })}</td>
                  <td className="px-4 py-3">{describePlan(r.plain.counts, tc)}</td>
                  <td className="px-4 py-3 font-bold">{formatTwdRef(r.plain.total, locale)}</td>
                  <td className="px-4 py-3">{t("table.credits", { count: r.plain.credits - r.plain.needed })}</td>
                  <td className="px-4 py-3">
                    {formatTwdRef(r.branded.total, locale)}
                    <span className="ml-1 text-xs text-charcoal/50">{t("table.brandedTotal", { count: r.branded.needed })}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-charcoal/60">{t("table.note", { bonus: bonus.exampleNote })}</p>
      </Section>

      <Section title={t("brandingSection.title")}>
        <p>{t("brandingSection.body", { credits: BRANDING_CREDITS })}</p>
      </Section>

      <Section title={t("refund.title")} tone="white">
        <p>
          {t.rich("refund.body", {
            link: (chunks) => (
              <Link href="/refund" className="mx-1 font-bold text-orange">
                {chunks}
              </Link>
            ),
          })}
        </p>
      </Section>

      <Section title={t("scenarios.title")}>
        <ScenarioLinks />
      </Section>

      <Section title={t("faq.title")} tone="white">
        <FaqAccordion items={faq} />
      </Section>

      <section className="bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-12 text-center">
          <h2 className="text-2xl font-bold">{t("bottomCta")}</h2>
          <div className="mt-6">
            <CtaButton />
          </div>
        </div>
      </section>
    </PageShell>
  );
}
