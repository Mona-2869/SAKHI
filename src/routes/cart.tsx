import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { cartTotal, groupBySeller } from "@/lib/cart-math";
import { inr } from "@/lib/constants";
import { useMe } from "@/lib/auth";
import { StorageImage } from "@/components/sakhi/StorageImage";
import { Empty } from "@/components/sakhi/Cards";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Your cart – SAKHI" }, { name: "description", content: "Review your cart and place your order." }, { property: "og:title", content: "Your cart – SAKHI" }, { property: "og:description", content: "Review your cart and place your order." }] }),
  component: Cart,
});

function Cart() {
  const { items, setQty, remove, clear } = useCart(); const { user, profile } = useMe(); const nav = useNavigate();
  const [f, setF] = useState({ name: "", phone: "", address: "", notes: "" }); const [busy, setBusy] = useState(false);
  if (!items.length) return <div className="mx-auto max-w-3xl px-4 py-16"><Empty>Your cart is empty. <Link to="/products" className="text-primary underline">Explore products</Link></Empty></div>;
  const groups = groupBySeller(items);
  const place = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.rpc("place_order", { _items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })), _name: f.name || profile?.full_name || "", _phone: f.phone, _address: f.address, _notes: f.notes });
    setBusy(false);
    if (error) return toast.error(error.message);
    clear(); toast.success("Order placed!"); nav({ to: "/dashboard", search: { tab: "purchases" } });
  };
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div>
        <h1 className="text-4xl text-primary">Your cart</h1>
        {groups.length > 1 && <p className="mt-2 text-sm text-muted-foreground">Items from {groups.length} sellers will be sent as {groups.length} separate orders.</p>}
        <div className="mt-6 space-y-4">
          {items.map((i) => (
            <div key={i.product_id} className="flex flex-wrap items-center gap-3 rounded-lg border bg-card p-3">
              <StorageImage path={i.image_url} alt={i.name} className="h-20 w-20 rounded-lg" />
              <div className="flex-1"><p className="font-semibold">{i.name}</p><p className="text-primary">{inr(i.price)}</p></div>
              <Input type="number" min={1} max={i.stock} value={i.quantity} onChange={(e) => setQty(i.product_id, Number(e.target.value))} className="w-20" />
              <Button variant="ghost" onClick={() => remove(i.product_id)}>Remove</Button>
            </div>
          ))}
        </div>
      </div>
      <div className="h-fit rounded-2xl border bg-card p-6 shadow-soft">
        <p className="flex justify-between text-lg"><span>Total</span><b className="text-primary">{inr(cartTotal(items))}</b></p>
        <p className="mt-1 text-xs text-muted-foreground">Payment is arranged directly with the seller (cash on delivery / UPI). Online payment is not enabled yet.</p>
        {!user ? <Button className="mt-6 w-full" asChild><Link to="/auth">Sign in to order</Link></Button> : (
          <form onSubmit={place} className="mt-6 space-y-3">
            <div><Label>Name</Label><Input required value={f.name || profile?.full_name || ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><Label>Phone</Label><Input required value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div><Label>Delivery address</Label><Textarea required value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
            <div><Label>Notes (optional)</Label><Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></div>
            <Button className="w-full" disabled={busy}>{busy ? "Placing…" : "Place order"}</Button>
          </form>
        )}
      </div>
    </div>
  );
}
