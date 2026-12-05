"use client";

import { startTransition, useActionState, useState } from "react";
import { Check, Plus, X } from "lucide-react";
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
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      <div className="grid grid-cols-2 gap-3 sm:col-span-2">
        <Field label="From" error={fe.from}>
          <input type="date" name="from" defaultValue={defaultFrom} className={inputClass} />
        </Field>
        <Field label="To" error={fe.to}>
          <input type="date" name="to" defaultValue={defaultTo} className={inputClass} />
        </Field>
      </div>
      <fieldset className="sm:col-span-2">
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
      <div className="grid grid-cols-2 gap-3 sm:col-span-2">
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
      <div className="flex flex-col gap-3 sm:col-span-2 lg:col-span-4 sm:flex-row sm:items-center">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Opening…" : "Open time slots"}
        </button>
        <p className="text-xs text-muted">Times are Philippine time. Existing slots are left as they are.</p>
        <FormError message={state?.error} />
        {state?.ok && !pending && (
          <p className="flex items-center gap-1.5 text-sm text-emerald-700">
            <Check className="h-4 w-4" /> {state.ok}
          </p>
        )}
      </div>
    </form>
  );
}

/** Collapsible "Open time slots" card. Starts open when the provider has nothing scheduled. */
export function OpenSlotsPanel({
  clinics,
  defaultFrom,
  defaultTo,
  illustration,
}: {
  clinics: { id: string; name: string }[];
  defaultFrom: string;
  defaultTo: string;
  illustration: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section className="rounded-2xl border border-line bg-white">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center gap-5 px-6 py-5 text-left"
      >
        <span className="hidden sm:block">{illustration}</span>
        <span className="flex-1">
          <span className="block text-xl font-semibold text-ink">Open time slots</span>
          <span className="mt-1 block text-sm text-muted">
            Add bookable times for a date range in one go. Patients book these on your profile.
          </span>
        </span>
        <span className={`${smallButton} shrink-0`}>
          {open ? "Close" : (
            <>
              <Plus className="h-4 w-4" /> Add slots
            </>
          )}
        </span>
      </button>
      {open && (
        <div className="border-t border-line px-6 py-6">
          <SlotForm clinics={clinics} defaultFrom={defaultFrom} defaultTo={defaultTo} />
        </div>
      )}
    </section>
  );
}

/** An open (unbooked) slot in the day timeline, removable. */
export function SlotRow({ id, time, detail }: { id: string; time: string; detail: string }) {
  const [pending, setPending] = useState(false);
  return (
    <div className={`flex items-center gap-6 rounded-lg border border-dashed border-line px-4 py-2.5 ${pending ? "opacity-40" : ""}`}>
      <span className="w-20 shrink-0 text-sm font-medium text-ink">{time}</span>
      <span className="flex-1 text-sm text-muted">Open · {detail}</span>
      <button
        type="button"
        aria-label={`Remove ${time} slot`}
        disabled={pending}
        onClick={() => {
          setPending(true);
          startTransition(() => deleteSlot(id));
        }}
        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted hover:bg-canvas hover:text-ink"
      >
        <X className="h-3.5 w-3.5" /> Remove
      </button>
    </div>
  );
}

export function ClearDayButton({ day }: { day: string }) {
  return (
    <button type="button" onClick={() => startTransition(() => clearDay(day))} className={smallButton}>
      Remove open slots
    </button>
  );
}
