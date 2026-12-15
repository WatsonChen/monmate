"use client";

import { useLocale } from "next-intl";
import { useEffect, useRef } from "react";

// Turnstile 的語言代碼與我們的不同
const TURNSTILE_LANG: Record<string, string> = { "zh-TW": "zh-tw", en: "en", ja: "ja", ko: "ko" };

// Cloudflare Turnstile（Managed 模式）。沒有設定 NEXT_PUBLIC_TURNSTILE_SITE_KEY 時完全休眠：
// 不載入外部腳本、不顯示任何東西，現有流程不受影響。
// token 是一次性的：送出失敗後請改變 resetKey 讓元件重新驗證。
export const turnstileSiteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (widgetId: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;
function loadScript() {
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    if (window.turnstile) return resolve();
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile script failed"));
    };
    document.head.appendChild(s);
  });
  return scriptPromise;
}

export function TurnstileWidget({
  onToken,
  resetKey
}: {
  onToken: (token: string | null) => void;
  resetKey: number;
}) {
  const locale = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const onTokenRef = useRef(onToken);
  onTokenRef.current = onToken;

  useEffect(() => {
    if (!turnstileSiteKey || !ref.current) return;
    let widgetId: string | null = null;
    let cancelled = false;
    onTokenRef.current(null);
    loadScript()
      .then(() => {
        if (cancelled || !ref.current || !window.turnstile) return;
        widgetId = window.turnstile.render(ref.current, {
          sitekey: turnstileSiteKey,
          language: TURNSTILE_LANG[locale] ?? "auto",
          callback: (token: string) => onTokenRef.current(token),
          "expired-callback": () => onTokenRef.current(null),
          "error-callback": () => onTokenRef.current(null)
        });
      })
      .catch(() => onTokenRef.current(null));
    return () => {
      cancelled = true;
      if (widgetId && window.turnstile) window.turnstile.remove(widgetId);
    };
  }, [resetKey, locale]);

  if (!turnstileSiteKey) return null;
  return <div ref={ref} className="mt-3" />;
}
