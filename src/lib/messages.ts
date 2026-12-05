import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type Conversation = {
  id: string;
  other_id: string;
  other_name: string;
  other_role: "patient" | "provider";
  other_username: string | null;
  other_photo: string | null;
  last_body: string | null;
  last_sender_id: string | null;
  last_message_at: string | null;
  unread: number;
};

export type Message = { id: string; sender_id: string; body: string; created_at: string; read_at: string | null };

export async function getConversations(): Promise<Conversation[]> {
  if (!isSupabaseConfigured) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("my_conversations");
  if (error) console.error("my_conversations failed", error);
  return data ?? [];
}

/** Messages in a conversation (marks the other person's messages as read). Null if not a member. */
export async function openConversation(id: string, uid: string): Promise<Message[] | null> {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: convo } = await supabase.from("conversations").select("id").eq("id", id).maybeSingle();
  if (!convo) return null;

  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .eq("conversation_id", id)
    .neq("sender_id", uid)
    .is("read_at", null);

  const { data } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at, read_at")
    .eq("conversation_id", id)
    .order("created_at")
    .limit(500);
  return data ?? [];
}
