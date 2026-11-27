import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { ImageField } from "@/components/sakhi/ImageField";

export function ProfileTab() {
  const { user, profile, refetch } = useMe();
  const [f, setF] = useState({ full_name: "", phone: "", state: "", district: "", village: "", bio: "", skills: "", business_name: "", avatar_url: null as string | null });
  useEffect(() => { if (profile) setF({ full_name: profile.full_name, phone: profile.phone ?? "", state: profile.state ?? "", district: profile.district ?? "", village: profile.village ?? "", bio: profile.bio ?? "", skills: profile.skills.join(", "), business_name: profile.business_name ?? "", avatar_url: profile.avatar_url }); }, [profile]);
  if (!user) return null;
  const t = (k: keyof typeof f) => ({ value: (f[k] ?? "") as string, onChange: (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value }) });
  return (
    <form className="max-w-2xl space-y-4" onSubmit={async (e) => {
      e.preventDefault();
      const { error } = await supabase.from("profiles").update({ ...f, skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean), updated_at: new Date().toISOString() }).eq("id", user.id);
      if (error) return toast.error(error.message);
      toast.success("Profile saved"); refetch();
    }}>
      <ImageField userId={user.id} value={f.avatar_url} onChange={(p) => setF({ ...f, avatar_url: p })} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div><Label>Full name</Label><Input required {...t("full_name")} /></div>
        <div><Label>Mobile</Label><Input {...t("phone")} /></div>
        <div><Label>State</Label><StateSelect value={f.state} onChange={(v) => setF({ ...f, state: v })} /></div>
        <div><Label>District</Label><Input {...t("district")} /></div>
        <div><Label>Village / town</Label><Input {...t("village")} /></div>
        <div><Label>Business name</Label><Input {...t("business_name")} /></div>
      </div>
      <div><Label>Skills (comma separated)</Label><Input {...t("skills")} /></div>
      <div><Label>About me / experience</Label><Textarea {...t("bio")} /></div>
      <Button>Save profile</Button>
    </form>
  );
}
