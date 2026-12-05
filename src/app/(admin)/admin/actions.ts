"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string };

async function call(fn: string, args: Record<string, unknown>): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.rpc(fn, args);
  if (error) {
    const known = /Admins only|reason|own|not found|Unknown/.test(error.message);
    if (!known) console.error(`${fn} failed`, error);
    return { error: known ? error.message : "Something went wrong. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return {};
}

export async function setVerification(providerId: string, decision: "verified" | "rejected" | "pending", note: string) {
  return call("admin_set_verification", { p_provider: providerId, p_decision: decision, p_note: note.trim() || null });
}

export async function setClinicVerified(clinicId: string, verified: boolean) {
  return call("admin_set_clinic_verified", { p_clinic: clinicId, p_verified: verified });
}

export async function setUserActive(userId: string, active: boolean) {
  return call("admin_set_user_active", { p_user: userId, p_active: active, p_note: null });
}

export async function setUserAdmin(userId: string, admin: boolean) {
  return call("admin_set_admin", { p_user: userId, p_admin: admin });
}
