import { createClient } from "@/lib/supabase/server";
import type { EducationEntry } from "@/lib/types";

/** Admin data. Every call goes through an admin_* database function that checks is_admin(). */

type Status = "pending" | "verified" | "rejected";

export type AdminStats = {
  patients: number;
  providers: number;
  inactive: number;
  pending_providers: number;
  verified_providers: number;
  pending_clinics: number;
  appointments_today: number;
  appointments_week: number;
  referrals_open: number;
  messages_week: number;
};

export type AdminProvider = {
  id: string;
  username: string | null;
  email: string | null;
  first_name: string | null;
  last_name: string | null;
  contact_number: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
  profession: string;
  credentials: string | null;
  specializations: string[];
  headline: string | null;
  years_experience: number | null;
  prc_license_number: string | null;
  prc_expiry: string | null;
  prc_id_path: string | null;
  verification_status: Status;
  prc_status: Status;
  parm_status: Status | null;
  philhealth_status: Status | null;
  verification_note: string | null;
  verified_at: string | null;
  education: EducationEntry[];
  clinics: { id: string; name: string; address: string; verified: boolean }[];
  services: number;
  coverage: number;
};

export type AdminClinic = {
  id: string;
  name: string;
  street_address: string | null;
  location: string | null;
  phone: string | null;
  lat: number | null;
  lng: number | null;
  address_verified: boolean;
  created_at: string;
  created_by_name: string | null;
  providers: string[];
};

export type AdminUser = {
  id: string;
  username: string | null;
  email: string | null;
  full_name: string;
  role: "patient" | "provider";
  is_admin: boolean;
  is_active: boolean;
  contact_number: string | null;
  location: string | null;
  created_at: string;
  last_sign_in_at: string | null;
  verification_status: Status | null;
  total: number;
};

export type AdminAppointment = {
  id: string;
  starts_at: string;
  status: string;
  mode: string;
  patient_name: string;
  provider_name: string;
  service: string | null;
  coverage: string | null;
  quoted_fee: number | null;
  created_at: string;
  cancelled_by: string | null;
  cancel_reason: string | null;
};

export type AdminReferral = {
  id: string;
  status: string;
  from_name: string;
  to_name: string | null;
  to_profession: string;
  patient_name: string;
  diagnosis: string;
  created_at: string;
  sent_at: string | null;
  responded_at: string | null;
};

export type AdminLogEntry = {
  id: number;
  admin_name: string | null;
  action: string;
  target_name: string | null;
  detail: { note?: string | null } | null;
  created_at: string;
};

async function rpc<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc(fn, args);
  if (error) console.error(`${fn} failed`, error);
  return data as T;
}

export const getAdminStats = () => rpc<AdminStats | null>("admin_stats");
export const getAdminProviders = async (status: string) => (await rpc<AdminProvider[] | null>("admin_providers", { p_status: status })) ?? [];
export const getAdminClinics = async (filter: string) => (await rpc<AdminClinic[] | null>("admin_clinics", { p_filter: filter })) ?? [];
export const getAdminUsers = async (query: string, role: string, offset: number) =>
  (await rpc<AdminUser[] | null>("admin_users", { p_query: query || null, p_role: role || null, p_limit: 50, p_offset: offset })) ?? [];
export const getAdminAppointments = async () => (await rpc<AdminAppointment[] | null>("admin_appointments", { p_limit: 200 })) ?? [];
export const getAdminReferrals = async () => (await rpc<AdminReferral[] | null>("admin_referrals", { p_limit: 200 })) ?? [];
export const getAdminLog = async () => (await rpc<AdminLogEntry[] | null>("admin_log", { p_limit: 100 })) ?? [];

/** Short-lived links to PRC ID photos (admins can read the private bucket). */
export async function signPrcPhotos(paths: string[]) {
  const supabase = await createClient();
  const map = new Map<string, string>();
  if (!paths.length) return map;
  const { data } = await supabase.storage.from("prc-ids").createSignedUrls(paths, 900);
  for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  return map;
}
