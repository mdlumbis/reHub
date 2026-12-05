import Link from "next/link";
import Image from "next/image";
import { AlertTriangle, Building2, ExternalLink, FileImage, ShieldCheck } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState, Pill } from "@/components/provider/ui";
import { VerificationActions } from "@/components/admin/AdminButtons";
import { getAdminProviders, signPrcPhotos } from "@/lib/admin";
import { TZ, now, providerName, shortCity } from "@/lib/format";

export const metadata = { title: "Verification · reHUB admin" };

const TABS = [
  { key: "pending", label: "Pending" },
  { key: "rejected", label: "Rejected" },
  { key: "verified", label: "Verified" },
  { key: "all", label: "All" },
];
const TONE = { pending: "amber", verified: "green", rejected: "red" } as const;
const date = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export default async function VerificationPage({ searchParams }: PageProps<"/admin/verification">) {
  const sp = await searchParams;
  const status = TABS.some((t) => t.key === sp.status) ? (sp.status as string) : "pending";
  const providers = await getAdminProviders(status);
  const photos = await signPrcPhotos(providers.map((p) => p.prc_id_path).filter((x): x is string => !!x));
  const today = now().getTime();

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Provider verification</h1>
      <p className="mt-1 text-muted">Check the PRC licence and ID photo, then approve or reject. Approved providers appear in patient search.</p>

      <nav className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/admin/verification?status=${t.key}`}
            className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${t.key === status ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      <div className="mt-6 flex flex-col gap-4">
        {providers.length === 0 && (
          <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title={status === "pending" ? "No one waiting" : "Nothing here"} body="New provider sign-ups show up in Pending." />
        )}
        {providers.map((p) => {
          const expiry = p.prc_expiry ? Date.parse(`${p.prc_expiry}T00:00:00+08:00`) : null;
          const expired = expiry !== null && expiry < today;
          const expiringSoon = expiry !== null && !expired && expiry - today < 90 * 86_400_000;
          const photo = p.prc_id_path ? photos.get(p.prc_id_path) : null;
          const missing = [
            !p.prc_license_number && "PRC number",
            !p.prc_id_path && "PRC ID photo",
            !p.clinics.length && "clinic",
            !p.services && "services",
            !p.headline && "introduction",
          ].filter(Boolean) as string[];

          return (
            <article key={p.id} className="rounded-2xl border border-line bg-white p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex gap-4">
                  <Avatar firstName={p.first_name} lastName={p.last_name} size={56} />
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-lg font-semibold text-ink">
                      {providerName({ first_name: p.first_name, last_name: p.last_name, profession: p.profession })}
                      {p.credentials && <span className="text-sm font-normal text-muted">{p.credentials}</span>}
                      <Pill tone={TONE[p.verification_status]}>{p.verification_status}</Pill>
                      {!p.is_active && <Pill tone="red">Deactivated</Pill>}
                    </p>
                    <p className="text-sm text-muted">
                      {p.profession} · {p.email} {p.contact_number ? `· ${p.contact_number.replace(/^\+63/, "0")}` : ""} · {shortCity(p.location) || "No city"}
                    </p>
                    <p className="text-xs text-muted">Signed up {date(p.created_at)}{p.verified_at ? ` · verified ${date(p.verified_at)}` : ""}</p>
                  </div>
                </div>
                {p.verification_status === "verified" && p.username && (
                  <Link href={`/providers/${p.username}`} target="_blank" className="flex items-center gap-1 text-sm font-medium text-brand hover:underline">
                    Public profile <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>

              {p.verification_note && (
                <p className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-800">
                  {p.verification_status === "pending" ? "Previously rejected (provider has since updated their profile): " : "Rejection reason: "}
                  {p.verification_note}
                </p>
              )}

              <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_300px]">
                <div className="flex flex-col gap-3">
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">PRC licence</p>
                  <p className="text-2xl font-semibold tracking-wider text-ink">{p.prc_license_number ?? "Not given"}</p>
                  <p className="text-sm">
                    Valid until{" "}
                    <span className={expired ? "font-semibold text-red-700" : expiringSoon ? "font-semibold text-amber-700" : "text-ink"}>
                      {p.prc_expiry ? date(p.prc_expiry) : "not given"}
                    </span>
                    {expired && " (expired)"}
                    {expiringSoon && " (expires soon)"}
                  </p>
                  <p className="text-xs text-muted">Check the number and name on the PRC online verification site before approving.</p>
                  {missing.length > 0 && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> Missing: {missing.join(", ")}
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">Where they practise</p>
                  {p.clinics.length ? (
                    <ul className="flex flex-col gap-2">
                      {p.clinics.map((c) => (
                        <li key={c.id} className="flex items-start gap-2 text-sm">
                          <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                          <span>
                            <span className="font-medium text-ink">{c.name}</span>{" "}
                            {c.verified ? <Pill tone="green">address ok</Pill> : <Pill tone="amber">address unchecked</Pill>}
                            <span className="block text-muted">{c.address}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted">No clinic added.</p>
                  )}
                  <p className="text-sm text-muted">
                    {p.specializations.length ? p.specializations.join(", ") : "No specializations"} · {p.services} services · {p.coverage} coverage types · {p.education.length} education entries
                  </p>
                </div>

                <div>
                  <p className="text-xs font-semibold tracking-wide text-muted uppercase">PRC ID photo</p>
                  {photo ? (
                    <a href={photo} target="_blank" rel="noreferrer" className="mt-2 block">
                      <Image src={photo} alt={`PRC ID of ${p.first_name} ${p.last_name}`} width={300} height={190} unoptimized className="w-full rounded-lg border border-line object-cover" />
                      <span className="mt-1 block text-xs text-brand">Open full size</span>
                    </a>
                  ) : (
                    <div className="mt-2 flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-line text-sm text-muted">
                      <FileImage className="mb-1 h-5 w-5" /> Not uploaded
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <VerificationActions id={p.id} status={p.verification_status} />
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
