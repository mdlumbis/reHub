export type Role = "patient" | "provider";

export type Profile = {
  id: string;
  role: Role;
  full_name: string | null;
  email: string | null;
  username?: string | null;
  first_name?: string | null;
  last_name?: string | null;
  is_admin?: boolean;
  is_active?: boolean;
};

export type ProviderDetails = {
  profession: string;
  specializations: string[];
  fee_min: number | null;
  fee_max: number | null;
  verification_status: "pending" | "verified" | "rejected";
  photo_url?: string | null;
  prc_status?: "pending" | "verified" | "rejected";
  verification_note?: string | null;
};

/** One row of provider_details.education (stored as JSON). */
export type EducationEntry = {
  kind: "college" | "medical" | "postgrad" | "residency" | "other";
  title: string;
  school: string;
  start: string; // YYYY-MM or ""
  end: string; // YYYY-MM, "" = ongoing
};

export function isRole(value: unknown): value is Role {
  return value === "patient" || value === "provider";
}

/** Where each role lands after logging in. */
export const ROLE_HOME: Record<Role, string> = {
  patient: "/",
  provider: "/provider",
};

/** Only allow same-site relative redirects. */
export function safeNext(next: unknown, fallback: string): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") ? next : fallback;
}
