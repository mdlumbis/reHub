import Link from "next/link";
import { ContentPage } from "@/components/ui/ContentPage";

export const metadata = { title: "Help centre · reHUB" };

export default function HelpPage() {
  return (
    <ContentPage
      eyebrow="Help centre"
      title="How can we help?"
      intro="Answers to common questions for patients and providers."
      sections={[
        {
          heading: "Booking an appointment",
          body: (
            <>
              <p>
                <Link href="/search" className="text-brand underline">Search</Link> by name, specialization or service, pick a time on
                the provider&apos;s profile, choose how you&apos;ll pay, and confirm. You need a free patient account to book.
              </p>
              <p>You can change the date, time, visit type and service on the booking page before you confirm.</p>
            </>
          ),
        },
        {
          heading: "Cancelling",
          body: (
            <p>
              Open the appointment from <Link href="/patient" className="text-brand underline">My appointments</Link> and choose
              Cancel. Online cancellation closes 2 hours before the start time; after that, call the clinic.
            </p>
          ),
        },
        {
          heading: "Fees and coverage",
          body: (
            <p>
              Every fee on reHUB is a starting fee. The final amount is set on the day of treatment. See{" "}
              <Link href="/coverage" className="text-brand underline">Coverage</Link> for PhilHealth packages, assistance and HMOs.
            </p>
          ),
        },
        {
          heading: "Messaging a provider",
          body: <p>Use Message on a provider&apos;s profile or on your appointment. Don&apos;t send ID numbers, passwords or card details.</p>,
        },
        {
          heading: "For providers: getting verified",
          body: (
            <p>
              Complete My profile (photo, introduction, clinic, PRC licence and a photo of your PRC ID) and set your fees and coverage.
              reHUB checks your PRC licence and clinic address; once verified, patients can find and book you.
            </p>
          ),
        },
        {
          heading: "For providers: referrals",
          body: (
            <p>
              Send a referral in the 7-field reHUB format to a profession or a specific colleague. Recipients accept or decline
              from My referrals; accepting adds the patient to their patient list.
            </p>
          ),
        },
      ]}
    />
  );
}
