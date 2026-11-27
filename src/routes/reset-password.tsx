import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Reset password – SAKHI" }, { name: "description", content: "Choose a new SAKHI password." }, { property: "og:title", content: "Reset password – SAKHI" }, { property: "og:description", content: "Choose a new SAKHI password." }] }),
  component: () => {
    const [pw, setPw] = useState(""); const nav = useNavigate();
    return (
      <form className="mx-auto max-w-sm space-y-4 px-4 py-16" onSubmit={async (e) => {
        e.preventDefault();
        if (pw.length < 8) return toast.error("Password must be at least 8 characters");
        const { error } = await supabase.auth.updateUser({ password: pw });
        if (error) return toast.error(error.message);
        toast.success("Password updated"); nav({ to: "/dashboard", search: { tab: undefined } });
      }}>
        <h1 className="text-3xl text-primary">Set a new password</h1>
        <Input type="password" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <Button className="w-full">Save password</Button>
      </form>
    );
  },
});
