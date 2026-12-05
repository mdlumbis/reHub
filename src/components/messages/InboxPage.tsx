import { notFound } from "next/navigation";
import { getCurrentProfile } from "@/lib/supabase/server";
import { getConversations, openConversation } from "@/lib/messages";
import { Inbox } from "./Inbox";

/** Loads conversations (and the open one, if any) for the signed-in user. */
export async function InboxPage({ base, id, emptyHint, error }: { base: string; id?: string; emptyHint: React.ReactNode; error?: boolean }) {
  const profile = await getCurrentProfile();
  if (!profile) notFound();
  const messages = id ? await openConversation(id, profile.id) : null;
  if (id && !messages) notFound();
  // Read after opening so the unread count of the open conversation is already cleared.
  const conversations = await getConversations();
  const active = id ? conversations.find((c) => c.id === id) ?? null : null;

  return (
    <>
      {error && (
        <p className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">We couldn&apos;t start that conversation.</p>
      )}
      <Inbox base={base} me={profile.id} conversations={conversations} active={active} messages={messages} emptyHint={emptyHint} />
    </>
  );
}
