import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { MapPin } from "lucide-react";
import { inr } from "@/lib/constants";
import { StorageImage } from "./StorageImage";

type P = { id: string; name: string; price: number; image_url: string | null; category: string; state: string | null; district: string | null; stock: number };
export function ProductCard({ p }: { p: P }) {
  return (
    <Link to="/products/$id" params={{ id: p.id }} className="group overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5">
      <StorageImage path={p.image_url} alt={p.name} className="aspect-[4/3] w-full" />
      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-accent">{p.category}</p>
        <h3 className="mt-1 font-sans text-lg font-semibold group-hover:text-primary">{p.name}</h3>
        <div className="mt-2 flex items-center justify-between">
          <span className="text-lg font-bold text-primary">{inr(p.price)}</span>
          {p.stock === 0 ? <span className="text-sm text-destructive">Out of stock</span> : null}
        </div>
        {p.state && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{[p.district, p.state].filter(Boolean).join(", ")}</p>}
      </div>
    </Link>
  );
}
type S = { id: string; title: string; rate: number | null; rate_unit: string | null; image_url: string | null; category: string; state: string | null; district: string | null };
export function ServiceCard({ s }: { s: S }) {
  return (
    <Link to="/services/$id" params={{ id: s.id }} className="group overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5">
      <StorageImage path={s.image_url} alt={s.title} className="aspect-[4/3] w-full" />
      <div className="p-4">
        <p className="text-xs uppercase tracking-wide text-accent">{s.category}</p>
        <h3 className="mt-1 font-sans text-lg font-semibold group-hover:text-primary">{s.title}</h3>
        {s.rate != null && <p className="mt-2 font-bold text-primary">{inr(s.rate)} <span className="text-sm font-normal text-muted-foreground">{s.rate_unit}</span></p>}
        {s.state && <p className="mt-1 flex items-center gap-1 text-sm text-muted-foreground"><MapPin className="h-3.5 w-3.5" />{[s.district, s.state].filter(Boolean).join(", ")}</p>}
      </div>
    </Link>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed p-10 text-center text-muted-foreground">{children}</div>;
}
