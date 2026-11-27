import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { inr } from "@/lib/constants";
import { useMe } from "@/lib/auth";
import { StorageImage } from "@/components/sakhi/StorageImage";

export const Route = createFileRoute("/services/$id")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Service – SAKHI" }, { name: "description", content: "Hire a skilled woman SHG member." }, { property: "og:title", content: "Service – SAKHI" }, { property: "og:description", content: "Hire a skilled woman SHG member." }] }),
  component: ServicePage,
});

function ServicePage() {
  const { id } = Route.useParams(); const { user } = useMe();
  const { data: s, isLoading } = useQuery({ queryKey: ["service", id], queryFn: async () => (await supabase.from("services").select("*, provider:profiles(full_name, business_name, state, district, skills)").eq("id", id).maybeSingle()).data });
  const [msg, setMsg] = useState(""); const [date, setDate] = useState(""); const [phone, setPhone] = useState(""); const [sent, setSent] = useState(false);
  if (isLoading) return <p className="p-10 text-center">Loading…</p>;
  if (!s) return <p className="p-10 text-center">Service not found.</p>;
  return (
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
      <div>
        <StorageImage path={s.image_url} alt={s.title} className="aspect-[4/3] w-full rounded-3xl" />
        <div className="mt-6 rounded-2xl bg-secondary p-5">
          <p className="text-sm text-muted-foreground">Offered by</p>
          <p className="text-lg font-semibold">{s.provider?.business_name || s.provider?.full_name}</p>
          <p className="text-sm text-muted-foreground">{[s.provider?.district, s.provider?.state].filter(Boolean).join(", ")}</p>
          {!!s.provider?.skills?.length && <p className="mt-2 text-sm">Skills: {s.provider.skills.join(", ")}</p>}
        </div>
      </div>
      <div>
        <p className="text-sm uppercase tracking-wide text-accent">{s.category}</p>
        <h1 className="mt-2 text-4xl">{s.title}</h1>
        {s.rate != null && <p className="mt-4 text-2xl font-bold text-primary">{inr(s.rate)} <span className="text-base font-normal text-muted-foreground">{s.rate_unit}</span></p>}
        <p className="mt-4 whitespace-pre-line text-muted-foreground">{s.description}</p>
        {s.availability && <p className="mt-2 text-sm">Availability: {s.availability}</p>}
        <div className="mt-8 rounded-2xl border p-5">
          <h2 className="text-xl">Send a hiring request</h2>
          {!user ? <p className="mt-2">Please <Link to="/auth" className="text-primary underline">sign in</Link> to send a request.</p>
          : user.id === s.provider_id ? <p className="mt-2 text-muted-foreground">This is your own service.</p>
          : sent ? <p className="mt-2 text-accent">Request sent. Track it in your dashboard.</p>
          : (
            <form className="mt-3 space-y-3" onSubmit={async (e) => {
              e.preventDefault();
              const { error } = await supabase.from("service_requests").insert({ service_id: s.id, provider_id: s.provider_id, customer_id: user.id, message: msg, preferred_date: date || null, contact_phone: phone });
              if (error) return toast.error(error.message);
              setSent(true);
            }}>
              <div><Label>What do you need?</Label><Textarea required value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-2">
                <div><Label>Preferred date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
                <div><Label>Your phone</Label><Input required value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
              </div>
              <Button>Send request</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
