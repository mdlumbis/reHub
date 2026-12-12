import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Hand,
  MessagesSquare,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { HeroBooking } from "@/components/home/HeroBooking";
import { HeroCarousel } from "@/components/home/HeroCarousel";
import { HeroTeam } from "@/components/home/HeroTeam";
import { HeroVisual } from "@/components/home/HeroVisual";
import { SearchBar } from "@/components/ui/SearchBar";
import { COVERAGE_OPTIONS, PHILHEALTH_PACKAGES, SPECIALTIES } from "@/lib/constants";
import { getHomeStats } from "@/lib/directory";

// Live counts on every visit.
export const dynamic = "force-dynamic";

const ICONS = {
  stethoscope: Stethoscope,
  activity: Activity,
  hand: Hand,
  messages: MessagesSquare,
};

export default async function HomePage() {
  const stats = await getHomeStats();
  const heroStats = [
    { value: stats.providers.toLocaleString("en-PH"), label: stats.providers === 1 ? "verified provider" : "verified providers" },
    { value: stats.clinics.toLocaleString("en-PH"), label: stats.clinics === 1 ? "rehab clinic" : "rehab clinics" },
    { value: "5 km", label: "radius ranking" },
    { value: stats.hmos.toLocaleString("en-PH"), label: stats.hmos === 1 ? "HMO accepted" : "HMOs accepted" },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-10 lg:px-14">
      {/* Hero */}
      <section className="rounded-3xl bg-brand-soft p-8 lg:p-9">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs tracking-wide text-brand uppercase">Care that meets you where you are</p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-ink lg:text-[42px]">
              Find your rehabilitation team
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              Clinics, physiatrists, physical and occupational therapists, and speech-language
              pathologists. The right support for your next step.
            </p>
          </div>
          <HeroCarousel
            labels={["Find care near you", "Your rehabilitation team", "Book with your coverage"]}
            slides={[<HeroVisual key="map" />, <HeroTeam key="team" />, <HeroBooking key="booking" />]}
          />
        </div>

        <div className="mt-7">
          <SearchBar />
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {heroStats.map((s) => (
            <div key={s.label} className="flex items-baseline gap-3">
              <dt className="sr-only">{s.label}</dt>
              <dd className="text-2xl font-semibold text-brand">{s.value}</dd>
              <span className="text-sm text-muted">{s.label}</span>
            </div>
          ))}
        </dl>
      </section>

      {/* Specialties */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold text-ink">Who do you need?</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SPECIALTIES.map((s) => {
            const Icon = ICONS[s.icon];
            return (
              <Link
                key={s.slug}
                href={`/search?specialty=${s.slug}`}
                className="flex min-h-44 flex-col rounded-2xl border border-line bg-white p-6 transition hover:border-brand"
              >
                <Icon className="h-7 w-7 text-brand" strokeWidth={1.5} />
                <span className="mt-5 font-semibold text-ink">{s.name}</span>
                <span className="mt-1 text-sm text-muted">{s.blurb}</span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* PhilHealth packages */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold text-ink">PhilHealth accredited packages</h2>
          <Link href="/coverage" className="flex items-center gap-1 text-sm text-brand hover:underline">
            Explore coverage <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          {PHILHEALTH_PACKAGES.map((p) => (
            <Link
              key={p.name}
              href={`/search?coverage=${p.slug}`}
              className="flex gap-4 rounded-2xl border border-line bg-white p-6 transition hover:border-brand"
            >
              <ShieldCheck className="h-6 w-6 shrink-0 text-brand" strokeWidth={1.5} />
              <div>
                <p className="font-semibold text-ink">{p.name}</p>
                <p className="mt-1 text-sm text-muted">{p.blurb}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Coverage chips */}
      <section className="mt-12">
        <h2 className="text-xl font-semibold text-ink">Find care with your coverage</h2>
        <p className="mt-4 text-sm text-muted">
          Search for providers who accept your HMO, guarantee letter or assistance program.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {COVERAGE_OPTIONS.map((c) => (
            <Link
              key={c.slug}
              href={`/search?coverage=${c.slug}`}
              className="rounded-full bg-brand-soft px-3 py-1.5 text-xs text-brand hover:bg-brand-mist"
            >
              {c.label}
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
