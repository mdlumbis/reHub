import Image from "next/image";
import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";

// Soft backgrounds that match the theme (DiceBear wants hex without '#').
const BACKGROUNDS = ["d4e6e0", "dbe7f0", "efe6dc", "e6f0ec"];

/**
 * Illustrated placeholder (DiceBear "Notionists", CC0) for people without a photo.
 * Same name -> same face, so it stays stable across pages.
 */
function placeholderAvatar(seed: string) {
  return createAvatar(notionists, {
    seed,
    backgroundColor: BACKGROUNDS,
    backgroundType: ["solid"],
    gestureProbability: 0,
    bodyIconProbability: 0,
    glassesProbability: 20,
    glasses: ["variant03", "variant08", "variant11"],
    lips: ["variant03", "variant05", "variant09", "variant14", "variant17", "variant21", "variant22"],
    beardProbability: 10,
    beard: ["variant01", "variant02"],
  }).toDataUri();
}

/** Profile photo if there is one, otherwise an illustrated avatar. `shape`: round in lists, square on profiles. */
export function Avatar({
  photoUrl,
  firstName,
  lastName,
  size,
  shape = "circle",
  className = "",
}: {
  photoUrl?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size: number;
  shape?: "circle" | "square";
  className?: string;
}) {
  const radius = shape === "circle" ? "rounded-full" : "rounded-2xl";
  const alt = [firstName, lastName].filter(Boolean).join(" ");
  const src = photoUrl || placeholderAvatar(alt || "reHUB");

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      // Uploaded photos (Supabase Storage), local SVGs and data URIs are served as-is.
      unoptimized
      className={`${radius} shrink-0 bg-brand-soft object-cover ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
