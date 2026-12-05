import { PageHeader } from "@/components/provider/ui";
import { InboxPage } from "@/components/messages/InboxPage";

export const metadata = { title: "Inbox · reHUB" };

const HINT = "Message a colleague from Find a colleague or a referral, or a patient from your Patients list.";

export default async function ProviderInbox({ searchParams }: PageProps<"/provider/inbox">) {
  const { error } = await searchParams;
  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader title="Inbox" subtitle="Messages with patients and colleagues. Referrals live under My referrals." />
      <div className="mt-8">
        <InboxPage base="/provider/inbox" emptyHint={HINT} error={!!error} />
      </div>
    </main>
  );
}
