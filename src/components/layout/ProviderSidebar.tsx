"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ArrowUpRight, ChevronDown, Globe, LogOut, Menu, ShieldCheck, UserRound, X } from "lucide-react";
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
  email,
  isAdmin,
}: {
  displayName: string;
  firstName: string;
  lastName: string;
  photoUrl: string | null;
  profession: string;
  verified: boolean;
  counts: Record<Badge, number>;
  email: string | null;
  isAdmin: boolean;
}) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/provider"
      ? pathname === href
      : href === "/provider/referrals"
        ? pathname.startsWith(href) && !pathname.startsWith("/provider/referrals/new")
        : pathname.startsWith(href);

  const [open, setOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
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

        {/* Account: click to show the account links and log out (opens in place, so the sidebar never clips it). */}
        <div className="mt-2 lg:mt-8">
          <button
            type="button"
            onClick={() => setAccountOpen((o) => !o)}
            aria-expanded={accountOpen}
            aria-controls="provider-account"
            className="flex w-full items-center gap-3 rounded-xl p-1.5 text-left hover:bg-canvas"
          >
            <Avatar photoUrl={photoUrl} firstName={firstName} lastName={lastName} size={44} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold text-ink">{displayName}</span>
              <span className="block truncate text-sm text-muted">
                {profession}
                {!verified && <span className="text-amber-700"> · Not yet verified</span>}
              </span>
            </span>
            <ChevronDown className={`h-4 w-4 shrink-0 text-muted transition-transform ${accountOpen ? "rotate-180" : ""}`} />
          </button>
          {accountOpen && (
            <div id="provider-account" className="mt-2 rounded-xl border border-line p-1.5">
              {email && <p className="truncate px-3 pt-1.5 pb-2 text-xs text-muted">{email}</p>}
              {isAdmin && (
                <Link href="/admin" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-canvas">
                  <ShieldCheck className="h-4 w-4 text-muted" /> Admin
                </Link>
              )}
              <Link href="/provider/profile" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-canvas">
                <UserRound className="h-4 w-4 text-muted" /> My profile
              </Link>
              <Link href="/" className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-canvas">
                <Globe className="h-4 w-4 text-muted" /> View site
              </Link>
              <form action="/auth/signout" method="post">
                <button className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50">
                  <LogOut className="h-4 w-4" /> Log out
                </button>
              </form>
            </div>
          )}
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
        </div>
      </div>
    </aside>
  );
}
