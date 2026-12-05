"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

const MAX_BYTES = 3 * 1024 * 1024;

/**
 * Uploads an image straight from the browser to Supabase Storage (bucket policies only allow
 * writing inside the user's own folder), then hands the result to a server action.
 */
export function ImageUpload({
  bucket,
  prefix,
  onUploaded,
  label,
  children,
}: {
  bucket: "avatars" | "prc-ids";
  prefix: string;
  /** avatars: receives the public URL. prc-ids: receives the object path. */
  onUploaded: (value: string) => Promise<{ error?: string } | undefined>;
  label: string;
  children?: React.ReactNode;
}) {
  const input = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function upload(file: File) {
    setError(null);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || (bucket === "prc-ids" && file.type === "image/webp")) {
      setError("Use a JPG or PNG image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("That file is over 3 MB.");
      return;
    }
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setBusy(false);
      setError("Your session expired. Log in again.");
      return;
    }
    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const path = `${user.id}/${prefix}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type });
    if (upErr) {
      setBusy(false);
      setError("Upload failed. Please try again.");
      return;
    }
    const value = bucket === "avatars" ? supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl : path;
    const res = await onUploaded(value);
    setBusy(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    startTransition(() => router.refresh());
  }

  return (
    <div>
      {children}
      <input
        ref={input}
        type="file"
        accept={bucket === "avatars" ? "image/jpeg,image/png,image/webp" : "image/jpeg,image/png"}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f);
          e.target.value = "";
        }}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-line bg-white px-3 text-sm font-semibold text-brand hover:border-brand disabled:opacity-60"
      >
        <Upload className="h-4 w-4" /> {busy ? "Uploading…" : label}
      </button>
      {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
    </div>
  );
}
