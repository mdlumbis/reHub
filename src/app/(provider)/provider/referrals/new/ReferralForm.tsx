"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { FileText, Send } from "lucide-react";
import { Field, FormError, inputClass } from "@/components/ui/form";
import { primaryButton, secondaryButton, textareaClass } from "@/components/provider/ui";
import { PROFESSIONS } from "@/lib/options";
import { saveReferral, type ReferralState } from "../actions";

export type PatientOption = { id: string; full_name: string; mrn: string; age: number | null; sex: string | null };
export type ColleagueOption = { id: string; name: string; profession: string; place: string };
export type CoverageChoice = { id: number; name: string };

export type ReferralValues = {
  id?: string;
  patient_record_id: string;
  to_profession: string;
  to_provider_id: string;
  diagnosis: string;
  problem_list: string;
  goals: string;
  precautions: string;
  recommended_program: string;
  validity: string;
  follow_up: string;
  coverage_ids: number[];
};

export const VALIDITY = [
  "Valid for 1 month from date of issue",
  "Valid for 3 months from date of issue",
  "Valid for 6 months from date of issue",
  "Valid for 12 months from date of issue",
];

const FOLLOW_UP = [
  "Re-evaluation with referring physician after 12 sessions",
  "Re-evaluation with referring physician after 6 weeks",
  "Progress report after 1 month",
  "Return to referring physician if no improvement",
];

const FIELDS: { key: keyof ReferralValues; n: number; label: string; hint?: string; placeholder: string; required?: boolean }[] = [
  { key: "diagnosis", n: 1, label: "Diagnosis", placeholder: "e.g. Spastic diplegic cerebral palsy, GMFCS level II", required: true },
  { key: "problem_list", n: 2, label: "Problem list", hint: "one per line", placeholder: "Reduced lower-limb strength\nTight hamstrings" },
  { key: "goals", n: 3, label: "Goals", hint: "functional and measurable", placeholder: "Climb stairs with minimal assistance in 6 weeks" },
  { key: "precautions", n: 4, label: "Special precautions", placeholder: "Seizures, fall risk, cardiac precautions…" },
  { key: "recommended_program", n: 5, label: "Recommended program", placeholder: "Therapy type, frequency, duration, number of sessions" },
];

