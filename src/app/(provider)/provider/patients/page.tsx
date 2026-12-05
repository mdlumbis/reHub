import Link from "next/link";
import { MessageSquare, Search, Send, Users } from "lucide-react";
import { EmptyState, PageHeader, smallButton } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { ageFrom, getPatientRecords, getProviderContext } from "@/lib/provider";
import { TZ, now } from "@/lib/format";
import { startConversation } from "@/lib/messages-actions";
import { AddPatient } from "./AddPatient";

export const metadata = { title: "Patients · reHUB" };

const dateFmt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(iso));

export default async function PatientsPage({ searchParams }: PageProps<"/provider/patients">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const { profile } = await getProviderContext();
  const supabase = await createClient();
  const at = now();

  const [records, { data: appts }] = await Promise.all([
    getPatientRecords(profile.id),
    supabase
      .from("appointments")
      .select("patient_id, starts_at, status")
      .eq("provider_id", profile.id)
      .neq("status", "cancelled")
      .order("starts_at"),
  ]);

  const visits = new Map<string, { last?: string; next?: string }>();
  for (const a of appts ?? []) {
    const v = visits.get(a.patient_id) ?? {};
    if (Date.parse(a.starts_at) < at.getTime()) v.last = a.starts_at;
    else v.next ??= a.starts_at;
    visits.set(a.patient_id, v);
  }

  const list = q
    ? records.filter((r) => r.full_name.toLowerCase().includes(q) || r.mrn.includes(q))
    : records;

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        title="Patients"
        subtitle="Patients who booked with you, were referred to you, or you added."
        actions={<AddPatient />}
      />

      <form className="mt-8 flex max-w-md items-center gap-2 rounded-lg border border-line bg-white px-3.5">
        <Search className="h-4 w-4 text-muted" />
        <input name="q" defaultValue={q} placeholder="Search by name or MRN" className="h-11 flex-1 bg-transparent text-sm outline-none" />
      </form>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-white">
        {list.length ? (
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-medium">Patient</th>
                <th className="px-3 py-3 font-medium">Birthday · age</th>
                <th className="px-3 py-3 font-medium">Contact</th>
                <th className="px-3 py-3 font-medium">Last visit</th>
                <th className="px-3 py-3 font-medium">Next visit</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {list.map((r) => {
                const v = r.patient_profile_id ? visits.get(r.patient_profile_id) : undefined;
                const age = ageFrom(r.birth_date, at);
                return (
                  <tr key={r.id} className="align-top">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ink">{r.full_name}</p>
                      <p className="text-xs text-muted">
                        MRN {r.mrn}
                        {r.sex ? ` · ${r.sex}` : ""}
                        {r.patient_profile_id ? " · reHUB member" : ""}
                      </p>
                      {r.notes && <p className="mt-1 line-clamp-2 max-w-xs text-xs text-body">{r.notes}</p>}
                    </td>
                    <td className="px-3 py-4 text-body">
                      {r.birth_date ? `${dateFmt(r.birth_date)} · ${age} y/o` : <span className="text-muted">Not recorded</span>}
                    </td>
                    <td className="px-3 py-4 text-body">{r.contact_number?.replace(/^\+63/, "0") ?? "-"}</td>
                    <td className="px-3 py-4 text-body">{v?.last ? dateFmt(v.last) : "-"}</td>
                    <td className="px-3 py-4 font-medium text-brand">{v?.next ? dateFmt(v.next) : <span className="font-normal text-muted">-</span>}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <Link href={`/provider/referrals/new?patient=${r.id}`} className={smallButton}>
                          <Send className="h-3.5 w-3.5" /> Refer
                        </Link>
                        {r.patient_profile_id && (
                          <form action={startConversation.bind(null, r.patient_profile_id)}>
                            <button className={smallButton}>
                              <MessageSquare className="h-3.5 w-3.5" /> Message
                            </button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title={q ? "No patients match your search" : "No patients yet"}
              body={q ? "Try another name or MRN." : "Patients who book with you on reHUB appear here automatically. You can also add walk-ins."}
            />
          </div>
        )}
      </div>
    </main>
  );
}
