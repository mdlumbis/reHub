"use client";

import { startTransition, useActionState, useEffect, useState } from "react";
import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { Field, FormError, Select, TextInput } from "@/components/ui/form";
import { Pill, primaryButton, secondaryButton, smallButton } from "@/components/provider/ui";
import { LOCATIONS } from "@/lib/options";
import { removeClinic, saveClinic, type FormState } from "./actions";

export type ClinicLink = {
  id: string;
  name: string;
  street_address: string | null;
  location: string | null;
  phone: string | null;
  address_verified: boolean;
  schedule_text: string | null;
  visit_modes: string[];
  is_primary: boolean;
  is_owner: boolean;
};

const MODES = [
  { value: "in_person", label: "In-person" },
  { value: "home", label: "Home visits" },
  { value: "online", label: "Online" },
];

export function Clinics({ clinics }: { clinics: ClinicLink[] }) {
  const [editing, setEditing] = useState<string | "new" | null>(clinics.length ? null : "new");

  return (
    <div className="flex flex-col gap-4">
      {clinics.map((c) =>
        editing === c.id ? (
          <ClinicForm key={c.id} clinic={c} onDone={() => setEditing(null)} />
        ) : (
          <div key={c.id} className="flex items-start gap-4 rounded-xl border border-line p-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-brand">
              <Building2 className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                {c.name}
                {c.is_primary && <Pill tone="brand">Primary</Pill>}
                {c.address_verified ? <Pill tone="green">Address verified</Pill> : <Pill tone="amber">Address pending</Pill>}
              </p>
              <p className="mt-1 text-sm text-muted">
                {[c.street_address, c.location].filter(Boolean).join(", ")}
              </p>
              {c.schedule_text && <p className="mt-1 text-sm text-body">{c.schedule_text}</p>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setEditing(c.id)} className={smallButton} aria-label="Edit">
                <Pencil className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startTransition(() => void removeClinic(c.id))}
                className={smallButton}
                aria-label="Remove"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ),
      )}
      {editing === "new" ? (
        <ClinicForm onDone={() => setEditing(null)} canCancel={clinics.length > 0} />
      ) : (
        <button
          type="button"
          onClick={() => setEditing("new")}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-2 text-sm font-semibold text-brand hover:border-brand"
        >
          <Plus className="h-4 w-4" /> Add a clinic or hospital
        </button>
      )}
    </div>
  );
}

function ClinicForm({ clinic, onDone, canCancel = true }: { clinic?: ClinicLink; onDone: () => void; canCancel?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveClinic, undefined);
  const fe = state?.fieldErrors ?? {};
  const locked = clinic && !clinic.is_owner;

  useEffect(() => {
    if (state?.ok) onDone();
  }, [state, onDone]);

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-4 rounded-xl border border-brand/40 bg-brand-mist/40 p-4"
    >
      <input type="hidden" name="clinic_id" value={clinic?.id ?? ""} />
      {locked && (
        <>
          <input type="hidden" name="name" value={clinic.name} />
          <input type="hidden" name="street_address" value={clinic.street_address ?? ""} />
          <input type="hidden" name="location" value={clinic.location ?? ""} />
          <p className="text-sm text-muted">
            {clinic.name} is managed by another reHUB member. You can change your own schedule and visit types here.
          </p>
        </>
      )}
      {!locked && (
        <>
          <Field label="Clinic or hospital name" error={fe.name}>
            <TextInput name="name" defaultValue={clinic?.name} placeholder="e.g. Metro Rehab & Therapy Center" invalid={!!fe.name} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Street address" error={fe.street_address}>
              <TextInput name="street_address" defaultValue={clinic?.street_address ?? ""} placeholder="e.g. 2290 Chino Roces Ave." />
            </Field>
            <Field label="City" error={fe.location}>
              <Select name="location" options={LOCATIONS} placeholder="Choose a city" defaultValue={clinic?.location ?? ""} invalid={!!fe.location} />
            </Field>
          </div>
          <Field label="Clinic phone" hint="(optional)">
            <TextInput name="phone" defaultValue={clinic?.phone ?? ""} placeholder="(02) 8123 4567" />
          </Field>
        </>
      )}
      <Field label="Your schedule here" hint="shown on your profile" error={fe.schedule_text}>
        <TextInput name="schedule_text" defaultValue={clinic?.schedule_text ?? ""} placeholder="e.g. Mon, Wed, Fri · 9 AM to 3 PM" />
      </Field>
      <fieldset>
        <legend className="text-sm text-ink">Visit types from this clinic</legend>
        <div className="mt-2 flex flex-wrap gap-3">
          {MODES.map((m) => (
            <label key={m.value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="clinic_modes"
                value={m.value}
                defaultChecked={(clinic?.visit_modes ?? ["in_person"]).includes(m.value)}
                className="h-4 w-4 accent-brand"
              />
              {m.label}
            </label>
          ))}
        </div>
        {fe.clinic_modes && <p className="mt-1.5 text-xs text-red-600">{fe.clinic_modes}</p>}
      </fieldset>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_primary" defaultChecked={clinic?.is_primary} className="h-4 w-4 accent-brand" />
        This is my primary clinic (used for distance in search)
      </label>
      <FormError message={state?.error} />
      <div className="flex gap-3">
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : clinic ? "Save clinic" : "Add clinic"}
        </button>
        {canCancel && (
          <button type="button" onClick={onDone} className={secondaryButton}>
            Cancel
          </button>
        )}
      </div>
      {!clinic && (
        <p className="text-xs text-muted">reHUB verifies the address before your profile is shown in search.</p>
      )}
    </form>
  );
}
