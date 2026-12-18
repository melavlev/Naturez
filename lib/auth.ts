import "server-only";
import { redirect } from "next/navigation";
import type { Locale } from "@/lib/i18n";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export type Profile = {
  id: string;
  display_name: string;
  locale: "he" | "en";
  birth_year: number | null;
  is_minor: boolean;
  share_public: boolean;
  first_path: string | null;
  onboarded_at: string | null;
};

/** The signed-in player's id, verified from the access token, or null. */
export async function getPlayerId(): Promise<string | null> {
  if (!hasSupabaseEnv()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  return data?.claims?.sub ?? null;
}

export async function getProfile(): Promise<Profile | null> {
  const id = await getPlayerId();
  if (!id) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("id, display_name, locale, birth_year, is_minor, share_public, first_path, onboarded_at")
    .eq("id", id)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

/** For pages that need a signed-in, onboarded player. */
export async function requirePlayer(locale: Locale): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect(`/${locale}/login`);
  if (!profile.onboarded_at) redirect(`/${locale}/welcome`);
  return profile;
}
