import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { Empty } from "@/components/sakhi/Cards";

export function MyShgTab() {
  const { user } = useMe();
  const mem = useQuery({ queryKey: ["memberships", user?.id], enabled: !!user, queryFn: async () => (await supabase.from("shg_members").select("*, shg:shgs(name, district, state)").eq("user_id", user?.id ?? "")).data ?? [] });
  const mine = useQuery({ queryKey: ["shg-requests", user?.id], enabled: !!user, queryFn: async () => (await supabase.from("shgs").select("*").eq("created_by", user?.id ?? "")).data ?? [] });
  const [f, setF] = useState({ name: "", description: "", state: "", district: "", village: "", activities: "" });
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div>
        <h3 className="text-xl">My SHG memberships</h3>
        <div className="mt-3 space-y-2">
          {mem.data?.map((m) => (
            <div key={m.id} className="flex items-center justify-between rounded-xl border bg-card p-3">
              <div><p className="font-semibold">{m.shg?.name}</p><p className="text-sm text-muted-foreground">{m.shg?.district}, {m.shg?.state}</p></div>
              <div className="flex items-center gap-2"><Badge variant="secondary">{m.status}</Badge>
                <Button size="sm" variant="ghost" onClick={async () => { const { error } = await supabase.from("shg_members").delete().eq("id", m.id); if (error) toast.error(error.message); else mem.refetch(); }}>Leave</Button></div>
            </div>
          ))}
          {mem.data?.length === 0 && <Empty>Not in an SHG yet. <Link to="/shgs" className="text-primary underline">Find one to join</Link></Empty>}
        </div>
        <h3 className="mt-8 text-xl">SHGs I asked to register</h3>
        <div className="mt-3 space-y-2">{mine.data?.map((s) => <div key={s.id} className="flex justify-between rounded-xl border p-3"><span>{s.name}</span><Badge variant="secondary">{s.status}</Badge></div>)}</div>
      </div>
      <form className="space-y-3 rounded-2xl border bg-card p-5" onSubmit={async (e) => {
        e.preventDefault();
        if (!f.state || !f.district) return toast.error("State and district are required");
        const { error } = await supabase.from("shgs").insert({ ...f, created_by: user?.id ?? "" });
        if (error) return toast.error(error.message);
        toast.success("Sent for approval by your district administrator"); setF({ name: "", description: "", state: "", district: "", village: "", activities: "" }); mine.refetch();
      }}>
        <h3 className="text-xl">Request a new SHG</h3>
        <div><Label>SHG name</Label><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div className="grid grid-cols-2 gap-2"><div><Label>State</Label><StateSelect value={f.state} onChange={(v) => setF({ ...f, state: v })} /></div><div><Label>District</Label><Input required value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} /></div></div>
        <div><Label>Village / town</Label><Input value={f.village} onChange={(e) => setF({ ...f, village: e.target.value })} /></div>
        <div><Label>Main activities</Label><Input value={f.activities} onChange={(e) => setF({ ...f, activities: e.target.value })} /></div>
        <div><Label>Description</Label><Textarea value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <Button>Submit request</Button>
      </form>
    </div>
  );
}

