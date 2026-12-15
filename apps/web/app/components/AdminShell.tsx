"use client";

import { useTranslations } from "next-intl";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart2, ClipboardCheck, CreditCard, Download, Home, ListChecks, LogOut, X, ShieldOff } from "lucide-react";
import { useEffect, useState } from "react";
import { BrandLogo } from "./BrandLogo";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { apiFetch } from "../lib/api";
import { CREDIT_FLOOR, type UserDTO } from "@monmate/types";

const navItems = [
  { labelKey: "navOverview", icon: Home, href: "/admin" },
  { labelKey: "navEvents", icon: ListChecks, href: "/admin/events" },
  { labelKey: "navSurvey", icon: ClipboardCheck, href: "/admin/survey" },
  { labelKey: "navAnalytics", icon: BarChart2, href: "/admin/analytics" },
  { labelKey: "navExport", icon: Download, href: "/admin/export" },
];

function isActive(pathname: string, href: string) {
  if (href === "/admin") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("adminShell");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserDTO | null>(null);
  const [creditReminderDismissed, setCreditReminderDismissed] = useState(false);

  function fetchUser() {
    const token = window.localStorage.getItem("monmate.token");
    if (!token) return;
    void apiFetch<UserDTO>("/auth/me", { token }).then((res) => {
      if (res.success && res.data) setUser(res.data);
    });
  }

  useEffect(() => {
    fetchUser();
    window.addEventListener("credits-changed", fetchUser);
    return () => window.removeEventListener("credits-changed", fetchUser);
  }, []);

  const credits = user?.attendeeCredits ?? null;

  function logout() {
    window.localStorage.removeItem("monmate.token");
    router.push("/");
  }

  // 登出所有裝置：請伺服器讓這個帳號所有已發出的登入憑證失效（例如手機或別人的電腦忘了登出、憑證可能外洩時使用）
  async function logoutAll() {
    if (!window.confirm(t("logoutAllConfirm"))) return;
    const token = window.localStorage.getItem("monmate.token") ?? "";
    const res = await apiFetch("/auth/logout-all", { method: "POST", token });
    if (!res.success) {
      window.alert(t("logoutAllFailed"));
      return;
    }
    logout();
  }

  return (
    <main className="min-h-dvh bg-paper text-charcoal">
      <div className="md:grid md:min-h-dvh md:grid-cols-[248px_minmax(0,1fr)]">
        <aside className="hidden border-r border-charcoal/10 bg-white md:sticky md:top-0 md:flex md:h-dvh md:flex-col print:hidden">
          <div className="px-5 py-5">
            <BrandLogo
              variant="horizontal"
              className="h-16 w-44 object-contain object-left"
            />
            {credits !== null && (
              <Link
                href="/admin/billing"
                className="mt-3 flex h-10 items-center justify-between rounded-lg bg-orange px-3 text-sm font-bold text-white hover:bg-orange/90 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <CreditCard size={15} />
                  <span>{t("credits")}</span>
                </div>
                <span className="rounded-full bg-white/25 px-2.5 py-0.5 text-xs font-bold">
                  {credits}
                </span>
              </Link>
            )}
          </div>
          <nav className="flex-1 px-3">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mt-1 flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-bold ${
                    active
                      ? "bg-mint/25 text-charcoal"
                      : "text-charcoal/65 hover:bg-paper hover:text-charcoal"
                  }`}
                >
                  <item.icon size={18} />
                  {t(item.labelKey)}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-charcoal/10 p-4 space-y-2">
            {user && (
              <div className="flex items-center gap-2.5 rounded-lg bg-paper px-3 py-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint/30 text-sm font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{user.name}</p>
                  <p className="truncate text-xs text-charcoal/50">{user.email}</p>
                </div>
              </div>
            )}
            <Link
              href="/admin/billing"
              className={`flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-bold transition-colors ${
                isActive(pathname, "/admin/billing")
                  ? "bg-orange/15 text-orange"
                  : "text-charcoal/65 hover:bg-paper hover:text-charcoal"
              }`}
            >
              <CreditCard size={16} />
              {t("topUp")}
            </Link>
            <button
              type="button"
              onClick={logout}
              className="flex h-10 w-full items-center gap-2 rounded-lg px-3 text-sm font-semibold text-charcoal/55 hover:bg-paper hover:text-charcoal"
            >
              <LogOut size={16} />
              {t("logout")}
            </button>
            <button
              type="button"
              onClick={() => void logoutAll()}
              className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-xs font-semibold text-charcoal/45 hover:bg-paper hover:text-charcoal"
            >
              <ShieldOff size={14} />
              {t("logoutAll")}
            </button>
            <LanguageSwitcher className="w-full" />
          </div>
        </aside>

        <section className="min-w-0">
          <header className="sticky top-0 z-20 border-b border-charcoal/10 bg-white/95 backdrop-blur md:hidden print:hidden">
            <div className="flex h-16 min-w-0 items-center justify-between gap-2 px-3 sm:px-4">
              <BrandLogo
                variant="horizontal"
                className="h-12 w-32 shrink-0 object-contain object-left sm:h-14 sm:w-40"
              />
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {credits !== null && (
                  <Link
                    href="/admin/billing"
                    title={t("creditsHint")}
                    className="flex h-9 items-center gap-1 rounded-lg border border-orange/20 bg-orange/10 px-2 text-xs font-bold text-orange whitespace-nowrap sm:gap-1.5 sm:px-3"
                  >
                    <CreditCard size={13} className="shrink-0" />
                    <span>{tc("credits", { count: credits })}</span>
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  aria-label={t("logout")}
                  title={t("logout")}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-charcoal/15 text-sm font-bold sm:w-auto sm:gap-2 sm:px-3"
                >
                  <LogOut size={16} />
                  <span className="hidden sm:inline">{t("logout")}</span>
                </button>
              </div>
            </div>
          </header>

          {/* 手機導覽：單列、可左右滑，不跟著釘在上方，讓內容有更多空間 */}
          <nav className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden border-b border-charcoal/10 bg-white px-3 py-2 md:hidden print:hidden sm:px-4">
            {navItems.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-bold ${
                    active ? "bg-mint/30 text-charcoal" : "bg-paper text-charcoal/65"
                  }`}
                >
                  <item.icon size={16} className="shrink-0" />
                  <span className="whitespace-nowrap">{t(item.labelKey)}</span>
                </Link>
              );
            })}
          </nav>

          <div className="px-4 py-5 sm:px-6 md:px-8 md:py-7">
            {credits !== null && credits < 0 && !creditReminderDismissed && !isActive(pathname, "/admin/billing") ? (
              <div className="mb-5 flex items-start justify-between gap-3 rounded-lg border border-orange/30 bg-orange/10 p-3 text-sm print:hidden" role="status">
                <p>
                  {t.rich("lowBalance", { credits, floor: CREDIT_FLOOR, strong: (c) => <strong>{c}</strong> })}
                  {" "}
                  {credits <= CREDIT_FLOOR ? t("lowBalanceUsedUp") : t("lowBalanceAdvice")}
                  <Link href="/admin/billing" className="ml-1 font-bold text-orange underline">{t("goTopUp")}</Link>
                </p>
                <button type="button" onClick={() => setCreditReminderDismissed(true)} aria-label={t("dismissReminder")} className="rounded p-1 text-charcoal/60 hover:bg-white/60">
                  <X size={14} />
                </button>
              </div>
            ) : null}
            {children}
            {/* 手機版沒有側邊欄，登出所有裝置放在頁面最下方 */}
            <div className="mt-10 border-t border-charcoal/10 pt-4 text-center md:hidden print:hidden">
              <button
                type="button"
                onClick={() => void logoutAll()}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-charcoal/45 hover:text-charcoal"
              >
                <ShieldOff size={13} />
                {t("logoutAll")}
              </button>
              <div className="mt-4 flex justify-center">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
