"use client";

import { startTransition, useActionState, useState } from "react";
import { Check, Info, Plus, Trash2 } from "lucide-react";
import { FormError } from "@/components/ui/form";
import { primaryButton } from "@/components/provider/ui";
import { formatPeso } from "@/lib/format";
import type { CoverageOption } from "@/lib/directory";
import { saveFeesAndCoverage, type FeesState } from "./actions";

export type ServiceRow = { id?: string; name: string; duration_min: number | ""; starting_fee: number | ""; is_active: boolean };

const cell =
  "h-10 w-full rounded-lg border border-line bg-white px-3 text-sm text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/15";

export function FeesForm({
  services,
  coverage,
  accepted,
  previewName,
}: {
  services: ServiceRow[];
  coverage: CoverageOption[];
  accepted: number[];
  previewName: string;
}) {
  const [state, action, pending] = useActionState<FeesState, FormData>(saveFeesAndCoverage, undefined);
  const [rows, setRows] = useState<ServiceRow[]>(
    services.length ? services : [{ name: "", duration_min: 45, starting_fee: "", is_active: true }],
  );
  // Adopt the saved rows (new ones now have ids) once per action result.
  const [synced, setSynced] = useState(state);
  if (state !== synced) {
    setSynced(state);
    if (state?.services) setRows(state.services);
  }
  const set = (i: number, patch: Partial<ServiceRow>) => setRows((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const rowErrors = state?.rowErrors ?? {};

  const groups: { title: string; kind: CoverageOption["kind"] }[] = [
    { title: "PhilHealth packages", kind: "philhealth_package" },
    { title: "Assistance", kind: "assistance" },
    { title: "HMO", kind: "hmo" },
  ];
  const cheapest = rows
    .filter((r) => r.is_active && r.starting_fee !== "" && r.name)
    .sort((a, b) => Number(a.starting_fee) - Number(b.starting_fee))[0];

  return (
    <form
      onSubmit={(ev) => {
        ev.preventDefault();
        const fd = new FormData(ev.currentTarget);
        startTransition(() => action(fd));
      }}
      className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_400px]"
    >
      <input type="hidden" name="services" value={JSON.stringify(rows)} />

      <div className="flex min-w-0 flex-col gap-6">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Starting fees</h2>
          <p className="mt-1 text-sm text-muted">Patients see these as starting fees. You set the final amount on the day of treatment.</p>

          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="bg-canvas text-left text-xs tracking-wide text-muted uppercase">
                  <th className="rounded-l-lg px-3 py-2.5 font-medium">Service</th>
                  <th className="w-28 px-3 py-2.5 font-medium">Minutes</th>
                  <th className="w-36 px-3 py-2.5 font-medium">Starting fee (₱)</th>
                  <th className="w-20 px-3 py-2.5 text-center font-medium">Shown</th>
                  <th className="w-10 rounded-r-lg" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.id ?? `new-${i}`} className="border-b border-line align-top">
                    <td className="px-1.5 py-2">
                      <input value={r.name} onChange={(e) => set(i, { name: e.target.value })} placeholder="e.g. Initial evaluation" className={cell} aria-label="Service name" />
                      {rowErrors[i] && <p className="mt-1 text-xs text-red-600">{rowErrors[i]}</p>}
                    </td>
                    <td className="px-1.5 py-2">
                      <input type="number" min={5} max={480} step={5} value={r.duration_min} onChange={(e) => set(i, { duration_min: e.target.value === "" ? "" : Number(e.target.value) })} className={cell} aria-label="Duration in minutes" />
                    </td>
                    <td className="px-1.5 py-2">
                      <input type="number" min={0} step={50} value={r.starting_fee} onChange={(e) => set(i, { starting_fee: e.target.value === "" ? "" : Number(e.target.value) })} className={`${cell} text-right`} aria-label="Starting fee" />
                    </td>
                    <td className="px-1.5 py-2 text-center">
                      <input type="checkbox" checked={r.is_active} onChange={(e) => set(i, { is_active: e.target.checked })} className="mt-3 h-4 w-4 accent-brand" aria-label="Shown to patients" />
                    </td>
                    <td className="py-2">
                      <button type="button" onClick={() => setRows((l) => l.filter((_, j) => j !== i))} className="mt-1 rounded-md p-2 text-muted hover:bg-canvas hover:text-ink" aria-label="Remove service">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-lg bg-brand-soft px-3.5 py-3 text-sm text-ink">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
            Every fee on your public profile carries the label &ldquo;starting fee, final amount adjusted on treatment day.&rdquo; This label can&apos;t be removed.
          </div>
          <div className="mt-4 flex items-center justify-between text-sm">
            <span className="text-muted">Fees are set per service, not as one blanket rate.</span>
            <button type="button" onClick={() => setRows((l) => [...l, { name: "", duration_min: 45, starting_fee: "", is_active: true }])} className="flex items-center gap-1 font-semibold text-brand hover:underline">
              <Plus className="h-4 w-4" /> Add service
            </button>
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Patient preview</h2>
          <div className="mt-4 flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-soft font-medium text-brand">
              {previewName.split(" ").filter((w) => w !== "Dr.").map((w) => w[0]).slice(0, 2).join("")}
            </span>
            <div>
              <p className="font-semibold text-ink">{previewName}</p>
              {cheapest ? (
                <>
                  <p className="text-sm text-muted">{cheapest.name} · {cheapest.duration_min} min</p>
                  <p className="font-semibold text-brand">Starting fee {formatPeso(cheapest.starting_fee)} onwards</p>
                  <p className="text-xs text-muted">Final amount adjusted on treatment day.</p>
                </>
              ) : (
                <p className="text-sm text-muted">Add a service to see how it looks.</p>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-6">
        <section className="rounded-2xl border border-line bg-white p-6">
          <h2 className="text-xl font-semibold text-ink">Coverage you accept</h2>
          <p className="mt-1 text-sm text-muted">Used in patient search filters and booking payment options.</p>
          {groups.map((g) => (
            <fieldset key={g.kind} className="mt-5">
              <legend className="text-xs font-medium tracking-wide text-muted uppercase">{g.title}</legend>
              <div className={`mt-2 grid gap-2.5 ${g.kind === "hmo" ? "grid-cols-2" : ""}`}>
                {coverage
                  .filter((c) => c.kind === g.kind)
                  .map((c) => (
                    <label key={c.id} className="flex items-center gap-2.5 text-sm text-ink">
                      <input type="checkbox" name="coverage" value={c.id} defaultChecked={accepted.includes(c.id)} className="h-4 w-4 accent-brand" />
                      {c.name}
                    </label>
                  ))}
              </div>
            </fieldset>
          ))}
        </section>

        <div className="sticky bottom-4 flex flex-col gap-3 rounded-2xl border border-line bg-white p-4">
          <FormError message={state?.error} />
          {Object.keys(rowErrors).length > 0 && <p className="text-sm text-red-600">Check the highlighted services.</p>}
          {state?.ok && !pending && (
            <p className="flex items-center gap-1.5 text-sm text-emerald-700">
              <Check className="h-4 w-4" /> Saved. Patients see the changes right away.
            </p>
          )}
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? "Saving…" : "Save fees & coverage"}
          </button>
        </div>
      </div>
    </form>
  );
}
