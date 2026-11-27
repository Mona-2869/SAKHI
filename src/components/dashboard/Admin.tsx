import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";

import { supabase } from "@/integrations/supabase/client";
import { useMe, type Role } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { Empty } from "@/components/sakhi/Cards";

export function AdminTab() {
  const { has, roles } = useMe();

  const scope = roles.find(
    (r) => r.role !== "member" && r.role !== "buyer" && r.role !== "coordinator",
  );

  const [busy, setBusy] = useState(false);

  const pending = useQuery({
    queryKey: ["pending-shgs"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shgs")
        .select("*")
        .eq("status", "pending")
        .order("created_at", { ascending: true });

      if (error) throw error;
      return data ?? [];
    },
  });

  type ShgRecord = NonNullable<typeof pending.data>[number];

  const [selectedShg, setSelectedShg] = useState<ShgRecord | null>(null);

  const approved = useQuery({
    queryKey: ["approved-shgs-admin"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("shgs")
        .select("*")
        .eq("status", "approved")
        .order("name");

      if (error) throw error;
      return data ?? [];
    },
  });

  const coords = useQuery({
    queryKey: ["coordinators"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("list_role_users", {
        _role: "coordinator",
      });

      if (error) throw error;
      return data ?? [];
    },
  });

  const decide = async (id: string, status: "approved" | "rejected") => {
    if (busy) return;

    const confirmed = window.confirm(`Are you sure you want to ${status} this SHG registration?`);

    if (!confirmed) return;

    setBusy(true);

    try {
      const { error } = await supabase.from("shgs").update({ status }).eq("id", id);

      if (error) throw error;

      toast.success(
        status === "approved" ? "SHG approved successfully" : "SHG registration rejected",
      );

      setSelectedShg(null);
      await Promise.all([pending.refetch(), approved.refetch()]);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to update SHG status");
    } finally {
      setBusy(false);
    }
  };

  const assign = async (id: string, coordinatorId: string) => {
    try {
      const { error } = await supabase
        .from("shgs")
        .update({
          coordinator_id: coordinatorId === "none" ? null : coordinatorId,
        })
        .eq("id", id);

      if (error) throw error;

      toast.success("Coordinator assigned successfully");
      await approved.refetch();
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to assign coordinator");
    }
  };

  const formatDate = (value: string | null) => {
    if (!value) return "Not available";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "Not available"
      : date.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "long",
          year: "numeric",
        });
  };

  return (
    <div className="space-y-10">
      <p className="text-sm text-muted-foreground">
        Your area:{" "}
        {scope?.role === "national_admin"
          ? "All of India"
          : [scope?.scope_district, scope?.scope_state].filter(Boolean).join(", ") ||
            "Assigned area"}
      </p>

      {/* SHG REGISTRATION REQUESTS */}
      <section className="space-y-3">
        <div>
          <h3 className="text-xl font-semibold">SHG registration requests</h3>
          <p className="text-sm text-muted-foreground">
            Review registration details before making a decision.
          </p>
        </div>

        {pending.isLoading && (
          <p className="text-sm text-muted-foreground">Loading registration requests...</p>
        )}

        {pending.isError && (
          <p className="text-sm text-destructive">Unable to load registration requests.</p>
        )}

        <div className="space-y-3">
          {pending.data?.map((shg) => (
            <div
              key={shg.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <div className="min-w-0">
                <button
                  type="button"
                  className="text-left font-semibold text-primary hover:underline"
                  onClick={() => setSelectedShg(shg)}
                >
                  {shg.name}
                </button>

                <p className="text-sm text-muted-foreground">
                  {[shg.village, shg.district, shg.state].filter(Boolean).join(", ")}
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  {shg.activities || "Activities not provided"}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled={busy} onClick={() => decide(shg.id, "approved")}>
                  Approve
                </Button>

                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => decide(shg.id, "rejected")}
                >
                  Reject
                </Button>
              </div>
            </div>
          ))}

          {pending.data?.length === 0 && <Empty>No pending requests in your area.</Empty>}
        </div>
      </section>

      {/* APPROVED SHGS AND COORDINATORS */}
      <section className="space-y-3">
        <div>
          <h3 className="text-xl font-semibold">Assign coordinators</h3>
          <p className="text-sm text-muted-foreground">Assign a coordinator to an approved SHG.</p>
        </div>

        {approved.isLoading && (
          <p className="text-sm text-muted-foreground">Loading approved SHGs...</p>
        )}

        {approved.isError && (
          <p className="text-sm text-destructive">Unable to load approved SHGs.</p>
        )}

        <div className="space-y-3">
          {approved.data?.map((shg) => (
            <div
              key={shg.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4"
            >
              <div>
                <p className="font-semibold">{shg.name}</p>
                <p className="text-sm text-muted-foreground">
                  {[shg.district, shg.state].filter(Boolean).join(", ")}
                </p>
              </div>

              <Select
                value={shg.coordinator_id ?? "none"}
                onValueChange={(value) => assign(shg.id, value)}
              >
                <SelectTrigger className="w-60">
                  <SelectValue placeholder="Select coordinator" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="none">No coordinator</SelectItem>

                  {coords.data?.map((coordinator) => (
                    <SelectItem key={coordinator.id} value={coordinator.id}>
                      {coordinator.full_name || "Unnamed"} (
                      {coordinator.district || coordinator.state || "—"})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}

          {approved.data?.length === 0 && <Empty>No approved SHGs available yet.</Empty>}
        </div>
      </section>

      {/* NATIONAL ADMIN ROLE MANAGEMENT */}
      {has("national_admin") && <RoleManager />}

      {/* SHG DETAILS POPUP */}
      <Dialog
        open={!!selectedShg}
        onOpenChange={(open) => {
          if (!open) setSelectedShg(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{selectedShg?.name || "SHG details"}</DialogTitle>

            <DialogDescription>Review the complete SHG registration information.</DialogDescription>
          </DialogHeader>

          {selectedShg && (
            <div className="space-y-4 text-sm">
              <div>
                <p className="font-semibold">Description</p>
                <p className="text-muted-foreground">{selectedShg.description || "Not provided"}</p>
              </div>

              <div>
                <p className="font-semibold">State</p>
                <p className="text-muted-foreground">{selectedShg.state || "Not provided"}</p>
              </div>

              <div>
                <p className="font-semibold">District</p>
                <p className="text-muted-foreground">{selectedShg.district || "Not provided"}</p>
              </div>

              <div>
                <p className="font-semibold">Village / Town</p>
                <p className="text-muted-foreground">{selectedShg.village || "Not provided"}</p>
              </div>

              <div>
                <p className="font-semibold">Activities</p>
                <p className="text-muted-foreground">{selectedShg.activities || "Not provided"}</p>
              </div>

              <div>
                <p className="font-semibold">Registration date</p>
                <p className="text-muted-foreground">{formatDate(selectedShg.created_at)}</p>
              </div>

              <div>
                <p className="font-semibold">Current status</p>
                <p className="capitalize text-muted-foreground">{selectedShg.status}</p>
              </div>

              <div>
                <p className="font-semibold">SHG ID</p>
                <p className="break-all text-muted-foreground">{selectedShg.id}</p>
              </div>
            </div>
          )}

          <DialogFooter className="flex flex-wrap gap-2">
            {selectedShg?.status === "pending" && (
              <>
                <Button disabled={busy} onClick={() => decide(selectedShg.id, "approved")}>
                  Approve
                </Button>

                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => decide(selectedShg.id, "rejected")}
                >
                  Reject
                </Button>
              </>
            )}

            <Button variant="secondary" onClick={() => setSelectedShg(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function RoleManager() {
  const [query, setQuery] = useState("");
  const [role, setRole] = useState<Role>("coordinator");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");

  const people = useQuery({
    queryKey: ["people", query],
    enabled: query.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, state, district")
        .ilike("full_name", `%${query.trim()}%`)
        .limit(10);

      if (error) throw error;
      return data ?? [];
    },
  });

  const grant = async (userId: string) => {
    if ((role === "state_admin" || role === "district_admin") && !state.trim()) {
      toast.error("Enter the state this administrator manages");
      return;
    }

    if (role === "district_admin" && !district.trim()) {
      toast.error("Enter the district this administrator manages");
      return;
    }

    try {
      const { error } = await supabase.from("user_roles").insert({
        user_id: userId,
        role,
        scope_state: state.trim() || null,
        scope_district: district.trim() || null,
      });

      if (error) {
        if (error.code === "23505") {
          toast.error("This person already has that role");
        } else {
          toast.error(error.message);
        }
        return;
      }

      toast.success(`${ROLE_LABELS[role]} role assigned`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : "Unable to assign role");
    }
  };

  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-xl font-semibold">Manage administrator roles</h3>
        <p className="text-sm text-muted-foreground">
          Search for a registered user and assign an administrative role.
        </p>
      </div>

      <div className="space-y-3 rounded-xl border bg-card p-4">
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search user by full name"
        />

        <Select value={role} onValueChange={(value) => setRole(value as Role)}>
          <SelectTrigger>
            <SelectValue placeholder="Select role" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="coordinator">Coordinator</SelectItem>
            <SelectItem value="district_admin">District Administrator</SelectItem>
            <SelectItem value="state_admin">State Administrator</SelectItem>
            <SelectItem value="national_admin">National Administrator</SelectItem>
          </SelectContent>
        </Select>

        {(role === "district_admin" || role === "state_admin") && (
          <Input
            value={state}
            onChange={(event) => setState(event.target.value)}
            placeholder="State"
          />
        )}

        {role === "district_admin" && (
          <Input
            value={district}
            onChange={(event) => setDistrict(event.target.value)}
            placeholder="District"
          />
        )}

        {query.trim().length >= 2 && people.isLoading && (
          <p className="text-sm text-muted-foreground">Searching users...</p>
        )}

        {people.isError && <p className="text-sm text-destructive">Unable to search users.</p>}

        <div className="space-y-2">
          {people.data?.map((person) => (
            <div
              key={person.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">{person.full_name || "Unnamed user"}</p>
                <p className="text-sm text-muted-foreground">
                  {[person.district, person.state].filter(Boolean).join(", ") ||
                    "Location not provided"}
                </p>
              </div>

              <Button size="sm" onClick={() => grant(person.id)}>
                Assign role
              </Button>
            </div>
          ))}

          {query.trim().length >= 2 && !people.isLoading && people.data?.length === 0 && (
            <p className="text-sm text-muted-foreground">No matching users found.</p>
          )}
        </div>
      </div>
    </section>
  );
}
