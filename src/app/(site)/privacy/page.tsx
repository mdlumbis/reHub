import { ContentPage } from "@/components/ui/ContentPage";

export const metadata = { title: "Privacy policy · reHUB" };

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy policy"
      intro="We collect only what's needed to connect you with rehabilitation care, in line with the Data Privacy Act of 2012 (RA 10173)."
      sections={[
        { heading: "What we collect", body: <p>Your name, contact details, city and login. Patients: the valid ID type and number given at sign-up, bookings and messages. Providers: professional details, PRC licence, clinic address and uploaded photos.</p> },
        { heading: "Who can see it", body: <p>Your ID number and PRC ID photo are visible only to you and reHUB reviewers. Providers see the name, mobile number and reason you give when you book with them. Only verified providers appear in public search.</p> },
        { heading: "Referrals", body: <p>A referral shares the patient&apos;s name, age, sex and the seven clinical fields with the receiving provider. Providers should share only what is needed for continued care.</p> },
        { heading: "Your rights", body: <p>You can view and update your details at any time, and ask us to correct or delete your data.</p> },
      ]}
    />
  );
}
