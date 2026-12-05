"use client";

import { startTransition, useActionState, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Field, FormError, MultiSelect, Select, TextInput, inputClass } from "@/components/ui/form";
import { primaryButton, textareaClass } from "@/components/provider/ui";
import { LOCATIONS, SPECIALIZATIONS } from "@/lib/options";
import type { EducationEntry } from "@/lib/types";
import { saveProfile, type FormState } from "./actions";

export type ProfileValues = {
  first_name: string;
  middle_name: string;
  last_name: string;
  contact_number: string;
  location: string;
  headline: string;
  about: string;
  credentials: string;
  years_experience: string;
  specializations: string[];
  visit_modes: string[];
  prc_license_number: string;
  prc_expiry: string;
  education: EducationEntry[];
};

const MODES = [
  { value: "in_person", label: "In-person at a clinic" },
  { value: "home", label: "Home visits" },
  { value: "online", label: "Online consultation" },
];

const EDU_LABEL: Record<EducationEntry["kind"], string> = {
  college: "College",
  medical: "Medical / professional school",
  postgrad: "Post-graduate, master's or doctorate",
  residency: "Residency or fellowship",
  other: "Other training or certification",
};

export function ProfileForm({ initial, isPhysiatrist }: { initial: ProfileValues; isPhysiatrist: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, undefined);
  const [education, setEducation] = useState<EducationEntry[]>(
    initial.education.length
      ? initial.education
      : [
          { kind: "college", title: "", school: "", start: "", end: "" },
          ...(isPhysiatrist ? [{ kind: "medical" as const, title: "Doctor of Medicine", school: "", start: "", end: "" }] : []),
        ],
  );
  const [introLen, setIntroLen] = useState(initial.headline.length);
  const fe = state?.fieldErrors ?? {};

  const update = (i: number, patch: Partial<EducationEntry>) =>
    setEducation((list) => list.map((e, j) => (j === i ? { ...e, ...patch } : e)));

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="education" value={JSON.stringify(education)} />

      {/* 1 */}
      <Section n={1} title="Provider information" subtitle="Your name, introduction and what you treat.">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="First name" error={fe.first_name}>
            <TextInput name="first_name" defaultValue={initial.first_name} invalid={!!fe.first_name} />
          </Field>
          <Field label="Middle name" hint="(optional)">
            <TextInput name="middle_name" defaultValue={initial.middle_name} />
          </Field>
          <Field label="Last name" error={fe.last_name}>
            <TextInput name="last_name" defaultValue={initial.last_name} invalid={!!fe.last_name} />
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_1fr_160px]">
          <Field label="Credentials" hint="e.g. MD, FPARM or PTRP" error={fe.credentials}>
            <TextInput name="credentials" defaultValue={initial.credentials} maxLength={60} />
          </Field>
          <Field label="Contact number" error={fe.contact_number}>
            <TextInput name="contact_number" defaultValue={initial.contact_number} placeholder="0917 123 4567" />
          </Field>
          <Field label="Years in practice" error={fe.years_experience}>
            <TextInput name="years_experience" type="number" min={0} max={70} defaultValue={initial.years_experience} />
          </Field>
        </div>
        <Field label="Short introduction" hint="Shown under your name in search" error={fe.headline}>
          <TextInput
            name="headline"
            defaultValue={initial.headline}
            maxLength={200}
            placeholder="e.g. Rehabilitation Medicine · adult neurorehabilitation, spasticity management"
            onChange={(e) => setIntroLen(e.target.value.length)}
          />
          <p className="mt-1 text-xs text-muted">{introLen} / 200 characters</p>
        </Field>
        <Field label="About you" hint="(optional)" error={fe.about}>
          <textarea
            name="about"
            rows={4}
            defaultValue={initial.about}
            maxLength={2000}
            className={textareaClass}
            placeholder="Who you see, how you work, languages you speak."
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Areas of interest" hint="up to 10" error={fe.specializations}>
            <MultiSelect
              name="specializations"
              options={SPECIALIZATIONS}
              placeholder="Choose specializations"
              defaultValue={initial.specializations}
            />
          </Field>
          <Field label="Home city" error={fe.location}>
            <Select name="location" options={LOCATIONS} placeholder="Choose a city" defaultValue={initial.location} />
          </Field>
        </div>
        <fieldset>
          <legend className="text-sm text-ink">How you see patients</legend>
          <div className="mt-2 flex flex-wrap gap-3">
            {MODES.map((m) => (
              <label key={m.value} className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3.5 py-2.5 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-soft">
                <input type="checkbox" name="visit_modes" value={m.value} defaultChecked={initial.visit_modes.includes(m.value)} className="h-4 w-4 accent-brand" />
                {m.label}
              </label>
            ))}
          </div>
          {fe.visit_modes && <p className="mt-1.5 text-xs text-red-600">{fe.visit_modes}</p>}
        </fieldset>
      </Section>

      {/* 2 */}
      <Section n={2} title="Licensure" subtitle="Your PRC licence. reHUB checks it before your profile goes public.">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="PRC licence number" error={fe.prc_license_number}>
            <TextInput name="prc_license_number" defaultValue={initial.prc_license_number} inputMode="numeric" maxLength={7} placeholder="7 digits" />
          </Field>
          <Field label="Valid until" error={fe.prc_expiry}>
            <input type="date" name="prc_expiry" defaultValue={initial.prc_expiry} className={inputClass} />
          </Field>
        </div>
        <p className="text-sm text-muted">Upload a photo of your PRC ID in the Verification card on the right.</p>
      </Section>

      {/* 3 */}
      <Section n={3} title="Education and training" subtitle="College, medical school, post-graduate studies, residency and other training.">
        <ul className="flex flex-col gap-4">
          {education.map((e, i) => (
            <li key={i} className="rounded-xl border border-line bg-canvas/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <select
                  value={e.kind}
                  onChange={(ev) => update(i, { kind: ev.target.value as EducationEntry["kind"] })}
                  className="rounded-md border border-line bg-white px-2 py-1.5 text-sm font-medium text-ink"
                  aria-label="Type of education"
                >
                  {Object.entries(EDU_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setEducation((l) => l.filter((_, j) => j !== i))}
                  className="rounded-md p-1 text-muted hover:bg-white hover:text-ink"
                  aria-label="Remove"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <input
                  value={e.title}
                  onChange={(ev) => update(i, { title: ev.target.value })}
                  placeholder="Degree or title, e.g. BS Physical Therapy"
                  className={inputClass}
                  aria-label="Degree or title"
                />
                <input
                  value={e.school}
                  onChange={(ev) => update(i, { school: ev.target.value })}
                  placeholder="School, institution or hospital"
                  className={inputClass}
                  aria-label="School"
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:w-1/2">
                <label className="text-xs text-muted">
                  From
                  <input type="month" value={e.start} onChange={(ev) => update(i, { start: ev.target.value })} className={`${inputClass} mt-1`} />
                </label>
                <label className="text-xs text-muted">
                  To <span className="text-muted/70">(blank if ongoing)</span>
                  <input type="month" value={e.end} onChange={(ev) => update(i, { end: ev.target.value })} className={`${inputClass} mt-1`} />
                </label>
              </div>
            </li>
          ))}
        </ul>
        {fe.education && <p className="text-xs text-red-600">{fe.education}</p>}
        <button
          type="button"
          onClick={() => setEducation((l) => [...l, { kind: "other", title: "", school: "", start: "", end: "" }])}
          className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-dashed border-line px-3 py-2 text-sm font-semibold text-brand hover:border-brand"
        >
          <Plus className="h-4 w-4" /> Add education or training
        </button>
      </Section>

      <div className="sticky bottom-0 -mx-1 flex items-center justify-end gap-4 border-t border-line bg-canvas/95 px-1 py-4 backdrop-blur">
        <FormError message={state?.error} />
        {state?.ok && !pending && (
          <span className="flex items-center gap-1.5 text-sm text-emerald-700">
            <Check className="h-4 w-4" /> Saved
          </span>
        )}
        {Object.keys(fe).length > 0 && <span className="text-sm text-red-600">Check the highlighted fields.</span>}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
}

function Section({ n, title, subtitle, children }: { n: number; title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <div className="mb-6 flex items-start gap-3">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">{n}</span>
        <div>
          <h2 className="text-lg font-semibold text-ink">{title}</h2>
          <p className="text-sm text-muted">{subtitle}</p>
        </div>
      </div>
      <div className="flex flex-col gap-5">{children}</div>
    </section>
  );
}
