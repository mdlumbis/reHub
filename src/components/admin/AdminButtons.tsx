"use client";

import { useState, useTransition } from "react";
import { Check, X } from "lucide-react";
import { primaryButton, secondaryButton, smallButton, textareaClass } from "@/components/provider/ui";
import { setClinicVerified, setUserActive, setUserAdmin, setVerification } from "@/app/(admin)/admin/actions";

function useAction() {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const run = (fn: () => Promise<{ error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (r.error) setError(r.error);
      else after?.();
    });
  return { pending, error, run };
}

/** Approve / reject (with a reason the provider will see) / move back to pending. */
export function VerificationActions({ id, status }: { id: string; status: "pending" | "verified" | "rejected" }) {
  const { pending, error, run } = useAction();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  if (rejecting) {
    return (
      <div className="flex flex-col gap-3">
        <label className="text-sm font-medium text-ink" htmlFor={`note-${id}`}>
          Reason (the provider sees this)
        </label>
        <textarea
          id={`note-${id}`}
          rows={3}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={textareaClass}
          placeholder="e.g. PRC ID photo is blurry. Please upload a clear photo of the front of your ID."
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={pending || !note.trim()}
            onClick={() => run(() => setVerification(id, "rejected", note), () => setRejecting(false))}
            className="inline-flex h-11 items-center gap-1.5 rounded-lg bg-red-600 px-4 font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            <X className="h-4 w-4" /> Reject
          </button>
          <button type="button" onClick={() => setRejecting(false)} className={`${secondaryButton} h-11`}>
            Cancel
          </button>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== "verified" && (
          <button type="button" disabled={pending} onClick={() => run(() => setVerification(id, "verified", ""))} className={`${primaryButton} h-11`}>
            <Check className="h-4 w-4" /> Approve
          </button>
        )}
        {status !== "rejected" && (
          <button type="button" disabled={pending} onClick={() => setRejecting(true)} className={`${secondaryButton} h-11 text-red-700`}>
            Reject
          </button>
        )}
        {status !== "pending" && (
          <button type="button" disabled={pending} onClick={() => run(() => setVerification(id, "pending", ""))} className={`${secondaryButton} h-11`}>
            Move to pending
          </button>
        )}
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function ClinicToggle({ id, verified }: { id: string; verified: boolean }) {
  const { pending, error, run } = useAction();
  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => setClinicVerified(id, !verified))}
        className={verified ? smallButton : "inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"}
      >
        {verified ? "Mark unverified" : (<><Check className="h-4 w-4" /> Verify address</>)}
      </button>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export function UserActions({ id, active, admin, self }: { id: string; active: boolean; admin: boolean; self: boolean }) {
  const { pending, error, run } = useAction();
  const [confirm, setConfirm] = useState(false);
  if (self) return <span className="text-xs text-muted">You</span>;
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex flex-wrap justify-end gap-2">
        {active ? (
          confirm ? (
            <>
              <button
                type="button"
                disabled={pending}
                onClick={() => run(() => setUserActive(id, false), () => setConfirm(false))}
                className="inline-flex h-9 items-center rounded-lg bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm deactivate
              </button>
              <button type="button" onClick={() => setConfirm(false)} className={smallButton}>
                Keep
              </button>
            </>
          ) : (
            <button type="button" disabled={pending} onClick={() => setConfirm(true)} className={`${smallButton} text-red-700`}>
              Deactivate
            </button>
          )
        ) : (
          <button type="button" disabled={pending} onClick={() => run(() => setUserActive(id, true))} className={smallButton}>
            Reactivate
          </button>
        )}
        {!confirm && (
          <button type="button" disabled={pending} onClick={() => run(() => setUserAdmin(id, !admin))} className={smallButton}>
            {admin ? "Remove admin" : "Make admin"}
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
