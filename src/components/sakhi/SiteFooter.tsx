import { Link } from "@tanstack/react-router";
export function SiteFooter() {
  return (
    <footer className="mt-20 border-t bg-muted/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm md:grid-cols-3">
        <div>
          <p className="font-display text-xl text-primary">SAKHI</p>
          <p className="mt-2 text-muted-foreground">Smart Access, Knowledge, Help and Inclusion. Empowering Women. Strengthening SHGs. Connecting Opportunities.</p>
        </div>
        <div className="flex flex-col gap-2">
          <Link to="/products" className="hover:text-primary">Explore products</Link>
          <Link to="/services" className="hover:text-primary">Find services</Link>
          <Link to="/shgs" className="hover:text-primary">Self-Help Groups</Link>
          <Link to="/about" className="hover:text-primary">About SAKHI</Link>
        </div>
        <p className="text-muted-foreground">A student final-year project. Figures shown on this site come from records in the platform only.</p>
      </div>
    </footer>
  );
}
