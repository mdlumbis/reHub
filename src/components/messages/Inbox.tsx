import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { timeAgo } from "@/lib/provider";
import { now } from "@/lib/format";
import type { Conversation, Message } from "@/lib/messages";
import { Thread } from "./Thread";

/** Two-pane inbox shared by providers (/provider/inbox) and patients (/patient/messages). */
export function Inbox({
  base,
  me,
  conversations,
  active,
  messages,
  emptyHint,
}: {
  base: string;
  me: string;
  conversations: Conversation[];
  active?: Conversation | null;
  messages?: Message[] | null;
  emptyHint: React.ReactNode;
}) {
  const at = now().getTime();
  return (
    <div className="grid h-[calc(100vh-220px)] min-h-[480px] overflow-hidden rounded-2xl border border-line bg-white md:grid-cols-[300px_1fr]">
      <ul className={`overflow-y-auto border-line md:border-r ${active ? "hidden md:block" : ""}`}>
        {conversations.length === 0 && <li className="p-6 text-sm text-muted">No conversations yet.</li>}
        {conversations.map((c) => {
          const [first, ...rest] = c.other_name.replace(/^Dr\. /, "").split(" ");
          return (
            <li key={c.id}>
              <Link
                href={`${base}/${c.id}`}
                className={`flex gap-3 border-b border-line px-4 py-4 hover:bg-canvas/60 ${active?.id === c.id ? "bg-brand-soft" : ""}`}
              >
                <Avatar photoUrl={c.other_photo} firstName={first} lastName={rest.at(-1)} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`truncate text-sm ${c.unread ? "font-semibold text-ink" : "font-medium text-ink"}`}>{c.other_name}</p>
                    <span className="shrink-0 text-[11px] text-muted">{timeAgo(c.last_message_at, at)}</span>
                  </div>
                  <p className="text-xs text-muted capitalize">{c.other_role}</p>
                  <p className={`mt-0.5 truncate text-sm ${c.unread ? "text-ink" : "text-muted"}`}>
                    {c.last_body ? `${c.last_sender_id === me ? "You: " : ""}${c.last_body}` : "No messages yet"}
                  </p>
                </div>
                {c.unread > 0 && (
                  <span className="mt-1 h-5 min-w-5 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-semibold text-white">{c.unread}</span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>

      <section className={`min-h-0 flex-col ${active ? "flex" : "hidden md:flex"}`}>
        {active && messages ? (
          <>
            <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-3">
                <Link href={base} className="text-sm text-brand md:hidden">
                  Back
                </Link>
                <div>
                  <p className="font-semibold text-ink">{active.other_name}</p>
                  <p className="text-xs text-muted capitalize">{active.other_role}</p>
                </div>
              </div>
              {active.other_role === "provider" && active.other_username && (
                <Link href={`/providers/${active.other_username}`} className="text-sm font-medium text-brand hover:underline">
                  View profile
                </Link>
              )}
            </header>
            <Thread conversationId={active.id} me={me} messages={messages} otherName={active.other_name} />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
              <MessageSquare className="h-6 w-6" />
            </span>
            <p className="mt-4 font-semibold text-ink">Select a conversation</p>
            <div className="mt-1 max-w-sm text-sm text-muted">{emptyHint}</div>
          </div>
        )}
      </section>
    </div>
  );
}
