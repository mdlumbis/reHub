import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, MessageSquare, Pencil } from "lucide-react";
import { Pill, secondaryButton } from "@/components/provider/ui";
import { REFERRAL_STATUS_PILL as STATUS_PILL, ageFrom, getReferral } from "@/lib/provider";
import { TZ, formatLongDate } from "@/lib/format";
import { startConversation } from "@/lib/messages-actions";
import { DeleteDraft, RespondButtons, PrintButton } from "./RespondButtons";

export const metadata = { title: "Referral · reHUB" };

const stamp = (iso: string | null) =>
  iso
    ? new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso))
    : "";

export default async function ReferralDetailPage({ params, searchParams }: PageProps<"/provider/referrals/[id]">) {
  const { id } = await params;
  const sp = await searchParams;
  const r = await getReferral(id);
  if (!r) notFound();

  const pill = STATUS_PILL[r.status];
  const age = ageFrom(r.patient.birth_date);
  const canRespond = !r.is_sender && r.status === "sent";
  const other = r.is_sender ? r.to_provider_id : r.from_provider_id;

  const fields: [string, string | null][] = [
    ["1 · Diagnosis", r.diagnosis],
    ["2 · Problem list", r.problem_list],
    ["3 · Goals", r.goals],
    ["4 · Special precautions", r.precautions],
    ["5 · Recommended program", r.recommended_program],
    ["6 · Validity", r.validity],
    ["7 · Suggested follow-up", r.follow_up],
  ];

  return (
    <main className="w-full max-w-[1000px] px-6 py-10 lg:px-10 print:max-w-none print:p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/provider/referrals?box=${r.is_sender ? (r.status === "draft" ? "drafts" : "sent") : "received"}`} className="flex items-center gap-1 text-sm text-muted hover:text-ink">
          <ChevronLeft className="h-4 w-4" /> My referrals
        </Link>
        <div className="flex flex-wrap gap-3">
          {other && (
            <form action={startConversation.bind(null, other)}>
              <button className={secondaryButton}>
                <MessageSquare className="h-4 w-4" /> Message {r.is_sender ? "recipient" : "sender"}
              </button>
            </form>
          )}
          {r.status === "draft" && r.is_sender && (
            <>
              <Link href={`/provider/referrals/new?draft=${r.id}`} className={secondaryButton}>
                <Pencil className="h-4 w-4" /> Edit draft
              </Link>
              <DeleteDraft id={r.id} />
            </>
          )}
          <PrintButton />
        </div>
      </div>

      {sp.sent && (
        <p className="mt-6 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800 print:hidden">
          Referral sent. {r.to_name ? `${r.to_name} has` : `Every ${r.to_profession.toLowerCase()} on reHUB has`} been notified in their referral inbox.
        </p>
      )}
      {sp.saved && <p className="mt-6 rounded-lg bg-brand-soft px-4 py-3 text-sm text-ink print:hidden">Draft saved.</p>}

      <article className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
        <header className="flex flex-col gap-3 bg-brand px-8 py-6 text-white sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs tracking-[0.15em] text-white/80 uppercase">reHUB referral</p>
            <h1 className="mt-1 text-2xl font-semibold">{r.patient.full_name}</h1>
            <p className="text-sm text-white/80">
              MRN {r.patient.mrn}
              {age !== null ? ` · ${age} y/o` : ""}
              {r.patient.sex ? ` ${r.patient.sex}` : ""}
              {r.patient.contact_number ? ` · ${r.patient.contact_number.replace(/^\+63/, "0")}` : ""}
            </p>
          </div>
          <span className="w-fit rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand">{pill.label}</span>
        </header>

        <div className="grid gap-6 border-b border-line px-8 py-6 sm:grid-cols-3">
          <Meta label="Referred to" value={r.to_name ? `${r.to_name}\n${r.to_profession}` : `Any ${r.to_profession.toLowerCase()}`} />
          <Meta
            label="Referred by"
            value={[r.from_name, [r.from_profession, r.from_prc && `PRC ${r.from_prc}`].filter(Boolean).join(" · ")].join("\n")}
          />
          <Meta
            label={r.sent_at ? "Sent" : "Created"}
            value={[r.sent_at ? formatLongDate(r.sent_at) : formatLongDate(r.created_at), r.responded_at && `${r.status === "accepted" ? "Accepted" : "Declined"} ${stamp(r.responded_at)}`]
              .filter(Boolean)
              .join("\n")}
          />
        </div>

        <dl className="divide-y divide-line px-8">
          {fields.map(([label, value]) => (
            <div key={label} className="grid gap-1 py-5 sm:grid-cols-[220px_1fr]">
              <dt className="text-xs font-semibold tracking-wide text-brand uppercase">{label}</dt>
              <dd className="whitespace-pre-line text-ink">{value || <span className="text-muted">Not specified</span>}</dd>
            </div>
          ))}
          <div className="grid gap-1 py-5 sm:grid-cols-[220px_1fr]">
            <dt className="text-xs font-semibold tracking-wide text-brand uppercase">Coverage to apply</dt>
            <dd className="flex flex-wrap gap-2">
              {r.coverage.length ? r.coverage.map((c) => <Pill key={c} tone="brand">{c}</Pill>) : <span className="text-muted">Self-pay or not specified</span>}
            </dd>
          </div>
        </dl>
      </article>

      {canRespond && (
        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-line bg-white p-6 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <div>
            <p className="font-semibold text-ink">Will you take this patient?</p>
            <p className="text-sm text-muted">Accepting adds {r.patient.full_name} to your patient list and lets {r.from_name} know.</p>
          </div>
          <RespondButtons id={r.id} />
        </div>
      )}
    </main>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{label}</p>
      <p className="mt-1 text-sm whitespace-pre-line text-ink">{value}</p>
    </div>
  );
}
