import Link from "next/link";
import { Building2, MapPin } from "lucide-react";
import { EmptyState, Pill } from "@/components/provider/ui";
import { ClinicToggle } from "@/components/admin/AdminButtons";
import { getAdminClinics } from "@/lib/admin";
import { TZ } from "@/lib/format";

export const metadata = { title: "Clinics · reHUB admin" };

const TABS = [
  { key: "pending", label: "Needs checking" },
  { key: "verified", label: "Verified" },
  { key: "all", label: "All" },
];

export default async function ClinicsPage({ searchParams }: PageProps<"/admin/clinics">) {
  const sp = await searchParams;
  const filter = TABS.some((t) => t.key === sp.filter) ? (sp.filter as string) : "pending";
  const clinics = await getAdminClinics(filter);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Clinic addresses</h1>
      <p className="mt-1 text-muted">Confirm each clinic exists at the address given. Open it in Google Maps to check.</p>

      <nav className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/clinics?filter=${t.key}`}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${t.key === filter ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {clinics.length ? (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {clinics.map((c) => {
              const address = [c.street_address, c.location].filter(Boolean).join(", ");
              const maps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${address}`)}`;
              return (
                <li key={c.id} className="flex flex-col gap-3 px-6 py-5 sm:flex-row sm:items-center sm:gap-6">
                  <Building2 className="hidden h-5 w-5 shrink-0 text-brand sm:block" />
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                      {c.name}
                      {c.address_verified ? <Pill tone="green">Verified</Pill> : <Pill tone="amber">Unchecked</Pill>}
                    </p>
                    <p className="mt-0.5 text-sm text-body">{address || "No address"}{c.phone ? ` · ${c.phone}` : ""}</p>
                    <p className="mt-0.5 text-xs text-muted">
                      Added by {c.created_by_name ?? "unknown"} on{" "}
                      {new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(c.created_at))}
                      {c.providers.length ? ` · ${c.providers.length} provider${c.providers.length > 1 ? "s" : ""}: ${c.providers.join(", ")}` : ""}
                    </p>
                    <a href={maps} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-brand hover:underline">
                      <MapPin className="h-3.5 w-3.5" /> Check on Google Maps
                    </a>
                  </div>
                  <ClinicToggle id={c.id} verified={c.address_verified} />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<Building2 className="h-6 w-6" />} title="No clinics here" body={filter === "pending" ? "Every clinic address has been checked." : "Nothing to show."} />
        )}
      </div>
    </>
  );
}
