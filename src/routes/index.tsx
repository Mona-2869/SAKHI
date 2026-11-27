import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import hero from "@/assets/hero-shg.jpg";
import { ProductCard, ServiceCard } from "@/components/sakhi/Cards";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "SAKHI – Empowering Women, Strengthening SHGs" },
    { name: "description", content: "Buy handmade products and hire skilled women from Self-Help Groups across India." },
    { property: "og:title", content: "SAKHI – Empowering Women, Strengthening SHGs" },
    { property: "og:description", content: "Buy handmade products and hire skilled women from Self-Help Groups across India." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Home,
});

function Home() {
  const stats = useQuery({ queryKey: ["stats"], queryFn: async () => (await supabase.rpc("platform_stats")).data as Record<string, number> | null });
  const products = useQuery({ queryKey: ["home-products"], queryFn: async () => (await supabase.from("products").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(4)).data ?? [] });
  const services = useQuery({ queryKey: ["home-services"], queryFn: async () => (await supabase.from("services").select("*").eq("status", "published").order("created_at", { ascending: false }).limit(4)).data ?? [] });
  const s = stats.data;
  return (
    <div>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Smart Access · Knowledge · Help · Inclusion</p>
          <h1 className="mt-4 text-4xl leading-tight text-foreground md:text-6xl">Empowering Women. Building Stronger Communities.</h1>
          <p className="mt-5 text-lg text-muted-foreground">SAKHI helps women in Self-Help Groups sell their products, offer their skills and grow their businesses — and helps you buy directly from them.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button size="lg" asChild><Link to="/products">Explore Products</Link></Button>
            <Button size="lg" variant="outline" asChild><Link to="/services">Discover Services</Link></Button>
            <Button size="lg" variant="secondary" asChild><Link to="/auth">Join SAKHI</Link></Button>
          </div>
        </div>
        <img src={hero} alt="Women from a Self-Help Group showing handwoven textiles, baskets and pickles" width={1600} height={1104} className="rounded-3xl shadow-soft" />
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 text-center md:grid-cols-5">
          {([["shgs","Approved SHGs"],["members","Women members"],["products","Products listed"],["services","Services offered"],["states","States covered"]] as [string,string][]).map(([k,l]) => (
            <div key={k}><p className="font-display text-3xl text-primary">{s ? s[k] ?? 0 : "—"}</p><p className="text-sm text-muted-foreground">{l}</p></div>
          ))}
        </div>
        <p className="pb-4 text-center text-xs text-muted-foreground">Live counts from records on SAKHI.</p>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-3xl">How SAKHI works</h2>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[["1. Register","Create your profile as an SHG member or a buyer."],["2. List or browse","Members add products and services. Buyers search by state, category and price."],["3. Order and grow","Buyers order or send a hiring request. Members track orders and earnings."]].map(([t,d]) => (
            <div key={t} className="rounded-2xl bg-secondary p-6"><h3 className="text-xl text-secondary-foreground">{t}</h3><p className="mt-2 text-muted-foreground">{d}</p></div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4">
        <div className="flex items-end justify-between"><h2 className="text-3xl">New products</h2><Link to="/products" className="text-primary">See all →</Link></div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{products.data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        {products.data?.length === 0 && <p className="mt-4 text-muted-foreground">No products listed yet.</p>}
      </section>
      <section className="mx-auto max-w-6xl px-4 pt-16">
        <div className="flex items-end justify-between"><h2 className="text-3xl">Women's services</h2><Link to="/services" className="text-primary">See all →</Link></div>
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{services.data?.map((x) => <ServiceCard key={x.id} s={x} />)}</div>
        {services.data?.length === 0 && <p className="mt-4 text-muted-foreground">No services listed yet.</p>}
      </section>
    </div>
  );
}
