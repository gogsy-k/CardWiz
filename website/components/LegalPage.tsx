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
        <h1 className="text-3xl font-extrabold text-fg sm:text-4xl">{title}</h1>
        <div className="mt-1.5 text-xs font-medium text-muted">{updated}</div>
        <div className="legal mt-7 border-t border-border pt-6">{children}</div>
      </div>
    </div>
  );
}
