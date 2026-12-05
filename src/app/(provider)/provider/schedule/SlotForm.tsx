"use client";

import { startTransition, useActionState, useState } from "react";
import { Check, X } from "lucide-react";
import { Field, FormError, inputClass } from "@/components/ui/form";
import { primaryButton, smallButton } from "@/components/provider/ui";
import { addAvailability, clearDay, deleteSlot, type SlotsState } from "./actions";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function SlotForm({
  clinics,
  defaultFrom,
  defaultTo,
}: {
  clinics: { id: string; name: string }[];
  defaultFrom: string;
  defaultTo: string;
}) {
  const [state, action, pending] = useActionState<SlotsState, FormData>(addAvailability, undefined);
  const [mode, setMode] = useState(clinics.length ? "in_person" : "online");
  const fe = state?.fieldErrors ?? {};

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="From" error={fe.from}>
          <input type="date" name="from" defaultValue={defaultFrom} className={inputClass} />
        </Field>
        <Field label="To" error={fe.to}>
          <input type="date" name="to" defaultValue={defaultTo} className={inputClass} />
        </Field>
      </div>
      <fieldset>
        <legend className="text-sm text-ink">Days</legend>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {DAYS.map((d, i) => (
            <label key={d} className="cursor-pointer rounded-lg border border-line px-2.5 py-1.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand">
              <input type="checkbox" name="weekdays" value={i} defaultChecked={i >= 1 && i <= 5} className="sr-only" />
              {d}
            </label>
          ))}
        </div>
        {fe.weekdays && <p className="mt-1.5 text-xs text-red-600">{fe.weekdays}</p>}
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Start" error={fe.start}>
          <input type="time" name="start" defaultValue="09:00" step={900} className={inputClass} />
        </Field>
        <Field label="End" error={fe.end}>
          <input type="time" name="end" defaultValue="17:00" step={900} className={inputClass} />
        </Field>
      </div>
      <Field label="Each slot" error={fe.length}>
        <select name="length" defaultValue="60" className={inputClass}>
          {[15, 20, 30, 45, 60, 90, 120].map((m) => (
            <option key={m} value={m}>
              {m} minutes
            </option>
          ))}
        </select>
      </Field>
      <Field label="Visit type" error={fe.mode}>
        <select name="mode" value={mode} onChange={(e) => setMode(e.target.value)} className={inputClass}>
          <option value="in_person">In-person at a clinic</option>
          <option value="home">Home visits</option>
          <option value="online">Online consultation</option>
        </select>
      </Field>
      {mode === "in_person" && (
        <Field label="Clinic" error={fe.clinic_id}>
          {clinics.length ? (
            <select name="clinic_id" defaultValue={clinics[0].id} className={inputClass}>
              {clinics.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-sm text-muted">
              Add a clinic in <a href="/provider/profile" className="text-brand underline">My profile</a> first.
            </p>
          )}
        </Field>
      )}
      <FormError message={state?.error} />
      {state?.ok && !pending && (
        <p className="flex items-center gap-1.5 text-sm text-emerald-700">
          <Check className="h-4 w-4" /> {state.ok}
        </p>
      )}
      <button type="submit" disabled={pending} className={primaryButton}>
        {pending ? "Opening…" : "Open time slots"}
      </button>
      <p className="text-xs text-muted">Times are Philippine time. Existing slots are left as they are.</p>
    </form>
  );
}

export function SlotChip({ id, label }: { id: string; label: string }) {
  const [pending, setPending] = useState(false);
  return (
    <span className={`flex items-center justify-between rounded-md border border-dashed border-line px-2 py-1 text-xs text-muted ${pending ? "opacity-40" : ""}`}>
      {label}
      <button
        type="button"
        aria-label={`Remove ${label} slot`}
        disabled={pending}
        onClick={() => {
          setPending(true);
          startTransition(() => deleteSlot(id));
        }}
        className="rounded p-0.5 hover:bg-canvas hover:text-ink"
      >
        <X className="h-3 w-3" />
      </button>
    </span>
  );
}

export function ClearDayButton({ day }: { day: string }) {
  return (
    <button type="button" onClick={() => startTransition(() => clearDay(day))} className={`${smallButton} h-7 px-2 text-xs`}>
      Clear open
    </button>
  );
}
