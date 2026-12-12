// Always render per request: shows the signed-in provider, counts and today's date.
export const dynamic = "force-dynamic";

import { ProviderSidebar } from "@/components/layout/ProviderSidebar";
import { getProviderContext, getReferralInbox, getUnreadMessageCount } from "@/lib/provider";

/** Provider workspace: sidebar + content. Access is restricted to providers in src/lib/supabase/proxy.ts. */
export default async function ProviderLayout({ children }: { children: React.ReactNode }) {
  const { profile, details, displayName } = await getProviderContext();
  const [inbox, unread] = await Promise.all([getReferralInbox(), getUnreadMessageCount()]);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <ProviderSidebar
        displayName={displayName}
        firstName={profile.first_name ?? ""}
        lastName={profile.last_name ?? ""}
        photoUrl={details?.photo_url ?? null}
        profession={details?.profession ?? "Provider"}
        verified={details?.verification_status === "verified"}
        counts={{ referrals: inbox.length, messages: unread }}
        email={profile.email}
        isAdmin={!!profile.is_admin}
      />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
