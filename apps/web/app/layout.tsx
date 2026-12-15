import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { htmlLang, ogLocale, type Locale } from "../i18n/config";
import { SERVER_ONLY_NAMESPACES } from "../i18n/namespaces";
import "./globals.css";
import { MarketingAnalytics } from "./components/MarketingAnalytics";

export async function generateMetadata(): Promise<Metadata> {
  const locale = (await getLocale()) as Locale;
  const t = await getTranslations("meta");
  const siteName = t("siteName");
  const title = t("title");
  const description = t("description");

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.monmate.tw"),
    title: {
      default: title,
      template: t("titleTemplate")
    },
    description,
    applicationName: "MonMate",
    keywords: t.raw("keywords") as string[],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: ogLocale[locale],
      siteName,
      title,
      description,
      url: "/",
      images: [{ url: "/brand/og-image.png", width: 1200, height: 630, alt: siteName }]
    },
    twitter: {
      card: "summary_large_image",
      title: siteName,
      description,
      images: ["/brand/og-image.png"]
    }
  };
}

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const locale = (await getLocale()) as Locale;
  const messages = await getMessages();
  // 長篇內容、法律條款只在伺服器端元件用到，不送到瀏覽器
  const clientMessages = Object.fromEntries(
    Object.entries(messages).filter(([ns]) => !SERVER_ONLY_NAMESPACES.includes(ns))
  );

  return (
    <html lang={htmlLang[locale]} data-scroll-behavior="smooth">
      <body>
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          {children}
          <MarketingAnalytics />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
