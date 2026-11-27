import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Menu, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useMe } from "@/lib/auth";
import { useCart } from "@/lib/cart";

const NAV = [
  { to: "/products", label: "Products" },
  { to: "/services", label: "Services" },
  { to: "/shgs", label: "SHGs" },
  { to: "/about", label: "About" },
] as const;

export function SiteHeader() {
  const { user } = useMe();
  const { items } = useCart();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };
  const links = NAV.map((n) => (
    <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-md px-3 py-2 text-foreground/80 hover:text-primary" activeProps={{ className: "text-primary font-semibold" }}>{n.label}</Link>
  ));
  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link to="/" className="flex items-baseline gap-2">
          <span className="font-display text-2xl font-semibold text-primary">SAKHI</span>
          <span className="hidden text-xs text-muted-foreground sm:inline">Women · SHGs · Opportunity</span>
        </Link>
        <nav className="ml-6 hidden items-center gap-1 md:flex">{links}</nav>
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild aria-label="Cart">
            <Link to="/cart" className="relative">
              <ShoppingBag className="h-5 w-5" />
              {items.length > 0 && <span className="absolute -right-1 -top-1 rounded-full bg-accent px-1.5 text-xs text-accent-foreground">{items.length}</span>}
            </Link>
          </Button>
          {user ? (
            <div className="hidden gap-2 md:flex">
              <Button asChild><Link to="/dashboard" search={{ tab: undefined }}>Dashboard</Link></Button>
              <Button variant="outline" onClick={signOut}>Sign out</Button>
            </div>
          ) : (
            <Button asChild className="hidden md:inline-flex"><Link to="/auth">Login / Join</Link></Button>
          )}
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild><Button variant="ghost" size="icon" className="md:hidden" aria-label="Menu"><Menu /></Button></SheetTrigger>
            <SheetContent side="right" className="flex flex-col gap-1 pt-12 text-lg">
              {links}
              <div className="mt-4 flex flex-col gap-2">
                {user ? (<>
                  <Button asChild onClick={() => setOpen(false)}><Link to="/dashboard" search={{ tab: undefined }}>Dashboard</Link></Button>
                  <Button variant="outline" onClick={signOut}>Sign out</Button>
                </>) : <Button asChild onClick={() => setOpen(false)}><Link to="/auth">Login / Join</Link></Button>}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
