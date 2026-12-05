import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { TZ, manilaDateKey } from "@/lib/format";
import type { Profile, ProviderDetails } from "@/lib/types";

export type ProviderContext = {
  profile: Profile;
  details: ProviderDetails | null;
  displayName: string;
  initials: string;
};

/** Signed-in provider's profile + professional details for the provider workspace. */
export async function getProviderContext(): Promise<ProviderContext> {
  const profile = (await getCurrentProfile()) ?? {
    // Shown only when Supabase isn't configured yet (local UI work).
    id: "demo",
    role: "provider" as const,
    full_name: "Demo Provider",
    email: null,
    first_name: "Demo",
    last_name: "Provider",
  };

  let details: ProviderDetails | null = null;
  if (isSupabaseConfigured && profile.id !== "demo") {
    const supabase = await createClient();
    const { data } = await supabase
      .from("provider_details")
      .select("profession, specializations, fee_min, fee_max, verification_status, photo_url, prc_status, verification_note")
      .eq("profile_id", profile.id)
      .single();
    details = data;
  }

  const first = profile.first_name ?? profile.full_name?.split(" ")[0] ?? "";
  const last = profile.last_name ?? profile.full_name?.split(" ").slice(-1)[0] ?? "";
  const isPhysiatrist = details?.profession === "Physiatrist";
  const displayName = `${isPhysiatrist ? "Dr. " : ""}${first ? `${first[0]}. ` : ""}${last}`.trim() || "Provider";
  const initials = `${first[0] ?? ""}${last[0] ?? ""}`.toUpperCase() || "P";

  return { profile, details, displayName, initials };
}

// ---------------------------------------------------------------------------
// Appointments (dashboard queue + schedule)
// ---------------------------------------------------------------------------

export type AppointmentStatus = "booked" | "checked_in" | "in_room" | "completed" | "cancelled" | "no_show";

export type ProviderAppointment = {
  id: string;
  starts_at: string;
  duration_min: number;
  mode: string;
  status: AppointmentStatus;
  patient_id: string;
  patient_full_name: string;
  patient_mobile: string;
  reason: string | null;
  quoted_fee: number | null;
  service: string | null;
  coverage: string | null;
  clinic: string | null;
};

type AppointmentRow = Omit<ProviderAppointment, "service" | "coverage" | "clinic"> & {
  services: { name: string } | null;
  coverage_options: { short_name: string } | null;
  clinics: { name: string } | null;
};

/** Provider's appointments between two instants (inclusive start, exclusive end). */
export async function getAppointments(providerId: string, from: Date, to: Date): Promise<ProviderAppointment[]> {
  if (!isSupabaseConfigured || providerId === "demo") return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("appointments")
    .select(
      "id, starts_at, duration_min, mode, status, patient_id, patient_full_name, patient_mobile, reason, quoted_fee, services(name), coverage_options(short_name), clinics(name)",
    )
    .eq("provider_id", providerId)
    .gte("starts_at", from.toISOString())
    .lt("starts_at", to.toISOString())
    .order("starts_at");
  if (error) console.error("getAppointments failed", error);
  return ((data ?? []) as unknown as AppointmentRow[]).map(({ services, coverage_options, clinics, ...a }) => ({
    ...a,
    service: services?.name ?? null,
    coverage: coverage_options?.short_name ?? null,
    clinic: clinics?.name ?? null,
  }));
}

/** Midnight-to-midnight Manila time for the day containing `d`. */
export function manilaDayRange(d: Date): [Date, Date] {
  const start = new Date(`${manilaDateKey(d)}T00:00:00+08:00`);
  return [start, new Date(start.getTime() + 86_400_000)];
}

export async function getTodaysAppointments(providerId: string) {
  const [from, to] = manilaDayRange(new Date());
  return getAppointments(providerId, from, to);
}

export const APPOINTMENT_STATUS_LABEL: Record<AppointmentStatus, string> = {
  booked: "Booked",
  checked_in: "Waiting",
  in_room: "In room",
  completed: "Done",
  cancelled: "Cancelled",
  no_show: "No-show",
};

// ---------------------------------------------------------------------------
// Referrals
// ---------------------------------------------------------------------------

