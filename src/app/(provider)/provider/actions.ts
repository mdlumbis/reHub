"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { AppointmentStatus } from "@/lib/provider";

/** Front-desk flow: booked -> checked_in -> in_room -> completed, or no_show. */
const NEXT: Partial<Record<AppointmentStatus, AppointmentStatus[]>> = {
  booked: ["checked_in", "no_show"],
  checked_in: ["in_room", "no_show"],
  in_room: ["completed"],
};

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired." };

  const { data: appt } = await supabase
    .from("appointments")
    .select("status")
    .eq("id", id)
    .eq("provider_id", user.id)
    .single();
  if (!appt) return { error: "Appointment not found." };
  if (!NEXT[appt.status as AppointmentStatus]?.includes(status)) return { error: "That step isn't available." };

  const { error } = await supabase.from("appointments").update({ status }).eq("id", id).eq("provider_id", user.id);
  if (error) return { error: "We couldn't update the appointment." };
  revalidatePath("/provider", "layout");
  return {};
}

export async function providerCancelAppointment(id: string, note: string): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("cancel_appointment", {
    p_appointment_id: id,
    p_reason: "provider_unavailable",
    p_note: note.trim().slice(0, 500) || null,
  });
  if (error) {
    const known = /already started|no longer be cancelled|not found/.test(error.message);
    return { error: known ? error.message : "We couldn't cancel the appointment." };
  }
  revalidatePath("/provider", "layout");
  return {};
}
