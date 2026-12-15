import { getLocale, getTranslations } from "next-intl/server";
import Image from "next/image";
import NextLink from "next/link";
import { Link } from "../../i18n/navigation";
import {
  BarChart3,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  FileSpreadsheet,
  FileWarning,
  Files,
  Hourglass,
  LayoutTemplate,
  LogIn,
  Mail,
  MessageSquareText,
  PlayCircle,
  QrCode,
  Send,
  Smartphone,
  UserCog,
  Users,
} from "lucide-react";
import { BrandLogo } from "../components/BrandLogo";
import { CreditEstimator } from "../components/CreditEstimator";
import { DemoVideoTrigger } from "../components/DemoVideoTrigger";
import { FaqAccordion } from "../components/FaqAccordion";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import type { Metadata, ResolvingMetadata } from "next";
import { htmlLang, type Locale } from "../../i18n/config";
import { localePath, localizedAlternates } from "../../i18n/seo";
import { signupBonusCopy } from "../lib/signup-bonus";
import {
  BlobAccent,
  RingAccent,
  SquareAccent,
} from "../components/FloatingShapes";
import { ContactLine } from "../components/SiteChrome";
import { FlowTimeline } from "../components/FlowTimeline";
import { Reveal } from "../components/Reveal";
import { PRICING_TIERS, estimateCost, foreignRef, formatNumber, formatTwdRef, perPointPrice, tierFit } from "../lib/pricing";
import { StageStack } from "../components/StageStack";
import { SuccessCracker } from "../components/SuccessCracker";

// 文字都在 messages/<locale>/home.json；這裡只放圖示、圖片、連結等與語言無關的設定，依序對應語系檔裡的陣列
const heroHighlightIcons = [QrCode, FileSpreadsheet, BarChart3];
const painIcons = [
  { painIcon: Files, fixIcon: FileSpreadsheet },
  { painIcon: Hourglass, fixIcon: QrCode },
  { painIcon: FileWarning, fixIcon: BarChart3 },
];
const featureStageConfig = [
  [
    { icon: LayoutTemplate, image: "/brand/feature-registration.png" },
    { icon: Mail, image: "/brand/feature-email.png" },
  ],
  [
    { icon: QrCode, image: "/brand/feature-checkin.png" },
    { icon: Users, image: "/brand/feature-capacity.png" },
  ],
  [
    { icon: BarChart3, image: "/brand/feature-dashboard.png" },
    { icon: MessageSquareText, image: "/brand/feature-survey.png" },
  ],
];
const teamIcons = [UserCog, Smartphone, LogIn];
const scenarioConfig = [
  { image: "/brand/scenario-school.png", href: "/scenarios/school" },
  { image: "/brand/scenario-seminar.png", href: "/scenarios/seminar" },
  { image: "/brand/scenario-training.png", href: "/scenarios/seminar" },
  { image: "/brand/scenario-expo.png", href: "/scenarios/brand-event" },
  { image: "/brand/scenario-community.png", href: "/scenarios/community" },
  { image: "/brand/scenario-excel.png", href: "/scenarios/excel-list" },
];
const flowIcons = [
  <CalendarPlus key="1" className="text-mint" size={24} />,
  <FileSpreadsheet key="2" className="text-mint" size={24} />,
  <Send key="3" className="text-mint" size={24} />,
  <CheckCircle2 key="4" className="text-mint" size={24} />,
  <BarChart3 key="5" className="text-mint" size={24} />,
];

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.monmate.tw").replace(/\/$/, "");

type TitleText = { title: string; text: string };

export async function generateMetadata(_props: unknown, parent: ResolvingMetadata): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const og = (await parent).openGraph;
  return {
    alternates: localizedAlternates("/", locale),
    // 子頁面設定 openGraph 會整個取代上層，所以沿用全站的內容，只補上這一頁的網址
    openGraph: { ...og, url: localePath(locale, "/") } as Metadata["openGraph"]
  };
}

