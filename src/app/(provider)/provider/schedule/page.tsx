import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AppointmentActions } from "@/components/provider/AppointmentActions";
import { Card, PageHeader, Pill, secondaryButton } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { APPOINTMENT_STATUS_LABEL, getAppointments, getProviderContext } from "@/lib/provider";
import { TZ, VISIT_MODE_LABEL, formatTime, manilaDateKey, now } from "@/lib/format";
import { ClearDayButton, SlotChip, SlotForm } from "./SlotForm";

export const metadata = { title: "Schedule · reHUB" };

const DAY_MS = 86_400_000;

export default async function SchedulePage({ searchParams }: PageProps<"/provider/schedule">) {
  const sp = await searchParams;
  const week = Math.max(-52, Math.min(52, Number(sp.week) || 0));
  const { profile } = await getProviderContext();
  const at = now();

  // Monday of the selected week, Manila time.
  const todayKey = manilaDateKey(at);
  const todayMidnight = Date.parse(`${todayKey}T00:00:00+08:00`);
  const weekday = new Date(todayMidnight + 8 * 3_600_000).getUTCDay(); // 0 = Sun
  const monday = todayMidnight - ((weekday + 6) % 7) * DAY_MS + week * 7 * DAY_MS;
  const days = Array.from({ length: 7 }, (_, i) => {
    const start = monday + i * DAY_MS;
    return { start, key: manilaDateKey(new Date(start)) };
  });
  const from = new Date(monday);
  const to = new Date(monday + 7 * DAY_MS);

  const supabase = await createClient();
  const [appointments, { data: slots }, { data: links }] = await Promise.all([
    getAppointments(profile.id, from, to),
    supabase
      .from("availability_slots")
      .select("id, starts_at, duration_min, mode")
      .eq("provider_id", profile.id)
      .eq("is_booked", false)
      .gte("starts_at", from.toISOString())
      .lt("starts_at", to.toISOString())
      .order("starts_at"),
    supabase.from("provider_clinics").select("clinics(id, name)").eq("provider_id", profile.id),
  ]);
  const clinics = ((links ?? []) as unknown as { clinics: { id: string; name: string } | null }[])
    .map((l) => l.clinics)
    .filter((c): c is { id: string; name: string } => !!c);

  const fmt = (ms: number, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: TZ, ...o }).format(new Date(ms));
  const range = `${fmt(monday, { day: "numeric", month: "short" })} to ${fmt(monday + 6 * DAY_MS, { day: "numeric", month: "short", year: "numeric" })}`;
  const booked = appointments.filter((a) => a.status !== "cancelled").length;

  return (
    <main className="w-full max-w-[1400px] px-6 py-10 lg:px-10">
      <PageHeader
        title="Schedule"
        subtitle={`Week of ${range} · ${booked} booked · ${slots?.length ?? 0} open slots`}
        actions={
          <>
            <Link href={`/provider/schedule?week=${week - 1}`} className={secondaryButton} aria-label="Previous week">
              <ChevronLeft className="h-4 w-4" /> Previous
            </Link>
            {week !== 0 && (
              <Link href="/provider/schedule" className={secondaryButton}>
                This week
              </Link>
            )}
            <Link href={`/provider/schedule?week=${week + 1}`} className={secondaryButton} aria-label="Next week">
              Next <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      <div className="mt-8 grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="grid gap-3 overflow-x-auto sm:grid-cols-2 lg:grid-cols-7">
          {days.map((d) => {
            const dayAppts = appointments.filter((a) => manilaDateKey(new Date(a.starts_at)) === d.key);
            const daySlots = (slots ?? []).filter((s) => manilaDateKey(new Date(s.starts_at)) === d.key);
            const isToday = d.key === todayKey;
            return (
              <section key={d.key} className={`flex min-h-48 flex-col rounded-2xl border bg-white p-3 ${isToday ? "border-brand" : "border-line"}`}>
                <header className="flex items-center justify-between gap-1 border-b border-line pb-2">
                  <p className={`text-sm font-semibold ${isToday ? "text-brand" : "text-ink"}`}>
                    {fmt(d.start, { weekday: "short", day: "numeric", month: "short" })}
                    {isToday && <span className="ml-1 text-xs font-normal">· today</span>}
                  </p>
                  {daySlots.length > 0 && <ClearDayButton day={d.key} />}
                </header>
                <ul className="mt-2 flex flex-col gap-2">
                  {dayAppts.map((a) => (
                    <li key={a.id} className={`rounded-lg p-2 text-xs ${a.status === "cancelled" ? "bg-canvas text-muted" : "bg-brand-soft text-ink"}`}>
                      <p className="font-semibold">{formatTime(a.starts_at)}</p>
                      <p className={`truncate ${a.status === "cancelled" ? "line-through" : ""}`}>{a.patient_full_name}</p>
                      <p className="truncate text-muted">{a.service ?? VISIT_MODE_LABEL[a.mode]}</p>
                      <div className="mt-1.5"><Pill tone={a.status === "cancelled" || a.status === "no_show" ? "red" : "brand"}>{APPOINTMENT_STATUS_LABEL[a.status]}</Pill></div>
                    </li>
                  ))}
                  {daySlots.map((s) => (
                    <li key={s.id}>
                      <SlotChip id={s.id} label={`${formatTime(s.starts_at)} · ${s.mode === "in_person" ? "open" : VISIT_MODE_LABEL[s.mode].toLowerCase()}`} />
                    </li>
                  ))}
                  {!dayAppts.length && !daySlots.length && <li className="pt-2 text-center text-xs text-muted">No slots</li>}
                </ul>
              </section>
            );
          })}
        </div>

        <aside className="flex flex-col gap-6">
          <Card title="Open time slots" subtitle="Patients can book these on your profile.">
            <SlotForm
              clinics={clinics}
              defaultFrom={manilaDateKey(new Date(Math.max(monday, todayMidnight)))}
              defaultTo={manilaDateKey(new Date(Math.max(monday, todayMidnight) + 13 * DAY_MS))}
            />
          </Card>
        </aside>
      </div>

      {appointments.some((a) => a.status !== "cancelled" && Date.parse(a.starts_at) >= at.getTime()) && (
        <Card title="Upcoming this week" className="mt-6">
          <ul className="divide-y divide-line">
            {appointments
              .filter((a) => a.status !== "cancelled" && Date.parse(a.starts_at) >= at.getTime())
              .map((a) => (
                <li key={a.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-6">
                  <span className="w-40 shrink-0 text-sm text-body">
                    {fmt(Date.parse(a.starts_at), { weekday: "short", day: "numeric", month: "short" })}, {formatTime(a.starts_at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink">{a.patient_full_name}</p>
                    <p className="truncate text-sm text-muted">
                      {[a.service, a.reason, a.coverage ?? "Self-pay", a.patient_mobile].filter(Boolean).join(" · ")}
                    </p>
                  </div>
                  <AppointmentActions
                    id={a.id}
                    status={a.status}
                    canCancel={a.status === "booked"}
                    steps={manilaDateKey(new Date(a.starts_at)) === todayKey}
                  />
                </li>
              ))}
          </ul>
        </Card>
      )}
    </main>
  );
}
