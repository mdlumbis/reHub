"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LOCATIONS, SPECIALIZATIONS } from "@/lib/options";
import type { EducationEntry } from "@/lib/types";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

const MODES = ["in_person", "home", "online"];
const EDU_KINDS: EducationEntry["kind"][] = ["college", "medical", "postgrad", "residency", "other"];
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

async function requireProvider() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return { supabase, uid: user.id };
}

function str(fd: FormData, key: string) {
  return String(fd.get(key) ?? "").trim();
}

export async function saveProfile(_prev: FormState, fd: FormData): Promise<FormState> {
  const firstName = str(fd, "first_name");
  const middleName = str(fd, "middle_name");
  const lastName = str(fd, "last_name");
  const contact = str(fd, "contact_number").replace(/[^\d+]/g, "");
  const location = str(fd, "location");
  const headline = str(fd, "headline");
  const about = str(fd, "about");
  const credentials = str(fd, "credentials");
  const yearsRaw = str(fd, "years_experience");
  const specializations = fd.getAll("specializations").map(String).filter((s) => SPECIALIZATIONS.includes(s));
  const modes = fd.getAll("visit_modes").map(String).filter((m) => MODES.includes(m));
  const prcNumber = str(fd, "prc_license_number");
  const prcExpiry = str(fd, "prc_expiry");

  let education: EducationEntry[] = [];
  try {
    const raw = JSON.parse(String(fd.get("education") ?? "[]"));
    if (Array.isArray(raw)) {
      education = raw
        .map((e) => ({
          kind: EDU_KINDS.includes(e?.kind) ? e.kind : "other",
          title: String(e?.title ?? "").trim().slice(0, 160),
          school: String(e?.school ?? "").trim().slice(0, 160),
          start: MONTH.test(e?.start) ? e.start : "",
          end: MONTH.test(e?.end) ? e.end : "",
        }))
        .filter((e) => e.title || e.school)
        .slice(0, 20);
    }
  } catch {
    // ignore malformed input; validation below reports nothing for it
  }

  const e: Record<string, string> = {};
  if (firstName.length < 1) e.first_name = "Enter your first name.";
  if (lastName.length < 1) e.last_name = "Enter your last name.";
  if (contact && !/^(\+?63|0)?9\d{9}$/.test(contact)) e.contact_number = "Enter a PH mobile number, e.g. 0917 123 4567.";
  if (location && !LOCATIONS.includes(location)) e.location = "Choose a city from the list.";
  if (headline.length > 200) e.headline = "Keep it under 200 characters.";
  if (about.length > 2000) e.about = "Keep it under 2,000 characters.";
  if (credentials.length > 60) e.credentials = "Keep it short, e.g. MD, FPARM.";
  const years = yearsRaw === "" ? null : Number(yearsRaw);
  if (years !== null && (!Number.isInteger(years) || years < 0 || years > 70)) e.years_experience = "0 to 70 years.";
  if (specializations.length > 10) e.specializations = "Choose up to 10.";
  if (!modes.length) e.visit_modes = "Choose at least one way you see patients.";
  if (prcNumber && !/^\d{7}$/.test(prcNumber)) e.prc_license_number = "PRC numbers have 7 digits.";
  if (prcExpiry && !/^\d{4}-\d{2}-\d{2}$/.test(prcExpiry)) e.prc_expiry = "Enter a valid date.";
  if (education.some((x) => x.start && x.end && x.start > x.end)) e.education = "An end date is before its start date.";
  if (Object.keys(e).length) return { fieldErrors: e };

  const { supabase, uid } = await requireProvider();

  const fullName = [firstName, middleName, lastName].filter(Boolean).join(" ");
  const { error: pErr } = await supabase
    .from("profiles")
    .update({
      first_name: firstName,
      middle_name: middleName || null,
      last_name: lastName,
      full_name: fullName,
      contact_number: contact ? `+63${contact.slice(-10)}` : null,
      location: location || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", uid);

  const { error: dErr } = await supabase
    .from("provider_details")
    .update({
      headline: headline || null,
      about: about || null,
      credentials: credentials || null,
      years_experience: years,
      specializations,
      visit_modes: modes,
      prc_license_number: prcNumber || null,
      prc_expiry: prcExpiry || null,
      education,
      updated_at: new Date().toISOString(),
    })
    .eq("profile_id", uid);

  if (pErr || dErr) {
    console.error("saveProfile failed", pErr, dErr);
    return { error: "We couldn't save your profile. Please try again." };
  }

  // If reHUB rejected the profile earlier, saving sends it back for review (keeps the note for the admin).
  await supabase.rpc("request_verification_review");

  revalidatePath("/provider", "layout");
  return { ok: true };
}

/** Called after the browser uploads a photo to the 'avatars' bucket. */
export async function setPhoto(url: string | null): Promise<FormState> {
  const { supabase, uid } = await requireProvider();
  if (url && !url.includes(`/avatars/${uid}/`)) return { error: "Invalid photo." };
  const { error } = await supabase.from("provider_details").update({ photo_url: url }).eq("profile_id", uid);
  if (error) return { error: "We couldn't save your photo." };
  revalidatePath("/provider", "layout");
  return { ok: true };
}

/** Called after the browser uploads a PRC ID photo to the private 'prc-ids' bucket. */
export async function setPrcId(path: string): Promise<FormState> {
  const { supabase, uid } = await requireProvider();
  if (!path.startsWith(`${uid}/`)) return { error: "Invalid file." };
  const { error } = await supabase.from("provider_details").update({ prc_id_path: path }).eq("profile_id", uid);
  if (error) return { error: "We couldn't save your PRC ID." };
  await supabase.rpc("request_verification_review");
  revalidatePath("/provider/profile");
  return { ok: true };
}

export async function saveClinic(_prev: FormState, fd: FormData): Promise<FormState> {
  const clinicId = str(fd, "clinic_id");
  const name = str(fd, "name");
  const street = str(fd, "street_address");
  const location = str(fd, "location");
  const phone = str(fd, "phone");
  const schedule = str(fd, "schedule_text");
  const modes = fd.getAll("clinic_modes").map(String).filter((m) => MODES.includes(m));

  const e: Record<string, string> = {};
  if (name.length < 2) e.name = "Enter the clinic or hospital name.";
  if (!LOCATIONS.includes(location)) e.location = "Choose a city from the list.";
  if (street.length > 200) e.street_address = "Keep it under 200 characters.";
  if (schedule.length > 120) e.schedule_text = "Keep it short, e.g. Mon to Fri, 8 AM to 5 PM.";
  if (!modes.length) e.clinic_modes = "Choose at least one.";
  if (Object.keys(e).length) return { fieldErrors: e };

  const { supabase, uid } = await requireProvider();
  const { data: loc } = await supabase.from("locations").select("lat, lng").eq("name", location).single();
  const fields = {
    name,
    street_address: street || null,
    location,
    phone: phone || null,
    lat: loc?.lat ?? null,
    lng: loc?.lng ?? null,
  };

  let id = clinicId;
  if (id) {
    // Only the creator can edit clinic details; anyone linked can edit their own schedule.
    const { data: own } = await supabase.from("clinics").select("id").eq("id", id).eq("created_by", uid).maybeSingle();
    if (own) {
      const { error } = await supabase.from("clinics").update(fields).eq("id", id);
      if (error) return { error: "We couldn't update the clinic." };
    }
  } else {
    const { data, error } = await supabase
      .from("clinics")
      .insert({ ...fields, created_by: uid })
      .select("id")
      .single();
    if (error || !data) {
      console.error("insert clinic failed", error);
      return { error: "We couldn't add the clinic." };
    }
    id = data.id;
  }

  const { count } = await supabase
    .from("provider_clinics")
    .select("clinic_id", { count: "exact", head: true })
    .eq("provider_id", uid)
    .neq("clinic_id", id);

  const { error: linkErr } = await supabase.from("provider_clinics").upsert({
    provider_id: uid,
    clinic_id: id,
    schedule_text: schedule || null,
    visit_modes: modes,
    is_primary: fd.get("is_primary") === "on" || !count,
  });
  if (linkErr) {
    console.error("link clinic failed", linkErr);
    return { error: "We couldn't save where you practise." };
  }
  if (fd.get("is_primary") === "on") {
    await supabase.from("provider_clinics").update({ is_primary: false }).eq("provider_id", uid).neq("clinic_id", id);
  }

  revalidatePath("/provider/profile");
  return { ok: true };
}

export async function removeClinic(clinicId: string): Promise<FormState> {
  const { supabase, uid } = await requireProvider();
  const { error } = await supabase.from("provider_clinics").delete().eq("provider_id", uid).eq("clinic_id", clinicId);
  if (error) return { error: "We couldn't remove the clinic." };
  revalidatePath("/provider/profile");
  return { ok: true };
}