export function ReferralForm({
  initial,
  patients,
  colleagues,
  coverage,
  fromName,
  fromLine,
  today,
}: {
  initial: ReferralValues;
  patients: PatientOption[];
  colleagues: ColleagueOption[];
  coverage: CoverageChoice[];
  fromName: string;
  fromLine: string;
  today: string;
}) {
  const [state, action, pending] = useActionState<ReferralState, FormData>(saveReferral, undefined);
  const [v, setV] = useState(initial);
  const set = (patch: Partial<ReferralValues>) => setV((x) => ({ ...x, ...patch }));
  const fe = state?.fieldErrors ?? {};

  const patient = patients.find((p) => p.id === v.patient_record_id);
  const colleague = colleagues.find((c) => c.id === v.to_provider_id);
  const matching = colleagues.filter((c) => c.profession === v.to_profession);

  const submit = (intent: "send" | "draft") => (ev: React.MouseEvent<HTMLButtonElement>) => {
    const form = ev.currentTarget.form!;
    const fd = new FormData(form);
    fd.set("intent", intent);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={(e) => e.preventDefault()} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      {v.id && <input type="hidden" name="id" value={v.id} />}
      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Patient &amp; recipient</h2>
          <p className="mt-1 text-sm text-muted">Who this referral is for, and who it goes to.</p>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field label="Patient *" error={fe.patient_record_id}>
              <select
                name="patient_record_id"
                value={v.patient_record_id}
                onChange={(e) => set({ patient_record_id: e.target.value })}
                className={inputClass}
                aria-invalid={!!fe.patient_record_id || undefined}
              >
                <option value="">Select a patient</option>
                {patients.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name} · MRN {p.mrn}
                  </option>
                ))}
              </select>
              {!patients.length && (
                <p className="mt-1.5 text-xs text-muted">
                  No patients yet. <Link href="/provider/patients" className="text-brand underline">Add one</Link> first.
                </p>
              )}
            </Field>
            <Field label="Refer to *" error={fe.to_profession}>
              <select
                name="to_profession"
                value={v.to_profession}
                onChange={(e) => set({ to_profession: e.target.value, to_provider_id: "" })}
                className={inputClass}
              >
                <option value="">Select a profession</option>
                {PROFESSIONS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {v.to_profession && (
            <Field label="Specific colleague" hint="(optional)" error={fe.to_provider_id} className="mt-5">
              <select name="to_provider_id" value={v.to_provider_id} onChange={(e) => set({ to_provider_id: e.target.value })} className={inputClass}>
                <option value="">Any {v.to_profession.toLowerCase()} on reHUB</option>
                {matching.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.place ? ` · ${c.place}` : ""}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-muted">
                Leave as &ldquo;any&rdquo; to let the first available {v.to_profession.toLowerCase()} accept it.
              </p>
            </Field>
          )}
        </section>

        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Clinical content</h2>
          <p className="mt-1 text-sm text-muted">The reHUB referral format. Fields 1 to 7, in order.</p>
          <div className="mt-5 flex flex-col gap-5">
            {FIELDS.map((f) => (
              <Field key={f.key} label={`${f.n} · ${f.label}${f.required ? " *" : ""}`} hint={f.hint} error={fe[f.key]}>
                <textarea
                  name={f.key}
                  rows={f.key === "diagnosis" ? 2 : 3}
                  value={v[f.key] as string}
                  onChange={(e) => set({ [f.key]: e.target.value })}
                  placeholder={f.placeholder}
                  className={textareaClass}
                  aria-invalid={!!fe[f.key] || undefined}
                />
              </Field>
            ))}
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="6 · Validity *" error={fe.validity}>
                <select name="validity" value={v.validity} onChange={(e) => set({ validity: e.target.value })} className={inputClass}>
                  {VALIDITY.map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </select>
              </Field>
              <Field label="7 · Suggested follow-up" error={fe.follow_up}>
                <input
                  name="follow_up"
                  list="follow-up-options"
                  value={v.follow_up}
                  onChange={(e) => set({ follow_up: e.target.value })}
                  placeholder="Choose or type"
                  className={inputClass}
                />
                <datalist id="follow-up-options">
                  {FOLLOW_UP.map((o) => (
                    <option key={o} value={o} />
                  ))}
                </datalist>
              </Field>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Coverage to apply</h2>
          <p className="mt-1 text-sm text-muted">Tells the receiving provider how the sessions will be paid.</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {coverage.map((c) => (
              <label key={c.id} className="flex items-center gap-2.5 text-sm text-ink">
                <input
                  type="checkbox"
                  name="coverage"
                  value={c.id}
                  checked={v.coverage_ids.includes(c.id)}
                  onChange={(e) =>
                    set({ coverage_ids: e.target.checked ? [...v.coverage_ids, c.id] : v.coverage_ids.filter((x) => x !== c.id) })
                  }
                  className="h-4 w-4 accent-brand"
                />
                {c.name}
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* Preview */}
      <aside className="xl:sticky xl:top-6 xl:self-start">
        <div className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="bg-brand px-6 py-5 text-white">
            <p className="flex items-center gap-2 text-lg font-semibold">
              <FileText className="h-5 w-5" /> Referral preview
            </p>
            <p className="text-sm text-white/80">This is exactly what the recipient receives.</p>
          </div>
          <div className="max-h-[60vh] overflow-y-auto px-6 py-5 text-sm">
            <span className="inline-block rounded-full bg-brand-soft px-2.5 py-1 text-xs text-brand">Draft · not yet sent</span>
            <Preview label="Patient" value={patient ? `${patient.full_name}${patient.age !== null ? ` · ${patient.age} y/o` : ""}${patient.sex ? ` ${patient.sex}` : ""}\nMRN ${patient.mrn}` : ""} />
            <Preview label="Referred to" value={colleague ? `${colleague.name} · ${colleague.profession}` : v.to_profession ? `Any ${v.to_profession.toLowerCase()}` : ""} />
            <Preview label="Referred by" value={`${fromName}\n${fromLine}\n${today}`} />
            <hr className="my-4 border-line" />
            {FIELDS.map((f) => (
              <Preview key={f.key} label={`${f.n} · ${f.label}`} value={v[f.key] as string} accent />
            ))}
            <Preview label="6 · Validity" value={v.validity} accent />
            <Preview label="7 · Suggested follow-up" value={v.follow_up} accent />
            {v.coverage_ids.length > 0 && (
              <Preview label="Coverage" value={coverage.filter((c) => v.coverage_ids.includes(c.id)).map((c) => c.name).join("\n")} />
            )}
          </div>
          <div className="flex flex-col gap-3 border-t border-line p-5">
            <FormError message={state?.error} />
            {Object.keys(fe).length > 0 && <p className="text-sm text-red-600">Check the highlighted fields.</p>}
            <div className="flex gap-3">
              <button type="button" onClick={submit("send")} disabled={pending} className={`${primaryButton} flex-1`}>
                <Send className="h-4 w-4" /> {pending ? "Saving…" : "Send referral"}
              </button>
              <button type="button" onClick={submit("draft")} disabled={pending} className={secondaryButton}>
                Save draft
              </button>
            </div>
            <p className="text-xs text-muted">Share only the information needed for continued care. Review before sending.</p>
          </div>
        </div>
      </aside>
    </form>
  );
}

function Preview({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="mt-4">
      <p className={`text-[11px] font-semibold tracking-wide uppercase ${accent ? "text-brand" : "text-muted"}`}>{label}</p>
      {value ? (
        <p className="mt-1 whitespace-pre-line text-ink">{value}</p>
      ) : (
        <p className="mt-1 rounded-lg border border-dashed border-line py-3 text-center text-xs text-muted italic">not yet filled in</p>
      )}
    </div>
  );
}
