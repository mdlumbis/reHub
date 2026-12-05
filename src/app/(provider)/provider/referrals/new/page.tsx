import { PageHeader } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { getCoverageOptions, searchProviders } from "@/lib/directory";
import { ageFrom, getPatientRecords, getProviderContext } from "@/lib/provider";
import { formatKm, formatLongDate, now, providerName, shortCity } from "@/lib/format";
import { ReferralForm, VALIDITY, type ReferralValues } from "./ReferralForm";

export const metadata = { title: "Send a referral · reHUB" };

export default async function NewReferralPage({ searchParams }: PageProps<"/provider/referrals/new">) {
  const sp = await searchParams;
  const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const { profile, details } = await getProviderContext();
  const supabase = await createClient();

  const [{ data: me }, records, coverage] = await Promise.all([
    supabase.from("profiles").select("location").eq("id", profile.id).single(),
    getPatientRecords(profile.id),
    getCoverageOptions(),
  ]);
  const colleagues = (await searchProviders({ location: me?.location ?? null })).filter((c) => c.provider_id !== profile.id);

  // Editing a draft?
  let initial: ReferralValues = {
    patient_record_id: one("patient"),
    to_profession: "",
    to_provider_id: "",
    diagnosis: "",
    problem_list: "",
    goals: "",
    precautions: "",
    recommended_program: "",
    validity: VALIDITY[1],
    follow_up: "",
    coverage_ids: [],
  };
  const to = colleagues.find((c) => c.provider_id === one("to"));
  if (to) initial = { ...initial, to_profession: to.profession, to_provider_id: to.provider_id };

  if (one("draft")) {
    const { data: d } = await supabase
      .from("referrals")
      .select("*")
      .eq("id", one("draft"))
      .eq("from_provider_id", profile.id)
      .eq("status", "draft")
      .maybeSingle();
    if (d) {
      initial = {
        id: d.id,
        patient_record_id: d.patient_record_id,
        to_profession: d.to_profession,
        to_provider_id: d.to_provider_id ?? "",
        diagnosis: d.diagnosis === "(not yet filled in)" ? "" : d.diagnosis,
        problem_list: d.problem_list ?? "",
        goals: d.goals ?? "",
        precautions: d.precautions ?? "",
        recommended_program: d.recommended_program ?? "",
        validity: d.validity,
        follow_up: d.follow_up ?? "",
        coverage_ids: d.coverage_ids ?? [],
      };
    }
  }

  const { data: prc } = await supabase.from("provider_details").select("prc_license_number").eq("profile_id", profile.id).single();
  const fromName = providerName({ first_name: profile.first_name ?? "", last_name: profile.last_name ?? "", profession: details?.profession });

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        eyebrow="Connected clinical care"
        title={initial.id ? "Edit draft referral" : "Send a referral"}
        subtitle="Physician to allied medical professional. All seven fields travel with the patient."
      />
      <div className="mt-8">
        <ReferralForm
          initial={initial}
          patients={records.map((r) => ({ id: r.id, full_name: r.full_name, mrn: r.mrn, age: ageFrom(r.birth_date), sex: r.sex }))}
          colleagues={colleagues.map((c) => ({
            id: c.provider_id,
            name: providerName(c),
            profession: c.profession,
            place: [c.clinic_name ?? shortCity(c.clinic_location), formatKm(c.distance_km)].filter(Boolean).join(" · "),
          }))}
          coverage={coverage.map((c) => ({ id: c.id, name: c.name }))}
          fromName={fromName}
          fromLine={[details?.profession, prc?.prc_license_number && `PRC ${prc.prc_license_number}`].filter(Boolean).join(" · ")}
          today={formatLongDate(now())}
        />
      </div>
    </main>
  );
}
