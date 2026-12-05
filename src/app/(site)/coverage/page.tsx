import Link from "next/link";
import { BadgeCheck, FileCheck2, HandHeart, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCoverageOptions, type CoverageOption } from "@/lib/directory";
import { PHILHEALTH_PACKAGES } from "@/lib/constants";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = { title: "Coverage · reHUB" };

const ASSISTANCE: Record<string, string> = {
  "guarantee-letter":
    "A letter from a government office, hospital, legislator or charity promising to pay part of your bill. Bring the original to your first visit.",
  dswd: "Financial assistance from the Department of Social Welfare and Development, usually processed with a social worker before treatment.",
};

const STEPS = [
  { icon: ShieldCheck, title: "Tell us how you'll pay", body: "Filter search by PhilHealth package, assistance or HMO." },
  { icon: BadgeCheck, title: "See who accepts it", body: "Every provider lists the coverage they accept, checked by reHUB." },
  { icon: FileCheck2, title: "Choose it when you book", body: "The clinic prepares the paperwork before you arrive." },
];

export default async function CoveragePage() {
  const options = await getCoverageOptions();
  const counts = await providerCounts();
  const group = (kind: CoverageOption["kind"]) => options.filter((o) => o.kind === kind);
  const href = (slug: string) => `/search?coverage=${slug}`;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-12 lg:px-14">
      <p className="text-xs font-semibold tracking-[0.15em] text-brand uppercase">Coverage</p>
      <h1 className="mt-2 max-w-2xl text-4xl font-semibold tracking-tight text-ink">Find rehabilitation care your coverage pays for</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">
        reHUB matches you with providers who accept PhilHealth packages, guarantee letters, DSWD assistance and the major HMOs.
      </p>

      <ol className="mt-10 grid gap-4 sm:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="rounded-2xl border border-line bg-white p-6">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-soft text-brand">
              <s.icon className="h-5 w-5" />
            </span>
            <p className="mt-4 font-semibold text-ink">
              {i + 1}. {s.title}
            </p>
            <p className="mt-1 text-sm text-muted">{s.body}</p>
          </li>
        ))}
      </ol>

      <Section title="PhilHealth packages" subtitle="Accredited providers can claim these packages on your behalf. Ask the clinic about requirements before your first visit.">
        <div className="grid gap-4 md:grid-cols-3">
          {group("philhealth_package").map((o) => (
            <Option
              key={o.id}
              title={o.name}
              body={PHILHEALTH_PACKAGES.find((p) => p.slug === o.slug)?.blurb}
              count={counts.get(o.id) ?? 0}
              href={href(o.slug)}
            />
          ))}
        </div>
      </Section>

      <Section title="Assistance" subtitle="Help with costs from government and charitable sources.">
        <div className="grid gap-4 md:grid-cols-2">
          {group("assistance").map((o) => (
            <Option key={o.id} title={o.name} body={ASSISTANCE[o.slug]} count={counts.get(o.id) ?? 0} href={href(o.slug)} icon />
          ))}
        </div>
      </Section>

      <Section title="HMOs" subtitle="Bring your HMO card and a valid ID. Some HMOs need a letter of authorization (LOA) before therapy sessions.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {group("hmo").map((o) => (
            <Link key={o.id} href={href(o.slug)} className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3.5 hover:border-brand">
              <span className="font-medium text-ink">{o.name}</span>
              <span className="text-sm text-muted">{plural(counts.get(o.id) ?? 0)}</span>
            </Link>
          ))}
        </div>
      </Section>

      <p className="mt-12 rounded-2xl bg-brand-soft p-6 text-sm text-ink">
        All fees on reHUB are starting fees. The final amount, and how much your coverage pays, is set on the day of treatment
        and depends on the management given. Confirm with the clinic if you&apos;re unsure.
      </p>
    </main>
  );
}

async function providerCounts() {
  const counts = new Map<number, number>();
  if (!isSupabaseConfigured) return counts;
  const supabase = await createClient();
  const [{ data: verified }, { data: rows }] = await Promise.all([
    supabase.from("public_providers").select("id"),
    supabase.from("provider_coverage").select("provider_id, coverage_id"),
  ]);
  const ok = new Set((verified ?? []).map((v) => v.id));
  for (const r of rows ?? []) if (ok.has(r.provider_id)) counts.set(r.coverage_id, (counts.get(r.coverage_id) ?? 0) + 1);
  return counts;
}

const plural = (n: number) => `${n} provider${n === 1 ? "" : "s"}`;

function Section({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <section className="mt-14">
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      <p className="mt-1 max-w-2xl text-muted">{subtitle}</p>
      <div className="mt-6">{children}</div>
    </section>
  );
}

function Option({ title, body, count, href, icon }: { title: string; body?: string; count: number; href: string; icon?: boolean }) {
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white p-6">
      {icon && <HandHeart className="mb-3 h-6 w-6 text-brand" />}
      <p className="font-semibold text-ink">{title}</p>
      {body && <p className="mt-2 flex-1 text-sm text-muted">{body}</p>}
      <Link href={href} className="mt-4 text-sm font-semibold text-brand hover:underline">
        {count ? `See ${plural(count)}` : "Search providers"} →
      </Link>
    </div>
  );
}
