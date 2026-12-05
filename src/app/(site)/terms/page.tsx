import { ContentPage } from "@/components/ui/ContentPage";

export const metadata = { title: "Terms of use · reHUB" };

export default function TermsPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Terms of use"
      intro="reHUB is a master's school project. It is a prototype and not a licensed healthcare service."
      sections={[
        { heading: "Not medical advice", body: <p>reHUB helps you find and contact rehabilitation providers. It does not diagnose or treat. In an emergency, go to the nearest hospital or call 911.</p> },
        { heading: "Accounts", body: <p>Keep your login private and give accurate information. Providers must hold a valid PRC licence for the profession they list.</p> },
        { heading: "Fees", body: <p>Fees shown are starting fees set by each provider. The final amount is agreed between you and the provider on the day of treatment.</p> },
        { heading: "Bookings and cancellations", body: <p>Patients can cancel online up to 2 hours before an appointment. Providers can cancel any time before it starts and must give a reason.</p> },
        { heading: "Acceptable use", body: <p>Don&apos;t misuse messaging, impersonate others, or upload content you don&apos;t have the right to share.</p> },
      ]}
    />
  );
}
