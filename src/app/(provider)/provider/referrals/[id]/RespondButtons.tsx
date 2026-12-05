"use client";

import { useState, useTransition } from "react";
import { Printer, Trash2 } from "lucide-react";
import { primaryButton, secondaryButton } from "@/components/provider/ui";
import { deleteDraft, respondToReferral } from "../actions";

export function RespondButtons({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const respond = (accept: boolean) =>
    start(async () => {
      const res = await respondToReferral(id, accept);
      if (res.error) setError(res.error);
    });

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-3">
        <button type="button" disabled={pending} onClick={() => respond(false)} className={secondaryButton}>
          Decline
        </button>
        <button type="button" disabled={pending} onClick={() => respond(true)} className={primaryButton}>
          {pending ? "Saving…" : "Accept referral"}
        </button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function DeleteDraft({ id }: { id: string }) {
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  return confirm ? (
    <button
      type="button"
      disabled={pending}
      onClick={() => start(() => deleteDraft(id))}
      className="inline-flex h-12 items-center gap-2 rounded-lg bg-red-600 px-5 font-semibold text-white hover:bg-red-700"
    >
      Confirm delete
    </button>
  ) : (
    <button type="button" onClick={() => setConfirm(true)} className={secondaryButton}>
      <Trash2 className="h-4 w-4" /> Delete
    </button>
  );
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className={secondaryButton}>
      <Printer className="h-4 w-4" /> Print
    </button>
  );
}
