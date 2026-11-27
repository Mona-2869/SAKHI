import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { inr } from "@/lib/constants";
import { Empty } from "@/components/sakhi/Cards";

const NEXT: Record<string, string> = { placed: "confirmed", confirmed: "shipped", shipped: "delivered" };

export function OrdersTab({ as }: { as: "seller" | "buyer" }) {
  const { user } = useMe();
  const q = useQuery({ queryKey: ["orders", as, user?.id], enabled: !!user, queryFn: async () => (await supabase.from("orders").select("*, order_items(*)").eq(as === "seller" ? "seller_id" : "buyer_id", user?.id ?? "").order("created_at", { ascending: false })).data ?? [] });
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("orders").update({ status: status as "placed" }).eq("id", id);
    if (error) toast.error(error.message); else q.refetch();
  };
  const earned = q.data?.filter((o) => o.status === "delivered").reduce((s, o) => s + Number(o.total), 0) ?? 0;
  return (
    <div className="space-y-4">
      {as === "seller" && <p className="rounded-xl bg-teal-soft p-4">Earnings from delivered orders: <b>{inr(earned)}</b> · {q.data?.length ?? 0} orders total</p>}
      {q.data?.map((o) => (
        <div key={o.id} className="rounded-xl border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">Order #{o.id.slice(0, 8)} · {new Date(o.created_at).toLocaleDateString("en-IN")}</p>
            <Badge variant={o.status === "cancelled" ? "destructive" : "secondary"}>{o.status}</Badge>
          </div>
          <ul className="mt-2 text-sm">{o.order_items.map((i) => <li key={i.id}>{i.quantity} × {i.product_name} — {inr(Number(i.unit_price) * i.quantity)}</li>)}</ul>
          <p className="mt-2 font-semibold">Total {inr(o.total)}</p>
          {as === "seller" && <p className="mt-1 text-sm text-muted-foreground">Deliver to {o.shipping_name}, {o.shipping_phone} — {o.shipping_address}{o.notes ? ` (${o.notes})` : ""}</p>}
          <div className="mt-3 flex gap-2">
            {as === "seller" && NEXT[o.status] && <Button size="sm" onClick={() => { const next = NEXT[o.status]; if (next) setStatus(o.id, next); }}>Mark {NEXT[o.status]}</Button>}
            {o.status === "placed" && <Button size="sm" variant="outline" onClick={() => setStatus(o.id, "cancelled")}>Cancel order</Button>}
          </div>
        </div>
      ))}
      {q.data?.length === 0 && <Empty>No orders yet.</Empty>}
    </div>
  );
}

export function RequestsTab({ as }: { as: "provider" | "customer" }) {
  const { user } = useMe();
  const q = useQuery({ queryKey: ["requests", as, user?.id], enabled: !!user, queryFn: async () => (await supabase.from("service_requests").select("*, service:services(title)").eq(as === "provider" ? "provider_id" : "customer_id", user?.id ?? "").order("created_at", { ascending: false })).data ?? [] });
  const setStatus = async (id: string, status: "accepted" | "declined" | "completed") => {
    const { error } = await supabase.from("service_requests").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else q.refetch();
  };
  return (
    <div className="space-y-3">
      {q.data?.map((r) => (
        <div key={r.id} className="rounded-xl border bg-card p-4">
          <div className="flex justify-between"><p className="font-semibold">{r.service?.title}</p><Badge variant="secondary">{r.status}</Badge></div>
          <p className="mt-1">{r.message}</p>
          <p className="text-sm text-muted-foreground">{r.preferred_date && `Preferred: ${r.preferred_date} · `}{as === "provider" && `Phone: ${r.contact_phone}`}</p>
          {as === "provider" && r.status === "new" && <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => setStatus(r.id, "accepted")}>Accept</Button><Button size="sm" variant="outline" onClick={() => setStatus(r.id, "declined")}>Decline</Button></div>}
          {as === "provider" && r.status === "accepted" && <Button size="sm" className="mt-2" onClick={() => setStatus(r.id, "completed")}>Mark completed</Button>}
        </div>
      ))}
      {q.data?.length === 0 && <Empty>No requests yet.</Empty>}
    </div>
  );
}
