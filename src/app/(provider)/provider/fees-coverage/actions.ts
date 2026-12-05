"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FeesState =
  | { ok?: boolean; error?: string; rowErrors?: Record<number, string>; services?: Row[] }
  | undefined;

type Row = { id?: string; name: string; duration_min: number; starting_fee: number; is_active: boolean };

export async function saveFeesAndCoverage(_prev: FeesState, fd: FormData): Promise<FeesState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Log in again." };
  const uid = user.id;

  let rows: Row[] = [];
  try {
    const raw = JSON.parse(String(fd.get("services") ?? "[]"));
    rows = (Array.isArray(raw) ? raw : []).map((r) => ({
      id: typeof r?.id === "string" && r.id ? r.id : undefined,
      name: String(r?.name ?? "").trim(),
      duration_min: Number(r?.duration_min),
      starting_fee: Number(r?.starting_fee),
      is_active: r?.is_active !== false,
    }));
  } catch {
    return { error: "Something went wrong reading the services. Reload and try again." };
  }

  const rowErrors: Record<number, string> = {};
  rows.forEach((r, i) => {
    if (r.name.length < 2) rowErrors[i] = "Enter a service name.";
    else if (!Number.isInteger(r.duration_min) || r.duration_min < 5 || r.duration_min > 480)
      rowErrors[i] = "Duration must be 5 to 480 minutes.";
    else if (!Number.isFinite(r.starting_fee) || r.starting_fee < 0 || r.starting_fee > 1_000_000)
      rowErrors[i] = "Enter a starting fee in pesos.";
  });
  if (Object.keys(rowErrors).length) return { rowErrors };
  if (rows.length > 30) return { error: "Up to 30 services." };

  const coverageIds = fd
    .getAll("coverage")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0);

  // Services: update existing, insert new, delete the ones removed from the list.
  const { data: existing } = await supabase.from("services").select("id").eq("provider_id", uid);
  const keep = new Set(rows.filter((r) => r.id).map((r) => r.id));
  const removed = (existing ?? []).map((s) => s.id).filter((id) => !keep.has(id));

  if (removed.length) {
    const { error } = await supabase.from("services").delete().in("id", removed).eq("provider_id", uid);
    if (error) return { error: "We couldn't remove a service." };
  }
  for (const [i, r] of rows.entries()) {
    const fields = {
      name: r.name,
      duration_min: r.duration_min,
      starting_fee: r.starting_fee,
      is_active: r.is_active,
      sort_order: i,
    };
    const { error } = r.id
      ? await supabase.from("services").update(fields).eq("id", r.id).eq("provider_id", uid)
      : await supabase.from("services").insert({ ...fields, provider_id: uid });
    if (error) {
      console.error("save service failed", error);
      return { error: `We couldn't save "${r.name}".` };
    }
  }

  // Coverage: replace the set.
  const { error: delErr } = await supabase.from("provider_coverage").delete().eq("provider_id", uid);
  const { error: insErr } = coverageIds.length
    ? await supabase.from("provider_coverage").insert(coverageIds.map((coverage_id) => ({ provider_id: uid, coverage_id })))
    : { error: null };
  if (delErr || insErr) {
    console.error("save coverage failed", delErr, insErr);
    return { error: "We couldn't save the coverage you accept." };
  }

  revalidatePath("/provider/fees-coverage");
  // Send back the saved rows (with ids for new ones) so a second save updates instead of duplicating.
  const { data: saved } = await supabase
    .from("services")
    .select("id, name, duration_min, starting_fee, is_active")
    .eq("provider_id", uid)
    .order("sort_order");
  return { ok: true, services: (saved ?? []).map((s) => ({ ...s, starting_fee: Number(s.starting_fee) })) };
}
