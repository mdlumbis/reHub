// Always render per request: admin data changes constantly.
export const dynamic = "force-dynamic";

import { ShieldCheck } from "lucide-react";
import { UserMenu } from "@/components/layout/UserMenu";
import { userMenuItems } from "@/lib/user-menu";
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
            {me && (
              <UserMenu
                name={me.full_name || me.email || "Admin"}
                email={me.email}
                firstName={me.first_name}
                lastName={me.last_name}
                isAdmin
                items={userMenuItems(me, { inAdmin: true })}
              />
            )}
          </div>
          <AdminNav counts={{ verification: stats?.pending_providers ?? 0, clinics: stats?.pending_clinics ?? 0 }} />
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-8 lg:px-10">{children}</main>
    </div>
  );
}
