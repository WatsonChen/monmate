"use client";

import { ImagePlus, Loader2, Lock, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";
import { IMAGE_UPLOAD_ACCEPT, uploadImage } from "../lib/api";

export function LogoUploadField({
  value,
  onChange,
  token,
  unlocked = true,
  unlockControl
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  token: string;
  /** BRANDING feature gate — defaults to true so existing callers keep working unchanged. */
  unlocked?: boolean;
  /** FeatureUnlockControl to show when locked; omit (e.g. during event creation, before an eventId exists) to show a plain note instead. */
  unlockControl?: ReactNode;
}) {
  const t = useTranslations("imageUpload");
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setError("");
    setIsUploading(true);
    const res = await uploadImage(file, token);
    setIsUploading(false);
    if (!res.success || !res.data) {
      setError(res.error?.code === "FILE_TOO_LARGE" ? t("fileTooLarge") : res.error?.message ?? t("failed"));
      return;
    }
    onChange(res.data.url);
  }

  return (
    <div>
      <div className="flex items-center gap-1.5">
        <p className="text-sm font-semibold">{t("logoTitle")}</p>
        {!unlocked && (unlockControl ?? (
          <span className="inline-flex items-center gap-1 rounded-full bg-charcoal/10 px-2 py-0.5 text-[11px] font-semibold text-charcoal/50">
            <Lock size={11} />
            {t("unlockAfterCreate")}
          </span>
        ))}
      </div>
      <p className="mt-0.5 text-xs text-charcoal/45">
        {t("logoHelp")}
      </p>
      {unlocked ? (
        <div className="mt-2 flex items-center gap-3">
          {value ? (
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-charcoal/15 bg-paper">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={value} alt={t("logoAlt")} className="h-full w-full object-contain" />
              <button
                type="button"
                onClick={() => onChange(null)}
                title={t("logoRemove")}
                className="absolute right-0.5 top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-charcoal/70 text-white hover:bg-charcoal"
              >
                <X size={11} />
              </button>
            </div>
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-charcoal/20 bg-paper text-charcoal/30">
              <ImagePlus size={22} />
            </div>
          )}
          <div>
            <input
              ref={inputRef}
              type="file"
              accept={IMAGE_UPLOAD_ACCEPT}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-charcoal/15 px-3 text-xs font-semibold hover:bg-paper disabled:opacity-50"
            >
              {isUploading ? <Loader2 size={13} className="animate-spin" /> : <ImagePlus size={13} />}
              {isUploading ? t("uploading") : value ? t("replace") : t("upload")}
            </button>
            {error && <p className="mt-1 text-xs font-semibold text-red-500">{error}</p>}
          </div>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-3">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border border-dashed border-charcoal/15 bg-charcoal/5 text-charcoal/25">
            <Lock size={20} />
          </div>
          <p className="text-xs text-charcoal/45">{t("needBranding")}</p>
        </div>
      )}
    </div>
  );
}
