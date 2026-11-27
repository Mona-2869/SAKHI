import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { ROLE_LABELS, inr } from "@/lib/constants";
import { ProfileTab } from "@/components/dashboard/Profile";
import { ListingsTab } from "@/components/dashboard/Listings";
import { OrdersTab, RequestsTab } from "@/components/dashboard/Orders";
import { ManageShgsTab, MyShgTab } from "@/components/dashboard/Shg";
import { AdminTab } from "@/components/dashboard/Admin";

export const Route = createFileRoute("/_authenticated/dashboard")({
  validateSearch: (s: Record<string, unknown>) => ({ tab: typeof s["tab"] === "string" ? (s["tab"] as string) : undefined }),
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Dashboard – SAKHI" }, { name: "description", content: "Your SAKHI dashboard." }, { property: "og:title", content: "Dashboard – SAKHI" }, { property: "og:description", content: "Your SAKHI dashboard." }] }),
  component: Dashboard,
});

function Overview() {
  const { user } = useMe();
  const q = useQuery({ queryKey: ["overview", user?.id], enabled: !!user, queryFn: async () => {
    const [p, s, sales, buys, reqs] = await Promise.all([
      supabase.from("products").select("id", { count: "exact", head: true }).eq("seller_id", user?.id ?? ""),
      supabase.from("services").select("id", { count: "exact", head: true }).eq("provider_id", user?.id ?? ""),
      supabase.from("orders").select("total, status").eq("seller_id", user?.id ?? ""),
      supabase.from("orders").select("id", { count: "exact", head: true }).eq("buyer_id", user?.id ?? ""),
      supabase.from("service_requests").select("id", { count: "exact", head: true }).eq("provider_id", user?.id ?? "").eq("status", "new"),
    ]);
    return { products: p.count ?? 0, services: s.count ?? 0, sales: sales.data?.length ?? 0, earned: sales.data?.filter((o) => o.status === "delivered").reduce((a, o) => a + Number(o.total), 0) ?? 0, open: sales.data?.filter((o) => o.status === "placed").length ?? 0, purchases: buys.count ?? 0, newReqs: reqs.count ?? 0 };
  } });
  const d = q.data;
  const cards: [string, string | number][] = d ? [["My products", d.products], ["My services", d.services], ["Orders received", d.sales], ["Awaiting confirmation", d.open], ["Earnings (delivered)", inr(d.earned)], ["New hiring requests", d.newReqs], ["My purchases", d.purchases]] : [];
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{cards.map(([l, v]) => <div key={l} className="rounded-2xl border bg-card p-5 shadow-soft"><p className="text-sm text-muted-foreground">{l}</p><p className="mt-1 font-display text-3xl text-primary">{v}</p></div>)}</div>;
}

function Dashboard() {
  const { profile, roles, has, isAdmin, loading } = useMe();
  const { tab } = Route.useSearch(); const nav = useNavigate();
  const member = has("member");
  const coordinator = has("coordinator") || isAdmin;
  const tabs: [string, string][] = [["overview", "Overview"], ["profile", "Profile"],
    ...(member ? [["products", "My products"], ["services", "My services"], ["sales", "Orders received"], ["requests", "Hiring requests"], ["shg", "My SHG"]] as [string, string][] : []),
    ["purchases", "My purchases"], ["sent", "Requests I sent"],
    ...(coordinator ? [["manage", "Manage SHGs"]] as [string, string][] : []),
    ...(isAdmin ? [["admin", "Administration"]] as [string, string][] : [])];
  if (loading) return <p className="p-10 text-center">Loading…</p>;
  const current = tab && tabs.some(([k]) => k === tab) ? tab : "overview";
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl">Namaste, {profile?.full_name || "friend"}</h1>
      <p className="text-muted-foreground">{roles.map((r) => ROLE_LABELS[r.role]).join(" · ")}</p>
      <Tabs value={current} onValueChange={(v) => nav({ to: "/dashboard", search: { tab: v } })} className="mt-6">
        <TabsList className="h-auto flex-wrap justify-start">{tabs.map(([k, l]) => <TabsTrigger key={k} value={k}>{l}</TabsTrigger>)}</TabsList>
        <div className="mt-6">
          <TabsContent value="overview"><Overview /></TabsContent>
          <TabsContent value="profile"><ProfileTab /></TabsContent>
          <TabsContent value="products"><ListingsTab kind="products" /></TabsContent>
          <TabsContent value="services"><ListingsTab kind="services" /></TabsContent>
          <TabsContent value="sales"><OrdersTab as="seller" /></TabsContent>
          <TabsContent value="requests"><RequestsTab as="provider" /></TabsContent>
          <TabsContent value="shg"><MyShgTab /></TabsContent>
          <TabsContent value="purchases"><OrdersTab as="buyer" /></TabsContent>
          <TabsContent value="sent"><RequestsTab as="customer" /></TabsContent>
          <TabsContent value="manage"><ManageShgsTab /></TabsContent>
          <TabsContent value="admin"><AdminTab /></TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
