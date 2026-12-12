import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { getUnreadMessageCount } from "@/lib/provider";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { userMenuItems } from "@/lib/user-menu";
import { UserMenu } from "./UserMenu";
import { Logo } from "./Logo";
import { NavLinks } from "./NavLinks";

/** Public/patient top navigation. Shows log in / sign up, or the signed-in user. */
export async function MainNav() {
  const profile = await getCurrentProfile();
  const name = profile?.full_name || profile?.email?.split("@")[0] || "";
  const inbox = profile?.role === "provider" ? "/provider/inbox" : "/patient/messages";
  const unread = profile ? await getUnreadMessageCount() : 0;
  let photoUrl: string | null = null;
  if (profile?.role === "provider") {
    const supabase = await createClient();
    const { data } = await supabase.from("provider_details").select("photo_url").eq("profile_id", profile.id).single();
    photoUrl = data?.photo_url ?? null;
  }

  return (
    <header className="border-b border-line bg-white">
      <div className="mx-auto flex h-[88px] max-w-7xl items-center justify-between gap-6 px-6 lg:px-14">
        <Logo />
        <NavLinks />
        {profile ? (
          <div className="flex items-center gap-4">
            <Link href={inbox} className="relative text-muted hover:text-ink" aria-label={`Messages${unread ? `, ${unread} unread` : ""}`}>
              <MessageSquare className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute -top-2 -right-2.5 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] leading-4 font-semibold text-white">
                  {unread}
                </span>
              )}
            </Link>
            <UserMenu
              name={name}
              email={profile.email}
              firstName={profile.first_name}
              lastName={profile.last_name}
              photoUrl={photoUrl}
              isAdmin={profile.is_admin}
              items={userMenuItems(profile, { unread })}
            />
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <Link href="/login" className="text-sm font-medium uppercase text-ink hover:text-brand">
              Log in
            </Link>
            <Link
              href="/get-started?intent=register"
              className="rounded-lg border border-line bg-white px-5 py-3 text-sm font-semibold uppercase text-ink hover:border-brand hover:text-brand"
            >
              Sign up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
