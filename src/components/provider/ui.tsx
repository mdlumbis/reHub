import type { ReactNode } from "react";

/** Shared building blocks for provider workspace pages. */

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
      <div>
        {eyebrow && <p className="text-xs font-semibold tracking-[0.15em] text-brand uppercase">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-2 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-3">{actions}</div>}
    </div>
  );
}

export function Card({ title, subtitle, children, className = "", actions }: {
  title?: string;
  subtitle?: ReactNode;
  children: ReactNode;
  className?: string;
  actions?: ReactNode;
}) {
  return (
    <section className={`rounded-2xl border border-line bg-white p-6 ${className}`}>
      {(title || actions) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="text-xl font-semibold text-ink">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, body, children }: {
  icon: ReactNode;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">{icon}</span>
      <p className="mt-4 font-semibold text-ink">{title}</p>
      {body && <p className="mt-1 max-w-sm text-sm text-muted">{body}</p>}
      {children && <div className="mt-5 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}

const STATUS_TONE = {
  green: "bg-emerald-50 text-emerald-700",
  amber: "bg-amber-50 text-amber-700",
  red: "bg-red-50 text-red-700",
  brand: "bg-brand-soft text-brand",
  muted: "bg-canvas text-muted",
} as const;

export function Pill({ tone = "muted", children }: { tone?: keyof typeof STATUS_TONE; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${STATUS_TONE[tone]}`}>
      {children}
    </span>
  );
}

export const primaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-hover disabled:opacity-60";
export const secondaryButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-line bg-white px-5 font-semibold text-ink hover:border-brand disabled:opacity-60";
export const smallButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-line bg-white px-3 text-sm font-medium text-ink hover:border-brand disabled:opacity-60";
export const textareaClass =
  "w-full rounded-lg border border-line bg-white px-3.5 py-3 text-ink outline-none placeholder:text-muted/80 focus:border-brand focus:ring-2 focus:ring-brand/15 aria-[invalid=true]:border-red-400";
