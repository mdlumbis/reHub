import Link from "next/link";
import { Pill } from "@/components/provider/ui";
import { getAdminAppointments, getAdminReferrals } from "@/lib/admin";
import { CANCEL_REASON_LABEL } from "@/lib/appointments";
import { TZ, formatPeso, formatTime, VISIT_MODE_LABEL } from "@/lib/format";

export const metadata = { title: "Activity · reHUB admin" };

const day = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
const APPT_TONE: Record<string, "brand" | "green" | "red" | "amber" | "muted"> = {
  booked: "muted", checked_in: "amber", in_room: "brand", completed: "green", cancelled: "red", no_show: "red",
};
const REF_TONE: Record<string, "brand" | "green" | "red" | "amber" | "muted"> = {
  sent: "amber", accepted: "green", declined: "red", completed: "brand",
};

export default async function ActivityPage({ searchParams }: PageProps<"/admin/activity">) {
  const sp = await searchParams;
  const tab = sp.tab === "referrals" ? "referrals" : "appointments";
  const [appts, refs] = await Promise.all([
    tab === "appointments" ? getAdminAppointments() : Promise.resolve([]),
    tab === "referrals" ? getAdminReferrals() : Promise.resolve([]),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Activity</h1>
      <p className="mt-1 text-muted">Latest 200 appointments and referrals across reHUB. Read-only.</p>

      <nav className="mt-6 flex gap-6 border-b border-line">
        {(["appointments", "referrals"] as const).map((t) => (
          <Link
            key={t}
            href={`/admin/activity?tab=${t}`}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold capitalize ${t === tab ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"}`}
          >
            {t}
          </Link>
        ))}
      </nav>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-white">
        {tab === "appointments" ? (
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-medium">When</th>
                <th className="px-3 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">Provider</th>
                <th className="px-3 py-3 font-medium">Service</th>
                <th className="px-3 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {appts.map((a) => (
                <tr key={a.id}>
                  <td className="px-5 py-3 whitespace-nowrap text-ink">{day(a.starts_at)}, {formatTime(a.starts_at)}</td>
                  <td className="px-3 py-3 text-ink">{a.patient_name}</td>
                  <td className="px-3 py-3 text-body">{a.provider_name}</td>
                  <td className="px-3 py-3 text-body">{a.service ?? "-"} <span className="text-muted">· {VISIT_MODE_LABEL[a.mode]}</span></td>
                  <td className="px-3 py-3 text-body">{a.coverage ?? "Self-pay"}{a.quoted_fee !== null ? ` · ${formatPeso(a.quoted_fee)}` : ""}</td>
                  <td className="px-5 py-3">
                    <Pill tone={APPT_TONE[a.status] ?? "muted"}>{a.status.replace("_", " ")}</Pill>
                    {a.status === "cancelled" && (
                      <span className="mt-1 block text-xs text-muted">
                        by {a.cancelled_by}{a.cancel_reason ? ` · ${CANCEL_REASON_LABEL[a.cancel_reason] ?? a.cancel_reason}` : ""}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {!appts.length && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No appointments yet.</td></tr>
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-medium">Sent</th>
                <th className="px-3 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">From</th>
                <th className="px-3 py-3 font-medium">To</th>
                <th className="px-3 py-3 font-medium">Diagnosis</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {refs.map((r) => (
                <tr key={r.id}>
                  <td className="px-5 py-3 whitespace-nowrap text-ink">{day(r.sent_at ?? r.created_at)}</td>
                  <td className="px-3 py-3 text-ink">{r.patient_name}</td>
                  <td className="px-3 py-3 text-body">{r.from_name}</td>
                  <td className="px-3 py-3 text-body">{r.to_name ?? `Any ${r.to_profession.toLowerCase()}`}</td>
                  <td className="max-w-xs px-3 py-3 text-body"><span className="line-clamp-2">{r.diagnosis}</span></td>
                  <td className="px-5 py-3"><Pill tone={REF_TONE[r.status] ?? "muted"}>{r.status === "sent" ? "awaiting" : r.status}</Pill></td>
                </tr>
              ))}
              {!refs.length && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-muted">No referrals yet.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
