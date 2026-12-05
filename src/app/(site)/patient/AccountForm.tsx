"use client";

import { startTransition, useActionState } from "react";
import { Check } from "lucide-react";
import { Field, FormError, Select, TextInput } from "@/components/ui/form";
import { LOCATIONS } from "@/lib/options";
import { saveAccount, type AccountState } from "./actions";

type Values = { first_name: string; middle_name: string; last_name: string; contact_number: string; location: string };

export function AccountForm({ initial }: { initial: Values }) {
  const [state, action, pending] = useActionState<AccountState, FormData>(saveAccount, undefined);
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
      <Field label="First name" error={fe.first_name}>
        <TextInput name="first_name" defaultValue={initial.first_name} invalid={!!fe.first_name} />
      </Field>
      <Field label="Middle name" hint="(optional)">
        <TextInput name="middle_name" defaultValue={initial.middle_name} />
      </Field>
      <Field label="Last name" error={fe.last_name}>
        <TextInput name="last_name" defaultValue={initial.last_name} invalid={!!fe.last_name} />
      </Field>
      <Field label="Mobile number" error={fe.contact_number}>
        <TextInput name="contact_number" defaultValue={initial.contact_number} placeholder="0917 123 4567" />
      </Field>
      <Field label="City" hint="used to sort providers by distance" error={fe.location}>
        <Select name="location" options={LOCATIONS} placeholder="Choose a city" defaultValue={initial.location} />
      </Field>
      <FormError message={state?.error} />
      {state?.ok && !pending && (
        <p className="flex items-center gap-1.5 text-sm text-emerald-700">
          <Check className="h-4 w-4" /> Saved
        </p>
      )}
      <button type="submit" disabled={pending} className="h-12 rounded-lg bg-brand font-semibold text-white hover:bg-brand-hover disabled:opacity-60">
        {pending ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}
