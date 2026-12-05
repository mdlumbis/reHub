import Link from "next/link";
import { Search, Users } from "lucide-react";
import { EmptyState, Pill } from "@/components/provider/ui";
import { UserActions } from "@/components/admin/AdminButtons";
import { getAdminUsers } from "@/lib/admin";
import { getCurrentProfile } from "@/lib/supabase/server";
import { TZ, now } from "@/lib/format";
import { timeAgo } from "@/lib/provider";

export const metadata = { title: "Users · reHUB admin" };

const ROLES = [
  { key: "", label: "Everyone" },
  { key: "patient", label: "Patients" },
  { key: "provider", label: "Providers" },
  { key: "admin", label: "Admins" },
];
const PAGE = 50;

export default async function UsersPage({ searchParams }: PageProps<"/admin/users">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const role = ROLES.some((r) => r.key === sp.role) ? (sp.role as string) : "";
  const page = Math.max(0, Number(sp.page) || 0);
  const [me, rows] = await Promise.all([getCurrentProfile(), getAdminUsers(q, role, page * PAGE)]);
  const users = sp.status === "inactive" ? rows.filter((u) => !u.is_active) : rows;
  const total = rows[0]?.total ?? 0;
  const at = now().getTime();

  const href = (o: { role?: string; page?: number }) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    const r = o.role ?? role;
    if (r) p.set("role", r);
    if (o.page) p.set("page", String(o.page));
    return `/admin/users?${p}`;
  };

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Users</h1>
      <p className="mt-1 text-muted">Everyone with a reHUB account. Deactivating blocks log in and hides providers from search.</p>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <form className="flex w-full max-w-md items-center gap-2 rounded-lg border border-line bg-white px-3.5">
          <Search className="h-4 w-4 text-muted" />
          <input name="q" defaultValue={q} placeholder="Search name, e-mail or User ID" className="h-11 flex-1 bg-transparent text-sm outline-none" />
          {role && <input type="hidden" name="role" value={role} />}
        </form>
        <nav className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <Link
              key={r.label}
              href={href({ role: r.key })}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${r.key === role ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"}`}
            >
              {r.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="mt-5 overflow-x-auto rounded-2xl border border-line bg-white">
        {users.length ? (
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs tracking-wide text-muted uppercase">
                <th className="px-5 py-3 font-medium">User</th>
                <th className="px-3 py-3 font-medium">Role</th>
                <th className="px-3 py-3 font-medium">Joined</th>
                <th className="px-3 py-3 font-medium">Last log in</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {users.map((u) => (
                <tr key={u.id} className={u.is_active ? "" : "bg-canvas/60"}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-ink">{u.full_name || "(no name)"}</p>
                    <p className="text-xs text-muted">
                      {u.email}
                      {u.username ? ` · ${u.username}` : ""}
                    </p>
                  </td>
                  <td className="px-3 py-3.5">
                    <div className="flex flex-wrap gap-1.5">
                      <Pill tone="brand">{u.role}</Pill>
                      {u.is_admin && <Pill tone="muted">admin</Pill>}
                      {u.verification_status && u.verification_status !== "verified" && <Pill tone={u.verification_status === "rejected" ? "red" : "amber"}>{u.verification_status}</Pill>}
                    </div>
                  </td>
                  <td className="px-3 py-3.5 text-body">
                    {new Intl.DateTimeFormat("en-GB", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" }).format(new Date(u.created_at))}
                  </td>
                  <td className="px-3 py-3.5 text-body">{u.last_sign_in_at ? timeAgo(u.last_sign_in_at, at) : "Never"}</td>
                  <td className="px-3 py-3.5">{u.is_active ? <Pill tone="green">Active</Pill> : <Pill tone="red">Deactivated</Pill>}</td>
                  <td className="px-5 py-3.5">
                    <UserActions id={u.id} active={u.is_active} admin={u.is_admin} self={u.id === me?.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-6">
            <EmptyState icon={<Users className="h-6 w-6" />} title="No users found" body="Try a different search." />
          </div>
        )}
      </div>

      {total > PAGE && (
        <div className="mt-4 flex items-center justify-between text-sm text-muted">
          <span>
            {page * PAGE + 1} to {Math.min(total, (page + 1) * PAGE)} of {total}
          </span>
          <div className="flex gap-2">
            {page > 0 && <Link href={href({ page: page - 1 })} className="font-medium text-brand">Previous</Link>}
            {(page + 1) * PAGE < total && <Link href={href({ page: page + 1 })} className="font-medium text-brand">Next</Link>}
          </div>
        </div>
      )}
    </>
  );
}
