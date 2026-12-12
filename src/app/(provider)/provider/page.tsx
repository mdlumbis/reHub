import Link from "next/link";
import { CalendarClock, FileInput, MessageSquare, Plus, Send, ShieldAlert, Users } from "lucide-react";
import { Notice } from "@/components/ui/form";
import { AppointmentActions } from "@/components/provider/AppointmentActions";
import { EmptyState, Pill, primaryButton, secondaryButton } from "@/components/provider/ui";
import {
  APPOINTMENT_STATUS_LABEL,
  getProviderContext,
  getReferrals,
  getTodaysAppointments,
  getUnreadMessageCount,
  timeAgo,
  type AppointmentStatus,
} from "@/lib/provider";
import { formatTime, now, VISIT_MODE_LABEL } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

const TONE: Record<AppointmentStatus, "brand" | "amber" | "green" | "muted" | "red"> = {
  booked: "muted",
  checked_in: "amber",
  in_room: "brand",
  completed: "green",
  cancelled: "red",
  no_show: "red",
};

export default async function ProviderDashboardPage() {
  const { profile, details } = await getProviderContext();
  const [appointments, received, sent, unread] = await Promise.all([
    getTodaysAppointments(profile.id),
    getReferrals("received"),
    getReferrals("sent"),
    getUnreadMessageCount(),
  ]);
  const newReferrals = received.filter((r) => r.status === "sent");
  const supabase = await createClient();
  const { count: serviceCount } = await supabase
    .from("services")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", profile.id)
    .eq("is_active", true);
  const at = now();

  const today = new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Manila",
  }).format(at);

  const active = appointments.filter((a) => a.status !== "cancelled");
  const seen = active.filter((a) => a.status === "completed").length;
  const inRoom = active.filter((a) => a.status === "in_room").length;
  const waiting = active.filter((a) => a.status === "checked_in").length;
  const nextUp = active.find((a) => a.status === "booked" || a.status === "checked_in");

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-[0.15em] text-brand uppercase">Your practice, at a glance</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{today}</h1>
          <p className="mt-2 text-muted">{details?.profession ?? "Provider"}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/provider/referrals" className={secondaryButton}>
            My referrals
          </Link>
          <Link href="/provider/referrals/new" className={primaryButton}>
            <Plus className="h-4 w-4" /> Send a referral
          </Link>
        </div>
      </div>

      {details?.verification_status === "verified" && serviceCount === 0 && (
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold text-ink">Patients can find you, but can&apos;t book yet</p>
              <p className="mt-1 text-sm text-body">Add at least one service with a starting fee to open online booking.</p>
            </div>
          </div>
          <Link
            href="/provider/fees-coverage"
            className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-amber-200 hover:ring-amber-300"
          >
            Add services
          </Link>
        </div>
      )}

      {details?.verification_status !== "verified" && (
        <div className="mt-8 flex flex-col gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-3">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
            <div>
              {details?.verification_status === "rejected" ? (
                <>
                  <p className="font-semibold text-ink">reHUB couldn&apos;t verify your profile yet</p>
                  <p className="mt-1 text-sm text-body">
                    {details.verification_note ?? "Please check your PRC details."} Update your profile and reHUB will review it again.
                  </p>
                </>
              ) : (
                <>
                  <p className="font-semibold text-ink">Your profile isn&apos;t visible to patients yet</p>
                  <p className="mt-1 text-sm text-body">
                    You can already refer and message colleagues. Patients find you once your profile is complete and your PRC
                    licence and clinic address are verified.
                  </p>
                </>
              )}
            </div>
          </div>
          <Link
            href="/provider/profile"
            className="shrink-0 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-amber-200 hover:ring-amber-300"
          >
            Complete my profile
          </Link>
        </div>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="In clinic today"
          value={active.length}
          detail={active.length ? `${seen} seen · ${inRoom} in room · ${waiting} waiting` : "No appointments yet"}
          icon={<Users className="h-5 w-5" />}
          href="/provider/schedule"
        />
        <StatCard
          label="New referrals in"
          value={newReferrals.length}
          detail={newReferrals.length ? `Oldest ${timeAgo(newReferrals.at(-1)?.sent_at ?? null, at.getTime()).toLowerCase()}` : "None waiting"}
          icon={<FileInput className="h-5 w-5" />}
          href="/provider/referrals"
        />
        <StatCard
          label="Referrals sent"
          value={sent.length}
          detail={`${sent.filter((r) => r.status === "accepted").length} accepted`}
          icon={<Send className="h-5 w-5" />}
          href="/provider/referrals?box=sent"
        />
        <StatCard
          label="Unread messages"
          value={unread}
          detail={unread ? "Open your inbox" : "All caught up"}
          icon={<MessageSquare className="h-5 w-5" />}
          href="/provider/inbox"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="rounded-2xl border border-line bg-white p-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-xl font-semibold text-ink">Today&apos;s queue</h2>
              <p className="mt-1 text-sm text-muted">
                {nextUp ? `Next: ${nextUp.patient_full_name} at ${formatTime(nextUp.starts_at)}` : "Check patients in as they arrive."}
              </p>
            </div>
            <Link href="/provider/schedule" className="text-sm font-semibold text-brand hover:underline">
              Full schedule
            </Link>
          </div>

          {appointments.length ? (
            <ul className="mt-4 divide-y divide-line">
              {appointments.map((a) => (
                <li key={a.id} className="flex flex-col gap-3 py-5 lg:flex-row lg:items-center lg:gap-6">
                  <span className="w-20 shrink-0 text-sm text-body">{formatTime(a.starts_at)}</span>
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold ${a.status === "cancelled" ? "text-muted line-through" : "text-ink"}`}>
                      {a.patient_full_name}
                    </p>
                    <p className="mt-0.5 truncate text-sm text-muted">
                      {[a.service, a.reason, a.coverage ?? "Self-pay", VISIT_MODE_LABEL[a.mode]].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:justify-end">
                    <Pill tone={a.id === nextUp?.id ? "brand" : TONE[a.status]}>
                      {a.id === nextUp?.id && a.status === "booked" ? "Next" : APPOINTMENT_STATUS_LABEL[a.status]}
                    </Pill>
                    <AppointmentActions id={a.id} status={a.status} canCancel={a.status === "booked" && Date.parse(a.starts_at) > at.getTime()} />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="mt-5">
              <EmptyState
                icon={<CalendarClock className="h-6 w-6" />}
                title="No appointments today"
                body="When patients book you on reHUB, they appear here. Open time slots in your schedule so patients can book."
              >
                <Link href="/provider/schedule" className={secondaryButton}>
                  Open time slots
                </Link>
              </EmptyState>
            </div>
          )}
        </section>

        <div className="flex flex-col gap-6">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="text-xl font-semibold text-ink">Referral inbox</h2>
            <p className="mt-1 text-sm text-muted">
              {newReferrals.length
                ? `${newReferrals.length} referral${newReferrals.length > 1 ? "s" : ""} need${newReferrals.length > 1 ? "" : "s"} your review`
                : "You're all caught up"}
            </p>
            {newReferrals.length > 0 && (
              <ul className="mt-4 divide-y divide-line">
                {newReferrals.slice(0, 3).map((r) => (
                  <li key={r.id} className="py-4">
                    <Link href={`/provider/referrals/${r.id}`} className="group block">
                      <p className="font-semibold text-ink group-hover:text-brand">{r.patient_name}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{r.diagnosis}</p>
                      <p className="mt-2 text-xs text-brand">
                        From {r.from_name} · {timeAgo(r.sent_at, at.getTime())}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Link href="/provider/referrals" className={`${secondaryButton} mt-5 w-full`}>
              Open referrals
            </Link>
          </section>
          <Notice>
            A complete referral keeps the next provider informed. All seven clinical fields travel with your patient.
          </Notice>
        </div>
      </div>
    </main>
  );
}

function StatCard({
  label,
  value,
  detail,
  icon,
  href,
}: {
  label: string;
  value: number;
  detail: string;
  icon: React.ReactNode;
  href: string;
}) {
  return (
    <Link href={href} className="rounded-2xl border border-line bg-white p-5 transition hover:border-brand">
      <div className="flex items-start justify-between">
        <p className="text-xs tracking-wide text-ink uppercase">{label}</p>
        <span className="text-brand">{icon}</span>
      </div>
      <p className="mt-3 text-4xl font-medium text-brand">{value}</p>
      <p className="mt-2 text-sm text-muted">{detail}</p>
    </Link>
  );
}
