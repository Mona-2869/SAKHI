import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { inr } from "@/lib/constants";
import { useCart } from "@/lib/cart";
import { useMe } from "@/lib/auth";
import { StorageImage } from "@/components/sakhi/StorageImage";

export const Route = createFileRoute("/products/$id")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Product – SAKHI" }, { name: "description", content: "Product made by a woman SHG member." }, { property: "og:title", content: "Product – SAKHI" }, { property: "og:description", content: "Product made by a woman SHG member." }] }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const { add } = useCart(); const { user } = useMe();
  const [qty, setQty] = useState(1);
  const { data: p, isLoading } = useQuery({ queryKey: ["product", id], queryFn: async () => (await supabase.from("products").select("*, seller:profiles(id, full_name, business_name, state, district), shg:shgs(id, name)").eq("id", id).maybeSingle()).data });
  const reviews = useQuery({ queryKey: ["reviews", id], queryFn: async () => (await supabase.from("reviews").select("*, author:profiles(full_name)").eq("product_id", id).order("created_at", { ascending: false })).data ?? [] });
  const [rating, setRating] = useState(5); const [comment, setComment] = useState("");
  if (isLoading) return <p className="p-10 text-center">Loading…</p>;
  if (!p) return <p className="p-10 text-center">Product not found.</p>;
  const avg = reviews.data?.length ? reviews.data.reduce((s, r) => s + r.rating, 0) / reviews.data.length : null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="grid gap-10 md:grid-cols-2">
        <StorageImage path={p.image_url} alt={p.name} className="aspect-square w-full rounded-3xl" />
        <div>
          <p className="text-sm uppercase tracking-wide text-accent">{p.category}</p>
          <h1 className="mt-2 text-4xl">{p.name}</h1>
          {avg && <p className="mt-2 flex items-center gap-1 text-sm"><Star className="h-4 w-4 fill-current text-primary" />{avg.toFixed(1)} ({reviews.data?.length} reviews)</p>}
          <p className="mt-4 text-3xl font-bold text-primary">{inr(p.price)} <span className="text-base font-normal text-muted-foreground">/ {p.unit}</span></p>
          <p className="mt-4 whitespace-pre-line text-muted-foreground">{p.description}</p>
          <p className="mt-4 text-sm">{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</p>
          {p.stock > 0 && p.seller_id !== user?.id && (
            <div className="mt-6 flex gap-3">
              <Input type="number" min={1} max={p.stock} value={qty} onChange={(e) => setQty(Number(e.target.value))} className="w-24" />
              <Button size="lg" onClick={() => { add({ product_id: p.id, name: p.name, price: Number(p.price), quantity: qty, seller_id: p.seller_id, stock: p.stock, image_url: p.image_url }); toast.success("Added to cart"); }}>Add to cart</Button>
            </div>
          )}
          <div className="mt-8 rounded-2xl bg-secondary p-5">
            <p className="text-sm text-muted-foreground">Sold by</p>
            <p className="text-lg font-semibold">{p.seller?.business_name || p.seller?.full_name}</p>
            <p className="text-sm text-muted-foreground">{[p.seller?.district, p.seller?.state].filter(Boolean).join(", ")}</p>
            {p.shg && <Link to="/shgs" className="text-sm text-primary">Member of {p.shg.name}</Link>}
          </div>
        </div>
      </div>
      <section className="mt-14">
        <h2 className="text-2xl">Reviews</h2>
        {user && (
          <form className="mt-4 space-y-2 rounded-2xl border p-4" onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase.from("reviews").insert({ product_id: id, user_id: user.id, rating, comment });
            if (error) return toast.error("Only buyers with a delivered order for this product can review it.");
            setComment(""); reviews.refetch(); toast.success("Review posted");
          }}>
            <div className="flex gap-1">{[1,2,3,4,5].map((n) => <button type="button" key={n} onClick={() => setRating(n)} aria-label={`${n} stars`}><Star className={`h-6 w-6 ${n <= rating ? "fill-current text-primary" : "text-muted-foreground"}`} /></button>)}</div>
            <Textarea placeholder="Share your experience" value={comment} onChange={(e) => setComment(e.target.value)} />
            <Button size="sm">Post review</Button>
          </form>
        )}
        <div className="mt-4 space-y-3">
          {reviews.data?.map((r) => <div key={r.id} className="rounded-xl border p-4"><p className="font-semibold">{r.author?.full_name} · {"★".repeat(r.rating)}</p><p className="text-muted-foreground">{r.comment}</p></div>)}
          {reviews.data?.length === 0 && <p className="text-muted-foreground">No reviews yet.</p>}
        </div>
      </section>
    </div>
  );
}
