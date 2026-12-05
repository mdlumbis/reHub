import Link from "next/link";
import { FileText, Plus } from "lucide-react";
import { EmptyState, PageHeader, Pill, primaryButton } from "@/components/provider/ui";
import { REFERRAL_STATUS_PILL as STATUS_PILL, getReferrals, timeAgo, type ReferralBox } from "@/lib/provider";
import { now } from "@/lib/format";

export const metadata = { title: "My referrals · reHUB" };

const TABS: { box: ReferralBox; label: string }[] = [
  { box: "received", label: "Received" },
  { box: "sent", label: "Sent" },
  { box: "drafts", label: "Drafts" },
];


export default async function ReferralsPage({ searchParams }: PageProps<"/provider/referrals">) {
  const sp = await searchParams;
  const box: ReferralBox = TABS.some((t) => t.box === sp.box) ? (sp.box as ReferralBox) : "received";
  const [list, received] = await Promise.all([getReferrals(box), box === "received" ? null : getReferrals("received")]);
  const pending = (received ?? list).filter((r) => r.status === "sent").length;
  const at = now().getTime();

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        title="My referrals"
        subtitle="Referrals you received and sent. Accepting one adds the patient to your patient list."
        actions={
          <Link href="/provider/referrals/new" className={primaryButton}>
            <Plus className="h-4 w-4" /> Send a referral
          </Link>
        }
      />

      <nav className="mt-8 flex gap-6 border-b border-line">
        {TABS.map((t) => (
          <Link
            key={t.box}
            href={`/provider/referrals?box=${t.box}`}
            className={`-mb-px border-b-2 pb-3 text-sm font-semibold ${
              t.box === box ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
            {t.box === "received" && pending > 0 && (
              <span className="ml-1.5 rounded-full bg-brand px-1.5 py-0.5 text-xs text-white">{pending}</span>
            )}
          </Link>
        ))}
      </nav>

      <div className="mt-6">
        {list.length ? (
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {list.map((r) => {
              const pill = STATUS_PILL[r.status];
              const who =
                box === "received"
                  ? `From ${r.from_name}${r.from_profession ? ` · ${r.from_profession}` : ""}`
                  : `To ${r.to_name ?? `any ${r.to_profession.toLowerCase()}`}`;
              return (
                <li key={r.id}>
                  <Link
                    href={box === "drafts" ? `/provider/referrals/new?draft=${r.id}` : `/provider/referrals/${r.id}`}
                    className="flex flex-col gap-2 px-6 py-5 hover:bg-canvas/60 sm:flex-row sm:items-center sm:gap-6"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">
                        {r.patient_name} <span className="text-sm font-normal text-muted">· MRN {r.patient_mrn}</span>
                      </p>
                      <p className="mt-0.5 truncate text-sm text-body">{r.diagnosis}</p>
                      <p className="mt-1 text-xs text-muted">{who}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs text-muted">{timeAgo(r.sent_at ?? r.created_at, at)}</span>
                      <Pill tone={box === "received" && r.status === "sent" ? "brand" : pill.tone}>
                        {box === "received" && r.status === "sent" ? "Needs your review" : pill.label}
                      </Pill>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            icon={<FileText className="h-6 w-6" />}
            title={box === "received" ? "No referrals received yet" : box === "sent" ? "No referrals sent yet" : "No drafts"}
            body={
              box === "received"
                ? "Referrals addressed to you, or to any provider in your profession, appear here."
                : "Use the 7-field format to refer a patient to a PT, OT, SLP or physiatrist."
            }
          >
            {box !== "received" && (
              <Link href="/provider/referrals/new" className={primaryButton}>
                Send a referral
              </Link>
            )}
          </EmptyState>
        )}
      </div>
    </main>
  );
}
