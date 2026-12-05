import Link from "next/link";
import { Building2, CalendarDays, FileText, MessageSquare, ShieldAlert, UserRound, Users } from "lucide-react";
import { Card, Pill } from "@/components/provider/ui";
import { getAdminLog, getAdminStats } from "@/lib/admin";
import { timeAgo } from "@/lib/provider";
import { now } from "@/lib/format";
import { ACTION_LABEL } from "./labels";

export const metadata = { title: "Admin · reHUB" };

export default async function AdminOverview() {
  const [s, log] = await Promise.all([getAdminStats(), getAdminLog()]);
  const at = now().getTime();
  const tiles = [
    { label: "Providers to verify", value: s?.pending_providers, href: "/admin/verification", icon: ShieldAlert, urgent: true },
    { label: "Clinic addresses to check", value: s?.pending_clinics, href: "/admin/clinics", icon: Building2, urgent: true },
    { label: "Patients", value: s?.patients, href: "/admin/users?role=patient", icon: UserRound },
    { label: "Providers", value: s?.providers, href: "/admin/users?role=provider", icon: Users, detail: `${s?.verified_providers ?? 0} verified` },
    { label: "Appointments today", value: s?.appointments_today, href: "/admin/activity", icon: CalendarDays, detail: `${s?.appointments_week ?? 0} booked this week` },
    { label: "Open referrals", value: s?.referrals_open, href: "/admin/activity?tab=referrals", icon: FileText },
    { label: "Messages this week", value: s?.messages_week, href: "/admin/activity", icon: MessageSquare },
    { label: "Deactivated accounts", value: s?.inactive, href: "/admin/users?status=inactive", icon: Users },
  ];

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Overview</h1>
      <p className="mt-1 text-muted">What needs attention across reHUB.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link
            key={t.label}
            href={t.href}
            className={`rounded-2xl border bg-white p-5 transition hover:border-brand ${t.urgent && t.value ? "border-amber-300" : "border-line"}`}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs tracking-wide text-ink uppercase">{t.label}</p>
              <t.icon className={`h-5 w-5 shrink-0 ${t.urgent && t.value ? "text-amber-600" : "text-brand"}`} />
            </div>
            <p className="mt-3 text-3xl font-medium text-brand">{t.value ?? 0}</p>
            {t.detail && <p className="mt-1 text-sm text-muted">{t.detail}</p>}
          </Link>
        ))}
      </div>

      <Card title="Recent admin actions" className="mt-6">
        {log.length ? (
          <ul className="divide-y divide-line">
            {log.slice(0, 15).map((l) => (
              <li key={l.id} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-28 shrink-0 text-xs text-muted">{timeAgo(l.created_at, at)}</span>
                <span className="flex-1 text-sm text-ink">
                  <strong>{l.admin_name ?? "Admin"}</strong> {ACTION_LABEL[l.action] ?? l.action}{" "}
                  <strong>{l.target_name ?? ""}</strong>
                  {l.detail?.note ? <span className="text-muted"> · &ldquo;{l.detail.note}&rdquo;</span> : null}
                </span>
                <Pill>{l.action.split(":")[0]}</Pill>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">No admin actions yet.</p>
        )}
      </Card>
    </>
  );
}
