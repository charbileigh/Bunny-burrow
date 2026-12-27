import bunny from "@/assets/bunny.webp.asset.json";
import { companion } from "@/lib/burrow/catalog";
import { cn } from "@/lib/utils";

export function Bunny({
  index,
  className,
  eager = false,
}: {
  index: number;
  className?: string;
  eager?: boolean;
}) {
  const info = companion(index);
  return (
    <img
      src={bunny.url}
      alt={`${info.name}, a ${info.colour} bunny`}
      width={559}
      height={720}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : "auto"}
      draggable={false}
      className={cn("select-none object-contain", className)}
      style={{ filter: info.filter }}
    />
  );
}

export function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-3xl border bg-card p-5 shadow-soft sm:p-6", className)}>{children}</section>
  );
}

export function PageHeader({ eyebrow, title, note }: { eyebrow: string; title: string; note?: string }) {
  return (
    <header className="mb-6">
      <p className="eyebrow">{eyebrow}</p>
      <h1 className="mt-1 text-3xl font-medium sm:text-4xl">{title}</h1>
      {note ? <p className="mt-2 max-w-xl text-sm text-muted-foreground">{note}</p> : null}
    </header>
  );
}
