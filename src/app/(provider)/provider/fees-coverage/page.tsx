import { PageHeader } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { getCoverageOptions } from "@/lib/directory";
import { getProviderContext } from "@/lib/provider";
import { providerName } from "@/lib/format";
import { FeesForm, type ServiceRow } from "./FeesForm";

export const metadata = { title: "Fees & coverage · reHUB" };

export default async function FeesCoveragePage() {
  const { profile, details } = await getProviderContext();
  const supabase = await createClient();
  const [{ data: services }, { data: accepted }, coverage] = await Promise.all([
    supabase
      .from("services")
      .select("id, name, duration_min, starting_fee, is_active")
      .eq("provider_id", profile.id)
      .order("sort_order")
      .order("created_at"),
    supabase.from("provider_coverage").select("coverage_id").eq("provider_id", profile.id),
    getCoverageOptions(),
  ]);

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        eyebrow="My practice"
        title="Fees & coverage"
        subtitle="Your services, starting fees, and the PhilHealth packages, assistance and HMOs you accept."
      />
      <div className="mt-8">
        <FeesForm
          services={((services ?? []) as ServiceRow[]).map((s) => ({ ...s, starting_fee: Number(s.starting_fee) }))}
          coverage={coverage}
          accepted={(accepted ?? []).map((a) => a.coverage_id)}
          previewName={providerName({ first_name: profile.first_name ?? "", last_name: profile.last_name ?? "", profession: details?.profession })}
        />
      </div>
    </main>
  );
}
