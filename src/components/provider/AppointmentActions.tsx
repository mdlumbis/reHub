"use client";

import { useState, useTransition } from "react";
import { setAppointmentStatus, providerCancelAppointment } from "@/app/(provider)/provider/actions";
import type { AppointmentStatus } from "@/lib/provider";
import { smallButton } from "./ui";

const STEPS: Partial<Record<AppointmentStatus, { to: AppointmentStatus; label: string; primary?: boolean }[]>> = {
  booked: [
    { to: "checked_in", label: "Check in", primary: true },
    { to: "no_show", label: "No-show" },
  ],
  checked_in: [
    { to: "in_room", label: "Start session", primary: true },
    { to: "no_show", label: "No-show" },
  ],
  in_room: [{ to: "completed", label: "Complete", primary: true }],
};

/** Buttons to move an appointment through the day, plus cancel (future, not started). */
export function AppointmentActions({
  id,
  status,
  canCancel,
  steps = true,
}: {
  id: string;
  status: AppointmentStatus;
  canCancel: boolean;
  /** Show check-in / start / complete. Off for appointments on later days. */
  steps?: boolean;
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [note, setNote] = useState("");

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setError(null);
      const res = await fn();
      if (res.error) setError(res.error);
      else setCancelling(false);
    });

  if (cancelling) {
    return (
      <div className="flex flex-col items-start gap-2 lg:items-end">
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason the patient will see (optional)"
          className="h-9 w-full max-w-64 rounded-lg border border-line px-3 text-sm outline-none focus:border-brand"
        />
        <div className="flex gap-2">
          <button type="button" className={smallButton} onClick={() => setCancelling(false)} disabled={pending}>
            Keep
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => providerCancelAppointment(id, note))}
            className="inline-flex h-9 items-center rounded-lg bg-red-600 px-3 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            Cancel appointment
          </button>
        </div>
        {error && <p className="text-xs text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1 lg:items-end">
      <div className="flex flex-wrap gap-2 lg:justify-end">
        {(steps ? (STEPS[status] ?? []) : []).map((s) => (
          <button
            key={s.to}
            type="button"
            disabled={pending}
            onClick={() => run(() => setAppointmentStatus(id, s.to))}
            className={
              s.primary
                ? "inline-flex h-9 items-center rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover disabled:opacity-60"
                : smallButton
            }
          >
            {s.label}
          </button>
        ))}
        {canCancel && (
          <button type="button" disabled={pending} onClick={() => setCancelling(true)} className={`${smallButton} text-red-700`}>
            Cancel
          </button>
        )}
      </div>
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
