"use client";

import { Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

type Props = {
  eventId: string;
  openRegistration: boolean;
  hasAttendees: boolean;
  hasStaff: boolean;
  hasCheckIns: boolean;
};

/** 新活動的三步引導：讓第一次使用的主辦知道「報名 → 現場 → 報到」要做什麼。全部完成或手動關閉後就不再出現。 */
export function OnboardingChecklist({ eventId, openRegistration, hasAttendees, hasStaff, hasCheckIns }: Props) {
  const t = useTranslations("onboarding");
  const storageKey = `monmate.onboarding.${eventId}`;
  const [dismissed, setDismissed] = useState(true); // 先藏起來，讀完設定再決定要不要顯示，避免閃一下

  useEffect(() => {
    try {
      setDismissed(window.localStorage.getItem(storageKey) === "1");
    } catch {
      setDismissed(false);
    }
  }, [storageKey]);

  const steps = [
    {
      done: hasAttendees,
      title: t("step1Title"),
      body: openRegistration ? t("step1BodyOpen") : t("step1BodyInvite")
    },
    {
      done: hasStaff || hasCheckIns,
      title: t("step2Title"),
      body: t("step2Body")
    },
    {
      done: hasCheckIns,
      title: t("step3Title"),
      body: t("step3Body")
    }
  ];

  const allDone = steps.every((s) => s.done);
  if (dismissed || allDone) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.localStorage.setItem(storageKey, "1");
    } catch {
      /* 無法儲存時只在這次瀏覽隱藏 */
    }
  }

  return (
    <section className="mt-5 rounded-lg border border-mint/40 bg-mint/10 p-4 sm:p-5 print:hidden" aria-label={t("ariaLabel")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold">{t("title")}</h2>
          <p className="mt-0.5 text-xs text-charcoal/60">{t("subtitle")}</p>
        </div>
        <button type="button" onClick={dismiss} aria-label={t("dismiss")} className="rounded p-1 text-charcoal/50 hover:bg-white/60">
          <X size={16} />
        </button>
      </div>
      <ol className="mt-3 grid gap-3">
        {steps.map((step, i) => (
          <li key={step.title} className="flex gap-3">
            <span
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                step.done ? "bg-mint text-charcoal" : "border border-charcoal/25 bg-white text-charcoal/60"
              }`}
            >
              {step.done ? <Check size={14} /> : i + 1}
            </span>
            <div className="min-w-0">
              <p className={`text-sm font-bold ${step.done ? "text-charcoal/50 line-through" : ""}`}>{step.title}</p>
              {!step.done && <p className="mt-0.5 text-xs leading-5 text-charcoal/65">{step.body}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
