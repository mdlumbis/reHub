import Link from "next/link";
import { CalendarPlus, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { AppointmentActions } from "@/components/provider/AppointmentActions";
import { EmptyState, PageHeader, Pill, secondaryButton } from "@/components/provider/ui";
import { EmptyCalendarIllustration } from "@/components/illustrations/Illustrations";
import { createClient } from "@/lib/supabase/server";
import { APPOINTMENT_STATUS_LABEL, getAppointments, getProviderContext, type AppointmentStatus } from "@/lib/provider";
import { TZ, VISIT_MODE_LABEL, formatTime, manilaDateKey, now } from "@/lib/format";
import { ClearDayButton, OpenSlotsPanel, SlotRow } from "./SlotForm";

export const metadata = { title: "Schedule · reHUB" };

const DAY_MS = 86_400_000;

const TONE: Record<AppointmentStatus, "brand" | "amber" | "green" | "muted" | "red"> = {
  booked: "muted",
  checked_in: "amber",
  in_room: "brand",
  completed: "green",
  cancelled: "red",
  no_show: "red",
};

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
  const selected =
    typeof sp.day === "string" && days.some((d) => d.key === sp.day)
      ? sp.day
      : days.some((d) => d.key === todayKey)
        ? todayKey
        : days[0].key;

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
  const byDay = (key: string) => ({
    appts: appointments.filter((a) => manilaDateKey(new Date(a.starts_at)) === key),
    open: (slots ?? []).filter((s) => manilaDateKey(new Date(s.starts_at)) === key),
  });
  const sel = byDay(selected);
  const selStart = Date.parse(`${selected}T00:00:00+08:00`);

  // One timeline for the day: appointments and open slots, by start time.
  const timeline = [
    ...sel.appts.map((a) => ({ kind: "appt" as const, at: a.starts_at, a })),
    ...sel.open.map((s) => ({ kind: "slot" as const, at: s.starts_at, s })),
  ].sort((x, y) => Date.parse(x.at) - Date.parse(y.at));

  const weekHref = (w: number) => `/provider/schedule?week=${w}`;

  return (
    <main className="w-full max-w-[1100px] px-6 py-10 lg:px-10">
      <PageHeader
        title="Schedule"
        subtitle={`Week of ${range}`}
        actions={
          <>
            <Link href={weekHref(week - 1)} className={secondaryButton} aria-label="Previous week">
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </Link>
            {week !== 0 && (
              <Link href="/provider/schedule" className={secondaryButton}>
                Today
              </Link>
            )}
            <Link href={weekHref(week + 1)} className={secondaryButton} aria-label="Next week">
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          </>
        }
      />

      {/* Week strip */}
      <nav className="mt-8 grid grid-cols-7 gap-1.5 sm:gap-3" aria-label="Days of the week">
        {days.map((d) => {
          const { appts, open } = byDay(d.key);
          const booked = appts.filter((a) => a.status !== "cancelled").length;
          const active = d.key === selected;
          const isToday = d.key === todayKey;
          return (
            <Link
              key={d.key}
              href={`/provider/schedule?week=${week}&day=${d.key}`}
              aria-current={active ? "date" : undefined}
              className={`flex flex-col items-center rounded-2xl border px-1 py-3 text-center transition sm:items-start sm:px-4 sm:text-left ${
                active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"
              }`}
            >
              <span className={`text-xs uppercase ${active ? "text-white/80" : "text-muted"}`}>
                {fmt(d.start, { weekday: "short" })}
              </span>
              <span className="text-xl font-semibold sm:text-2xl">{fmt(d.start, { day: "numeric" })}</span>
              <span className={`mt-1 hidden text-xs lg:block ${active ? "text-white/80" : "text-muted"}`}>
                {booked ? `${booked} booked` : "No bookings"}
                {open.length ? ` · ${open.length} open` : ""}
              </span>
              <span className="mt-1 flex h-1.5 gap-1 lg:hidden" aria-hidden>
                {booked > 0 && <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white" : "bg-brand"}`} />}
                {open.length > 0 && <span className={`h-1.5 w-1.5 rounded-full ${active ? "bg-white/60" : "bg-illus-leaf"}`} />}
              </span>
              {isToday && !active && <span className="mt-0.5 text-[10px] font-semibold text-brand uppercase">Today</span>}
            </Link>
          );
        })}
      </nav>

      {/* Day */}
      <section className="mt-6 rounded-2xl border border-line bg-white">
        <header className="flex flex-col gap-3 border-b border-line px-6 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-ink">
              {fmt(selStart, { weekday: "long", day: "numeric", month: "long" })}
              {selected === todayKey && <span className="ml-2 text-sm font-medium text-brand">Today</span>}
            </h2>
            <p className="mt-0.5 text-sm text-muted">
              {sel.appts.filter((a) => a.status !== "cancelled").length} booked · {sel.open.length} open slot
              {sel.open.length === 1 ? "" : "s"}
            </p>
          </div>
          {sel.open.length > 0 && <ClearDayButton day={selected} />}
        </header>

        {timeline.length ? (
          <ol className="divide-y divide-line">
            {timeline.map((t) =>
              t.kind === "appt" ? (
                <li key={t.a.id} className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center lg:gap-6">
                  <span className="flex w-24 shrink-0 items-center gap-1.5 text-sm font-semibold text-ink">
                    <Clock className="h-4 w-4 text-brand" /> {formatTime(t.a.starts_at)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`font-semibold ${t.a.status === "cancelled" ? "text-muted line-through" : "text-ink"}`}>
                      {t.a.patient_full_name}
                    </p>
                    <p className="mt-0.5 text-sm text-muted">
                      {[t.a.service, `${t.a.duration_min} min`, t.a.coverage ?? "Self-pay"].filter(Boolean).join(" · ")}
                    </p>
                    {t.a.reason && <p className="mt-1 text-sm text-body">{t.a.reason}</p>}
                    <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                      <MapPin className="h-3.5 w-3.5" /> {t.a.clinic ?? VISIT_MODE_LABEL[t.a.mode]} · {t.a.patient_mobile.replace(/^\+63/, "0")}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 lg:shrink-0 lg:justify-end">
                    <Pill tone={TONE[t.a.status]}>{APPOINTMENT_STATUS_LABEL[t.a.status]}</Pill>
                    <AppointmentActions
                      id={t.a.id}
                      status={t.a.status}
                      canCancel={t.a.status === "booked" && Date.parse(t.a.starts_at) > at.getTime()}
                      steps={selected === todayKey}
                    />
                  </div>
                </li>
              ) : (
                <li key={t.s.id} className="px-6 py-3">
                  <SlotRow id={t.s.id} time={formatTime(t.s.starts_at)} detail={`${t.s.duration_min} min · ${VISIT_MODE_LABEL[t.s.mode]}`} />
                </li>
              ),
            )}
          </ol>
        ) : (
          <div className="p-6">
            <EmptyState
              icon={<CalendarPlus className="h-6 w-6" />}
              title="Nothing on this day"
              body="Open time slots below so patients can book you, or pick another day."
            />
          </div>
        )}
      </section>

      <div className="mt-6">
        <OpenSlotsPanel
          clinics={clinics}
          defaultFrom={manilaDateKey(new Date(Math.max(monday, todayMidnight)))}
          defaultTo={manilaDateKey(new Date(Math.max(monday, todayMidnight) + 13 * DAY_MS))}
          illustration={<EmptyCalendarIllustration className="h-24 w-32 shrink-0" />}
        />
      </div>
    </main>
  );
}
