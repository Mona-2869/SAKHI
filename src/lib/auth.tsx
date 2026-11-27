import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Role = "member" | "buyer" | "coordinator" | "district_admin" | "state_admin" | "national_admin";
export type RoleRow = { role: Role; scope_state: string | null; scope_district: string | null };

export function useSession() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  return { session, user: session?.user ?? null, ready };
}

export function useMe() {
  const { user, ready } = useSession();
  const q = useQuery({
    queryKey: ["me", user?.id],
    enabled: !!user,
    queryFn: async () => {
      if (!user) return { profile: null, roles: [] as RoleRow[] };
      const [profileResult, roleResult] = await Promise.all([
        supabase.rpc("my_profile").maybeSingle(),
        supabase.from("user_roles").select("role, scope_state, scope_district").eq("user_id", user.id),
      ]);
      if (profileResult.error) throw profileResult.error;
      if (roleResult.error) throw roleResult.error;
      return { profile: profileResult.data, roles: (roleResult.data ?? []) as RoleRow[] };
    },
  });
  const roles = q.data?.roles ?? [];
  const has = (r: Role) => roles.some((x) => x.role === r);
  return {
    user, ready, loading: !!user && q.isLoading,
    profile: q.data?.profile ?? null, roles, has,
    isAdmin: has("national_admin") || has("state_admin") || has("district_admin"),
    refetch: q.refetch,
  };
}
