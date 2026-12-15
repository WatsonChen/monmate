import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { locales } from "../../i18n/config";

// 行銷頁的語言前綴驗證：/en、/ja、/ko 以及內部改寫後的 /zh-TW 以外的第一段一律 404
export default async function LocaleLayout({
  children,
  params
}: Readonly<{ children: React.ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  return children;
}
