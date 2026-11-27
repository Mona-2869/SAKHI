import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { PRODUCT_CATEGORIES } from "@/lib/constants";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { Empty, ProductCard } from "@/components/sakhi/Cards";

export const Route = createFileRoute("/products/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Explore Products – SAKHI" }, { name: "description", content: "Handmade, traditional and regional products from women's SHGs." }, { property: "og:title", content: "Explore Products – SAKHI" }, { property: "og:description", content: "Handmade, traditional and regional products from women's SHGs." }] }),
  component: Products,
});

function Products() {
  const [q, setQ] = useState(""); const [cat, setCat] = useState("all"); const [state, setState] = useState("all");
  const [maxPrice, setMaxPrice] = useState(""); const [sort, setSort] = useState("new");
  const { data, isLoading } = useQuery({
    queryKey: ["products", q, cat, state, maxPrice, sort],
    queryFn: async () => {
      let r = supabase.from("products").select("*").eq("status", "published");
      if (q) r = r.ilike("name", `%${q}%`);
      if (cat !== "all") r = r.eq("category", cat);
      if (state !== "all") r = r.eq("state", state);
      if (maxPrice) r = r.lte("price", Number(maxPrice));
      r = sort === "low" ? r.order("price") : sort === "high" ? r.order("price", { ascending: false }) : r.order("created_at", { ascending: false });
      const { data, error } = await r.limit(60); if (error) throw error; return data;
    },
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl text-primary">Explore products</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-5">
        <Input placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} className="md:col-span-2" />
        <Select value={cat} onValueChange={setCat}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{PRODUCT_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
        <StateSelect value={state} onChange={setState} allowAll />
        <div className="flex gap-2">
          <Input type="number" placeholder="Max ₹" value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} />
          <Select value={sort} onValueChange={setSort}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="new">Newest</SelectItem><SelectItem value="low">Price ↑</SelectItem><SelectItem value="high">Price ↓</SelectItem></SelectContent></Select>
        </div>
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{data?.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      {!isLoading && data?.length === 0 && <Empty>No products match your search.</Empty>}
    </div>
  );
}
