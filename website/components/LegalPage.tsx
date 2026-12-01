export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14">
      <div className="cw-card rounded-3xl p-7 sm:p-10">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted">Legal &amp; Compliance</span>
        <h1 className="mt-1.5 text-3xl font-extrabold text-fg sm:text-4xl">{title}</h1>
        <div className="mt-1.5 text-xs font-medium text-muted">{updated}</div>
        <div className="legal mt-7 border-t border-border pt-6">{children}</div>
      </div>
    </div>
  );
}
