"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PROFESSIONS } from "@/lib/options";

export type ReferralState = { error?: string; fieldErrors?: Record<string, string> } | undefined;

export async function saveReferral(_prev: ReferralState, fd: FormData): Promise<ReferralState> {
  const intent = fd.get("intent") === "send" ? "send" : "draft";
  const id = String(fd.get("id") ?? "") || null;
  const get = (k: string) => String(fd.get(k) ?? "").trim();
  const v = {
    patient_record_id: get("patient_record_id"),
    to_profession: get("to_profession"),
    to_provider_id: get("to_provider_id") || null,
    diagnosis: get("diagnosis"),
    problem_list: get("problem_list") || null,
    goals: get("goals") || null,
    precautions: get("precautions") || null,
    recommended_program: get("recommended_program") || null,
    validity: get("validity"),
    follow_up: get("follow_up") || null,
    coverage_ids: fd.getAll("coverage").map(Number).filter((n) => Number.isInteger(n) && n > 0),
  };

  const e: Record<string, string> = {};
  if (!v.patient_record_id) e.patient_record_id = "Choose a patient.";
  if (!PROFESSIONS.includes(v.to_profession)) e.to_profession = "Choose who you're referring to.";
  // Drafts can be incomplete; sent referrals need the required clinical fields.
  if (intent === "send") {
    if (v.diagnosis.length < 3) e.diagnosis = "Enter the diagnosis.";
    if (!v.validity) e.validity = "Choose how long the referral is valid.";
  }
  for (const k of ["diagnosis", "problem_list", "goals", "precautions", "recommended_program", "follow_up"] as const) {
    if ((v[k]?.length ?? 0) > 2000) e[k] = "Keep it under 2,000 characters.";
  }
  if (Object.keys(e).length) return { fieldErrors: e };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Log in again." };
  if (v.to_provider_id === user.id) return { fieldErrors: { to_provider_id: "You can't refer to yourself." } };

  const { data: own } = await supabase
    .from("patient_records")
    .select("id")
    .eq("id", v.patient_record_id)
    .eq("provider_id", user.id)
    .maybeSingle();
  if (!own) return { fieldErrors: { patient_record_id: "Choose one of your patients." } };

  if (v.to_provider_id) {
    const { data: to } = await supabase.from("public_providers").select("profession").eq("id", v.to_provider_id).maybeSingle();
    if (!to) return { fieldErrors: { to_provider_id: "That provider isn't available on reHUB." } };
    if (to.profession !== v.to_profession) return { fieldErrors: { to_provider_id: `They aren't a ${v.to_profession.toLowerCase()}.` } };
  }

  const row = {
    ...v,
    diagnosis: v.diagnosis || "(not yet filled in)",
    validity: v.validity || "Valid for 3 months from date of issue",
    status: intent === "send" ? "sent" : "draft",
  };

  let savedId = id;
  if (id) {
    const { error } = await supabase.from("referrals").update(row).eq("id", id).eq("from_provider_id", user.id);
    if (error) {
      console.error("update referral failed", error);
      return { error: /can't be edited/.test(error.message) ? "This referral was already sent." : "We couldn't save the referral." };
    }
  } else {
    const { data, error } = await supabase
      .from("referrals")
      .insert({ ...row, from_provider_id: user.id })
      .select("id")
      .single();
    if (error || !data) {
      console.error("insert referral failed", error);
      return { error: "We couldn't save the referral." };
    }
    savedId = data.id;
  }

  revalidatePath("/provider", "layout");
  redirect(`/provider/referrals/${savedId}?${intent === "send" ? "sent=1" : "saved=1"}`);
}

export async function respondToReferral(id: string, accept: boolean): Promise<{ error?: string }> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_to_referral", { p_referral_id: id, p_accept: accept });
  if (error) return { error: /already handled|not found/.test(error.message) ? "This referral was already handled." : "Something went wrong." };
  revalidatePath("/provider", "layout");
  return {};
}

export async function deleteDraft(id: string) {
  const supabase = await createClient();
  await supabase.from("referrals").delete().eq("id", id).eq("status", "draft");
  revalidatePath("/provider", "layout");
  redirect("/provider/referrals?box=drafts");
}
