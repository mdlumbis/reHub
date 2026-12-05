"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SendHorizontal } from "lucide-react";
import { sendMessage } from "@/lib/messages-actions";
import { TZ } from "@/lib/format";
import type { Message } from "@/lib/messages";

const time = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** A conversation: messages plus a composer. Polls for new messages every 10 seconds while open. */
export function Thread({ conversationId, me, messages, otherName }: { conversationId: string; me: string; messages: Message[]; otherName: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState<Message[]>([]);
  const end = useRef<HTMLDivElement>(null);

  // Drop optimistic copies once the server list includes them.
  const [seen, setSeen] = useState(messages);
  if (seen !== messages) {
    setSeen(messages);
    setOptimistic([]);
  }
  const all = [...messages, ...optimistic];

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [all.length]);

  useEffect(() => {
    const t = setInterval(() => router.refresh(), 10_000);
    return () => clearInterval(t);
  }, [router]);

  const send = () => {
    const text = body.trim();
    if (!text) return;
    setError(null);
    setOptimistic((o) => [...o, { id: `tmp-${o.length}`, sender_id: me, body: text, created_at: new Date().toISOString(), read_at: null }]);
    setBody("");
    start(async () => {
      const res = await sendMessage(conversationId, text);
      if (res.error) {
        setError(res.error);
        setBody(text);
        setOptimistic([]);
      } else {
        router.refresh();
      }
    });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5">
        {all.length === 0 && (
          <p className="py-10 text-center text-sm text-muted">Start the conversation with {otherName}.</p>
        )}
        {all.map((m) => {
          const mine = m.sender_id === me;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm ${mine ? "rounded-br-md bg-brand text-white" : "rounded-bl-md bg-canvas text-ink"}`}>
                <p className="whitespace-pre-line">{m.body}</p>
                <p className={`mt-1 text-[11px] ${mine ? "text-white/70" : "text-muted"}`}>
                  {m.id.startsWith("tmp-") ? "Sending…" : time(m.created_at)}
                  {mine && m.read_at ? " · Read" : ""}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="border-t border-line p-4"
      >
        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}
        <div className="flex items-end gap-3">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder={`Message ${otherName}`}
            className="flex-1 resize-none rounded-xl border border-line px-3.5 py-2.5 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
          />
          <button
            type="submit"
            disabled={pending || !body.trim()}
            aria-label="Send"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white hover:bg-brand-hover disabled:opacity-50"
          >
            <SendHorizontal className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">Enter to send, Shift+Enter for a new line. Don&apos;t share passwords or card numbers.</p>
      </form>
    </div>
  );
}
