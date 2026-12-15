"use client";

import { ShareToLine } from "./ShareToLine";
import { OnboardingChecklist } from "./OnboardingChecklist";
import type { AttendeeDTO, EventDTO, InsufficientCreditsDetails, RegistrationField, StaffDTO } from "@monmate/types";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpDown,
  Check,
  ChevronDown,
  ClipboardList,
  AlertTriangle,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  Info,
  Pencil,
  Plus,
  QrCode,
  Search,
  Send,
  Trash2,
  Upload,
  Users,
  UserCog,
  X
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { apiFetch } from "../lib/api";
import { DateTimePicker } from "./DateTimePicker";
import { DotsLoading } from "./DotsLoading";
import { RegistrationFieldsEditor } from "./RegistrationFieldsEditor";
import { FeatureUnlockControl } from "./FeatureUnlockControl";
import { ImportWizard } from "./ImportWizard";
import { TopUpDialog } from "./TopUpDialog";
import { LogoUploadField } from "./LogoUploadField";
import { CoverImageUploadField } from "./CoverImageUploadField";
import { RichEditor } from "./RichEditor";
import { VenueQrButton } from "./VenueQrModal";

type Props = { eventId: string; created?: boolean };

type T = (key: string, values?: Record<string, string | number>) => string;

function formatDate(value: string, locale: string) {
  return new Date(value).toLocaleString(locale, {
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit"
  });
}

