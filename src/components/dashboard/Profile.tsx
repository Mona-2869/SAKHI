import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { StateSelect } from "@/components/sakhi/StateSelect";
import { ImageField } from "@/components/sakhi/ImageField";

type ProfileFormState = {
  full_name: string;
  phone: string;
  state: string;
  district: string;
  village: string;
  bio: string;
  skills: string;
  business_name: string;
  avatar_url: string | null;
};

const initialForm: ProfileFormState = {
  full_name: "",
  phone: "",
  state: "",
  district: "",
  village: "",
  bio: "",
  skills: "",
  business_name: "",
  avatar_url: null,
};

export function ProfileTab() {
  const { user, profile, refetch } = useMe();

  const [form, setForm] = useState<ProfileFormState>(initialForm);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!profile) return;

    setForm({
      full_name: profile.full_name ?? "",
      phone: profile.phone ?? "",
      state: profile.state ?? "",
      district: profile.district ?? "",
      village: profile.village ?? "",
      bio: profile.bio ?? "",
      skills: Array.isArray(profile.skills) ? profile.skills.join(", ") : "",
      business_name: profile.business_name ?? "",
      avatar_url: profile.avatar_url ?? null,
    });
  }, [profile]);

  if (!user) return null;

  const updateField = (field: keyof ProfileFormState, value: string | null) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleInputChange =
    (field: keyof ProfileFormState) =>
    (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      updateField(field, event.target.value);
    };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          full_name: form.full_name.trim(),
          phone: form.phone.trim(),
          state: form.state,
          district: form.district.trim(),
          village: form.village.trim(),
          bio: form.bio.trim(),
          skills: form.skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
          business_name: form.business_name.trim(),
          avatar_url: form.avatar_url,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Profile saved successfully.");

      await refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="max-w-2xl space-y-4" onSubmit={handleSubmit}>
      <ImageField
        userId={user.id}
        value={form.avatar_url}
        onChange={(value) => updateField("avatar_url", value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="full_name">Full name</Label>
          <Input
            id="full_name"
            required
            value={form.full_name}
            onChange={handleInputChange("full_name")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Mobile</Label>
          <Input id="phone" value={form.phone} onChange={handleInputChange("phone")} />
        </div>

        <div className="space-y-2">
          <Label>State</Label>
          <StateSelect value={form.state} onChange={(value) => updateField("state", value)} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="district">District</Label>
          <Input id="district" value={form.district} onChange={handleInputChange("district")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="village">Village / town</Label>
          <Input id="village" value={form.village} onChange={handleInputChange("village")} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="business_name">Business name</Label>
          <Input
            id="business_name"
            value={form.business_name}
            onChange={handleInputChange("business_name")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="skills">Skills (comma separated)</Label>
        <Input id="skills" value={form.skills} onChange={handleInputChange("skills")} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="bio">About me / experience</Label>
        <Textarea id="bio" value={form.bio} onChange={handleInputChange("bio")} />
      </div>

      <Button type="submit" disabled={saving}>
        {saving ? "Saving..." : "Save profile"}
      </Button>
    </form>
  );
}
