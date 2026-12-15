import type { Metadata } from "next";
import Image from "next/image";
import { Link } from "../../i18n/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { BarChart3, CalendarPlus, CheckCircle2, QrCode, Users, type LucideIcon } from "lucide-react";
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
import { ScenarioLinks } from "./ScenarioLinks";
import { GUIDES } from "../lib/site-content";
import { SCENARIOS, scenarioMessageKey, type ScenarioId } from "../lib/scenarios";
import { BRANDING_CREDITS, describePlan, estimateCost, formatTwdRef } from "../lib/pricing";
import { ogLocale, type Locale } from "../../i18n/config";
import { localePath, localizedAlternates } from "../../i18n/seo";

type Pain = { title: string; text: string };

export async function scenarioMetadata(id: ScenarioId): Promise<Metadata> {
  const t = await getTranslations("scenarios");
  const locale = (await getLocale()) as Locale;
  const k = scenarioMessageKey(id);
  const path = SCENARIOS[id].path;
  const title = t(`${k}.metaTitle`);
  const description = t(`${k}.description`);
  return {
    // 標題已自帶品牌名，不再套用全站的「｜MonMate 活動報到系統」模板
    title: { absolute: title },
    description,
    alternates: localizedAlternates(path, locale),
    openGraph: { type: "website", locale: ogLocale[locale], title, description, url: localePath(locale, path) },
  };
}

