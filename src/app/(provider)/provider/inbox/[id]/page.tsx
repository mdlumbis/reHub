import { PageHeader } from "@/components/provider/ui";
import { InboxPage } from "@/components/messages/InboxPage";

export const metadata = { title: "Inbox · reHUB" };

export default async function ProviderConversation({ params }: PageProps<"/provider/inbox/[id]">) {
  const { id } = await params;
  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader title="Inbox" subtitle="Messages with patients and colleagues. Referrals live under My referrals." />
      <div className="mt-8">
        <InboxPage base="/provider/inbox" id={id} emptyHint="" />
      </div>
    </main>
  );
}