/** Coordinators see SHGs assigned to them; admins see SHGs in their area (enforced by database rules). */
export function ManageShgsTab() {
  const { user } = useMe();
  const shgs = useQuery({ queryKey: ["manage-shgs", user?.id], enabled: !!user, queryFn: async () => (await supabase.rpc("managed_shgs")).data ?? [] });
  const [sel, setSel] = useState<string>("");
  const active = shgs.data?.some((s) => s.id === sel) ? sel : shgs.data?.[0]?.id || "";
  const members = useQuery({ queryKey: ["shg-members", active], enabled: !!active, queryFn: async () => {
    const { data } = await supabase.from("shg_members").select("*").eq("shg_id", active).order("created_at");
    const ids = (data ?? []).map((m) => m.user_id);
    const { data: profs } = ids.length ? await supabase.from("profiles").select("id, full_name, district, state").in("id", ids) : { data: [] };
    return (data ?? []).map((m) => ({ ...m, profile: profs?.find((p) => p.id === m.user_id) }));
  } });
  const acts = useQuery({ queryKey: ["shg-acts", active], enabled: !!active, queryFn: async () => (await supabase.from("shg_activities").select("*").eq("shg_id", active).order("activity_date", { ascending: false })).data ?? [] });
  const [a, setA] = useState({ title: "", kind: "meeting", activity_date: new Date().toISOString().slice(0, 10), attendance: "", savings_amount: "", notes: "" });
  const mine = shgs.data ?? [];
  if (!shgs.isLoading && mine.length === 0) return <Empty>No SHGs are assigned to you yet. An administrator assigns SHGs to coordinators.</Empty>;
  const setStatus = async (id: string, status: "approved" | "rejected") => {
    const { error } = await supabase.from("shg_members").update({ status }).eq("id", id);
    if (error) toast.error(error.message); else members.refetch();
  };
  return (
    <div className="space-y-6">
      <Select value={active} onValueChange={setSel}><SelectTrigger className="max-w-sm"><SelectValue placeholder="Choose SHG" /></SelectTrigger><SelectContent>{mine.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} — {s.district}</SelectItem>)}</SelectContent></Select>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <h3 className="text-xl">Members</h3>
          <div className="mt-3 space-y-2">
            {members.data?.map((m) => (
              <div key={m.id} className="flex items-center justify-between rounded-xl border bg-card p-3">
                <div><p className="font-semibold">{m.profile?.full_name || "Member"}</p><p className="text-sm text-muted-foreground">{m.profile?.district} {m.profile?.state}</p></div>
                {m.status === "pending" ? <div className="flex gap-2"><Button size="sm" onClick={() => setStatus(m.id, "approved")}>Approve</Button><Button size="sm" variant="outline" onClick={() => setStatus(m.id, "rejected")}>Reject</Button></div> : <div className="flex items-center gap-2"><Badge variant="secondary">{m.status}</Badge><Button size="sm" variant="ghost" onClick={async () => { const { error } = await supabase.from("shg_members").delete().eq("id", m.id); if (error) toast.error(error.message); else members.refetch(); }}>Remove</Button></div>}
              </div>
            ))}
            {members.data?.length === 0 && <Empty>No members yet.</Empty>}
          </div>
        </div>
        <div>
          <h3 className="text-xl">Activity records</h3>
          <form className="mt-3 grid gap-2 rounded-2xl border bg-card p-4 sm:grid-cols-2" onSubmit={async (e) => {
            e.preventDefault();
            const { error } = await supabase.from("shg_activities").insert({ shg_id: active, recorded_by: user?.id ?? "", title: a.title, kind: a.kind, activity_date: a.activity_date, notes: a.notes, attendance: a.attendance ? Number(a.attendance) : null, savings_amount: a.savings_amount ? Number(a.savings_amount) : null });
            if (error) return toast.error(error.message);
            setA({ ...a, title: "", notes: "", attendance: "", savings_amount: "" }); acts.refetch();
          }}>
            <Input className="sm:col-span-2" required placeholder="Title, e.g. Weekly meeting" value={a.title} onChange={(e) => setA({ ...a, title: e.target.value })} />
            <Select value={a.kind} onValueChange={(v) => setA({ ...a, kind: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["meeting","training","savings","sale","other"].map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}</SelectContent></Select>
            <Input type="date" value={a.activity_date} onChange={(e) => setA({ ...a, activity_date: e.target.value })} />
            <Input type="number" min={0} step={1} placeholder="Attendance" value={a.attendance} onChange={(e) => setA({ ...a, attendance: e.target.value })} />
            <Input type="number" min={0} step="0.01" placeholder="Savings ₹" value={a.savings_amount} onChange={(e) => setA({ ...a, savings_amount: e.target.value })} />
            <Textarea className="sm:col-span-2" placeholder="Notes" value={a.notes} onChange={(e) => setA({ ...a, notes: e.target.value })} />
            <Button className="sm:col-span-2">Add record</Button>
          </form>
          <div className="mt-3 space-y-2">{acts.data?.map((x) => <div key={x.id} className="rounded-xl border p-3 text-sm"><b>{x.activity_date} · {x.title}</b> ({x.kind}){x.attendance != null && ` · ${x.attendance} present`}{x.savings_amount != null && ` · ₹${x.savings_amount} saved`}<p className="text-muted-foreground">{x.notes}</p></div>)}</div>
        </div>
      </div>
    </div>
  );
}
