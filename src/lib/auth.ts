import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type Role = "student" | "instructor" | "mentor" | "admin" | "employer";
export type Viewer = {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  initials: string;
  role: Role;
  phone: string | null;
  headline: string | null;
  username: string | null;
  discoverable: boolean;
};

/** Data Access Layer: the signed-in user + profile, or a redirect to /login. Call inside <Suspense>. */
export const getViewer = cache(async (): Promise<Viewer> => {
  if (!isSupabaseConfigured) redirect("/login");
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, phone, headline, username, discoverable")
    .eq("id", data.user.id)
    .maybeSingle();

  const fullName = profile?.full_name || data.user.user_metadata?.full_name || data.user.email!.split("@")[0];
  const parts = String(fullName).trim().split(/\s+/);
  return {
    id: data.user.id,
    email: data.user.email!,
    fullName,
    firstName: parts[0],
    initials: (parts[0][0] + (parts[1]?.[0] ?? "")).toUpperCase(),
    role: (profile?.role as Role) ?? "student",
    phone: profile?.phone ?? null,
    headline: profile?.headline ?? null,
    username: profile?.username ?? null,
    discoverable: profile?.discoverable ?? false,
  };
});

export async function requireAdmin() {
  const viewer = await getViewer();
  if (viewer.role !== "admin") redirect("/dashboard");
  return viewer;
}

/** Public pages can personalise links without redirecting guests to login. */
export const getSignedInUserId = cache(async () => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
});
