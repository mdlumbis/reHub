"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, LogOut, Menu, X } from "lucide-react";
import { Logo } from "./Logo";
import { Avatar } from "@/components/ui/Avatar";

type Badge = "referrals" | "messages";

const SECTIONS: { title?: string; links: { href: string; label: string; badge?: Badge }[] }[] = [
  {
    links: [
      { href: "/provider", label: "Dashboard" },
      { href: "/provider/schedule", label: "Schedule" },
      { href: "/provider/patients", label: "Patients" },
    ],
  },
  {
    title: "Referrals",
    links: [
      { href: "/provider/referrals/new", label: "Send a referral" },
      { href: "/provider/referrals", label: "My referrals", badge: "referrals" },
      { href: "/provider/colleagues", label: "Find a colleague" },
    ],
  },
  {
    title: "Messages",
    links: [{ href: "/provider/inbox", label: "Inbox", badge: "messages" }],
  },
  {
    title: "Practice",
    links: [
      { href: "/provider/profile", label: "My profile" },
      { href: "/provider/fees-coverage", label: "Fees & coverage" },
    ],
  },
];

export function ProviderSidebar({
  displayName,
  firstName,
  lastName,
  photoUrl,
  profession,
  verified,
  counts,
}: {
  displayName: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  profession: string;
  verified: boolean;
  counts: Record<Badge, number>;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/provider"
      ? pathname === href
      : href === "/provider/referrals"
        ? pathname.startsWith(href) && !pathname.startsWith("/provider/referrals/new")
        : pathname.startsWith(href);

  const [open, setOpen] = useState(false);
  const total = counts.referrals + counts.messages;

  return (
    <aside className="sticky top-0 z-30 w-full shrink-0 border-b border-line bg-white print:hidden lg:h-screen lg:w-[236px] lg:border-r lg:border-b-0">
      {/* Mobile / tablet bar */}
      <div className="flex items-center justify-between px-5 py-3 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="provider-nav"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          {!open && total > 0 && <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-brand" />}
        </button>
      </div>

      <div
        id="provider-nav"
        className={`${open ? "flex" : "hidden"} max-h-[calc(100vh-64px)] flex-col overflow-y-auto px-6 pb-6 lg:flex lg:h-full lg:max-h-none lg:py-6`}
      >
        <div className="hidden lg:block">
          <Logo />
        </div>

        <div className="mt-2 flex items-center gap-3 lg:mt-8 lg:block">
          <Avatar photoUrl={photoUrl} firstName={firstName} lastName={lastName} size={44} />
          <div>
            <p className="font-semibold text-ink lg:mt-3">{displayName}</p>
            <p className="text-sm text-muted">
              {profession}
              {!verified && <span className="text-amber-700"> · Not yet verified</span>}
            </p>
          </div>
        </div>

        <nav className="mt-6 flex flex-col gap-5 lg:mt-8">
          {SECTIONS.map((s, i) => (
            <div key={i}>
              {s.title && <p className="mb-2 text-[11px] font-medium tracking-wide text-muted uppercase">{s.title}</p>}
              <ul className="flex flex-col gap-1">
                {s.links.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-sm ${
                        isActive(l.href) ? "bg-brand-soft font-semibold text-brand" : "text-muted hover:text-ink"
                      }`}
                    >
                      {l.label}
                      {l.badge && counts[l.badge] > 0 && (
                        <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-white">{counts[l.badge]}</span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-8 flex shrink-0 flex-col gap-2 pb-2 text-xs text-muted lg:mt-auto lg:pt-8">
          <span>Provider workspace</span>
          <Link href="/help" className="flex items-center gap-1 hover:text-ink">
            Help &amp; support <ArrowUpRight className="h-3 w-3" />
          </Link>
          <form action="/auth/signout" method="post">
            <button className="mt-2 flex items-center gap-1.5 hover:text-ink">
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