export default async function HomePage() {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const bonus = signupBonusCopy(tc);

  const highlights = (t.raw("highlights") as { label: string; desc: string }[]).map((h, i) => ({ ...h, icon: heroHighlightIcons[i] }));
  const painItems = (t.raw("pains.items") as { pain: string; fix: string }[]).map((p, i) => ({ ...p, ...painIcons[i] }));
  const featureGroups = (t.raw("features.stages") as { stage: string; items: (TitleText & { alt: string })[] }[]).map((g, gi) => ({
    stage: g.stage,
    items: g.items.map((item, ii) => ({
      title: item.title,
      text: item.text,
      icon: featureStageConfig[gi][ii].icon,
      preview: (
        <Image
          src={featureStageConfig[gi][ii].image}
          alt={item.alt}
          width={724}
          height={543}
          className="h-auto w-full rounded-lg"
        />
      ),
    })),
  }));
  const teamItems = (t.raw("team.items") as TitleText[]).map((x, i) => ({ ...x, icon: teamIcons[i] }));
  const scenarioItems = (t.raw("scenarios.items") as TitleText[]).map((x, i) => ({ ...x, ...scenarioConfig[i] }));
  const flowItems = (t.raw("flow.items") as TitleText[]).map((x, i) => ({ ...x, icon: flowIcons[i] }));
  const pricingTiers = PRICING_TIERS.map((tier) => ({
    credits: String(tier.credits),
    price: String(tier.price),
    perUnit: perPointPrice(tier),
    fit: tierFit(tc, tier),
  }));

  // 價格範例由共用的試算邏輯算出（伺服器端渲染），與試算器結果一致
  const priceExampleText = [50, 300, 1000]
    .map((n) =>
      t("pricing.exampleItem", { count: formatNumber(n, locale), amount: formatTwdRef(estimateCost(n).total, locale) }),
    )
    .join(t("pricing.exampleSep"));

  const faqValues: Record<number, Record<string, string | number>> = {
    3: { headline: bonus.headline, price: PRICING_TIERS[0].price },
    4: { headline: bonus.headline, rules: bonus.rules },
    6: { headline: bonus.headline },
  };
  const faqItems: [string, string][] = Array.from({ length: 9 }, (_, i) => [
    t(`faq.i${i + 1}.q`),
    t(`faq.i${i + 1}.a`, faqValues[i + 1] ?? {}),
  ]);

  const navItems = [
    { label: t("nav.features"), href: "#features" },
    { label: t("nav.flow"), href: "#flow" },
    { label: t("nav.pricing"), href: "#pricing" },
    { label: t("nav.faq"), href: "#faq" },
    { label: tc("nav.pricing"), href: "/pricing" },
    { label: tc("nav.guides"), href: "/guides" },
    { label: tc("nav.cases"), href: "/cases/elementary-school" },
  ];

  const inLanguage = locale === "zh-TW" ? "zh-Hant-TW" : htmlLang[locale];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${siteUrl}/#organization`,
        name: "MonMate",
        url: siteUrl,
        logo: `${siteUrl}/brand/logo-mark.png`,
      },
      {
        "@type": "VideoObject",
        name: t("jsonld.videoName"),
        description: t("jsonld.videoDescription"),
        thumbnailUrl: `${siteUrl}/brand/demo-poster.png`,
        contentUrl: `${siteUrl}/brand/demo.mp4`,
        uploadDate: "2026-12-07",
        duration: "PT15S",
        inLanguage,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "WebSite",
        "@id": `${siteUrl}/#website`,
        url: siteUrl,
        name: tc("siteName"),
        alternateName: t.raw("jsonld.alternateNames") as string[],
        inLanguage,
        publisher: { "@id": `${siteUrl}/#organization` },
      },
      {
        "@type": "SoftwareApplication",
        name: tc("siteName"),
        applicationCategory: "BusinessApplication",
        operatingSystem: "Web",
        url: siteUrl,
        description: t("jsonld.appDescription"),
        audience: {
          "@type": "Audience",
          audienceType: t("jsonld.audience"),
          geographicArea: { "@type": "Country", name: t("jsonld.country") },
        },
        offers: pricingTiers.map((tier) => ({
          "@type": "Offer",
          name: t("jsonld.offerName", { credits: tier.credits }),
          price: tier.price,
          priceCurrency: "TWD",
        })),
      },
      {
        "@type": "FAQPage",
        mainEntity: faqItems.map(([q, a]) => ({
          "@type": "Question",
          name: q,
          acceptedAnswer: { "@type": "Answer", text: a },
        })),
      },
    ],
  };

  return (
    <main className="min-h-dvh bg-paper text-charcoal">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="sticky top-0 z-20 border-b border-charcoal/10 bg-paper/95 backdrop-blur">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Link href="/" className="flex items-center">
            <BrandLogo
              variant="horizontal"
              className="h-14 w-40 object-contain object-left"
            />
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            {navItems.map((item) =>
              item.href.startsWith("/") ? (
                <Link
                  key={item.href}
                  href={item.href}
                  className="text-sm font-bold text-charcoal/70 hover:text-charcoal"
                >
                  {item.label}
                </Link>
              ) : (
                <a
                  key={item.href}
                  href={item.href}
                  className="text-sm font-bold text-charcoal/70 hover:text-charcoal"
                >
                  {item.label}
                </a>
              ),
            )}
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher className="hidden sm:inline-flex" />
            <NextLink
              href="/admin/login"
              className="hidden h-10 items-center rounded-full border border-charcoal/15 px-4 text-sm font-semibold sm:flex"
            >
              {tc("nav.login")}
            </NextLink>
            <NextLink
              href="/admin/login"
              className="flex h-10 items-center rounded-full bg-orange px-4 text-sm font-semibold text-white"
            >
              {tc("nav.createEvent")}
            </NextLink>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-6xl grid-cols-1 gap-8 overflow-hidden px-5 py-8 md:min-h-[calc(100svh-4rem)] md:grid-cols-[1.05fr_0.95fr] md:items-center md:py-10">
        <div className="relative max-w-2xl overflow-hidden pb-2 md:overflow-visible md:pb-0">
          <div className="relative z-10 max-w-[68%] sm:max-w-[60%] md:max-w-none">
            <p className="text-sm font-bold text-orange">
              {t("hero.kicker")}
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.15] tracking-tight sm:text-6xl">
              {t("hero.title")}
            </h1>
            <p className="mt-5 text-base leading-7 text-charcoal/70 md:max-w-xl">
              {t("hero.body")}
            </p>
          </div>

          <Image
            src="/brand/mascot-mobile.png"
            alt="MonMate mascot"
            width={280}
            height={280}
            className="mascot-float absolute right-0 top-4 z-0 w-[170px] object-contain sm:-right-4 sm:w-[220px] md:hidden"
            priority
          />

          <div className="relative z-10 mt-7 flex flex-wrap gap-3">
            <NextLink
              href="/admin/login"
              className="flex h-12 items-center gap-2 rounded-full bg-orange px-5 text-sm font-semibold text-white shadow-soft"
            >
              <CalendarPlus size={18} />
              {t("hero.ctaLogin")}
            </NextLink>
            <DemoVideoTrigger className="flex h-12 items-center gap-2 rounded-full bg-mint px-5 text-sm font-semibold text-charcoal">
              <PlayCircle size={18} />
              {t("hero.demo")}
            </DemoVideoTrigger>
          </div>

          <div className="relative z-10 mt-8 grid gap-3 sm:grid-cols-3">
            {highlights.map((card, index) => (
              <Reveal key={card.label} delay={index * 100} className="h-full">
                <div className="h-full rounded-lg border border-charcoal/10 bg-white p-4">
                  <card.icon className="text-orange" size={22} />
                  <p className="mt-3 text-sm font-bold">{card.label}</p>
                  <p className="mt-1 text-xs leading-5 text-charcoal/55">
                    {card.desc}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <div className="hidden md:flex md:justify-center">
          <div className="mascot-float relative w-full min-w-[320px] max-w-[480px]">
            <Image
              src="/brand/mascot-phone.png"
              alt="MonMate mascot holding a phone"
              width={447}
              height={558}
              className="h-auto w-full object-contain"
              priority
            />

            <div className="absolute left-[10.5%] top-[39%] h-[47%] w-[29%] overflow-hidden px-[clamp(4px,1vw,8px)] py-[clamp(6px,1.4vw,10px)]">
              <SuccessCracker compact />

              <div className="relative flex h-full flex-col items-center text-center">
                <BrandLogo
                  variant="horizontal"
                  className="h-[clamp(18px,3vw,26px)] w-[clamp(60px,9vw,82px)] object-contain"
                />
                <p className="mt-[clamp(8px,1.8vw,14px)] text-[clamp(10px,1.45vw,13px)] font-bold">
                  {t("hero.phoneTitle")}
                </p>
                <p className="mt-0.5 whitespace-nowrap text-[clamp(7px,1vw,9px)] font-semibold text-charcoal/55">
                  {t("hero.phoneEvent")}
                </p>

                <div
                  data-cracker-origin
                  className="relative z-30 mt-[clamp(12px,2.2vw,18px)] flex h-[clamp(38px,6vw,52px)] w-[clamp(38px,6vw,52px)] items-center justify-center rounded-full bg-mint shadow-soft"
                >
                  <CheckCircle2
                    className="h-[62%] w-[62%] text-white"
                    strokeWidth={2.8}
                  />
                </div>

                <h3 className="mt-[clamp(10px,2vw,16px)] whitespace-nowrap text-[clamp(12px,1.8vw,16px)] font-bold">
                  {t("hero.phoneSuccess")}
                </h3>
                <p className="mt-0.5 whitespace-nowrap text-[clamp(7px,1vw,9px)] font-semibold text-charcoal/55">
                  {t("hero.phoneAttendee")}
                </p>

                <div className="mt-auto grid w-full gap-[clamp(4px,0.9vw,7px)] pt-[clamp(8px,1.6vw,14px)]">
                  <div className="flex h-[clamp(20px,3vw,28px)] items-center justify-center rounded-full bg-orange text-[clamp(8px,1.1vw,10px)] font-semibold text-white shadow-soft">
                    {t("hero.phoneNext")}
                  </div>
                  <div className="flex h-[clamp(20px,3vw,28px)] items-center justify-center rounded-full border border-orange/35 bg-white text-[clamp(8px,1.1vw,10px)] font-semibold text-charcoal/70">
                    {t("hero.phoneRecords")}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-white">
        <RingAccent className="pointer-events-none absolute -top-6 right-[8%] hidden h-20 w-20 sm:block" />
        <SquareAccent
          color="mint"
          className="pointer-events-none absolute bottom-4 left-[6%] hidden h-6 w-6 rotate-12 opacity-60 sm:block"
        />
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="text-center">
            <p className="text-sm font-bold text-orange">{t("pains.kicker")}</p>
            <h2 className="mt-2 text-2xl font-bold">
              {t("pains.title")}
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {painItems.map((point, index) => (
              <Reveal key={point.pain} delay={index * 100} className="h-full">
                <div className="h-full rounded-lg border border-charcoal/10 bg-paper p-5">
                  <div className="flex items-center gap-2 text-charcoal/45">
                    <point.painIcon size={18} />
                    <p className="text-sm font-semibold leading-5 line-through decoration-2 decoration-charcoal/30">
                      {point.pain}
                    </p>
                  </div>
                  <div className="my-4 h-px bg-charcoal/10" />
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint/20">
                      <point.fixIcon size={14} className="text-mint" />
                    </span>
                    <p className="text-sm font-bold leading-6">{point.fix}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section
        id="features"
        className="relative border-y border-charcoal/10 bg-white"
      >
        <BlobAccent
          color="orange"
          className="pointer-events-none absolute top-6 right-[4%] hidden h-16 w-16 opacity-20 sm:block"
        />
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-bold text-orange">{t("features.kicker")}</p>
              <h2 className="mt-2 text-2xl font-bold">
                {t("features.title")}
              </h2>
            </div>
            <p className="text-sm leading-6 text-charcoal/65 sm:whitespace-nowrap">
              {t("features.sub")}
            </p>
          </div>

          <div className="mt-10">
            <StageStack
              stages={featureGroups.map((group) => ({
                stage: group.stage,
                items: group.items.map((item) => ({
                  title: item.title,
                  text: item.text,
                  icon: <item.icon className="text-mint" size={22} />,
                  preview: item.preview,
                })),
              }))}
            />
          </div>
        </div>
      </section>

      <section className="relative bg-paper lg:z-10 lg:mt-[clamp(-250px,calc(650px-80svh),-30px)]">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-12 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div>
            <p className="text-sm font-bold text-orange">{t("team.kicker")}</p>
            <h2 className="mt-2 text-2xl font-bold">{t("team.title")}</h2>
            <p className="mt-3 text-sm leading-6 text-charcoal/65">
              {t("team.body")}
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {teamItems.map((item, index) => (
              <Reveal key={item.title} delay={index * 100} className="h-full">
                <div className="h-full rounded-lg border border-charcoal/10 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange/12">
                      <item.icon className="text-orange" size={18} />
                    </span>
                    <h3 className="text-sm font-bold">{item.title}</h3>
                  </div>
                  <p className="mt-2 text-xs leading-5 text-charcoal/65">
                    {item.text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="scenarios" className="bg-white lg:relative lg:z-10">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="text-center">
            <p className="text-sm font-bold text-orange">{t("scenarios.kicker")}</p>
            <h2 className="mt-2 text-2xl font-bold">
              {t("scenarios.title")}
            </h2>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {scenarioItems.map((item, index) => (
              <Reveal key={item.title} delay={index * 100} className="h-full">
                {(() => {
                  const cardClass = "block h-full rounded-lg border border-charcoal/10 bg-paper p-5 text-center";
                  const content = (
                    <>
                      <Image
                        src={item.image}
                        alt={item.title}
                        width={72}
                        height={72}
                        className="mx-auto h-[72px] w-[72px] object-contain"
                      />
                      <h3 className="mt-4 text-base font-bold">{item.title}</h3>
                      <p className="mt-2 text-sm leading-6 text-charcoal/65">{item.text}</p>
                      {item.href ? <p className="mt-3 text-xs font-bold text-orange">{t("scenarios.learnMore")}</p> : null}
                    </>
                  );
                  return item.href ? (
                    <Link href={item.href} className={`${cardClass} transition-colors hover:border-orange/40`}>
                      {content}
                    </Link>
                  ) : (
                    <div className={cardClass}>{content}</div>
                  );
                })()}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="flow" className="relative overflow-hidden bg-paper">
        <RingAccent className="pointer-events-none absolute -bottom-8 left-[3%] hidden h-24 w-24 sm:block" />
        <div className="mx-auto max-w-6xl px-5 py-12">
          <p className="text-sm font-bold text-orange">{t("flow.kicker")}</p>
          <h2 className="mt-2 text-2xl font-bold">
            {t("flow.title")}
          </h2>
          <div className="mt-8">
            <FlowTimeline steps={flowItems} />
          </div>
        </div>
      </section>

      <section id="pricing" className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-12 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div>
            <p className="text-sm font-bold text-orange">{t("pricing.kicker")}</p>
            <h2 className="mt-2 text-2xl font-bold">
              {t("pricing.title")}
            </h2>
            <p className="mt-3 inline-block rounded-full bg-orange/10 px-3 py-1 text-sm font-bold text-orange">
              {bonus.headline}
            </p>
            <p className="mt-3 text-sm leading-6 text-charcoal/65">
              {t("pricing.body")}
            </p>
            <p className="mt-2 text-xs leading-5 text-charcoal/55">{tc("currencyNote")}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {pricingTiers.map((tier, index) => (
              <Reveal key={tier.credits} delay={index * 100} className="h-full">
                <div className="h-full rounded-lg border border-charcoal/10 bg-paper p-5">
                  <CreditCard className="text-orange" size={22} />
                  <p className="mt-4 text-2xl font-bold">NT$ {tier.price}</p>
                  {foreignRef(Number(tier.price), locale) ? (
                    <p className="text-sm text-charcoal/55">{foreignRef(Number(tier.price), locale)}</p>
                  ) : null}
                  <p className="mt-1 text-sm font-semibold text-charcoal/60">
                    {t("pricing.perUnit", { credits: tier.credits, perUnit: tier.perUnit })}
                  </p>
                  <p className="mt-3 text-sm leading-6 text-charcoal/65">
                    {tier.fit}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
          <div className="md:col-span-2">
            <p className="mb-4 text-sm leading-6 text-charcoal/75">
              <span className="font-bold text-charcoal">{t("pricing.exampleLabel")}</span>
              {t("pricing.exampleText", { examples: priceExampleText, note: bonus.exampleNote })}
              <Link href="/pricing" className="ml-1 font-bold text-orange">
                {t("pricing.more")}
              </Link>
            </p>
            <CreditEstimator tiers={PRICING_TIERS} />
          </div>
        </div>
      </section>

      <section id="faq" className="bg-paper">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <p className="text-sm font-bold text-orange">FAQ</p>
          <h2 className="mt-2 text-2xl font-bold">{t("faq.title")}</h2>
          <div className="mt-6">
            <FaqAccordion items={faqItems} />
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-12">
          <div className="relative">
            <SquareAccent
              color="charcoal"
              className="pointer-events-none absolute -left-2 -top-2 z-0 h-10 w-10 rotate-12 opacity-90"
            />
            <SquareAccent
              color="orange"
              className="pointer-events-none absolute -bottom-3 right-[18%] z-0 hidden h-9 w-9 -rotate-6 sm:block"
            />
            <BlobAccent
              color="mint"
              className="pointer-events-none absolute -right-4 top-1/2 z-0 hidden h-24 w-24 -translate-y-1/2 opacity-40 md:block"
            />
            <Reveal>
              <div className="relative z-10 overflow-hidden rounded-3xl bg-mint/15 px-6 py-10 sm:px-10 md:flex md:items-center md:justify-between md:gap-8">
                <div className="max-w-xl">
                  <h2 className="text-2xl font-bold sm:text-3xl">
                    {t("cta.title")}
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-charcoal/70 sm:text-base">
                    {t("cta.body")}
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <NextLink
                      href="/admin/login"
                      className="flex h-12 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-white shadow-soft"
                    >
                      <CalendarPlus size={18} />
                      {t("cta.button")}
                    </NextLink>
                    <p className="text-xs font-semibold text-charcoal/55">
                      {t("cta.note")}
                    </p>
                  </div>
                </div>
                <div className="mt-8 flex justify-center md:mt-0 md:shrink-0">
                  <Image
                    src="/brand/mascot.png"
                    alt="MonMate mascot"
                    width={200}
                    height={200}
                    className="mascot-float w-40 object-contain sm:w-48"
                  />
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <footer className="border-t border-charcoal/10 bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 md:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr]">
          <div>
            <BrandLogo
              variant="horizontal"
              className="h-16 w-44 object-contain object-left"
            />
            <p className="mt-4 max-w-md text-sm leading-6 text-charcoal/65">
              {t("footer.about")}
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("footer.product")}</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <a href="#features" className="hover:text-charcoal">
                {t("nav.features")}
              </a>
              <a href="#flow" className="hover:text-charcoal">
                {t("nav.flow")}
              </a>
              <a href="#pricing" className="hover:text-charcoal">
                {t("nav.pricing")}
              </a>
              <a href="#faq" className="hover:text-charcoal">
                {t("nav.faq")}
              </a>
              <Link href="/pricing" className="hover:text-charcoal">
                {tc("nav.pricing")}
              </Link>
              <Link href="/guides" className="hover:text-charcoal">
                {tc("nav.guides")}
              </Link>
              <Link href="/cases/elementary-school" className="hover:text-charcoal">
                {tc("nav.cases")}
              </Link>
              <Link href="/about" className="hover:text-charcoal">
                {tc("footer.about")}
              </Link>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("footer.getStarted")}</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <NextLink href="/admin/login" className="hover:text-charcoal">
                {t("footer.loginAdmin")}
              </NextLink>
              <NextLink href="/admin/login" className="hover:text-charcoal">
                {t("footer.createEvent")}
              </NextLink>
              <DemoVideoTrigger className="text-left hover:text-charcoal">
                {t("footer.viewDemo")}
              </DemoVideoTrigger>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold">{t("footer.legal")}</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <Link href="/privacy" className="hover:text-charcoal">
                {tc("footer.privacy")}
              </Link>
              <Link href="/refund" className="hover:text-charcoal">
                {tc("footer.refund")}
              </Link>
            </div>
          </div>
        </div>
        <div className="border-t border-charcoal/10 px-5 py-4">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 text-xs font-semibold text-charcoal/50 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <ContactLine />
              <p>© 2026 MonMate. All rights reserved.</p>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <LanguageSwitcher className="h-8" />
              <Link href="/privacy" className="hover:text-charcoal">
                {tc("footer.privacy")}
              </Link>
              <Link href="/refund" className="hover:text-charcoal">
                {tc("footer.refund")}
              </Link>
              <a
                href="https://www.weihui.io/"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-orange"
              >
                {t("footer.poweredBy")}
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
