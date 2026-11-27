import { createFileRoute } from "@tanstack/react-router";
export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }, { title: "About SAKHI" }, { name: "description", content: "Why SAKHI exists and who it serves." }, { property: "og:title", content: "About SAKHI" }, { property: "og:description", content: "Why SAKHI exists and who it serves." }] }),
  component: () => (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-4xl text-primary">About SAKHI</h1>
      <p className="mt-6 text-lg">SAKHI — Smart Access, Knowledge, Help and Inclusion — is a digital platform that connects women from Self-Help Groups (SHGs) across Indian states and union territories with buyers, customers and opportunities.</p>
      <h2 className="mt-10 text-2xl">Who uses SAKHI</h2>
      <ul className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">
        <li><b className="text-foreground">SHG members</b> list products and services, manage orders and join their SHG.</li>
        <li><b className="text-foreground">Buyers</b> browse, order products and send hiring requests.</li>
        <li><b className="text-foreground">Coordinators</b> look after the SHGs assigned to them and record their activities.</li>
        <li><b className="text-foreground">District, state and national administrators</b> approve SHGs and oversee their area.</li>
      </ul>
    </div>
  ),
});
