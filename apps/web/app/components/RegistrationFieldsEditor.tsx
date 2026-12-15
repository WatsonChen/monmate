"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import type { RegistrationField } from "@monmate/types";
import { GripVertical, Plus, Trash2 } from "lucide-react";

type Props = {
  fields: RegistrationField[];
  onChange: (fields: RegistrationField[]) => void;
};

// label 是 registrationFields 命名空間裡的 key（與報名表單共用同一組翻譯）
const PRESET_FIELDS: { key: string; label: string }[] = [
  { key: "email", label: "email" },
  { key: "age", label: "age" },
  { key: "gender", label: "gender" },
  { key: "capacity", label: "capacity" }
];

function isPreset(key: string) {
  return PRESET_FIELDS.some((p) => p.key === key);
}

// Owns its own draft text instead of always displaying options.join(","):
// that derived value strips the trailing empty segment the instant a comma
// is typed (split + filter(Boolean) drops it), so the controlled value
// shrinks out from under the cursor and it jumps to the end. Keeping the
// raw text local lets the user type a comma and keep going; the parsed,
// trimmed options list is still pushed up to the parent on every change.
function OptionsInput({ options, onChange }: { options: string[]; onChange: (options: string[]) => void }) {
  const t = useTranslations("registrationFieldsEditor");
  const [text, setText] = useState(options.join(","));

  return (
    <input
      value={text}
      onChange={(e) => {
        setText(e.target.value);
        onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean));
      }}
      placeholder={t("optionsPlaceholder")}
      className="h-9 w-36 shrink-0 rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint"
    />
  );
}

export function RegistrationFieldsEditor({ fields, onChange }: Props) {
  const t = useTranslations("registrationFieldsEditor");
  const tf = useTranslations("registrationFields");
  const presetState = Object.fromEntries(
    PRESET_FIELDS.map((p) => [p.key, fields.find((f) => f.key === p.key) ?? null])
  );
  const customFields = fields.filter((f) => !isPreset(f.key));

  function togglePreset(key: string, enabled: boolean) {
    if (enabled) {
      onChange([...fields, { key, required: false }]);
    } else {
      onChange(fields.filter((f) => f.key !== key));
    }
  }

  function setPresetRequired(key: string, required: boolean) {
    onChange(fields.map((f) => (f.key === key ? { ...f, required } : f)));
  }

  function addCustomField() {
    const newKey = `custom_${Date.now()}`;
    onChange([...fields, { key: newKey, label: "", type: "text", required: false }]);
  }

  function updateCustomField(key: string, patch: Partial<RegistrationField>) {
    onChange(fields.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  }

  function removeCustomField(key: string) {
    onChange(fields.filter((f) => f.key !== key));
  }

  return (
    <div className="space-y-3">
      {/* Preset fields */}
      <div className="rounded-lg border border-charcoal/10 bg-paper p-3">
        <p className="mb-2 text-xs font-bold text-charcoal/50">{t("presetTitle")}</p>
        <div className="space-y-2">
          {PRESET_FIELDS.map(({ key, label }) => {
            const active = presetState[key] !== null;
            const required = presetState[key]?.required ?? false;
            return (
              <div key={key} className="flex items-center justify-between gap-3">
                <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                  <input
                    type="checkbox"
                    checked={active}
                    onChange={(e) => togglePreset(key, e.target.checked)}
                    className="h-4 w-4 rounded accent-orange"
                  />
                  {tf(label)}
                </label>
                {active && (
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-charcoal/60">
                    <input
                      type="checkbox"
                      checked={required}
                      onChange={(e) => setPresetRequired(key, e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-orange"
                    />
                    {t("required")}
                  </label>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom fields */}
      {customFields.length > 0 && (
        <div className="space-y-2">
          {customFields.map((f) => (
            <div key={f.key} className="flex items-center gap-2 rounded-lg border border-charcoal/10 bg-paper p-3">
              <GripVertical size={14} className="shrink-0 text-charcoal/30" />
              <input
                value={f.label ?? ""}
                onChange={(e) => updateCustomField(f.key, { label: e.target.value })}
                placeholder={t("fieldNamePlaceholder")}
                className="h-9 min-w-0 flex-1 rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint"
              />
              <select
                value={f.type ?? "text"}
                onChange={(e) => updateCustomField(f.key, { type: e.target.value as "text" | "number" | "select" })}
                className="h-9 shrink-0 rounded-lg border border-charcoal/15 bg-white px-2 text-sm outline-none focus:border-mint"
              >
                <option value="text">{t("typeText")}</option>
                <option value="number">{t("typeNumber")}</option>
                <option value="select">{t("typeSelect")}</option>
              </select>
              {f.type === "select" && (
                <OptionsInput
                  options={f.options ?? []}
                  onChange={(options) => updateCustomField(f.key, { options })}
                />
              )}
              <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-charcoal/60">
                <input
                  type="checkbox"
                  checked={f.required}
                  onChange={(e) => updateCustomField(f.key, { required: e.target.checked })}
                  className="h-3.5 w-3.5 rounded accent-orange"
                />
                {t("required")}
              </label>
              <button
                type="button"
                onClick={() => removeCustomField(f.key)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-charcoal/40 hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={addCustomField}
        className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-charcoal/25 px-3 text-sm font-semibold text-charcoal/60 hover:border-orange/40 hover:text-orange"
      >
        <Plus size={15} />
        {t("addCustom")}
      </button>
    </div>
  );
}
