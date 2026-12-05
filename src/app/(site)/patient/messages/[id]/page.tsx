import { InboxPage } from "@/components/messages/InboxPage";

export const metadata = { title: "Messages · reHUB" };

export default async function PatientConversation({ params }: PageProps<"/patient/messages/[id]">) {
  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Messages</h1>
      <p className="mt-2 text-muted">Questions for your providers before or after a visit.</p>
      <div className="mt-8">
        <InboxPage base="/patient/messages" id={id} emptyHint="" />
      </div>
    </main>
  );
}