export type ReferralStatus = "draft" | "sent" | "accepted" | "declined" | "completed";

export type ReferralListItem = {
  id: string;
  status: ReferralStatus;
  to_profession: string;
  to_provider_id: string | null;
  to_name: string | null;
  from_provider_id: string;
  from_name: string;
  from_profession: string | null;
  patient_name: string;
  patient_mrn: string;
  diagnosis: string;
  created_at: string;
  sent_at: string | null;
  responded_at: string | null;
};

export type ReferralBox = "received" | "sent" | "drafts";

export const REFERRAL_STATUS_PILL: Record<ReferralStatus, { label: string; tone: "brand" | "green" | "red" | "muted" | "amber" }> = {
  draft: { label: "Draft", tone: "muted" },
  sent: { label: "Awaiting response", tone: "amber" },
  accepted: { label: "Accepted", tone: "green" },
  declined: { label: "Declined", tone: "red" },
  completed: { label: "Completed", tone: "brand" },
};


export async function getReferrals(box: ReferralBox): Promise<ReferralListItem[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("referral_list", { p_box: box });
  if (error) console.error("referral_list failed", error);
  return data ?? [];
}

/** Received referrals still waiting for an answer. */
export async function getReferralInbox(): Promise<ReferralListItem[]> {
  return (await getReferrals("received")).filter((r) => r.status === "sent");
}

export type ReferralDetail = {
  id: string;
  status: ReferralStatus;
  from_provider_id: string;
  to_provider_id: string | null;
  to_profession: string;
  diagnosis: string;
  problem_list: string | null;
  goals: string | null;
  precautions: string | null;
  recommended_program: string | null;
  validity: string;
  follow_up: string | null;
  coverage_ids: number[];
  patient_record_id: string;
  created_at: string;
  sent_at: string | null;
  responded_at: string | null;
  from_name: string;
  from_profession: string | null;
  from_prc: string | null;
  from_username: string | null;
  to_name: string | null;
  is_sender: boolean;
  patient: { full_name: string; mrn: string; birth_date: string | null; sex: string | null; contact_number: string | null };
  coverage: string[];
};

export async function getReferral(id: string): Promise<ReferralDetail | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("referral_detail", { p_id: id });
  if (error) console.error("referral_detail failed", error);
  return data ?? null;
}

// ---------------------------------------------------------------------------
// Patients
// ---------------------------------------------------------------------------

export type PatientRecord = {
  id: string;
  patient_profile_id: string | null;
  mrn: string;
  full_name: string;
  birth_date: string | null;
  sex: "M" | "F" | null;
  contact_number: string | null;
  notes: string | null;
  created_at: string;
};

export async function getPatientRecords(providerId: string): Promise<PatientRecord[]> {
  if (!isSupabaseConfigured || providerId === "demo") return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("patient_records")
    .select("id, patient_profile_id, mrn, full_name, birth_date, sex, contact_number, notes, created_at")
    .eq("provider_id", providerId)
    .order("full_name");
  if (error) console.error("getPatientRecords failed", error);
  return data ?? [];
}

export function ageFrom(birthDate: string | null, today = new Date()) {
  if (!birthDate) return null;
  const b = new Date(`${birthDate}T00:00:00+08:00`);
  let age = today.getFullYear() - b.getFullYear();
  const m = today.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < b.getDate())) age--;
  return age;
}

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

export async function getUnreadMessageCount(): Promise<number> {
  if (!isSupabaseConfigured) return 0;
  const supabase = await createClient();
  const { data } = await supabase.rpc("unread_message_count");
  return data ?? 0;
}

/** "2 hours ago", "Yesterday", "3 Dec" */
export function timeAgo(iso: string | null, nowMs = Date.now()) {
  if (!iso) return "";
  const diff = Math.max(0, nowMs - Date.parse(iso));
  const min = Math.round(diff / 60_000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} hour${h > 1 ? "s" : ""} ago`;
  const d = Math.round(h / 24);
  if (d === 1) return "Yesterday";
  if (d < 7) return `${d} days ago`;
  return new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short" }).format(new Date(iso));
}
