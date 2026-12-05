/** Simple text page (help, terms, privacy). */
export function ContentPage({
  eyebrow,
  title,
  intro,
  sections,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: { heading: string; body: React.ReactNode }[];
}) {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
      <p className="text-xs font-semibold tracking-[0.15em] text-brand uppercase">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-semibold tracking-tight text-ink">{title}</h1>
      <p className="mt-4 text-lg text-muted">{intro}</p>
      <div className="mt-10 flex flex-col gap-8">
        {sections.map((s) => (
          <section key={s.heading}>
            <h2 className="text-xl font-semibold text-ink">{s.heading}</h2>
            <div className="mt-2 space-y-3 leading-relaxed text-body">{s.body}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
