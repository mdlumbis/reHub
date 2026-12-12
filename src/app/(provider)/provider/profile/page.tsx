import Link from "next/link";
import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { ImageUpload } from "@/components/provider/ImageUpload";
import { Card, PageHeader, Pill, secondaryButton } from "@/components/provider/ui";
import { createClient } from "@/lib/supabase/server";
import { getProviderContext } from "@/lib/provider";
import type { EducationEntry } from "@/lib/types";
import { ProfileForm } from "./ProfileForm";
import { Clinics, type ClinicLink } from "./ClinicForm";
import { setPhoto, setPrcId } from "./actions";

export const metadata = { title: "My profile · reHUB" };

type Status = "pending" | "verified" | "rejected" | null;

export default async function ProviderProfilePage() {
  const { profile } = await getProviderContext();
  const supabase = await createClient();

  const [{ data: p }, { data: d }, { data: links }] = await Promise.all([
    supabase
      .from("profiles")
      .select("first_name, middle_name, last_name, contact_number, location, username")
      .eq("id", profile.id)
      .single(),
    supabase.from("provider_details").select("*").eq("profile_id", profile.id).single(),
    supabase
      .from("provider_clinics")
      .select("schedule_text, visit_modes, is_primary, clinics(id, name, street_address, location, phone, address_verified, created_by)")
      .eq("provider_id", profile.id)
      .order("is_primary", { ascending: false }),
  ]);

  const { count: serviceCount } = await supabase
    .from("services")
    .select("id", { count: "exact", head: true })
    .eq("provider_id", profile.id)
    .eq("is_active", true);

  const prcUrl = d?.prc_id_path
    ? (await supabase.storage.from("prc-ids").createSignedUrl(d.prc_id_path, 600)).data?.signedUrl ?? null
    : null;

  type LinkRow = {
    schedule_text: string | null;
    visit_modes: string[];
    is_primary: boolean;
    clinics: Omit<ClinicLink, "schedule_text" | "visit_modes" | "is_primary" | "is_owner"> & { created_by: string | null };
  };
  const clinics: ClinicLink[] = ((links ?? []) as unknown as LinkRow[])
    .filter((l) => l.clinics)
    .map(({ clinics: c, ...l }) => ({ ...c, ...l, is_owner: c.created_by === profile.id }));

  const verified = d?.verification_status === "verified";
  const contact = p?.contact_number?.replace(/^\+63/, "0") ?? "";

  // Checklist shown at the top until the profile is complete.
  const todo = [
    !d?.photo_url && "Add a profile photo",
    !d?.headline && "Write a short introduction",
    !clinics.length && "Add where you practise",
    !d?.prc_id_path && "Upload your PRC ID",
    !serviceCount && "Add services and fees (Fees & coverage)",
  ].filter(Boolean) as string[];

  return (
    <main className="w-full max-w-[1200px] px-6 py-10 lg:px-10">
      <PageHeader
        eyebrow="My practice"
        title="My reHUB profile"
        subtitle="This is what patients see when they find you in search."
        actions={
          verified && p?.username ? (
            <Link href={`/providers/${p.username}`} className={secondaryButton} target="_blank">
              <ExternalLink className="h-4 w-4" /> Preview as patient
            </Link>
          ) : undefined
        }
      />

      {d?.verification_status === "rejected" && d.verification_note && (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-5">
          <p className="font-semibold text-ink">Verification needs your attention</p>
          <p className="mt-1 text-sm text-body">{d.verification_note}</p>
          <p className="mt-1 text-sm text-muted">Fix this below; reHUB will review your profile again.</p>
        </div>
      )}
      {!verified && (
        <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <p className="font-semibold text-ink">Your profile isn&apos;t visible to patients yet</p>
          <p className="mt-1 text-sm text-body">
            You can already use reHUB. Patients find you in search once your profile is complete and reHUB has verified
            your PRC licence and clinic address.
          </p>
          {todo.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {todo.map((t, i) => (
                <li key={t} className="flex items-center gap-2 rounded-full bg-white px-3 py-1 text-sm text-ink ring-1 ring-amber-200">
                  <span className="text-xs font-semibold text-amber-700">{i + 1}</span> {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <ProfileForm
            isPhysiatrist={d?.profession === "Physiatrist"}
            initial={{
              first_name: p?.first_name ?? "",
              middle_name: p?.middle_name ?? "",
              last_name: p?.last_name ?? "",
              contact_number: contact,
              location: p?.location ?? "",
              headline: d?.headline ?? "",
              about: d?.about ?? "",
              credentials: d?.credentials ?? "",
              years_experience: d?.years_experience?.toString() ?? "",
              specializations: d?.specializations ?? [],
              visit_modes: d?.visit_modes ?? ["in_person"],
              prc_license_number: d?.prc_license_number ?? "",
              prc_expiry: d?.prc_expiry ?? "",
              education: (d?.education as EducationEntry[]) ?? [],
            }}
          />
          <Card title="Where you practise" subtitle="Clinics and hospitals patients can visit you at.">
            <Clinics clinics={clinics} />
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card title="Profile photo">
            <ImageUpload bucket="avatars" prefix="photo" onUploaded={setPhoto} label={d?.photo_url ? "Change photo" : "Upload photo"}>
              <div className="flex justify-center">
                <Avatar photoUrl={d?.photo_url} firstName={p?.first_name} lastName={p?.last_name} size={140} shape="square" />
              </div>
              <p className="mt-3 text-center text-xs text-muted">2x2 ID photo, plain background · JPG or PNG · max 3 MB</p>
            </ImageUpload>
          </Card>

          <Card title="Verification" subtitle="Required before your profile goes public.">
            <dl className="flex flex-col gap-3 text-sm">
              <StatusRow label="PRC licence" status={(d?.prc_status as Status) ?? "pending"} detail={d?.prc_license_number} />
              {d?.profession === "Physiatrist" && <StatusRow label="PARM fellowship" status={d?.parm_status as Status} />}
              <StatusRow
                label="Clinic address"
                status={clinics.length ? (clinics.some((c) => c.address_verified) ? "verified" : "pending") : null}
              />
              <StatusRow label="PhilHealth accreditation" status={d?.philhealth_status as Status} optional />
            </dl>
            <div className="mt-5 border-t border-line pt-5">
              <p className="text-sm font-medium text-ink">Front of your PRC ID</p>
              <ImageUpload bucket="prc-ids" prefix="prc" onUploaded={setPrcId} label={prcUrl ? "Replace photo" : "Upload PRC ID"}>
                {prcUrl ? (
                  <Image src={prcUrl} alt="Your PRC ID" width={272} height={170} unoptimized className="mt-2 w-full rounded-lg border border-line object-cover" />
                ) : (
                  <p className="mt-1 text-xs text-muted">Clear photo, all four corners visible, no glare. Only you and reHUB reviewers can see it.</p>
                )}
              </ImageUpload>
            </div>
          </Card>
        </aside>
      </div>
    </main>
  );
}

function StatusRow({ label, status, detail, optional }: { label: string; status: Status; detail?: string | null; optional?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd>
        {status === "verified" ? (
          <Pill tone="green">Verified{detail ? ` · ${detail}` : ""}</Pill>
        ) : status === "rejected" ? (
          <Pill tone="red">Rejected</Pill>
        ) : status === "pending" ? (
          <Pill tone="amber">Under review</Pill>
        ) : (
          <Pill>{optional ? "Optional" : "Not submitted"}</Pill>
        )}
      </dd>
    </div>
  );
}
