import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { one, type One } from "@/lib/format";

export type CohortOption = { id: string; name: string; programmeId: string; programme: string; label: string; starts_on: string | null; enrolment_open: boolean };

/** Every cohort with its programme, for selects and filters. */
export const getCohorts = cache(async (): Promise<CohortOption[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cohorts")
    .select("id, name, starts_on, enrolment_open, programme:programmes(id, title)")
    .order("starts_on", { ascending: false, nullsFirst: false });
  return (data ?? []).map((c) => {
    const p = one(c.programme as One<{ id: string; title: string }>);
    return { id: c.id, name: c.name, programmeId: p?.id ?? "", programme: p?.title ?? "", label: `${p?.title ?? "Programme"} · ${c.name}`, starts_on: c.starts_on, enrolment_open: c.enrolment_open };
  });
});

export type Person = { id: string; full_name: string | null; email: string | null; avatar_url: string | null; headline: string | null };

export const getPeople = cache(async (role: "student" | "instructor" | "mentor" | "admin"): Promise<Person[]> => {
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, email, avatar_url, headline").eq("role", role).order("full_name");
  return data ?? [];
});

export const getProgrammes = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("programmes").select("id, slug, title").order("sort_order");
  return data ?? [];
});

export const personName = (p: { full_name: string | null; email: string | null } | null | undefined) => p?.full_name || p?.email || "Unknown";
