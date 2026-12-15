import type { ComponentType, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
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
import { BrandLogo } from "./components/BrandLogo";
import { ContactLine } from "./components/SiteChrome";
import { CreditEstimator } from "./components/CreditEstimator";
import { DemoVideoTrigger } from "./components/DemoVideoTrigger";
import { FaqAccordion } from "./components/FaqAccordion";
import { SIGNUP_BONUS_EXAMPLE_NOTE, SIGNUP_BONUS_HEADLINE, SIGNUP_BONUS_RULES } from "./lib/signup-bonus";
import {
  BlobAccent,
  RingAccent,
  SquareAccent,
} from "./components/FloatingShapes";
import { FlowTimeline } from "./components/FlowTimeline";
import { Reveal } from "./components/Reveal";
import { EXAMPLE_HEADCOUNTS, PRICING_TIERS, estimateCost, formatTwd, perPointPrice } from "./lib/pricing";
import { StageStack } from "./components/StageStack";
import { SuccessCracker } from "./components/SuccessCracker";

type FeatureItem = {
  title: string;
  text: string;
  icon: ComponentType<{ className?: string; size?: number }>;
  preview?: ReactNode;
};

const navItems = [
  { label: "功能", href: "#features" },
  { label: "流程", href: "#flow" },
  { label: "價格", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "價格說明", href: "/pricing" },
  { label: "使用指南", href: "/guides" },
  { label: "客戶案例", href: "/cases/elementary-school" },
];

const heroHighlights = [
  {
    label: "QR／序號／電話報到",
    desc: "工作人員手機直接用，不用額外裝置",
    icon: QrCode,
  },
  {
    label: "開放報名或匯入名單",
    desc: "來賓自己填表，或直接匯入 Excel",
    icon: FileSpreadsheet,
  },
  {
    label: "報到後看數據",
    desc: "報到率、時段熱圖，問卷也能發",
    icon: BarChart3,
  },
];

const painPoints = [
  {
    painIcon: Files,
    pain: "名單散落在 Excel、LINE、報名表，到處對",
    fixIcon: FileSpreadsheet,
    fix: "統一到一個名單，開放報名或直接匯入",
  },
  {
    painIcon: Hourglass,
    pain: "報到現場大排長龍、掃不到 QR Code",
    fixIcon: QrCode,
    fix: "QR／序號／電話三種方式備援，秒完成報到",
  },
  {
    painIcon: FileWarning,
    pain: "活動後對帳、整理報表花一堆時間",
    fixIcon: BarChart3,
    fix: "報到數據即時看，一鍵匯出核對",
  },
];

const featureGroups: { stage: string; items: FeatureItem[] }[] = [
  {
    stage: "報名前",
    items: [
      {
        title: "活動報名頁 + 名單管理",
        text: "活動資訊、報名表單一次搞定，也能直接匯入 Excel 名單。",
        icon: LayoutTemplate,
        preview: (
          <Image
            src="/brand/feature-registration.png"
            alt="報名表單自動整理成名單"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
      {
        title: "Email 報到通知",
        text: "自動寄送含 QR Code 的報到信，不用另外找工具。",
        icon: Mail,
        preview: (
          <Image
            src="/brand/feature-email.png"
            alt="自動寄送含 QR Code 的報到信"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
    ],
  },
  {
    stage: "報到當天",
    items: [
      {
        title: "QR／序號／電話，三種報到方式",
        text: "來賓可自己掃現場 QR Code；找不到或掃不到時，改用序號或電話查詢，手機直接操作。",
        icon: QrCode,
        preview: (
          <Image
            src="/brand/feature-checkin.png"
            alt="QR、序號、電話三種報到方式"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
      {
        title: "人數彈性控制",
        text: "設定報名上限，也能一組分次報到、超額不卡關。",
        icon: Users,
        preview: (
          <Image
            src="/brand/feature-capacity.png"
            alt="報名容量彈性控制"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
    ],
  },
  {
    stage: "報到後",
    items: [
      {
        title: "即時數據 + 一鍵匯出",
        text: "報到率、時段熱圖即時看，匯出 Excel 對帳超方便。",
        icon: BarChart3,
        preview: (
          <Image
            src="/brand/feature-dashboard.png"
            alt="即時數據儀表板與一鍵匯出"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
      {
        title: "活動後問卷",
        text: "報到後自動發送問卷，蒐集回饋不用另找工具。",
        icon: MessageSquareText,
        preview: (
          <Image
            src="/brand/feature-survey.png"
            alt="活動後問卷回饋"
            width={724}
            height={543}
            className="h-auto w-full rounded-lg"
          />
        ),
      },
    ],
  },
];

const teamItems: FeatureItem[] = [
  {
    title: "角色權限分工",
    text: "主辦者管理自己建立的活動，工作人員只看得到被指派的活動。",
    icon: UserCog,
  },
  {
    title: "多裝置同時上線",
    text: "報到桌擺幾支手機都行，掃碼不衝突。",
    icon: Smartphone,
  },
  {
    title: "Google 帳號登入",
    text: "免記密碼，一鍵登入後台。",
    icon: LogIn,
  },
];

const scenarioItems: { title: string; text: string; image: string; href?: string }[] = [
  {
    title: "學校活動",
    text: "家長會、校內研習、研討會，現場自助報到。",
    image: "/brand/scenario-school.png",
    href: "/scenarios/school",
  },
  {
    title: "講座／發表會",
    text: "人數多，報到要快、名單要準。",
    image: "/brand/scenario-seminar.png",
    href: "/scenarios/seminar",
  },
  {
    title: "課程／內部訓練",
    text: "多場次課程，出席資料好整理。",
    image: "/brand/scenario-training.png",
    href: "/scenarios/seminar",
  },
  {
    title: "品牌活動／展會",
    text: "來賓資訊準確核對，維持品牌形象。",
    image: "/brand/scenario-expo.png",
    href: "/scenarios/brand-event",
  },
  {
    title: "社群聚會",
    text: "不用正式報名，也能簡單管理。",
    image: "/brand/scenario-community.png",
    href: "/scenarios/community",
  },
  {
    title: "已經有 Excel 名單",
    text: "名單先備好，只需要現場報到。",
    image: "/brand/scenario-excel.png",
    href: "/scenarios/excel-list",
  },
];

const flowItems = [
  {
    title: "建立活動",
    text: "設定名稱、時間、地點，決定要開放報名還是之後匯入名單。",
    icon: <CalendarPlus className="text-mint" size={24} />,
  },
  {
    title: "準備名單",
    text: "開放公開報名讓來賓自己填，或直接匯入 Excel／CSV，支援攜伴人數。",
    icon: <FileSpreadsheet className="text-mint" size={24} />,
  },
  {
    title: "寄送報到資訊",
    text: "Email 通知、複製連結或列印 QR Code，放進通知信或現場立牌。",
    icon: <Send className="text-mint" size={24} />,
  },
  {
    title: "現場報到",
    text: "工作人員用手機掃 QR Code、輸入序號或查電話完成報到。",
    icon: <CheckCircle2 className="text-mint" size={24} />,
  },
  {
    title: "報到後追蹤",
    text: "看報到率與數據、匯出報表，還能發問卷蒐集回饋。",
    icon: <BarChart3 className="text-mint" size={24} />,
  },
];

const pricingTiers = PRICING_TIERS.map((t) => ({
  credits: String(t.credits),
  price: String(t.price),
  perUnit: perPointPrice(t),
  fit: t.fit,
}));

// 價格範例由共用的試算邏輯算出（伺服器端渲染），與試算器結果一致
const priceExamples = [50, 300, 1000].map((n) => ({
  headcount: n,
  total: estimateCost(n).total,
}));
const priceExampleText = priceExamples
  .map((e) => `${e.headcount.toLocaleString("en-US")} 人活動約 ${formatTwd(e.total)}`)
  .join("｜");

const faqItems: [string, string][] = [
  ["與會者需要登入嗎？", "不需要，開啟報到連結即可操作。"],
  [
    "適合哪些活動？",
    "講座、課程、品牌活動、展會都適合，也適用學校活動，例如家長會、校內研習與研討會。",
  ],
  [
    "100 人的活動要多少錢？",
    `100 位報名者（含攜伴）共扣 100 點。${SIGNUP_BONUS_HEADLINE}，新帳號的第一場 100 人活動不用另外付費；之後或帳戶沒有餘額時，購買 199 點方案 NT$${PRICING_TIERS[0].price}，剩下的點數會保留在帳號，下一場可以繼續使用。`,
  ],
  [
    "註冊有送點數嗎？",
    `有。${SIGNUP_BONUS_HEADLINE}。${SIGNUP_BONUS_RULES}`,
  ],
  [
    "掃不到 QR Code 怎麼辦？",
    "掃不到 QR Code 時，工作人員可以改用輸入序號或查電話完成報到。報到操作需要網路連線。",
  ],
  [
    "點數怎麼算？可以跨活動用嗎？",
    `儲值到帳號，每人 1 點（報名者與攜伴分別計算），品牌客製化每場 50 點，建立活動免費，點數可跨活動使用；${SIGNUP_BONUS_HEADLINE}。價格區有試算器可預估整場預算。`,
  ],
  ["同事可以一起顧報到桌嗎？", "可以，支援多帳號、多裝置同時上線。"],
  ["活動結束後可以整理資料嗎？", "可以查看報到狀態，並匯出報表對帳。"],
  ["活動後可以做問卷調查嗎？", "可以，後台建立題目，報到後自動發送。"],
];

const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.monmate.tw").replace(/\/$/, "");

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
      name: "MonMate 活動報到 Demo",
      description: "示範 MonMate 活動報到的流程：開放報名或匯入名單、現場掃 QR Code 報到、即時掌握到場狀況。",
      thumbnailUrl: `${siteUrl}/brand/demo-poster.png`,
      contentUrl: `${siteUrl}/brand/demo.mp4`,
      uploadDate: "2026-12-07",
      duration: "PT15S",
      inLanguage: "zh-Hant-TW",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "MonMate 活動報到系統",
      alternateName: ["MonMate", "MonMate 活動報到", "MonMate 活動報到平台", "MonMate 活動報名系統"],
      inLanguage: "zh-Hant-TW",
      publisher: { "@id": `${siteUrl}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      name: "MonMate 活動報到系統",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: siteUrl,
      description:
        "建立活動、開放線上報名或匯入名單，現場用手機以 QR Code、序號或電話完成報到，並提供報到數據、報表匯出與問卷。",
      audience: {
        "@type": "Audience",
        audienceType:
          "活動主辦方與承辦人：學校（家長會、校內研習、研討會）、講座與課程單位、企業內部訓練、品牌活動與展會主辦方、社群聚會召集人",
        geographicArea: { "@type": "Country", name: "台灣" },
      },
      offers: pricingTiers.map((t) => ({
        "@type": "Offer",
        name: `${t.credits} 點`,
        price: t.price,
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

export default function HomePage() {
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
            <Link
              href="/admin/login"
              className="hidden h-10 items-center rounded-full border border-charcoal/15 px-4 text-sm font-semibold sm:flex"
            >
              登入
            </Link>
            <Link
              href="/admin/login"
              className="flex h-10 items-center rounded-full bg-orange px-4 text-sm font-semibold text-white"
            >
              建立活動
            </Link>
          </div>
        </nav>
      </header>

      <section className="relative mx-auto grid max-w-6xl grid-cols-1 gap-8 overflow-hidden px-5 py-8 md:min-h-[calc(100svh-4rem)] md:grid-cols-[1.05fr_0.95fr] md:items-center md:py-10">
        <div className="relative max-w-2xl overflow-hidden pb-2 md:overflow-visible md:pb-0">
          <div className="relative z-10 max-w-[68%] sm:max-w-[60%] md:max-w-none">
            <p className="text-sm font-bold text-orange">
              MonMate・活動報到系統・線上報名與簽到
            </p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.15] tracking-tight sm:text-6xl">
              活動報到，從報名到現場一次搞定
            </h1>
            <p className="mt-5 text-base leading-7 text-charcoal/70 md:max-w-xl">
              來賓可掃現場 QR Code 自助報到，不必每個人都排隊核對；需要協助時，工作人員也能掃個人 QR
              Code、輸入序號或查電話。從線上報名或名單匯入，到現場簽到與活動後出席統計，一個活動報到平台就能完成。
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
            <Link
              href="/admin/login"
              className="flex h-12 items-center gap-2 rounded-full bg-orange px-5 text-sm font-semibold text-white shadow-soft"
            >
              <CalendarPlus size={18} />
              登入建立活動
            </Link>
            <DemoVideoTrigger className="flex h-12 items-center gap-2 rounded-full bg-mint px-5 text-sm font-semibold text-charcoal">
              <PlayCircle size={18} />
              看 Demo 影片
            </DemoVideoTrigger>
          </div>

          <div className="relative z-10 mt-8 grid gap-3 sm:grid-cols-3">
            {heroHighlights.map((card, index) => (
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
                  來賓報到
                </p>
                <p className="mt-0.5 whitespace-nowrap text-[clamp(7px,1vw,9px)] font-semibold text-charcoal/55">
                  2026 MonMate 年度峰會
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
                  報到成功！
                </h3>
                <p className="mt-0.5 whitespace-nowrap text-[clamp(7px,1vw,9px)] font-semibold text-charcoal/55">
                  王小明，電話末三碼 678
                </p>

                <div className="mt-auto grid w-full gap-[clamp(4px,0.9vw,7px)] pt-[clamp(8px,1.6vw,14px)]">
                  <div className="flex h-[clamp(20px,3vw,28px)] items-center justify-center rounded-full bg-orange text-[clamp(8px,1.1vw,10px)] font-semibold text-white shadow-soft">
                    下一位來賓
                  </div>
                  <div className="flex h-[clamp(20px,3vw,28px)] items-center justify-center rounded-full border border-orange/35 bg-white text-[clamp(8px,1.1vw,10px)] font-semibold text-charcoal/70">
                    查看報到紀錄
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
            <p className="text-sm font-bold text-orange">痛點</p>
            <h2 className="mt-2 text-2xl font-bold">
              主辦方最頭痛的 3 件事，MonMate 幫你解決
            </h2>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {painPoints.map((point, index) => (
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
              <p className="text-sm font-bold text-orange">功能</p>
              <h2 className="mt-2 text-2xl font-bold">
                從報名、報到到事後追蹤，一次講清楚
              </h2>
            </div>
            <p className="text-sm leading-6 text-charcoal/65 sm:whitespace-nowrap">
              從報名到報到，每個階段都幫你省時間。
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
            <p className="text-sm font-bold text-orange">團隊</p>
            <h2 className="mt-2 text-2xl font-bold">不只你一個人顧報到桌</h2>
            <p className="mt-3 text-sm leading-6 text-charcoal/65">
              邀請工作人員一起顧現場，各自登入、只看得到被指派的活動，報到紀錄清楚不會互相干擾。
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
            <p className="text-sm font-bold text-orange">適用場景</p>
            <h2 className="mt-2 text-2xl font-bold">
              這些場合都適合用 MonMate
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
                      {item.href ? <p className="mt-3 text-xs font-bold text-orange">了解做法 →</p> : null}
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
          <p className="text-sm font-bold text-orange">流程</p>
          <h2 className="mt-2 text-2xl font-bold">
            主辦方建立活動後，產生可分享的報到 URL
          </h2>
          <div className="mt-8">
            <FlowTimeline steps={flowItems} />
          </div>
        </div>
      </section>

      <section id="pricing" className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-12 md:grid-cols-[0.9fr_1.1fr] md:items-center">
          <div>
            <p className="text-sm font-bold text-orange">價格</p>
            <h2 className="mt-2 text-2xl font-bold">
              儲值點數，用多少扣多少
            </h2>
            <p className="mt-3 inline-block rounded-full bg-orange/10 px-3 py-1 text-sm font-bold text-orange">
              {SIGNUP_BONUS_HEADLINE}
            </p>
            <p className="mt-3 text-sm leading-6 text-charcoal/65">
              先依需求購買點數，新增或匯入報名者依人數扣點，也能用來解鎖活動的進階功能；點數可以跨活動使用，不用每辦一場活動就重新開通，建立活動本身不額外收費。
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {pricingTiers.map((tier, index) => (
              <Reveal key={tier.credits} delay={index * 100} className="h-full">
                <div className="h-full rounded-lg border border-charcoal/10 bg-paper p-5">
                  <CreditCard className="text-orange" size={22} />
                  <p className="mt-4 text-2xl font-bold">NT$ {tier.price}</p>
                  <p className="mt-1 text-sm font-semibold text-charcoal/60">
                    {tier.credits} 點・約 NT$ {tier.perUnit} / 點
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
              <span className="font-bold text-charcoal">費用範例：</span>
              {priceExampleText}。每人 1 點，報名者與攜伴分別計算，建立活動免費。{SIGNUP_BONUS_EXAMPLE_NOTE}
              <Link href="/pricing" className="ml-1 font-bold text-orange">
                查看完整價格說明 →
              </Link>
            </p>
            <CreditEstimator tiers={PRICING_TIERS} />
          </div>
        </div>
      </section>

      <section id="faq" className="bg-paper">
        <div className="mx-auto max-w-3xl px-5 py-12">
          <p className="text-sm font-bold text-orange">FAQ</p>
          <h2 className="mt-2 text-2xl font-bold">常見問題</h2>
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
                    準備好讓下一場活動報到更輕鬆了嗎？
                  </h2>
                  <p className="mt-3 text-sm leading-6 text-charcoal/70 sm:text-base">
                    3 分鐘建立活動，開放報名或匯入名單，現場用手機就能完成報到。
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-4">
                    <Link
                      href="/admin/login"
                      className="flex h-12 items-center gap-2 rounded-full bg-orange px-6 text-sm font-semibold text-white shadow-soft"
                    >
                      <CalendarPlus size={18} />
                      登入建立活動
                    </Link>
                    <p className="text-xs font-semibold text-charcoal/55">
                      建立活動免費，點數用多少扣多少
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
              MonMate
              致力於讓活動報到變得簡單、快速、好整理，成為主辦方與現場工作人員的神隊友。
            </p>
          </div>
          <div>
            <h3 className="text-sm font-bold">產品</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <a href="#features" className="hover:text-charcoal">
                功能
              </a>
              <a href="#flow" className="hover:text-charcoal">
                流程
              </a>
              <a href="#pricing" className="hover:text-charcoal">
                價格
              </a>
              <a href="#faq" className="hover:text-charcoal">
                FAQ
              </a>
              <Link href="/pricing" className="hover:text-charcoal">
                價格說明
              </Link>
              <Link href="/guides" className="hover:text-charcoal">
                使用指南
              </Link>
              <Link href="/cases/elementary-school" className="hover:text-charcoal">
                客戶案例
              </Link>
              <Link href="/about" className="hover:text-charcoal">
                關於 MonMate
              </Link>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold">開始使用</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <Link href="/admin/login" className="hover:text-charcoal">
                登入後台
              </Link>
              <Link href="/admin/login" className="hover:text-charcoal">
                建立活動
              </Link>
              <DemoVideoTrigger className="text-left hover:text-charcoal">
                查看 Demo
              </DemoVideoTrigger>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-bold">條款與政策</h3>
            <div className="mt-3 grid gap-2 text-sm font-semibold text-charcoal/65">
              <Link href="/privacy" className="hover:text-charcoal">
                隱私權條款
              </Link>
              <Link href="/refund" className="hover:text-charcoal">
                退款條款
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
              <Link href="/privacy" className="hover:text-charcoal">
                隱私權條款
              </Link>
              <Link href="/refund" className="hover:text-charcoal">
                退款條款
              </Link>
              <a
                href="https://www.weihui.io/"
                target="_blank"
                rel="noreferrer"
                className="transition-colors hover:text-orange"
              >
                Powered by 瑋慧數位
              </a>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
