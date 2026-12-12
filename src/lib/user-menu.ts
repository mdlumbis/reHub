import type { UserMenuItem } from "@/components/layout/UserMenu";
import type { Profile } from "@/lib/types";

/** Account menu links for the signed-in user. `inAdmin` swaps "Admin" for "View site". */
export function userMenuItems(profile: Profile, opts: { unread?: number; inAdmin?: boolean } = {}): UserMenuItem[] {
  const items: UserMenuItem[] = [];
  if (profile.is_admin) {
    items.push(opts.inAdmin ? { href: "/", label: "View site", icon: "site" } : { href: "/admin", label: "Admin", icon: "admin" });
  }
  if (profile.role === "provider") {
    items.push(
      { href: "/provider", label: "Dashboard", icon: "dashboard" },
      { href: "/provider/inbox", label: "Inbox", icon: "messages", badge: opts.unread },
      { href: "/provider/profile", label: "My profile", icon: "profile" },
    );
  } else {
    items.push(
      { href: "/patient", label: "My appointments", icon: "appointments" },
      { href: "/patient/messages", label: "Messages", icon: "messages", badge: opts.unread },
    );
  }
  return items;
}
