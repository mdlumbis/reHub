"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type PatientState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

export async function addPatient(_prev: PatientState, fd: FormData): Promise<PatientState> {
  const fullName = String(fd.get("full_name") ?? "").trim();
  const birth = String(fd.get("birth_date") ?? "");
  const sex = String(fd.get("sex") ?? "");
  const contact = String(fd.get("contact_number") ?? "").replace(/[^\d+]/g, "");
  const notes = String(fd.get("notes") ?? "").trim();

  const e: Record<string, string> = {};
  if (fullName.length < 2) e.full_name = "Enter the patient's full name.";
  if (birth && (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || Date.parse(birth) > Date.now())) e.birth_date = "Enter a valid birth date.";
  if (sex && !["M", "F"].includes(sex)) e.sex = "Choose M or F.";
  if (contact && !/^(\+?63|0)?9\d{9}$/.test(contact)) e.contact_number = "Enter a PH mobile number.";
  if (notes.length > 1000) e.notes = "Keep notes under 1,000 characters.";
  if (Object.keys(e).length) return { fieldErrors: e };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired." };

  const { error } = await supabase.from("patient_records").insert({
    provider_id: user.id,
    full_name: fullName,
    birth_date: birth || null,
    sex: sex || null,
    contact_number: contact ? `+63${contact.slice(-10)}` : null,
    notes: notes || null,
  });
  if (error) {
    console.error("addPatient failed", error);
    return { error: "We couldn't add the patient." };
  }
  revalidatePath("/provider/patients");
  return { ok: true };
}
