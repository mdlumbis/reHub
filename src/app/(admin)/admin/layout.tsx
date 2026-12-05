// Always render per request: admin data changes constantly.
export const dynamic = "force-dynamic";

import Link from "next/link";
import { LogOut, ShieldCheck } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { AdminNav } from "@/components/admin/AdminNav";
import { getCurrentProfile } from "@/lib/supabase/server";
import { getAdminStats } from "@/lib/admin";

/** Admin area. Access is limited to admins in src/lib/supabase/proxy.ts and in every admin_* database function. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [me, stats] = await Promise.all([getCurrentProfile(), getAdminStats()]);
  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <div className="flex h-16 items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Logo />
              <span className="flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-xs font-semibold text-white">
                <ShieldCheck className="h-3.5 w-3.5" /> Admin
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm text-muted">
              <span className="hidden sm:inline">{me?.full_name ?? me?.email}</span>
              <Link href="/" className="hover:text-ink">View site</Link>
              <form action="/auth/signout" method="post">
                <button className="flex items-center gap-1 hover:text-ink">
                  <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Log out</span>
                </button>
              </form>
            </div>
          </div>
          <AdminNav counts={{ verification: stats?.pending_providers ?? 0, clinics: stats?.pending_clinics ?? 0 }} />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">{children}</main>
    </div>
  );
}
