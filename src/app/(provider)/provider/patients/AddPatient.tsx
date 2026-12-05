"use client";

import { startTransition, useActionState, useState } from "react";
import { UserPlus } from "lucide-react";
import { Field, FormError, TextInput, inputClass } from "@/components/ui/form";
import { primaryButton, secondaryButton, textareaClass } from "@/components/provider/ui";
import { addPatient, type PatientState } from "./actions";

export function AddPatient() {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<PatientState, FormData>(addPatient, undefined);
  const fe = state?.fieldErrors ?? {};

  // Close once per successful save.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state?.ok) setOpen(false);
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className={primaryButton}>
        <UserPlus className="h-4 w-4" /> Add patient
      </button>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="add-patient">
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          startTransition(() => action(fd));
        }}
        className="flex w-full max-w-lg flex-col gap-4 rounded-2xl bg-white p-6"
      >
        <div>
          <h2 id="add-patient" className="text-xl font-semibold text-ink">Add a patient</h2>
          <p className="mt-1 text-sm text-muted">For walk-ins or patients you want to refer. Patients who book on reHUB are added automatically.</p>
        </div>
        <Field label="Full name" error={fe.full_name}>
          <TextInput name="full_name" autoFocus invalid={!!fe.full_name} />
        </Field>
        <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
          <Field label="Birth date" error={fe.birth_date}>
            <input type="date" name="birth_date" className={inputClass} />
          </Field>
          <Field label="Sex" error={fe.sex}>
            <select name="sex" defaultValue="" className={inputClass}>
              <option value="">-</option>
              <option value="M">M</option>
              <option value="F">F</option>
            </select>
          </Field>
        </div>
        <Field label="Mobile number" hint="(optional)" error={fe.contact_number}>
          <TextInput name="contact_number" placeholder="0917 123 4567" />
        </Field>
        <Field label="Notes" hint="(optional, private to you)" error={fe.notes}>
          <textarea name="notes" rows={3} className={textareaClass} />
        </Field>
        <FormError message={state?.error} />
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => setOpen(false)} className={secondaryButton}>
            Cancel
          </button>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Adding…" : "Add patient"}
          </button>
        </div>
      </form>
    </div>
  );
}
