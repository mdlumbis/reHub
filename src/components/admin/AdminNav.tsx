"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/verification", label: "Verification" },
  { href: "/admin/clinics", label: "Clinics" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/activity", label: "Activity" },
];

export function AdminNav({ counts }: { counts: { verification: number; clinics: number } }) {
  const pathname = usePathname();
  return (
    <nav className="-mb-px flex gap-6 overflow-x-auto" aria-label="Admin">
      {LINKS.map((l) => {
        const active = l.href === "/admin" ? pathname === l.href : pathname.startsWith(l.href);
        const badge = l.href === "/admin/verification" ? counts.verification : l.href === "/admin/clinics" ? counts.clinics : 0;
        return (
          <Link
            key={l.href}
            href={l.href}
            className={`flex shrink-0 items-center gap-1.5 border-b-2 pb-3 text-sm font-semibold ${
              active ? "border-brand text-brand" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {l.label}
            {badge > 0 && <span className="rounded-full bg-brand px-1.5 text-xs text-white">{badge}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
