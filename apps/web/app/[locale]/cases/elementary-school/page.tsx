import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import { QrCode, ThumbsUp, Users } from "lucide-react";
import { CaseFlowCompare } from "../../../components/CaseFlowCompare";
import { ScenarioLinks } from "../../../components/ScenarioLinks";
import {
  Breadcrumb,
  CtaButton,
  JsonLd,
  PageShell,
  Section,
  pageJsonLd,
  type Crumb,
} from "../../../components/SiteChrome";
import { ogLocale, type Locale } from "../../../../i18n/config";
import { localePath, localizedAlternates } from "../../../../i18n/seo";

const path = "/cases/elementary-school";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("aboutCase");
  const locale = (await getLocale()) as Locale;
  const title = t("case.meta.title");
  const description = t("case.meta.description");
  return {
    title,
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) },
  };
}

// 成效數據與承辦人引言待取得學校同意與實際資料後再加入，未取得前不公開空白區塊

const AFTER_ICONS = [QrCode, Users, ThumbsUp];

export default async function ElementarySchoolCasePage() {
  const t = await getTranslations("aboutCase");
  const tc = await getTranslations("common");
  const locale = (await getLocale()) as Locale;
  const crumbs: Crumb[] = [
    { name: t("case.crumbHome"), href: "/" },
    { name: t("case.crumb"), href: path },
  ];
  return (
    <PageShell>
      <JsonLd data={pageJsonLd({
          locale,
          siteName: tc("siteName"),
          path,
          name: t("case.meta.title"),
          description: t("case.meta.description"),
          crumbs,
        })} />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <div className="mt-6 flex items-center gap-6">
          <div className="min-w-0 flex-1">
            <p className="pricing-rise text-sm font-bold text-orange">{t("case.eyebrow")}</p>
            <h1
              className="pricing-rise mt-2 max-w-2xl text-balance text-3xl font-bold leading-tight sm:text-4xl"
              style={{ "--d": "80ms" } as React.CSSProperties}
            >
              {t("case.h1")}
            </h1>
            <p
              className="pricing-rise mt-4 text-base leading-7 text-charcoal/75"
              style={{ "--d": "180ms" } as React.CSSProperties}
            >
              {t("case.anon")}
            </p>
          </div>
          <Image
            src="/brand/scenario-school.png"
            alt=""
            width={200}
            height={200}
            className="mascot-float hidden h-[170px] w-[170px] shrink-0 object-contain sm:block"
            priority
          />
        </div>
      </div>

      <Section title={t("case.compareTitle")}>
        <p className="mb-4 max-w-2xl">
          {t("case.compareBody")}
        </p>
        <CaseFlowCompare />
      </Section>

      <Section title={t("case.backgroundTitle")} tone="white">
        <p className="max-w-2xl">
          {t("case.background")}
        </p>
      </Section>

      <Section title={t("case.afterTitle")}>
        <ul className="grid gap-4 sm:grid-cols-3">
          {(t.raw("case.after") as string[]).map((text, i) => {
            const Icon = AFTER_ICONS[i];
            return (
            <li key={text} className="rounded-2xl border border-charcoal/10 bg-white p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-mint/20 text-mint">
                <Icon size={20} aria-hidden="true" />
              </span>
              <p className="mt-3 text-[15px] leading-6">{text}</p>
            </li>
            );
          })}
        </ul>
      </Section>

      <Section title={t("case.moreTitle")} tone="white">
        <ScenarioLinks exclude={path} />
        <div className="mt-8">
          <CtaButton />
        </div>
      </Section>
    </PageShell>
  );
}
