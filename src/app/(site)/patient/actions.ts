"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LOCATIONS } from "@/lib/options";

export type AccountState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | undefined;

export async function saveAccount(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const first = String(fd.get("first_name") ?? "").trim();
  const middle = String(fd.get("middle_name") ?? "").trim();
  const last = String(fd.get("last_name") ?? "").trim();
  const contact = String(fd.get("contact_number") ?? "").replace(/[^\d+]/g, "");
  const location = String(fd.get("location") ?? "");

  const e: Record<string, string> = {};
  if (!first) e.first_name = "Enter your first name.";
  if (!last) e.last_name = "Enter your last name.";
  if (contact && !/^(\+?63|0)?9\d{9}$/.test(contact)) e.contact_number = "Enter a PH mobile number.";
  if (location && !LOCATIONS.includes(location)) e.location = "Choose a city from the list.";
  if (Object.keys(e).length) return { fieldErrors: e };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Log in again." };

  const { error } = await supabase
    .from("profiles")
    .update({
      first_name: first,
      middle_name: middle || null,
      last_name: last,
      full_name: [first, middle, last].filter(Boolean).join(" "),
      contact_number: contact ? `+63${contact.slice(-10)}` : null,
      location: location || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", user.id);
  if (error) return { error: "We couldn't save your details." };
  revalidatePath("/patient");
  return { ok: true };
}
