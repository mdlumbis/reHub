import Link from "next/link";
import { MapPin, MessageSquare, Search, Send, UserSearch } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState, PageHeader, Pill, smallButton } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { searchProviders } from "@/lib/directory";
import { getProviderContext } from "@/lib/provider";
import { PROFESSIONS } from "@/lib/options";
import { formatKm, providerName, shortCity } from "@/lib/format";
import { startConversation } from "@/lib/messages-actions";

export const metadata = { title: "Find a colleague · reHUB" };

const PLURAL: Record<string, string> = {
  Physiatrist: "Physiatrists",
  "Physical therapist": "Physical therapists",
  "Occupational therapist": "Occupational therapists",
  "Speech-language pathologist": "Speech-language pathologists",
};

export default async function ColleaguesPage({ searchParams }: PageProps<"/provider/colleagues">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const profession = typeof sp.profession === "string" && PROFESSIONS.includes(sp.profession) ? sp.profession : "";
  const { profile } = await getProviderContext();
  const supabase = await createClient();
  const { data: me } = await supabase.from("profiles").select("location").eq("id", profile.id).single();

  const results = (
    await searchProviders({ query: q || null, location: me?.location ?? null, professions: profession ? [profession] : undefined })
  ).filter((r) => r.provider_id !== profile.id);

  const chip = (value: string, label: string) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (value) params.set("profession", value);
    const active = value === profession;
    return (
      <Link
        key={label}
        href={`/provider/colleagues?${params}`}
        className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${active ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        title="Find a colleague"
        subtitle="Search verified physiatrists and therapists on reHUB to refer a patient or coordinate care."
      />

      <form className="mt-8 flex max-w-xl items-center gap-2 rounded-lg border border-line bg-white px-3.5">
        <Search className="h-4 w-4 text-muted" />
        <input name="q" defaultValue={q} placeholder="Name, specialization or service" className="h-12 flex-1 bg-transparent outline-none" />
        {profession && <input type="hidden" name="profession" value={profession} />}
      </form>
      <div className="mt-4 flex flex-wrap gap-2">
        {chip("", "Everyone")}
        {PROFESSIONS.map((p) => chip(p, PLURAL[p]))}
      </div>
      {me?.location && <p className="mt-3 text-xs text-muted">Sorted by distance from {shortCity(me.location)}.</p>}

      <div className="mt-6">
        {results.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((c) => (
              <li key={c.provider_id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
                <div className="flex gap-3">
                  <Avatar photoUrl={c.photo_url} firstName={c.first_name} lastName={c.last_name} size={48} />
                  <div className="min-w-0">
                    <Link href={`/providers/${c.username}`} className="font-semibold text-ink hover:text-brand">
                      {providerName(c)}
                      {c.credentials ? `, ${c.credentials}` : ""}
                    </Link>
                    <div className="mt-1"><Pill tone="brand">{c.profession}</Pill></div>
                  </div>
                </div>
                {c.headline && <p className="mt-3 line-clamp-2 text-sm text-body">{c.headline}</p>}
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted">
                  <MapPin className="h-3.5 w-3.5" />
                  {[c.clinic_name, shortCity(c.clinic_location), formatKm(c.distance_km)].filter(Boolean).join(" · ") || "Online or home visits"}
                </p>
                <div className="mt-4 flex gap-2 pt-1">
                  <Link href={`/provider/referrals/new?to=${c.provider_id}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-hover">
                    <Send className="h-3.5 w-3.5" /> Refer a patient
                  </Link>
                  <form action={startConversation.bind(null, c.provider_id)}>
                    <button className={smallButton}>
                      <MessageSquare className="h-3.5 w-3.5" /> Message
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<UserSearch className="h-6 w-6" />} title="No colleagues found" body="Try a different name or profession." />
        )}
      </div>
    </main>
  );
}
