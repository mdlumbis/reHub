import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight, MessageSquare, Search } from "lucide-react";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { formatSlotLabel, formatTime, formatLongDate, now, providerName, VISIT_MODE_LABEL } from "@/lib/format";
import { getUnreadMessageCount } from "@/lib/provider";
import { AccountForm } from "./AccountForm";
import { EmptyCalendarIllustration } from "@/components/illustrations/Illustrations";

export const metadata = { title: "My appointments · reHUB" };
export const dynamic = "force-dynamic";

type Row = {
  id: string;
  provider_id: string;
  starts_at: string;
  mode: string;
  status: string;
  services: { name: string } | null;
  clinics: { name: string } | null;
};

const STATUS: Record<string, string> = {
  booked: "Booked",
  checked_in: "Checked in",
  in_room: "In session",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "Missed",
};

export default async function PatientHome() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=/patient");
  const supabase = await createClient();

  const [{ data }, { data: me }, unread] = await Promise.all([
    supabase
      .from("appointments")
      .select("id, provider_id, starts_at, mode, status, services(name), clinics(name)")
      .eq("patient_id", profile.id)
      .order("starts_at", { ascending: false }),
    supabase.from("profiles").select("first_name, middle_name, last_name, contact_number, location, email").eq("id", profile.id).single(),
    getUnreadMessageCount(),
  ]);
  const rows = (data ?? []) as unknown as Row[];

  const ids = [...new Set(rows.map((r) => r.provider_id))];
  const { data: providers } = ids.length
    ? await supabase.from("public_providers").select("id, first_name, last_name, profession").in("id", ids)
    : { data: [] };
  const byId = new Map((providers ?? []).map((p) => [p.id, p]));

  const at = now().getTime();
  const upcoming = rows
    .filter((r) => ["booked", "checked_in", "in_room"].includes(r.status) && Date.parse(r.starts_at) + 3_600_000 > at)
    .reverse();
  const past = rows.filter((r) => !upcoming.includes(r));

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.15em] text-brand uppercase">My reHUB</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">Hello, {me?.first_name ?? "there"}</h1>
        </div>
        <div className="flex gap-3">
          <Link href="/patient/messages" className="flex h-12 items-center gap-2 rounded-lg border border-line bg-white px-5 font-semibold text-ink hover:border-brand">
            <MessageSquare className="h-4 w-4" /> Messages
            {unread > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{unread}</span>}
          </Link>
          <Link href="/search" className="flex h-12 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-hover">
            <Search className="h-4 w-4" /> Find care
          </Link>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-xl font-semibold text-ink">Upcoming appointments</h2>
            {upcoming.length ? (
              <ul className="mt-4 divide-y divide-line">
                {upcoming.map((r) => (
                  <AppointmentRow key={r.id} r={r} provider={byId.get(r.provider_id)} highlight />
                ))}
              </ul>
            ) : (
              <div className="mt-4 flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-10 text-center">
                <EmptyCalendarIllustration className="h-24 w-32" />
                <p className="mt-3 font-semibold text-ink">No upcoming appointments</p>
                <p className="mt-1 text-sm text-muted">Find a physiatrist or therapist near you and book a time.</p>
                <Link href="/search" className="mt-4 text-sm font-semibold text-brand hover:underline">
                  Find care
                </Link>
              </div>
            )}
          </section>

          {past.length > 0 && (
            <section className="rounded-2xl border border-line bg-white p-6">
              <h2 className="text-xl font-semibold text-ink">Past and cancelled</h2>
              <ul className="mt-4 divide-y divide-line">
                {past.map((r) => (
                  <AppointmentRow key={r.id} r={r} provider={byId.get(r.provider_id)} />
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside>
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-xl font-semibold text-ink">My details</h2>
            <p className="mt-1 text-sm text-muted">{me?.email}</p>
            <div className="mt-5">
              <AccountForm
                initial={{
                  first_name: me?.first_name ?? "",
                  middle_name: me?.middle_name ?? "",
                  last_name: me?.last_name ?? "",
                  contact_number: me?.contact_number?.replace(/^\+63/, "0") ?? "",
                  location: me?.location ?? "",
                }}
              />
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}

function AppointmentRow({
  r,
  provider,
  highlight,
}: {
  r: Row;
  provider?: { first_name: string; last_name: string; profession: string };
  highlight?: boolean;
}) {
  return (
    <li>
      <Link href={`/patient/appointments/${r.id}`} className="group flex items-center gap-4 py-4">
        <div className={`flex w-16 shrink-0 flex-col items-center rounded-xl py-2 ${highlight ? "bg-brand-soft text-brand" : "bg-canvas text-muted"}`}>
          <span className="text-xs uppercase">{formatLongDate(r.starts_at).split(" ")[2]?.slice(0, 3)}</span>
          <span className="text-xl font-semibold">{formatLongDate(r.starts_at).split(" ")[1]}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-ink group-hover:text-brand">{provider ? providerName(provider) : "Provider"}</p>
          <p className="truncate text-sm text-muted">
            {[highlight ? formatSlotLabel(r.starts_at) : formatTime(r.starts_at), r.services?.name, r.clinics?.name ?? VISIT_MODE_LABEL[r.mode]]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs ${r.status === "cancelled" || r.status === "no_show" ? "bg-red-50 text-red-700" : "bg-brand-soft text-brand"}`}>
          {STATUS[r.status] ?? r.status}
        </span>
        <ChevronRight className="h-4 w-4 text-muted" />
      </Link>
    </li>
  );
}