function toDatetimeLocal(value: string) {
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const PRESET_KEYS = ["email", "age", "gender", "capacity"];

function genderLabel(t: T, gender?: string | null) {
  return gender === "M" || gender === "F" || gender === "OTHER" ? t(`gender.${gender}`) : "";
}

function getAttendanceState(t: T, attendee: AttendeeDTO) {
  const capacity = attendee.checkInCapacity ?? 1;
  const count = attendee.checkInCount ?? (attendee.checkInStatus === "CHECKED_IN" ? capacity : 0);
  if (count >= capacity) {
    return { label: t("attendance.checkedIn"), tone: "text-green-600", showCheck: true };
  }
  if (count > 0) {
    return { label: t("attendance.partial"), tone: "text-orange", showCheck: false };
  }
  return { label: t("attendance.notCheckedIn"), tone: "text-charcoal/40", showCheck: false };
}

const ABUSE_TYPES = [
  "RATE_ALERT_EVENT", "RATE_ALERT_IP", "RATE_LIMITED", "CAPTCHA_FAILED", "REGISTRATION_PAUSED", "REGISTRATION_RESUMED"
];

export function AdminEventDetailClient({ eventId, created }: Props) {
  const t = useTranslations("adminEventDetail");
  const locale = useLocale();
  const abuseLabel = (type: string) => (ABUSE_TYPES.includes(type) ? t(`abuse.${type}`) : type);
  const [token, setToken] = useState("");
  const [event, setEvent] = useState<EventDTO | null>(null);
  const [attendees, setAttendees] = useState<AttendeeDTO[]>([]);
  const [staffList, setStaffList] = useState<StaffDTO[]>([]);
  const [message, setMessage] = useState(created ? t("createdMsg") : "");

  // Modal visibility
  const [showEditModal, setShowEditModal] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);

  // Edit form
  const [editName, setEditName] = useState("");
  const [editSlug, setEditSlug] = useState("");
  const [editStartAt, setEditStartAt] = useState("");
  const [editEndAt, setEditEndAt] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editLogoUrl, setEditLogoUrl] = useState<string | null>(null);
  const [editCoverImageUrl, setEditCoverImageUrl] = useState<string | null>(null);
  const [editRegistrationRequired, setEditRegistrationRequired] = useState(false);
  const [editOpenRegistration, setEditOpenRegistration] = useState(false);
  const [editAllowOverCapacity, setEditAllowOverCapacity] = useState(false);
  const [editSelfCheckInBufferMinutes, setEditSelfCheckInBufferMinutes] = useState("");
  const [editRegFields, setEditRegFields] = useState<RegistrationField[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Staff form
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffMsg, setStaffMsg] = useState("");
  const [isAddingStaff, setIsAddingStaff] = useState(false);

  // Attendee list actions
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showImportForm, setShowImportForm] = useState(false);
  // 新增單筆時點數不足：開啟儲值視窗（匯入的儲值流程在 ImportWizard 內）
  const [topUpNeed, setTopUpNeed] = useState<InsufficientCreditsDetails | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addName, setAddName] = useState("");
  const [addPhone, setAddPhone] = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addCapacity, setAddCapacity] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const [inviteOk, setInviteOk] = useState(false);
  const [addMsg, setAddMsg] = useState("");
  const [isSendingInvite, setIsSendingInvite] = useState(false);
  const [inviteMsg, setInviteMsg] = useState("");
  const [confirmSendAll, setConfirmSendAll] = useState(false);
  const [sendingInviteId, setSendingInviteId] = useState<string | null>(null);
  const [editingAttendee, setEditingAttendee] = useState<AttendeeDTO | null>(null);
  const [editAttendeeName, setEditAttendeeName] = useState("");
  const [editAttendeePhone, setEditAttendeePhone] = useState("");
  const [editAttendeeEmail, setEditAttendeeEmail] = useState("");
  const [editAttendeeAge, setEditAttendeeAge] = useState("");
  const [editAttendeeGender, setEditAttendeeGender] = useState("");
  const [editAttendeeCustomFields, setEditAttendeeCustomFields] = useState<Record<string, string>>({});
  const [editAttendeeCapacity, setEditAttendeeCapacity] = useState<string>("1");
  const [editAttendeeCount, setEditAttendeeCount] = useState(0);
  const [editAttendeeNote, setEditAttendeeNote] = useState("");
  const [editAttendeeMsg, setEditAttendeeMsg] = useState("");
  const [isSavingAttendee, setIsSavingAttendee] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusSort, setStatusSort] = useState<"" | "checked" | "unchecked">("");

  const regFields = event?.registrationFields ?? [];
  const showAgeCol = regFields.some((f) => f.key === "age");
  const showGenderCol = regFields.some((f) => f.key === "gender");
  const customCols = regFields.filter((f) => !PRESET_KEYS.includes(f.key));
  const attendeeTableColumns = [
    "1.2fr", "0.9fr", "1.1fr",
    ...(showAgeCol ? ["0.5fr"] : []),
    ...(showGenderCol ? ["0.5fr"] : []),
    "0.9fr", "0.65fr",
    ...customCols.map(() => "0.9fr"),
    "0.65fr", "1fr", "100px"
  ];
  const attendeeTableGridStyle = { gridTemplateColumns: attendeeTableColumns.join(" ") };
  const attendeeTableMinWidth = 1000 + (showAgeCol ? 70 : 0) + (showGenderCol ? 70 : 0) + customCols.length * 110;

  useEffect(() => {
    const t = window.localStorage.getItem("monmate.token") ?? "";
    setToken(t);
    // 從付款頁回來時，直接打開匯入精靈接續原本的預覽
    if (new URLSearchParams(window.location.search).get("importSession")) setShowImportForm(true);
  }, []);

  useEffect(() => {
    if (!token) return;
    async function load() {
      try {
        const [eventRes, attendeesRes, staffRes] = await Promise.all([
          apiFetch<EventDTO>(`/events/${eventId}`, { token }),
          apiFetch<AttendeeDTO[]>(`/events/${eventId}/attendees`, { token }),
          apiFetch<StaffDTO[]>(`/events/${eventId}/staff`, { token })
        ]);
        if (!eventRes.success || !eventRes.data) { setMessage(eventRes.error?.message ?? t("loadEventFailed")); return; }
        const ev = eventRes.data;
        setEvent(ev);
        setEditName(ev.name);
        setEditSlug(ev.slug);
        setEditStartAt(toDatetimeLocal(ev.startAt));
        setEditEndAt(ev.endAt ? toDatetimeLocal(ev.endAt) : "");
        setEditLocation(ev.location ?? "");
        setEditDescription(ev.description ?? "");
        setEditContent(ev.content ?? "");
        setEditLogoUrl(ev.logoUrl ?? null);
        setEditCoverImageUrl(ev.coverImageUrl ?? null);
        setEditRegistrationRequired(ev.registrationRequired ?? false);
        setEditOpenRegistration(ev.openRegistration ?? false);
        setEditAllowOverCapacity(ev.allowOverCapacity ?? false);
        setEditSelfCheckInBufferMinutes(
          ev.selfCheckInBufferMinutes === null || ev.selfCheckInBufferMinutes === undefined
            ? ""
            : String(ev.selfCheckInBufferMinutes)
        );
        setEditRegFields((ev.registrationFields as RegistrationField[]) ?? []);
        if (attendeesRes.success && attendeesRes.data) setAttendees(attendeesRes.data);
        if (staffRes.success && staffRes.data) setStaffList(staffRes.data);
      } catch {
        setMessage(t("connectFailed"));
      }
    }
    void load();

    async function refetchAttendees() {
      const r = await apiFetch<AttendeeDTO[]>(`/events/${eventId}/attendees`, { token });
      if (r.success && r.data) setAttendees(r.data);
    }
    const onVisible = () => { if (document.visibilityState === "visible") void refetchAttendees(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [token, eventId]);

  async function saveEdit() {
    if (!editName.trim()) { setMessage(t("nameRequired")); return; }
    setIsSaving(true);
    const res = await apiFetch<EventDTO>(`/events/${eventId}`, {
      method: "PATCH", token,
      body: JSON.stringify({
        name: editName.trim(),
        slug: editSlug.trim() || undefined,
        startAt: new Date(editStartAt).toISOString(),
        endAt: editEndAt ? new Date(editEndAt).toISOString() : null,
        location: editLocation.trim() || null,
        description: editDescription.trim() || null,
        content: editContent || null,
        logoUrl: editLogoUrl,
        coverImageUrl: editCoverImageUrl,
        registrationRequired: editRegistrationRequired,
        openRegistration: editOpenRegistration,
        allowOverCapacity: editAllowOverCapacity,
        selfCheckInBufferMinutes: editSelfCheckInBufferMinutes.trim() === "" ? null : parseInt(editSelfCheckInBufferMinutes, 10),
        registrationFields: editRegistrationRequired ? editRegFields : []
      })
    });
    setIsSaving(false);
    if (!res.success || !res.data) { setMessage(res.error?.message ?? t("saveFailed")); return; }
    setEvent(res.data);
    setShowEditModal(false);
    setMessage(t("eventUpdated"));
  }

  async function addStaff() {
    // 對方已經有帳號時只需要 Email；全新帳號才需要姓名與密碼（由後端判斷並回報）
    if (!staffEmail.trim()) { setStaffMsg(t("staffEmailRequired")); return; }
    setIsAddingStaff(true); setStaffMsg("");
    const res = await apiFetch<StaffDTO>(`/events/${eventId}/staff`, {
      method: "POST", token,
      body: JSON.stringify({
        email: staffEmail.trim(),
        ...(staffName.trim() ? { name: staffName.trim() } : {}),
        ...(staffPassword ? { password: staffPassword } : {})
      })
    });
    setIsAddingStaff(false);
    if (!res.success || !res.data) { setStaffMsg(res.error?.message ?? t("addFailed")); return; }
    setStaffList((prev) => [...prev, res.data!]);
    setStaffName(""); setStaffEmail(""); setStaffPassword("");
    setShowStaffForm(false); setStaffMsg("");
  }

  async function removeStaff(staffId: string) {
    if (!confirm(t("removeStaffConfirm"))) return;
    const res = await apiFetch<{ id: string }>(`/events/${eventId}/staff/${staffId}`, { method: "DELETE", token });
    if (res.success) setStaffList((prev) => prev.filter((s) => s.id !== staffId));
  }

  async function reloadAttendees() {
    const r = await apiFetch<AttendeeDTO[]>(`/events/${eventId}/attendees`, { token });
    if (r.success && r.data) setAttendees(r.data);
  }

  // 暫停／恢復「新增公開報名」：只停止新報名，既有參加者的報到與查詢不受影響
  const [isTogglingPause, setIsTogglingPause] = useState(false);
  const [pauseMsg, setPauseMsg] = useState("");
  const [abuseRows, setAbuseRows] = useState<{ id: string; type: string; createdAt: string }[] | null>(null);

  async function togglePublicRegistrationPause() {
    if (!event || isTogglingPause) return;
    const pausing = !event.registrationPausedAt;
    if (pausing && !window.confirm(t("pauseConfirm"))) return;
    setIsTogglingPause(true); setPauseMsg("");
    const res = await apiFetch<{ registrationPausedAt: string | null }>(
      `/events/${eventId}/public-registration/${pausing ? "pause" : "resume"}`, { method: "POST", token }
    );
    setIsTogglingPause(false);
    if (!res.success || !res.data) { setPauseMsg(res.error?.message ?? t("actionFailed")); return; }
    setEvent({ ...event, registrationPausedAt: res.data.registrationPausedAt });
    setAbuseRows(null);
  }

  async function loadAbuseEvents() {
    const res = await apiFetch<{ id: string; type: string; createdAt: string }[]>(`/events/${eventId}/abuse-events`, { token });
    if (res.success && res.data) setAbuseRows(res.data.slice(0, 10));
  }

  async function addAttendee() {
    if (!addName.trim() || !addPhone.trim()) { setAddMsg(t("nameAndPhoneRequired")); return; }
    setIsAdding(true); setAddMsg("");
    const res = await apiFetch<AttendeeDTO>(`/events/${eventId}/attendees`, {
      method: "POST", token,
      body: JSON.stringify({ name: addName.trim(), phone: addPhone.trim(), email: addEmail.trim() || undefined, capacity: addCapacity })
    });
    setIsAdding(false);
    if (!res.success || !res.data) {
      if (res.error?.code === "INSUFFICIENT_ATTENDEE_CREDITS" && res.error.details) {
        setTopUpNeed(res.error.details as InsufficientCreditsDetails);
        setAddMsg("");
        return;
      }
      setAddMsg(res.error?.message ?? t("addFailed"));
      return;
    }
    setAttendees((prev) => [...prev, res.data!]);
    setAddName(""); setAddPhone(""); setAddEmail(""); setAddCapacity(1); setShowAddForm(false); setAddMsg("");
    window.dispatchEvent(new CustomEvent("credits-changed"));
  }

  function openEditAttendee(attendee: AttendeeDTO) {
    setEditingAttendee(attendee);
    setEditAttendeeName(attendee.name);
    setEditAttendeePhone(attendee.phone);
    setEditAttendeeEmail(attendee.email ?? "");
    setEditAttendeeAge(attendee.age != null ? String(attendee.age) : "");
    setEditAttendeeGender(attendee.gender ?? "");
    const existingCustom = (attendee.customFields ?? {}) as Record<string, string | number | null>;
    const initCustom: Record<string, string> = {};
    for (const f of customCols) {
      const v = existingCustom[f.key] ?? (f.label ? existingCustom[f.label] : undefined);
      initCustom[f.key] = v != null ? String(v) : "";
    }
    setEditAttendeeCustomFields(initCustom);
    setEditAttendeeCapacity(String(attendee.checkInCapacity ?? 1));
    setEditAttendeeCount(attendee.checkInCount ?? 0);
    setEditAttendeeNote(attendee.note ?? "");
    setEditAttendeeMsg("");
  }

  async function saveAttendeeEdit() {
    if (!editingAttendee) return;
    const capacity = Math.max(1, parseInt(editAttendeeCapacity) || 1);
    const count = Math.max(0, editAttendeeCount || 0);
    if (!editAttendeeName.trim() || !editAttendeePhone.trim()) {
      setEditAttendeeMsg(t("nameAndPhoneRequired"));
      return;
    }
    if (count > capacity) {
      setEditAttendeeMsg(t("countExceedsCapacity"));
      return;
    }
    setIsSavingAttendee(true);
    setEditAttendeeMsg("");

    const mergedCustomFields: Record<string, string | number> = {};
    const existingCustom = (editingAttendee.customFields ?? {}) as Record<string, string | number | null>;
    for (const [k, v] of Object.entries(existingCustom)) {
      if (v !== null && v !== undefined) mergedCustomFields[k] = v;
    }
    for (const f of customCols) {
      const raw = editAttendeeCustomFields[f.key]?.trim();
      if (raw) mergedCustomFields[f.key] = f.type === "number" ? Number(raw) : raw;
      else delete mergedCustomFields[f.key];
    }

    const res = await apiFetch<AttendeeDTO>(`/events/${eventId}/attendees/${editingAttendee.id}`, {
      method: "PATCH",
      token,
      body: JSON.stringify({
        name: editAttendeeName.trim(),
        phone: editAttendeePhone.trim(),
        email: editAttendeeEmail.trim() || null,
        age: editAttendeeAge ? Number(editAttendeeAge) : null,
        gender: editAttendeeGender || null,
        customFields: Object.keys(mergedCustomFields).length > 0 ? mergedCustomFields : null,
        checkInCapacity: capacity,
        checkInCount: count,
        checkInStatus: count > 0 ? "CHECKED_IN" : "NOT_CHECKED_IN",
        checkedInAt: count > 0 ? (editingAttendee.checkedInAt ?? new Date().toISOString()) : null,
        note: editAttendeeNote.trim() || null
      })
    });
    setIsSavingAttendee(false);
    if (!res.success || !res.data) {
      setEditAttendeeMsg(res.error?.message ?? t("saveFailed"));
      return;
    }
    setAttendees((prev) => prev.map((attendee) => attendee.id === res.data!.id ? res.data! : attendee));
    setEditingAttendee(null);
    setMessage(t("attendeeUpdated"));
  }

  async function downloadExport(format: "csv" | "xlsx") {
    const { getApiBaseUrl } = await import("../lib/api");
    const res = await fetch(`${getApiBaseUrl()}/events/${eventId}/attendees/export?format=${format}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `attendees.${format}`; a.click();
    URL.revokeObjectURL(url);
  }

  async function sendInvites() {
    setIsSendingInvite(true); setInviteMsg("");
    const res = await apiFetch<{ sent: number; failed: number }>(`/events/${eventId}/invite`, {
      method: "POST", token,
      body: JSON.stringify({ template: event?.registrationRequired ? "with-registration" : "without-registration" })
    });
    setIsSendingInvite(false);
    setConfirmSendAll(false);
    if (!res.success || !res.data) { setInviteOk(false); setInviteMsg(res.error?.message ?? t("sendFailed")); return; }
    setInviteOk(res.data.sent > 0);
    setInviteMsg(t("inviteBatchResult", { sent: res.data.sent, failed: res.data.failed }));
  }

  async function sendSingleInvite(attendeeId: string) {
    setSendingInviteId(attendeeId);
    const res = await apiFetch<{ success: boolean; message?: string }>(
      `/events/${eventId}/attendees/${attendeeId}/invite`,
      { method: "POST", token, body: JSON.stringify({ template: event?.registrationRequired ? "with-registration" : "without-registration" }) }
    );
    setSendingInviteId(null);
    if (!res.success || res.data?.success === false) {
      setMessage(res.data?.message ?? res.error?.message ?? t("sendFailed"));
    } else {
      setMessage(t("inviteSentOne"));
    }
  }

  const checkedIn = attendees.filter((a) => {
    const capacity = a.checkInCapacity ?? 1;
    const count = a.checkInCount ?? (a.checkInStatus === "CHECKED_IN" ? capacity : 0);
    return count >= capacity;
  }).length;
  const partiallyCheckedIn = attendees.filter((a) => {
    const capacity = a.checkInCapacity ?? 1;
    const count = a.checkInCount ?? (a.checkInStatus === "CHECKED_IN" ? capacity : 0);
    return count > 0 && count < capacity;
  }).length;

  // attendees.length 是「報名代表」筆數；一筆報名可攜伴，故另計實際人頭：
  // totalRegistered = 報名總人數（各筆 checkInCapacity 加總）
  // totalCheckedInCount = 實際報到人數（整場，各筆 checkInCount 加總）
  const totalRegistered = attendees.reduce((sum, a) => sum + (a.checkInCapacity ?? 1), 0);
  const totalCheckedInCount = attendees.reduce(
    (sum, a) => sum + (a.checkInCount ?? (a.checkInStatus === "CHECKED_IN" ? (a.checkInCapacity ?? 1) : 0)),
    0
  );

  const okMessages = [t("createdMsg"), t("eventUpdated"), t("attendeeUpdated"), t("inviteSentOne")];

  const q = searchQuery.trim().toLowerCase();

  function statusRank(a: AttendeeDTO) {
    const cap = a.checkInCapacity ?? 1;
    const count = a.checkInCount ?? 0;
    if (count >= cap) return 2;   // 已報到
    if (count > 0) return 1;      // 部分報到
    return 0;                      // 未報到
  }

  const displayedAttendees = attendees
    .filter((a) => !q || a.name.toLowerCase().includes(q) || a.phone.includes(q) || (a.checkInCode ?? "").toLowerCase().includes(q))
    .sort((a, b) => {
      if (!statusSort) return 0;
      const diff = statusRank(a) - statusRank(b);
      return statusSort === "checked" ? -diff : diff;
    });

  return (
    <>
      <div className="flex items-start gap-3">
        <Link href="/admin/events" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-charcoal/15 bg-white hover:bg-cloud transition-colors">
          <ArrowLeft size={16} />
        </Link>
        <div className="min-w-0">
          <p className="text-sm font-bold text-orange">{t("header.eyebrow")}</p>
          <h1 className="break-words text-2xl font-bold leading-tight">{event?.name ?? <span className="text-charcoal/40">{t("header.loading")}<DotsLoading /></span>}</h1>
        </div>
      </div>

      {message && (
        <section className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 text-sm font-semibold ${
          okMessages.includes(message) ? "border-green-200 bg-green-50 text-green-700" : "border-orange/20 bg-orange/10"
        }`}>
          <span>{message}</span>
          {created && event && (
            <a
              href={`/event/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-green-700 shadow-sm hover:bg-green-50"
            >
              <ExternalLink size={13} />
              {t("previewEvent")}
            </a>
          )}
        </section>
      )}

      {event && (
        <>
          {/* 新手引導放最上面：第一次使用的人先看到下一步，完成後會自己收起來 */}
          <OnboardingChecklist
            eventId={event.id}
            openRegistration={!!event.openRegistration}
            hasAttendees={attendees.length > 0}
            hasStaff={staffList.length > 0}
            hasCheckIns={totalCheckedInCount > 0}
          />

          {/* 活動資訊卡 */}
          <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="grid min-w-0 flex-1 grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <span className="text-charcoal/50">{t("info.name")}</span>
                  <p className="break-words font-semibold">{event.name}</p>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-charcoal/50">{t("info.page")}</span>
                  <div className="mt-0.5 flex items-center gap-2">
                    <a
                      href={`/event/${event.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="break-all font-semibold text-orange underline-offset-2 hover:underline"
                    >
                      {typeof window !== "undefined" ? `${window.location.origin}/event/${event.slug}` : `/event/${event.slug}`}
                    </a>
                    <a href={`/event/${event.slug}`} target="_blank" rel="noreferrer" className="shrink-0 text-charcoal/40 hover:text-orange">
                      <ExternalLink size={14} />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        const url = `${window.location.origin}/event/${event.slug}`;
                        void navigator.clipboard.writeText(url).then(() => {
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        });
                      }}
                      className="shrink-0 text-charcoal/40 hover:text-orange"
                      title={t("info.copyLink")}
                    >
                      {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                    </button>
                    <ShareToLine
                      iconOnly
                      url={typeof window !== "undefined" ? `${window.location.origin}/event/${event.slug}` : `/event/${event.slug}`}
                      text={event.name}
                    />
                  </div>
                </div>
                <div>
                  <span className="text-charcoal/50">{t("info.startAt")}</span>
                  <p className="break-words font-semibold">{formatDate(event.startAt, locale)}</p>
                </div>
                {event.endAt && (
                  <div>
                    <span className="text-charcoal/50">{t("info.endAt")}</span>
                    <p className="break-words font-semibold">{formatDate(event.endAt, locale)}</p>
                  </div>
                )}
                {event.location && (
                  <div>
                    <span className="text-charcoal/50">{t("info.location")}</span>
                    <p className="break-words font-semibold">{event.location}</p>
                  </div>
                )}
                {event.attendeeLimit && (
                  <div>
                    <span className="text-charcoal/50">{t("info.limit")}</span>
                    <p className="font-semibold">{t("info.limitValue", { count: event.attendeeLimit })}</p>
                  </div>
                )}
                <div>
                  <span className="text-charcoal/50">{t("info.publicRegistration")}</span>
                  <p className={`font-semibold ${event.isEnded ? "text-charcoal/50" : event.openRegistration ? "text-green-600" : "text-charcoal/40"}`}>
                    {event.isEnded ? t("info.ended") : event.openRegistration ? (event.registrationPausedAt ? t("info.paused") : t("info.open")) : t("info.closed")}
                  </p>
                  {event.openRegistration && !event.isEnded && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <button type="button" disabled={isTogglingPause} onClick={() => void togglePublicRegistrationPause()}
                        className="h-8 rounded-lg border border-charcoal/15 px-3 text-xs font-semibold hover:bg-paper disabled:opacity-40">
                        {event.registrationPausedAt ? t("info.resume") : t("info.pause")}
                      </button>
                      <button type="button" onClick={() => void loadAbuseEvents()}
                        className="text-xs font-semibold text-charcoal/50 hover:text-charcoal">{t("info.viewAbuse")}</button>
                    </div>
                  )}
                  {event.openRegistration && !event.isEnded && (
                    <p className="mt-1 text-xs leading-5 text-charcoal/50">
                      {t("info.pauseHint")}
                    </p>
                  )}
                  {pauseMsg && <p className="mt-1 text-xs font-semibold text-red-500">{pauseMsg}</p>}
                  {abuseRows && (
                    <ul className="mt-2 grid gap-1 text-xs text-charcoal/60">
                      {abuseRows.length === 0 && <li>{t("info.noAbuse")}</li>}
                      {abuseRows.map((r) => (
                        <li key={r.id}>
                          {new Date(r.createdAt).toLocaleString(locale)}・{abuseLabel(r.type)}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <span className="text-charcoal/50">{t("info.selfCheckInWindow")}</span>
                  <p className="font-semibold">
                    {event.selfCheckInBufferMinutes == null
                      ? t("info.noLimit")
                      : event.selfCheckInBufferMinutes === 0
                      ? t("info.onlyAtStart")
                      : t("info.minutesBefore", { minutes: event.selfCheckInBufferMinutes })}
                  </p>
                  <p className="mt-0.5 text-xs text-charcoal/50">{t("info.selfCheckInHint")}</p>
                </div>
                {event.description && (
                  <div className="sm:col-span-2">
                    <span className="text-charcoal/50">{t("info.description")}</span>
                    <p className="whitespace-pre-wrap break-words font-semibold">{event.description}</p>
                  </div>
                )}
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:flex-wrap lg:w-auto lg:shrink-0 lg:justify-end">
                <button
                  type="button"
                  onClick={() => setShowEditModal(true)}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-charcoal/15 bg-white px-3 text-sm font-bold hover:bg-paper sm:px-4"
                >
                  <Pencil size={14} />
                  {t("actions.edit")}
                </button>
                <button
                  type="button"
                  onClick={() => setShowStaffModal(true)}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-charcoal/15 bg-white px-3 text-sm font-bold hover:bg-paper sm:px-4"
                >
                  <UserCog size={14} />
                  {t("actions.staff")}
                </button>
                <Link
                  href={`/admin/survey?eventId=${event.id}`}
                  className="flex h-10 items-center justify-center gap-2 rounded-lg border border-charcoal/15 bg-white px-3 text-sm font-bold hover:bg-paper sm:px-4"
                >
                  <ClipboardList size={14} />
                  {t("actions.survey")}
                </Link>
                <VenueQrButton
                  eventId={event.id}
                  eventName={event.name}
                  token={token}
                  brandingUnlocked={event.unlockedFeatures?.includes("BRANDING") ?? false}
                />
              </div>
            </div>
          </section>

          {/* 超額報名警示 */}
          {event.attendeeLimit != null && totalRegistered > event.attendeeLimit && (
            <div className="mt-5 flex items-start gap-2.5 rounded-lg border border-orange/30 bg-orange/10 p-4">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-orange" />
              <div className="text-sm">
                <p className="font-bold text-orange">
                  {t("over.title", { count: totalRegistered - event.attendeeLimit })}
                </p>
                <p className="mt-0.5 text-charcoal/70">
                  {t("over.status", { registered: totalRegistered, limit: event.attendeeLimit })}{" "}
                  {event.allowOverCapacity ? t("over.allowed") : t("over.blocked")}
                </p>
              </div>
            </div>
          )}

          {/* 報名名單 */}
          <section className="mt-5 rounded-lg border border-charcoal/10 bg-white p-5">
            {/* 手機版直排：標題列 → 統計列 → 按鈕列。桌面版把按鈕列拉到跟標題同一列
                的右側（sm:order-2），統計列改成強制獨立佔滿一整列（sm:order-3 + w-full）。*/}
            <div className="mb-3 flex flex-col flex-wrap gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="order-1 flex items-center gap-2">
                <Users size={18} />
                <h2 className="text-lg font-bold">{t("list.title")}</h2>
                {attendees.length > 0 && (
                  <div className="relative">
                    <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-charcoal/40 pointer-events-none" />
                    <input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={t("list.searchPlaceholder")}
                      className="h-8 w-44 rounded-lg border border-charcoal/15 bg-paper pl-7 pr-6 text-xs outline-none focus:border-mint"
                    />
                    {searchQuery && (
                      <button type="button" onClick={() => setSearchQuery("")}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-charcoal/40 hover:text-charcoal">
                        <X size={13} />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* 統計數字，用淺色底區隔，避免資訊全部擠在同一行 */}
              <div className="order-3 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-paper px-3 py-2 text-sm sm:w-full">
                <span className="text-charcoal/60">
                  {t.rich("list.stats", { groups: attendees.length, people: totalRegistered, strong: (c) => <strong>{c}</strong> })}
                </span>
                <span className="flex items-center gap-1 font-semibold text-green-600">
                  <Check size={14} />{t.rich("list.actualCheckedIn", { count: totalCheckedInCount, strong: (c) => <strong>{c}</strong> })}
                </span>
                <span className="text-charcoal/50">{t("list.checkedInGroups", { count: checkedIn })}</span>
                {partiallyCheckedIn > 0 && (
                  <span className="font-semibold text-orange">{t("list.partialGroups", { count: partiallyCheckedIn })}</span>
                )}
              </div>

              {/* 操作按鈕：發送/新增維持醒目的橘色主按鈕，匯出/匯入是同類的資料操作，
                  合併成一個灰底群組（匯出改成下拉選單），減少一整排按鈕的擁擠感。
                  手機版縮小字級/間距讓三組能排在同一行。*/}
              <div className="order-2 flex w-full items-center justify-between gap-1.5 sm:w-auto sm:justify-start sm:gap-2">
                <button
                  type="button"
                  disabled={attendees.length === 0 || isSendingInvite}
                  onClick={() => setConfirmSendAll(true)}
                  className="flex h-7 items-center gap-1 rounded-lg bg-orange px-2 text-[11px] font-bold text-white disabled:opacity-40 sm:h-8 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <Send size={12} className="sm:hidden" />
                  <Send size={13} className="hidden sm:block" />
                  {isSendingInvite ? t("list.sending") : t("list.sendAll")}
                </button>

                <div className="flex items-center gap-0.5 rounded-lg border border-charcoal/15 bg-paper p-0.5">
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowExportMenu((v) => !v)}
                      className="flex h-6 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-semibold hover:bg-white sm:h-7 sm:gap-1 sm:px-2.5 sm:text-xs"
                    >
                      <FileSpreadsheet size={12} className="sm:hidden" />
                      <FileSpreadsheet size={13} className="hidden sm:block" />
                      {t("list.export")}
                      <ChevronDown size={10} className={`sm:hidden ${showExportMenu ? "rotate-180" : ""}`} />
                      <ChevronDown size={11} className={`hidden sm:block ${showExportMenu ? "rotate-180" : ""}`} />
                    </button>
                    {showExportMenu && (
                      <>
                        <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
                        <div className="absolute left-0 top-full z-20 mt-1 w-28 overflow-hidden rounded-lg border border-charcoal/10 bg-white py-1 shadow-lg">
                          <button
                            type="button"
                            onClick={() => { void downloadExport("xlsx"); setShowExportMenu(false); }}
                            className="block w-full px-3 py-1.5 text-left text-xs font-semibold hover:bg-paper"
                          >
                            {t("list.exportXlsx")}
                          </button>
                          <button
                            type="button"
                            onClick={() => { void downloadExport("csv"); setShowExportMenu(false); }}
                            className="block w-full px-3 py-1.5 text-left text-xs font-semibold hover:bg-paper"
                          >
                            {t("list.exportCsv")}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  <div className="h-4 w-px bg-charcoal/15" />
                  <button
                    type="button"
                    onClick={() => { setShowImportForm((v) => !v); setShowAddForm(false); }}
                    className="flex h-6 items-center gap-0.5 rounded-md px-1.5 text-[11px] font-semibold hover:bg-white sm:h-7 sm:gap-1.5 sm:px-2.5 sm:text-xs"
                  >
                    <Upload size={12} className="sm:hidden" />
                    <Upload size={13} className="hidden sm:block" />
                    {t("list.import")}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => { setShowAddForm((v) => !v); setShowImportForm(false); setAddMsg(""); }}
                  className="flex h-7 items-center gap-1 rounded-lg bg-orange px-2 text-[11px] font-bold text-white hover:bg-orange/90 sm:h-8 sm:gap-1.5 sm:px-3 sm:text-xs"
                >
                  <Plus size={12} className="sm:hidden" />
                  <Plus size={13} className="hidden sm:block" />
                  {t("list.add")}
                </button>
              </div>
            </div>

            {inviteMsg && (
              <p className={`mb-3 text-sm font-semibold ${inviteOk ? "text-green-600" : "text-red-600"}`}>
                {inviteMsg}
              </p>
            )}

            {/* 新增表單 */}
            {showAddForm && (
              <div className="mb-4 rounded-lg border border-charcoal/10 bg-paper p-4">
                <p className="mb-3 text-sm font-bold">{t("add.title")}</p>
                {addMsg && <p className="mb-3 text-xs font-semibold text-red-500">{addMsg}</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-semibold">
                    {t("add.name")}
                    <input value={addName} onChange={(e) => setAddName(e.target.value)} placeholder={t("add.namePlaceholder")}
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                  <label className="text-xs font-semibold">
                    {t("add.phone")}
                    <input value={addPhone} onChange={(e) => setAddPhone(e.target.value)} placeholder="0912345678"
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                  <label className="text-xs font-semibold">
                    {t("add.email")}<span className="ml-1 font-normal text-charcoal/40">{t("add.optional")}</span>
                    <input type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="name@example.com"
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                  <label className="text-xs font-semibold">
                    {t("add.capacity")}
                    <input type="number" min={1} max={20} value={addCapacity}
                      onChange={(e) => setAddCapacity(Math.max(1, parseInt(e.target.value) || 1))}
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => { setShowAddForm(false); setAddMsg(""); }}
                    className="h-9 rounded-lg border border-charcoal/15 px-4 text-sm font-semibold hover:bg-white">{t("add.cancel")}</button>
                  <button type="button" disabled={isAdding} onClick={() => void addAttendee()}
                    className="flex h-9 items-center gap-1.5 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
                    <Plus size={14} />{isAdding ? t("add.adding") : t("list.add")}
                  </button>
                </div>
                <p className="mt-2 text-xs text-charcoal/50">{t.rich("add.cost", { count: addCapacity, strong: (c) => <strong>{c}</strong> })}</p>
              </div>
            )}

            {/* 匯入：預覽 → 確認 */}
            {showImportForm && token && (
              <ImportWizard
                eventId={eventId}
                token={token}
                onCompleted={() => void reloadAttendees()}
                onClose={() => setShowImportForm(false)}
              />
            )}

            <TopUpDialog
              open={topUpNeed !== null}
              token={token}
              onClose={() => setTopUpNeed(null)}
              needed={topUpNeed?.required ?? 0}
              balance={topUpNeed?.balance ?? 0}
              returnTo={`/admin/events/${eventId}`}
              description={t("topUpDescription")}
            />

            {attendees.length === 0 ? (
              <div className="py-8 text-center text-sm text-charcoal/50">
                <ClipboardList size={32} className="mx-auto mb-2 opacity-30" />
                {t("list.empty")}
              </div>
            ) : displayedAttendees.length === 0 ? (
              <div className="py-8 text-center text-sm text-charcoal/50">{t("list.noMatch")}</div>
            ) : (
              <div className="overflow-x-auto">
                <div className="overflow-hidden rounded-lg border border-charcoal/10" style={{ minWidth: attendeeTableMinWidth }}>
                  <div className="grid bg-cloud px-4 py-3 text-sm font-bold" style={attendeeTableGridStyle}>
                    <span>{t("table.name")}</span><span>{t("table.phone")}</span><span>{t("table.email")}</span>
                    {showAgeCol && <span>{t("table.age")}</span>}
                    {showGenderCol && <span>{t("table.gender")}</span>}
                    <span>{t("table.code")}</span><span>{t("table.people")}</span>
                    {customCols.map((f) => <span key={f.key} className="truncate">{f.label || f.key}</span>)}
                    <button type="button" onClick={() => setStatusSort((s) => s === "" ? "checked" : s === "checked" ? "unchecked" : "")}
                      className={`flex items-center gap-1 transition-colors ${statusSort ? "text-orange" : "hover:text-charcoal/60"}`}>
                      {t("table.status")}<ArrowUpDown size={12} />
                    </button>
                    <span>{t("table.note")}</span><span>{t("table.actions")}</span>
                  </div>
                  {displayedAttendees.map((attendee) => (
                    (() => {
                      const attendance = getAttendanceState(t, attendee);
                      const attendeeCustomFields = (attendee.customFields ?? {}) as Record<string, string | number | null>;
                      return (
                        <div key={attendee.id}
                          className="grid items-center border-t border-charcoal/10 px-4 py-3 text-sm" style={attendeeTableGridStyle}>
                          <span className="font-semibold">{attendee.name}</span>
                          <span className="text-charcoal/70">{attendee.phone}</span>
                          <span className="truncate text-sm text-charcoal/60" title={attendee.email ?? ""}>
                            {attendee.email ?? <span className="text-charcoal/30">—</span>}
                          </span>
                          {showAgeCol && (
                            <span className="text-sm text-charcoal/70">
                              {attendee.age ?? <span className="text-charcoal/30">—</span>}
                            </span>
                          )}
                          {showGenderCol && (
                            <span className="text-sm text-charcoal/70">
                              {genderLabel(t, attendee.gender) || <span className="text-charcoal/30">—</span>}
                            </span>
                          )}
                          <span className="font-mono text-sm text-charcoal/60">{attendee.checkInCode}</span>
                          <span className="text-sm text-charcoal/70">
                            {(attendee.checkInCapacity ?? 1) > 1
                              ? t("table.peopleOf", { count: attendee.checkInCount ?? 0, capacity: attendee.checkInCapacity ?? 1 })
                              : t("table.onePerson")}
                          </span>
                          {customCols.map((f) => {
                            const v = attendeeCustomFields[f.key] ?? (f.label ? attendeeCustomFields[f.label] : undefined);
                            return (
                              <span key={f.key} className="truncate text-sm text-charcoal/60" title={v != null ? String(v) : ""}>
                                {v != null && v !== "" ? String(v) : <span className="text-charcoal/30">—</span>}
                              </span>
                            );
                          })}
                          <span className={`inline-flex items-center gap-1 text-sm font-bold ${attendance.tone}`}>
                            {attendance.showCheck && <Check size={12} />}
                            {attendance.label}
                          </span>
                          <span className="truncate text-sm text-charcoal/60" title={attendee.note ?? ""}>
                            {attendee.note ?? <span className="text-charcoal/30">—</span>}
                          </span>
                          <div className="flex items-center gap-1">
                            <a
                              href={`/event/${event?.slug}/ticket?token=${attendee.qrToken}`}
                              target="_blank"
                              rel="noreferrer"
                              title={t("table.previewTicket")}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-charcoal/15 text-charcoal/50 hover:border-mint/60 hover:text-charcoal transition-colors">
                              <QrCode size={13} />
                            </a>
                            <button type="button"
                              onClick={() => void sendSingleInvite(attendee.id)}
                              disabled={!attendee.email || sendingInviteId === attendee.id}
                              title={attendee.email ? t("table.sendInvite") : t("table.noEmail")}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-charcoal/15 text-charcoal/50 hover:border-orange/60 hover:text-orange transition-colors disabled:opacity-30 disabled:cursor-not-allowed">
                              <Send size={12} className={sendingInviteId === attendee.id ? "animate-pulse" : ""} />
                            </button>
                            <button type="button" onClick={() => openEditAttendee(attendee)}
                              title={t("table.editAttendee")}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-charcoal/15 text-charcoal/50 hover:border-mint/60 hover:text-charcoal transition-colors">
                              <Pencil size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })()
                  ))}
                </div>
              </div>
            )}
          </section>
        </>
      )}

      {/* ── 編輯報名資料 Modal ── */}
      {editingAttendee && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16"
          onClick={() => setEditingAttendee(null)}>
          <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Pencil size={18} />
                <h2 className="text-lg font-bold">{t("editAttendee.title")}</h2>
              </div>
              <button type="button" onClick={() => setEditingAttendee(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-charcoal/15 hover:bg-paper">
                <X size={15} />
              </button>
            </div>

            {editAttendeeMsg && <p className="mb-3 text-sm font-semibold text-red-600">{editAttendeeMsg}</p>}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                {t("table.name")}
                <input value={editAttendeeName} onChange={(e) => setEditAttendeeName(e.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="text-sm font-semibold">
                {t("table.phone")}
                <input value={editAttendeePhone} onChange={(e) => setEditAttendeePhone(e.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                Email
                <input type="email" value={editAttendeeEmail} onChange={(e) => setEditAttendeeEmail(e.target.value)}
                  placeholder="example@email.com"
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              {showAgeCol && (
                <label className="text-sm font-semibold">
                  {t("table.age")}
                  <input type="number" min={1} max={120} value={editAttendeeAge}
                    onChange={(e) => setEditAttendeeAge(e.target.value)}
                    className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
                </label>
              )}
              {showGenderCol && (
                <label className="text-sm font-semibold">
                  {t("table.gender")}
                  <select value={editAttendeeGender} onChange={(e) => setEditAttendeeGender(e.target.value)}
                    className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint">
                    <option value="">{t("gender.none")}</option>
                    <option value="M">{t("gender.M")}</option>
                    <option value="F">{t("gender.F")}</option>
                    <option value="OTHER">{t("gender.OTHER")}</option>
                  </select>
                </label>
              )}
              {customCols.map((f) => {
                const label = f.label || f.key;
                const val = editAttendeeCustomFields[f.key] ?? "";
                const setVal = (v: string) => setEditAttendeeCustomFields((prev) => ({ ...prev, [f.key]: v }));
                if (f.type === "select" && f.options && f.options.length > 0) {
                  return (
                    <label key={f.key} className="text-sm font-semibold">
                      {label}
                      <select value={val} onChange={(e) => setVal(e.target.value)}
                        className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint">
                        <option value="">{t("gender.none")}</option>
                        {f.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
                      </select>
                    </label>
                  );
                }
                return (
                  <label key={f.key} className="text-sm font-semibold">
                    {label}
                    <input type={f.type === "number" ? "number" : "text"} value={val}
                      onChange={(e) => setVal(e.target.value)}
                      className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
                  </label>
                );
              })}
              <label className="text-sm font-semibold">
                {t("editAttendee.registered")}
                <input type="number" min={1} max={999} value={editAttendeeCapacity}
                  onChange={(e) => setEditAttendeeCapacity(e.target.value)}
                  onBlur={(e) => {
                    const n = parseInt(e.target.value);
                    setEditAttendeeCapacity(String(isNaN(n) || n < 1 ? 1 : n));
                  }}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="text-sm font-semibold">
                {t("editAttendee.checkedInCount")}
                <input type="number" min={0} max={parseInt(editAttendeeCapacity) || 1} value={editAttendeeCount}
                  onChange={(e) => setEditAttendeeCount(Math.max(0, parseInt(e.target.value) || 0))}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                {t("editAttendee.note")}
                <textarea rows={3} value={editAttendeeNote} onChange={(e) => setEditAttendeeNote(e.target.value)}
                  className="mt-2 w-full resize-none rounded-lg border border-charcoal/15 bg-paper p-3 text-sm outline-none focus:border-mint" />
              </label>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setEditingAttendee(null)}
                className="h-10 rounded-lg border border-charcoal/15 px-4 text-sm font-semibold hover:bg-paper">{t("add.cancel")}</button>
              <button type="button" disabled={isSavingAttendee} onClick={() => void saveAttendeeEdit()}
                className="h-10 rounded-lg bg-orange px-5 text-sm font-bold text-white disabled:opacity-40">
                {isSavingAttendee ? t("editAttendee.saving") : t("editAttendee.save")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 編輯活動 Modal ── */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16"
          onClick={() => setShowEditModal(false)}>
          <div className="w-full max-w-xl rounded-xl bg-white p-6 shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold">{t("edit.title")}</h2>
              <button type="button" onClick={() => setShowEditModal(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-charcoal/15 hover:bg-paper">
                <X size={15} />
              </button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold">
                {t("info.name")}
                <input value={editName} onChange={(e) => setEditName(e.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="text-sm font-semibold">
                <span className="flex items-center gap-1.5">
                  {t("edit.slug")}
                  <div className="group relative inline-flex">
                    <Info size={13} className="text-charcoal/40 cursor-help" />
                    <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                      <p className="text-white/80">{t("edit.slugHint")}</p>
                    </div>
                  </div>
                </span>
                <input value={editSlug} onChange={(e) => setEditSlug(e.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="text-sm font-semibold">
                {t("info.startAt")}
                <DateTimePicker value={editStartAt} onChange={setEditStartAt} />
              </label>
              <label className="text-sm font-semibold">
                {t("info.endAt")}
                <DateTimePicker value={editEndAt} onChange={setEditEndAt} placeholder={t("edit.optional")} />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                {t("info.location")}
                <input value={editLocation} onChange={(e) => setEditLocation(e.target.value)}
                  className="mt-2 h-11 w-full rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint" />
              </label>
              <label className="sm:col-span-2 text-sm font-semibold">
                {t("info.description")}
                <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} rows={2}
                  className="mt-2 w-full rounded-lg border border-charcoal/15 bg-paper p-3 text-sm outline-none focus:border-mint" />
              </label>
            </div>
            <div className="mt-4">
              <LogoUploadField
                value={editLogoUrl}
                onChange={setEditLogoUrl}
                token={token}
                unlocked={event!.unlockedFeatures?.includes("BRANDING") ?? false}
                unlockControl={
                  <FeatureUnlockControl
                    eventId={event!.id}
                    feature="BRANDING"
                    token={token}
                    onUnlocked={setEvent}
                  />
                }
              />
            </div>
            <div className="mt-4">
              <CoverImageUploadField
                value={editCoverImageUrl}
                onChange={setEditCoverImageUrl}
                token={token}
                unlocked={event!.unlockedFeatures?.includes("BRANDING") ?? false}
                unlockControl={
                  <FeatureUnlockControl
                    eventId={event!.id}
                    feature="BRANDING"
                    token={token}
                    onUnlocked={setEvent}
                  />
                }
              />
            </div>
            <div className="mt-4">
              <p className="mb-2 text-sm font-semibold">{t("edit.contentTitle")}</p>
              <RichEditor value={editContent} onChange={setEditContent} token={token} placeholder={t("edit.contentPlaceholder")} />
            </div>
            {/* 報名設定 */}
            <div className="mt-4 rounded-lg bg-paper p-4">
              <p className="mb-3 text-sm font-bold">{t("edit.regSettings")}</p>
              <label className="flex cursor-pointer items-start gap-2">
                <input type="checkbox" checked={editRegistrationRequired}
                  onChange={(e) => setEditRegistrationRequired(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-orange" />
                <div>
                  <p className="text-sm font-semibold">{t("edit.regRequired")}</p>
                  <p className="mt-0.5 text-xs text-charcoal/55">{t("edit.regRequiredHint")}</p>
                </div>
              </label>
              {editRegistrationRequired && (
                <div className="ml-6 mt-3">
                  <RegistrationFieldsEditor fields={editRegFields} onChange={setEditRegFields} />
                </div>
              )}
              <label className="mt-4 flex cursor-pointer items-start gap-2">
                <input type="checkbox" checked={editOpenRegistration}
                  onChange={(e) => setEditOpenRegistration(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-orange" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{t("edit.openReg")}</p>
                    <div className="group relative inline-flex">
                      <Info size={13} className="text-charcoal/40 cursor-help" />
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        <p className="font-semibold mb-1">{t("edit.openRegOnTitle")}</p>
                        <p className="text-white/80 mb-2">{t("edit.openRegOnBody")}</p>
                        <p className="font-semibold mb-1">{t("edit.openRegOffTitle")}</p>
                        <p className="text-white/80">{t("edit.openRegOffBody")}</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-charcoal/55">{t("edit.openRegHint")}</p>
                </div>
              </label>
              <label className="mt-4 flex cursor-pointer items-start gap-2">
                <input type="checkbox" checked={editAllowOverCapacity}
                  onChange={(e) => setEditAllowOverCapacity(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded accent-orange" />
                <div>
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold">{t("edit.overCap")}</p>
                    <div className="group relative inline-flex">
                      <Info size={13} className="text-charcoal/40 cursor-help" />
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-64 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        <p className="font-semibold mb-1">{t("edit.overCapOnTitle")}</p>
                        <p className="text-white/80 mb-2">{t("edit.overCapOnBody")}</p>
                        <p className="font-semibold mb-1">{t("edit.overCapOffTitle")}</p>
                        <p className="text-white/80">{t("edit.overCapOffBody")}</p>
                      </div>
                    </div>
                  </div>
                  <p className="mt-0.5 text-xs text-charcoal/55">{t("edit.overCapHint")}</p>
                </div>
              </label>
              <div className="mt-4">
                <label className="text-sm font-semibold">
                  <span className="flex items-center gap-1.5">
                    {t("edit.selfCheckIn")}
                    <div className="group relative inline-flex">
                      <Info size={13} className="text-charcoal/40 cursor-help" />
                      <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 w-72 -translate-x-1/2 rounded-lg bg-charcoal p-3 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100">
                        <p className="text-white/80">{t("edit.selfCheckInEmpty")}</p>
                        <p className="mt-1 text-white/80">{t("edit.selfCheckInZero")}</p>
                        <p className="mt-1 text-white/80">{t("edit.selfCheckIn30")}</p>
                      </div>
                    </div>
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={editSelfCheckInBufferMinutes}
                    onChange={(e) => setEditSelfCheckInBufferMinutes(e.target.value)}
                    placeholder={t("edit.selfCheckInPlaceholder")}
                    className="mt-2 h-11 w-full max-w-xs rounded-lg border border-charcoal/15 bg-paper px-3 outline-none focus:border-mint"
                  />
                </label>
                <p className="mt-1 text-xs text-charcoal/55">{t("edit.selfCheckInNote")}</p>
              </div>
            </div>
            <div className="mt-5 flex gap-3">
              <button type="button" onClick={() => setShowEditModal(false)}
                className="flex h-10 items-center gap-2 rounded-lg border border-charcoal/15 px-4 text-sm font-semibold hover:bg-paper">{t("edit.cancel")}</button>
              <button type="button" disabled={isSaving} onClick={() => void saveEdit()}
                className="flex h-10 items-center gap-2 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
                {isSaving ? t("edit.saving") : t("edit.save")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 確認發送全部邀請 Modal ── */}
      {confirmSendAll && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/30 p-6">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold">{t("sendAll.title")}</h2>
            <p className="mt-2 text-sm text-charcoal/70">
              {t("sendAll.body", { name: event?.name ?? t("sendAll.thisEvent") })}
            </p>
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setConfirmSendAll(false)}
                className="flex-1 rounded-lg border border-charcoal/15 py-2.5 text-sm font-semibold">{t("sendAll.cancel")}</button>
              <button type="button" disabled={isSendingInvite} onClick={() => void sendInvites()}
                className="flex-1 rounded-lg bg-orange py-2.5 text-sm font-bold text-white disabled:opacity-40">
                {isSendingInvite ? t("list.sending") : t("sendAll.confirm")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── 工作人員 Modal ── */}
      {showStaffModal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16"
          onClick={() => setShowStaffModal(false)}>
          <div className="w-full max-w-2xl rounded-xl bg-white p-4 shadow-xl sm:p-6" onClick={(e) => e.stopPropagation()}>
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCog size={18} />
                <h2 className="text-lg font-bold">{t("staff.title")}</h2>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => { setShowStaffForm((v) => !v); setStaffMsg(""); }}
                  className="flex h-9 items-center gap-2 rounded-lg border border-charcoal/15 px-3 text-sm font-bold hover:bg-paper">
                  <Plus size={15} />{t("staff.addButton")}
                </button>
                <button type="button" onClick={() => setShowStaffModal(false)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-charcoal/15 hover:bg-paper">
                  <X size={15} />
                </button>
              </div>
            </div>

            {showStaffForm && (
              <div className="mb-4 rounded-lg border border-charcoal/10 bg-paper p-4">
                <p className="mb-3 text-sm font-bold">{t("staff.formTitle")}</p>
                {staffMsg && <p className="mb-3 text-xs font-semibold text-red-500">{staffMsg}</p>}
                <div className="grid gap-3 sm:grid-cols-3">
                  <label className="text-xs font-semibold">
                    {t("staff.name")}
                    <input value={staffName} onChange={(e) => setStaffName(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                  <label className="text-xs font-semibold">
                    {t("staff.email")}
                    <input type="email" value={staffEmail} onChange={(e) => setStaffEmail(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                  <label className="text-xs font-semibold">
                    {t("staff.password")}
                    <input type="password" value={staffPassword} onChange={(e) => setStaffPassword(e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-lg border border-charcoal/15 bg-white px-3 text-sm outline-none focus:border-mint" />
                  </label>
                </div>
                <div className="mt-3 flex gap-2">
                  <button type="button" onClick={() => { setShowStaffForm(false); setStaffMsg(""); }}
                    className="h-9 rounded-lg border border-charcoal/15 px-4 text-sm font-semibold hover:bg-white">{t("staff.cancel")}</button>
                  <button type="button" disabled={isAddingStaff} onClick={() => void addStaff()}
                    className="flex h-9 items-center gap-1.5 rounded-lg bg-orange px-4 text-sm font-bold text-white disabled:opacity-40">
                    <Plus size={14} />{isAddingStaff ? t("staff.adding") : t("staff.submit")}
                  </button>
                </div>
                <p className="mt-2 text-xs leading-5 text-charcoal/50">{t("staff.hint")}</p>
              </div>
            )}

            {staffList.length === 0 ? (
              <div className="py-8 text-center text-sm text-charcoal/50">
                <UserCog size={28} className="mx-auto mb-2 opacity-30" />
                {t("staff.empty")}
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-charcoal/10">
                <div className="hidden grid-cols-[1fr_1.5fr_1fr] bg-cloud px-4 py-3 text-sm font-bold sm:grid">
                  <span>{t("staff.colName")}</span><span>{t("staff.colEmail")}</span><span>{t("staff.colCreated")}</span>
                </div>
                {staffList.map((s) => (
                  <div key={s.id} className="grid gap-3 border-t border-charcoal/10 px-4 py-3 text-sm first:border-t-0 sm:grid-cols-[1fr_1.5fr_1fr] sm:items-center sm:first:border-t">
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs font-semibold text-charcoal/45 sm:hidden">{t("staff.colName")}</span>
                      <span className="break-words font-semibold">{s.name}</span>
                    </div>
                    <div className="min-w-0">
                      <span className="mb-0.5 block text-xs font-semibold text-charcoal/45 sm:hidden">{t("staff.colEmail")}</span>
                      <span className="break-all text-charcoal/70">{s.email}</span>
                    </div>
                    <div className="flex min-w-0 items-center justify-between gap-3">
                      <div className="min-w-0">
                        <span className="mb-0.5 block text-xs font-semibold text-charcoal/45 sm:hidden">{t("staff.colCreated")}</span>
                        <span className="text-xs text-charcoal/50">{formatDate(s.createdAt, locale)}</span>
                      </div>
                      <button type="button" onClick={() => void removeStaff(s.id)}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-charcoal/40 hover:bg-red-50 hover:text-red-500 transition-colors">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

    </>
  );
}
