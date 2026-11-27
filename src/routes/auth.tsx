import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { StateSelect } from "@/components/sakhi/StateSelect";

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "Login or Join – SAKHI" }, { name: "description", content: "Sign in or create your SAKHI account." }, { property: "og:title", content: "Login or Join – SAKHI" }, { property: "og:description", content: "Sign in or create your SAKHI account." }] }),
  component: AuthPage,
});

function GoogleButton() {
  return (
    <Button variant="outline" type="button" onClick={async () => {
      const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (r.error) toast.error("Google sign-in failed");
    }} className="h-11 w-full gap-2.5">
      <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
      Continue with Google
    </Button>
  );
}

function AuthPage() {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ email: "", password: "", full_name: "", phone: "", state: "", district: "", role: "member" });
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const signIn = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
    setBusy(false);
    if (error) return toast.error(error.message);
    nav({ to: "/dashboard", search: { tab: undefined } });
  };
  const signUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.password.length < 8) return toast.error("Password must be at least 8 characters");
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password, options: {
      emailRedirectTo: window.location.origin,
      data: { full_name: f.full_name, phone: f.phone, state: f.state, district: f.district, role: f.role },
    } });
    setBusy(false);
    if (error) return toast.error(error.message);
    if (data.session) nav({ to: "/dashboard", search: { tab: undefined } });
    else toast.success("Check your email to confirm your account, then sign in.");
  };
  const reset = async () => {
    if (!f.email) return toast.error("Enter your email first");
    const { error } = await supabase.auth.resetPasswordForEmail(f.email, { redirectTo: `${window.location.origin}/reset-password` });
    if (error) toast.error(error.message); else toast.success("Password reset link sent to your email.");
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-center text-3xl text-primary">Welcome to SAKHI</h1>
      <Tabs defaultValue="signin" className="mt-8 rounded-2xl border bg-card p-6 shadow-soft">
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="signin">Sign in</TabsTrigger><TabsTrigger value="signup">Register</TabsTrigger></TabsList>
        <TabsContent value="signin">
          <form onSubmit={signIn} className="mt-4 space-y-4">
            <div><Label htmlFor="e1">Email</Label><Input id="e1" type="email" required value={f.email} onChange={set("email")} /></div>
            <div><Label htmlFor="p1">Password</Label><Input id="p1" type="password" required value={f.password} onChange={set("password")} /></div>
            <Button className="w-full" disabled={busy}>Sign in</Button>
            <Button type="button" variant="link" onClick={reset}>Forgot password?</Button>
          </form>
        </TabsContent>
        <TabsContent value="signup">
          <form onSubmit={signUp} className="mt-4 space-y-4">
            <div><Label>I am joining as</Label>
              <RadioGroup value={f.role} onValueChange={(v) => setF({ ...f, role: v })} className="mt-2 grid grid-cols-2 gap-2">
                {([["member","SHG woman member"],["buyer","Buyer / customer"]] as [string,string][]).map(([v,l]) => (
                  <Label key={v} className="flex cursor-pointer items-center gap-2 rounded-lg border p-3"><RadioGroupItem value={v} />{l}</Label>
                ))}
              </RadioGroup>
            </div>
            <div><Label htmlFor="n">Full name</Label><Input id="n" required value={f.full_name} onChange={set("full_name")} /></div>
            <div><Label htmlFor="ph">Mobile number</Label><Input id="ph" value={f.phone} onChange={set("phone")} /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>State</Label><StateSelect value={f.state} onChange={(v) => setF({ ...f, state: v })} /></div>
              <div><Label htmlFor="d">District</Label><Input id="d" value={f.district} onChange={set("district")} /></div>
            </div>
            <div><Label htmlFor="e2">Email</Label><Input id="e2" type="email" required value={f.email} onChange={set("email")} /></div>
            <div><Label htmlFor="p2">Password (8+ characters)</Label><Input id="p2" type="password" required value={f.password} onChange={set("password")} /></div>
            <Button className="w-full" disabled={busy}>Create account</Button>
            <p className="text-xs text-muted-foreground">Coordinator and administrator accounts are given by a SAKHI administrator.</p>
          </form>
        </TabsContent>
        <div className="mt-4 space-y-2"><GoogleButton /><Button type="button" variant="outline" className="w-full" onClick={async () => { const r = await lovable.auth.signInWithOAuth("lovable", { redirect_uri: window.location.origin }); if (r.error) toast.error("Lovable sign-in failed"); }}>Sign in with Lovable</Button></div>
      </Tabs>
    </div>
  );
}
