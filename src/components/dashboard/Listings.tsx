import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { PRODUCT_CATEGORIES, SERVICE_CATEGORIES, inr } from "@/lib/constants";
import { ImageField } from "@/components/sakhi/ImageField";
import { StorageImage } from "@/components/sakhi/StorageImage";
import { Empty } from "@/components/sakhi/Cards";

type Kind = "products" | "services";
const blank = { name: "", description: "", category: "", price: "", stock: "1", unit: "piece", image_url: null as string | null, status: "published", availability: "", rate_unit: "per job", shg_id: "none" };

export function ListingsTab({ kind }: { kind: Kind }) {
  const { user, profile } = useMe();
  const owner = kind === "products" ? "seller_id" : "provider_id";
  const list = useQuery({ queryKey: [kind, "mine", user?.id], enabled: !!user, queryFn: async () => (await supabase.from(kind).select("*").eq(owner as "id", user?.id ?? "").order("created_at", { ascending: false })).data ?? [] });
  const myShgs = useQuery({ queryKey: ["my-shgs", user?.id], enabled: !!user, queryFn: async () => (await supabase.from("shg_members").select("shg:shgs(id,name)").eq("user_id", user?.id ?? "").eq("status", "approved")).data ?? [] });
  const [open, setOpen] = useState(false); const [editId, setEditId] = useState<string | null>(null); const [f, setF] = useState(blank);
  const cats = kind === "products" ? PRODUCT_CATEGORIES : SERVICE_CATEGORIES;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const edit = (r: any) => { setEditId(r.id); setF({ ...blank, name: r.name ?? r.title, description: r.description ?? "", category: r.category, price: String(r.price ?? r.rate ?? ""), stock: String(r.stock ?? 1), unit: r.unit ?? "piece", image_url: r.image_url, status: r.status, availability: r.availability ?? "", rate_unit: r.rate_unit ?? "per job", shg_id: r.shg_id ?? "none" }); setOpen(true); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return toast.error("Sign in to save a listing");
    if (!f.category) return toast.error("Choose a category");
    const common = { description: f.description, category: f.category, image_url: f.image_url, status: f.status as "published", state: profile?.state, district: profile?.district };
    const row = kind === "products"
      ? { ...common, name: f.name, price: Number(f.price), stock: Number(f.stock), unit: f.unit, seller_id: user?.id ?? "", shg_id: f.shg_id === "none" ? null : f.shg_id }
      : { ...common, title: f.name, rate: f.price ? Number(f.price) : null, rate_unit: f.rate_unit, availability: f.availability, provider_id: user?.id ?? "" };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const q = supabase.from(kind) as any;
    const { error } = editId ? await q.update(row).eq("id", editId) : await q.insert(row);
    if (error) return toast.error(error.message);
    toast.success("Saved"); setOpen(false); list.refetch();
  };
  const del = async (id: string) => {
    if (!confirm("Delete this listing?")) return;
    const { error } = await supabase.from(kind).delete().eq("id", id);
    if (error) toast.error(error.message); else list.refetch();
  };
  return (
    <div>
      <Button onClick={() => { setEditId(null); setF(blank); setOpen(true); }}>Add {kind === "products" ? "product" : "service"}</Button>
      <div className="mt-6 space-y-3">
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        {list.data?.map((r: any) => (
          <div key={r.id} className="flex items-center gap-4 rounded-xl border bg-card p-3">
            <StorageImage path={r.image_url} alt="" className="h-16 w-16 rounded-lg" />
            <div className="flex-1">
              <p className="font-semibold">{r.name ?? r.title}</p>
              <p className="text-sm text-muted-foreground">{r.category} · {inr(r.price ?? r.rate)}{kind === "products" && ` · ${r.stock} in stock`} · {r.status}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => edit(r)}>Edit</Button>
            <Button variant="ghost" size="sm" onClick={() => del(r.id)}>Delete</Button>
          </div>
        ))}
        {list.data?.length === 0 && <Empty>Nothing listed yet.</Empty>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editId ? "Edit" : "New"} {kind === "products" ? "product" : "service"}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="space-y-3">
            {user && <ImageField userId={user.id} value={f.image_url} onChange={(p) => setF({ ...f, image_url: p })} />}
            <div><Label>{kind === "products" ? "Product name" : "Service title"}</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><Label>Category</Label><Select value={f.category} onValueChange={(v) => setF({ ...f, category: v })}><SelectTrigger><SelectValue placeholder="Choose" /></SelectTrigger><SelectContent>{cats.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Description</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>{kind === "products" ? "Price (₹)" : "Rate (₹)"}</Label><Input type="number" min={0} step="0.01" required={kind === "products"} value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></div>
              {kind === "products"
                ? <div><Label>Stock</Label><Input type="number" min={0} required value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value })} /></div>
                : <div><Label>Rate unit</Label><Input value={f.rate_unit} onChange={(e) => setF({ ...f, rate_unit: e.target.value })} /></div>}
            </div>
            {kind === "products" ? (<>
              <div><Label>Unit</Label><Input value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} /></div>
              <div><Label>SHG</Label><Select value={f.shg_id} onValueChange={(v) => setF({ ...f, shg_id: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Not linked</SelectItem>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {myShgs.data?.map((m: any) => m.shg && <SelectItem key={m.shg.id} value={m.shg.id}>{m.shg.name}</SelectItem>)}</SelectContent></Select></div>
            </>) : <div><Label>Availability</Label><Input placeholder="e.g. Weekdays 10am–5pm" value={f.availability} onChange={(e) => setF({ ...f, availability: e.target.value })} /></div>}
            <div><Label>Visibility</Label><Select value={f.status} onValueChange={(v) => setF({ ...f, status: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="published">Published</SelectItem><SelectItem value="draft">Draft</SelectItem><SelectItem value="archived">Archived</SelectItem></SelectContent></Select></div>
            <Button className="w-full">Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