function Stage({
  step,
  title,
  items,
  icon: Icon,
}: {
  step: string;
  title: string;
  items: string[];
  icon: LucideIcon;
}) {
  return (
    <div className="flex flex-col rounded-lg border border-charcoal/10 bg-white p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-mint/20 text-mint">
          <Icon size={20} />
        </span>
        <div>
          <p className="text-xs font-bold tracking-wide text-orange">{step}</p>
          <h3 className="text-base font-bold text-charcoal">{title}</h3>
        </div>
      </div>
      <ul className="mt-4 grid gap-3">
        {items.map((t) => (
          <li key={t} className="flex gap-2.5 text-[15px] leading-6">
            <CheckCircle2 size={16} className="mt-1 shrink-0 text-mint" />
            <span>{t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function ScenarioPage({ id }: { id: ScenarioId }) {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("scenarios");
  const ts = await getTranslations("site");
  const tp = ts;
  const tc = await getTranslations("common");
  const cfg = SCENARIOS[id];
  const k = scenarioMessageKey(id);
  // 訊息裡的 {credits} 是品牌客製化的點數，原始陣列不會經過格式化，這裡手動帶入
  const fill = (text: string) => text.replaceAll("{credits}", String(BRANDING_CREDITS));
  const list = (key: string) => (t.raw(`${k}.${key}`) as string[]).map(fill);
  const metaTitle = t(`${k}.metaTitle`);
  const description = t(`${k}.description`);
  const faq = (t.raw(`${k}.faq`) as [string, string][]).map(([q, a]) => [fill(q), fill(a)] as [string, string]);
  const pains = t.raw(`${k}.pains`) as Pain[];
  const hasSuitable = t.has(`${k}.suitable.title`);
  const hasCompare = t.has(`${k}.compare.title`);
  const related = t.has(`${k}.related`) ? (t.raw(`${k}.related`) as { label: string; desc: string }[]) : [];
  const secondaryCta = t.has(`${k}.secondaryCtaLabel`) ? t(`${k}.secondaryCtaLabel`) : ts("scenarioPage.defaultSecondaryCta");

  const crumbs: Crumb[] = [
    { name: ts("scenarioPage.crumbHome"), href: "/" },
    { name: ts("scenarioPage.crumbScenarios"), href: "/#scenarios" },
    { name: t(`${k}.crumbName`), href: cfg.path },
  ];
  const pageNav = [
    { href: "#pains", label: ts("scenarioPage.nav.pains") },
    { href: "#flow", label: ts("scenarioPage.nav.flow") },
    ...(hasSuitable ? [{ href: "#suitable", label: ts("scenarioPage.nav.suitable") }] : []),
    ...(hasCompare ? [{ href: "#compare", label: ts("scenarioPage.nav.compare") }] : []),
    { href: "#staffing", label: ts("scenarioPage.nav.staffing") },
    { href: "#cost", label: ts("scenarioPage.nav.cost") },
    { href: "#faq", label: ts("scenarioPage.nav.faq") },
  ];
  // 流程區是 paper 底，之後的區塊依序交錯白／淺底，不論有沒有選配的區塊都不會連續同色
  let toneIndex = 0;
  const nextTone = (): "white" | "paper" => (toneIndex++ % 2 === 0 ? "white" : "paper");
  const examples = cfg.exampleHeadcounts.map((n) => ({
    n,
    ...estimateCost(n),
    branded: cfg.showBranding ? estimateCost(n, true) : null,
  }));

  return (
    <PageShell>
      <JsonLd
        data={pageJsonLd({
          locale,
          siteName: tc("siteName"),
          path: cfg.path,
          name: metaTitle,
          description,
          crumbs,
          faq,
        })}
      />
      <div className="mx-auto max-w-4xl px-5 pb-8 pt-8">
        <Breadcrumb crumbs={crumbs} />
        <div className="mt-6 flex items-center gap-8">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-orange">{t(`${k}.eyebrow`)}</p>
            <h1 className="mt-2 text-3xl font-bold leading-tight sm:text-4xl">{t(`${k}.h1`)}</h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-charcoal/75">{t(`${k}.intro`)}</p>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <CtaButton />
              <Link href="/pricing" className="text-sm font-bold text-orange">
                {secondaryCta} →
              </Link>
            </div>
          </div>
          <Image
            src={cfg.image}
            alt=""
            width={220}
            height={220}
            className="hidden h-[200px] w-[200px] shrink-0 object-contain md:block"
          />
        </div>
        <nav aria-label={ts("scenarioPage.navAria")} className="mt-8 flex flex-wrap gap-2">
          {pageNav.map((n) => (
            <a
              key={n.href}
              href={n.href}
              className="rounded-full border border-charcoal/10 bg-white px-4 py-1.5 text-sm font-semibold text-charcoal/70 transition-colors hover:border-orange/40 hover:text-orange"
            >
              {n.label}
            </a>
          ))}
        </nav>
      </div>

      <Section id="pains" title={ts("scenarioPage.painsTitle")} tone="white">
        <div className="grid gap-4 sm:grid-cols-3">
          {pains.map((p, i) => (
            <div key={p.title} className="rounded-lg border border-charcoal/10 bg-paper p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-orange/12 text-sm font-bold text-orange">
                {i + 1}
              </span>
              <h3 className="mt-3 text-base font-bold text-charcoal">{p.title}</h3>
              <p className="mt-2 text-[15px] leading-6">{p.text}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="flow" title={ts("scenarioPage.flowTitle")}>
        <p className="mb-5 max-w-2xl text-[15px] font-semibold text-charcoal">{ts("scenarioPage.valueProp")}</p>
        <div className="grid gap-4 md:grid-cols-3">
          <Stage step={ts("scenarioPage.step1")} title={ts("scenarioPage.before")} items={list("before")} icon={CalendarPlus} />
          <Stage step={ts("scenarioPage.step2")} title={ts("scenarioPage.during")} items={list("during")} icon={QrCode} />
          <Stage step={ts("scenarioPage.step3")} title={ts("scenarioPage.after")} items={list("after")} icon={BarChart3} />
        </div>
      </Section>

      {hasSuitable ? (
        <Section id="suitable" title={t(`${k}.suitable.title`)} tone={nextTone()}>
          <ul className="grid gap-3 sm:grid-cols-2">
            {(t.raw(`${k}.suitable.items`) as string[]).map((item) => (
              <li key={item} className="flex gap-2.5 rounded-lg border border-charcoal/10 bg-paper px-4 py-3 text-[15px] leading-6">
                <CheckCircle2 size={16} className="mt-1 shrink-0 text-mint" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {hasCompare ? (
        <Section id="compare" title={t(`${k}.compare.title`)} tone={nextTone()}>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-charcoal/10 bg-white p-5">
              <h3 className="text-base font-bold text-charcoal/70">{t(`${k}.compare.leftLabel`)}</h3>
              <ul className="mt-3 grid gap-2.5">
                {(t.raw(`${k}.compare.left`) as string[]).map((item) => (
                  <li key={item} className="flex gap-2.5 text-[15px] leading-6 text-charcoal/75">
                    <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-charcoal/30" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border border-mint/40 bg-white p-5">
              <h3 className="text-base font-bold text-charcoal">{ts("scenarioPage.withMonmate")}</h3>
              <ul className="mt-3 grid gap-2.5">
                {(t.raw(`${k}.compare.right`) as string[]).map((item) => (
                  <li key={item} className="flex gap-2.5 text-[15px] leading-6">
                    <CheckCircle2 size={16} className="mt-1 shrink-0 text-mint" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      ) : null}

      <Section id="staffing" title={ts("scenarioPage.staffingTitle")} tone={nextTone()}>
        <div className="grid gap-4 sm:grid-cols-3">
          {list("staffing").map((item) => (
            <div key={item} className="rounded-lg border border-charcoal/10 bg-paper p-5">
              <Users size={20} className="text-orange" />
              <p className="mt-3 text-[15px] leading-6">{item}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="cost" title={ts("scenarioPage.costTitle")} tone={nextTone()}>
        <p className="max-w-2xl">{t(`${k}.exampleIntro`)}</p>
        <div className="mt-4 overflow-x-auto rounded-lg border border-charcoal/10 bg-white">
          <table className={`w-full text-left text-sm ${cfg.showBranding ? "min-w-[640px]" : "min-w-[420px]"}`}>
            <thead className="bg-paper text-xs text-charcoal/60">
              <tr>
                <th className="px-4 py-3 font-semibold">{ts("scenarioPage.colPeople")}</th>
                <th className="px-4 py-3 font-semibold">{ts("scenarioPage.colCredits")}</th>
                <th className="px-4 py-3 font-semibold">{ts("scenarioPage.colPlan")}</th>
                <th className="px-4 py-3 font-semibold">{ts("scenarioPage.colCost")}</th>
                {cfg.showBranding ? (
                  <th className="px-4 py-3 font-semibold">{ts("scenarioPage.colBranded")}</th>
                ) : null}
              </tr>
            </thead>
            <tbody>
              {examples.map((e) => (
                <tr key={e.n} className="border-t border-charcoal/10">
                  <td className="px-4 py-3 font-semibold">{ts("scenarioPage.people", { count: e.n.toLocaleString("en-US") })}</td>
                  <td className="px-4 py-3">{ts("scenarioPage.credits", { count: e.needed })}</td>
                  <td className="px-4 py-3">{describePlan(e.counts, tc)}</td>
                  <td className="px-4 py-3 font-bold">{formatTwdRef(e.total, locale)}</td>
                  {e.branded ? (
                    <td className="px-4 py-3">
                      {formatTwdRef(e.branded.total, locale)}
                      <span className="ml-1 text-xs text-charcoal/50">{ts("scenarioPage.brandedTotal", { count: e.branded.needed })}</span>
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-2xl text-xs leading-6 text-charcoal/60">
          {ts("scenarioPage.costNote")}
          <Link href="/pricing" className="ml-1 font-bold text-orange">
            {ts("scenarioPage.fullPricing")}
          </Link>
        </p>
        <p className="mt-1 max-w-2xl text-xs leading-6 text-charcoal/60">{tc("currencyNote")}</p>
      </Section>

      <Section id="faq" title={ts("scenarioPage.faqTitle")} tone={nextTone()}>
        <FaqAccordion items={faq} />
      </Section>

      {related.length > 0 ? (
        <Section id="related" title={ts("scenarioPage.relatedTitle")} tone={nextTone()}>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {related.map((r, i) => (
              <Link
                key={r.label}
                href={cfg.relatedHrefs?.[i] ?? "/"}
                className="rounded-lg border border-charcoal/10 bg-white p-4 transition-colors hover:border-orange/40"
              >
                <span className="text-sm font-bold text-charcoal">{r.label} →</span>
                <span className="mt-1 block text-[13px] leading-5 text-charcoal/65">{r.desc}</span>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}

      <Section id="more" title={ts("scenarioPage.moreTitle")}>
        <ScenarioLinks exclude={cfg.path} />
        <ul className="mt-6 grid gap-2 text-[15px]">
          {GUIDES.map((g) => (
            <li key={g.href}>
              <Link href={g.href} className="font-bold text-orange">
                {tp(`guides.${g.key}.label`)} →
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <section className="bg-paper">
        <div className="mx-auto max-w-4xl px-5 py-12 text-center">
          <h2 className="text-2xl font-bold">{ts("scenarioPage.ctaTitle")}</h2>
          <p className="mt-3 text-sm text-charcoal/70">{ts("scenarioPage.ctaBody")}</p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-4">
            <CtaButton />
            <Link href="/pricing" className="text-sm font-bold text-orange">
              {secondaryCta} →
            </Link>
          </div>
        </div>
      </section>
    </PageShell>
  );
}
