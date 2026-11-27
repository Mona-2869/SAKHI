import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { Empty } from "@/components/sakhi/Cards";

export const Route = createFileRoute("/shgs")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Self-Help Groups – SAKHI" }, { name: "description", content: "Browse approved women's Self-Help Groups across India." }, { property: "og:title", content: "Self-Help Groups – SAKHI" }, { property: "og:description", content: "Browse approved women's Self-Help Groups across India." }] }),
  component: Shgs,
});

function Shgs() {
  const { user, has } = useMe();
  const [q, setQ] = useState(""); const [state, setState] = useState("all");
  const { data, isLoading } = useQuery({
    queryKey: ["shgs", q, state],
    queryFn: async () => {
      let r = supabase.from("shgs").select("*").eq("status", "approved");
      if (q) r = r.ilike("name", `%${q}%`);
      if (state !== "all") r = r.eq("state", state);
      return (await r.order("name")).data ?? [];
    },
  });
  const join = async (shg_id: string) => {
    if (!user) return;
    const { error } = await supabase.from("shg_members").insert({ shg_id, user_id: user.id });
    if (error) toast.error(error.code === "23505" ? "You already requested to join this SHG" : error.message);
    else toast.success("Join request sent to the coordinator");
  };
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-4xl text-primary">Self-Help Groups</h1>
      <div className="mt-6 grid gap-3 md:grid-cols-3">
        <Input placeholder="Search SHGs" value={q} onChange={(e) => setQ(e.target.value)} className="md:col-span-2" />
        <StateSelect value={state} onChange={setState} allowAll />
      </div>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data?.map((s) => (
          <div key={s.id} className="rounded-2xl border bg-card p-6 shadow-soft">
            <h2 className="font-sans text-xl font-semibold">{s.name}</h2>
            <p className="text-sm text-accent">{[s.village, s.district, s.state].filter(Boolean).join(", ")}</p>
            <p className="mt-3 line-clamp-3 text-muted-foreground">{s.description}</p>
            {s.activities && <p className="mt-2 text-sm">Activities: {s.activities}</p>}
            {user && has("member") ? <Button size="sm" className="mt-4" onClick={() => join(s.id)}>Request to join</Button>
              : !user ? <Button size="sm" variant="outline" className="mt-4" asChild><Link to="/auth">Sign in to join</Link></Button> : null}
          </div>
        ))}
      </div>
      {!isLoading && data?.length === 0 && <Empty>No approved SHGs found yet.</Empty>}
    </div>
  );
}
