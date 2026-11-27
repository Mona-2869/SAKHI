import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { SERVICE_CATEGORIES } from "@/lib/constants";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { Empty, ServiceCard } from "@/components/sakhi/Cards";

export const Route = createFileRoute("/services/")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Find Services – SAKHI" }, { name: "description", content: "Hire skilled women from Self-Help Groups." }, { property: "og:title", content: "Find Services – SAKHI" }, { property: "og:description", content: "Hire skilled women from Self-Help Groups." }] }),
  component: Services,
});

function Services() {
  const [q, setQ] = useState(""); const [cat, setCat] = useState("all"); const [state, setState] = useState("all");
  const { data, isLoading } = useQuery({
    queryKey: ["services", q, cat, state],
    queryFn: async () => {
      let r = supabase.from("services").select("*").eq("status", "published");
      if (q) r = r.ilike("title", `%${q}%`);
      if (cat !== "all") r = r.eq("category", cat);
      if (state !== "all") r = r.eq("state", state);
      const { data, error } = await r.order("created_at", { ascending: false }).limit(60); if (error) throw error; return data;
    },
  });
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl text-primary">Find services</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-4">
        <Input placeholder="Search services" value={q} onChange={(e) => setQ(e.target.value)} className="md:col-span-2" />
        <Select value={cat} onValueChange={setCat}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{SERVICE_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select>
        <StateSelect value={state} onChange={setState} allowAll />
      </div>
      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{data?.map((s) => <ServiceCard key={s.id} s={s} />)}</div>
      {!isLoading && data?.length === 0 && <Empty>No services match your search.</Empty>}
    </div>
  );
}
