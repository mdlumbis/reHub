import Link from "next/link";
import Image from "next/image";

/** reHUB logo: mark + wordmark, with the tagline unless `compact`. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2" aria-label="reHUB home">
      <Image src="/logo-mark.svg" alt="" width={36} height={40} priority className="h-10 w-9" />
      <span className="flex flex-col leading-none">
        <span className="text-[26px] font-bold tracking-tight">
          <span className="text-logo-blue">re</span>
          <span className="bg-linear-to-r from-logo-teal to-logo-green bg-clip-text text-transparent">HUB</span>
        </span>
        {!compact && <span className="mt-0.5 text-[8.5px] font-semibold tracking-[0.18em] text-ink">YOUR REHAB NETWORK</span>}
      </span>
    </Link>
  );
}
