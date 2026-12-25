import "server-only";
import { createClient } from "@/lib/supabase/server";

export const settingDefaults = {
  meeting_platform: "Google Meet",
  assessment_pass_mark: 50,
  assessment_beginner_below: 40,
  assessment_advanced_from: 70,
  required_projects: 3,
  attendance_required_pct: 75,
  payments_enabled: true,
  bank_details: "",
  whatsapp_link: "",
  support_email: "",
};
export type Settings = typeof settingDefaults;

export async function getSettings(): Promise<Settings> {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("key, value");
  const out: Record<string, unknown> = { ...settingDefaults };
  for (const row of data ?? []) if (row.key in settingDefaults) out[row.key] = row.value;
  return out as Settings;
}
