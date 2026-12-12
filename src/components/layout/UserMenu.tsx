"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  Globe,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";

const ICONS = {
  admin: ShieldCheck,
  site: Globe,
  appointments: CalendarDays,
  dashboard: LayoutDashboard,
  messages: MessageSquare,
  profile: UserRound,
};

export type UserMenuItem = { href: string; label: string; icon: keyof typeof ICONS; badge?: number };

/** Avatar + arrow that opens the account menu (links + log out). Closes on outside click, Esc or navigation. */
export function UserMenu({
  name,
  email,
  firstName,
  lastName,
  photoUrl,
  isAdmin,
  items,
  align = "right",
}: {
  name: string;
  email: string | null;
  firstName?: string | null;
  lastName?: string | null;
  photoUrl?: string | null;
  isAdmin?: boolean;
  items: UserMenuItem[];
  align?: "right" | "left";
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        className={`flex items-center gap-1.5 rounded-full border py-1 pr-2.5 pl-1 transition ${
          open ? "border-brand" : "border-line hover:border-brand"
        }`}
      >
        <Avatar photoUrl={photoUrl} firstName={firstName} lastName={lastName} size={34} />
        <ChevronDown className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div
          role="menu"
          className={`absolute top-full z-50 mt-2 w-64 rounded-2xl border border-line bg-white p-1.5 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="border-b border-line px-3 pt-2.5 pb-3">
            <p className="truncate text-sm font-semibold text-ink">{name}</p>
            {email && <p className="truncate text-xs text-muted">{email}</p>}
            {isAdmin && (
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-white">
                <ShieldCheck className="h-3 w-3" /> Admin
              </span>
            )}
          </div>
          <div className="border-b border-line py-1">
            {items.map((item) => {
              const Icon = ICONS[item.icon];
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-canvas"
                >
                  <Icon className="h-4 w-4 text-muted" />
                  <span className="flex-1">{item.label}</span>
                  {!!item.badge && (
                    <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-white">{item.badge}</span>
                  )}
                </Link>
              );
            })}
          </div>
          <form action="/auth/signout" method="post" className="pt-1">
            <button role="menuitem" className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-red-700 hover:bg-red-50">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
