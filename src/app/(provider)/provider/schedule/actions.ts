"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type SlotsState = { ok?: string; error?: string; fieldErrors?: Record<string, string> } | undefined;

const DAY_MS = 86_400_000;
const MODES = ["in_person", "home", "online"];

/** Creates bookable slots for every chosen weekday in a date range (Philippine time). */
export async function addAvailability(_prev: SlotsState, fd: FormData): Promise<SlotsState> {
  const from = String(fd.get("from") ?? "");
  const to = String(fd.get("to") ?? "");
  const weekdays = fd.getAll("weekdays").map(Number).filter((d) => d >= 0 && d <= 6);
  const start = String(fd.get("start") ?? "");
  const end = String(fd.get("end") ?? "");
  const length = Number(fd.get("length"));
  const mode = String(fd.get("mode") ?? "");
  const clinicId = String(fd.get("clinic_id") ?? "") || null;

  const e: Record<string, string> = {};
  const date = /^\d{4}-\d{2}-\d{2}$/;
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!date.test(from)) e.from = "Choose a start date.";
  if (!date.test(to)) e.to = "Choose an end date.";
  if (!e.from && !e.to) {
    const days = (Date.parse(to) - Date.parse(from)) / DAY_MS;
    if (days < 0) e.to = "End date is before the start date.";
    else if (days > 62) e.to = "Up to 2 months at a time.";
  }
  if (!weekdays.length) e.weekdays = "Choose at least one day.";
  if (!time.test(start)) e.start = "Choose a start time.";
  if (!time.test(end)) e.end = "Choose an end time.";
  if (!e.start && !e.end && end <= start) e.end = "End time must be after the start time.";
  if (![15, 20, 30, 45, 60, 90, 120].includes(length)) e.length = "Choose a slot length.";
  if (!MODES.includes(mode)) e.mode = "Choose a visit type.";
  if (mode === "in_person" && !clinicId) e.clinic_id = "Choose the clinic for in-person visits.";
  if (Object.keys(e).length) return { fieldErrors: e };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired." };

  if (clinicId) {
    const { data: link } = await supabase
      .from("provider_clinics")
      .select("clinic_id")
      .eq("provider_id", user.id)
      .eq("clinic_id", clinicId)
      .maybeSingle();
    if (!link) return { fieldErrors: { clinic_id: "Add this clinic to your profile first." } };
  }

  const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  const rows: { provider_id: string; clinic_id: string | null; starts_at: string; duration_min: number; mode: string }[] = [];
  const nowMs = Date.now();
  for (let d = Date.parse(`${from}T00:00:00+08:00`); d <= Date.parse(`${to}T00:00:00+08:00`); d += DAY_MS) {
    // Weekday in Manila: the UTC day of (midnight Manila + 8h) is the same calendar day.
    const weekday = new Date(d + 8 * 3_600_000).getUTCDay();
    if (!weekdays.includes(weekday)) continue;
    for (let m = toMin(start); m + length <= toMin(end); m += length) {
      const at = d + m * 60_000;
      if (at <= nowMs) continue;
      rows.push({
        provider_id: user.id,
        clinic_id: mode === "in_person" ? clinicId : null,
        starts_at: new Date(at).toISOString(),
        duration_min: length,
        mode,
      });
    }
  }
  if (!rows.length) return { error: "No future time slots fall in that range." };
  if (rows.length > 600) return { error: `That's ${rows.length} slots. Choose a shorter range (up to 600 at a time).` };

  const { data, error } = await supabase
    .from("availability_slots")
    .upsert(rows, { onConflict: "provider_id,starts_at", ignoreDuplicates: true })
    .select("id");
  if (error) {
    console.error("addAvailability failed", error);
    return { error: "We couldn't open those slots. Please try again." };
  }

  revalidatePath("/provider/schedule");
  const added = data?.length ?? 0;
  const skipped = rows.length - added;
  return { ok: `Opened ${added} slot${added === 1 ? "" : "s"}${skipped ? ` (${skipped} already existed)` : ""}.` };
}

export async function deleteSlot(id: string) {
  const supabase = await createClient();
  await supabase.from("availability_slots").delete().eq("id", id).eq("is_booked", false);
  revalidatePath("/provider/schedule");
}

/** Removes all open (unbooked) slots on one Manila date. */
export async function clearDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return;
  const supabase = await createClient();
  const start = new Date(`${day}T00:00:00+08:00`);
  await supabase
    .from("availability_slots")
    .delete()
    .eq("is_booked", false)
    .gte("starts_at", start.toISOString())
    .lt("starts_at", new Date(start.getTime() + DAY_MS).toISOString());
  revalidatePath("/provider/schedule");
}
