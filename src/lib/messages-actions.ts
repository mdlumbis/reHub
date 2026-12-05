"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function inboxBase(supabase: Awaited<ReturnType<typeof createClient>>, uid: string) {
  const { data } = await supabase.from("profiles").select("role").eq("id", uid).single();
  return data?.role === "provider" ? "/provider/inbox" : "/patient/messages";
}

/** Opens (or creates) the conversation with another member and goes to it. */
export async function startConversation(otherId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase.rpc("start_conversation", { p_other: otherId });
  const base = await inboxBase(supabase, user.id);
  if (error || !data) {
    console.error("start_conversation failed", error);
    redirect(`${base}?error=start`);
  }
  redirect(`${base}/${data}`);
}

export async function sendMessage(conversationId: string, body: string): Promise<{ error?: string }> {
  const text = body.trim();
  if (!text) return { error: "Write a message first." };
  if (text.length > 4000) return { error: "Keep it under 4,000 characters." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Your session expired. Log in again." };

  const { error } = await supabase.from("messages").insert({ conversation_id: conversationId, sender_id: user.id, body: text });
  if (error) {
    console.error("sendMessage failed", error);
    return { error: "Message not sent. Please try again." };
  }
  revalidatePath(await inboxBase(supabase, user.id), "layout");
  return {};
}
