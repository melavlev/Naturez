"use server";

import { redirect } from "next/navigation";
import { hasLocale } from "@/lib/i18n";
import { getPlayerId } from "@/lib/auth";
import { ageGroup } from "@/lib/game/age";
import { createAdminClient } from "@/lib/supabase/admin";

export type WelcomeState = { error?: "year" | "under16" };

const PATHS = new Set(["planting", "foraging", "gardening"]);

export async function completeWelcome(_prev: WelcomeState, formData: FormData): Promise<WelcomeState> {
  const lang = String(formData.get("lang") ?? "he");
  const locale = hasLocale(lang) ? lang : "he";
  const playerId = await getPlayerId();
  if (!playerId) redirect(`/${locale}/login`);

  const birthYear = Number(formData.get("birthYear"));
  const group = ageGroup(birthYear);
  if (group === "invalid") return { error: "year" };
  if (group === "under16") return { error: "under16" };

  const pathValue = String(formData.get("path") ?? "");
  const firstPath = PATHS.has(pathValue) ? pathValue : null;
  const adult = group === "adult";

  const admin = createAdminClient();
  const update: Record<string, unknown> = {
    birth_year: birthYear,
    is_minor: !adult,
    share_public: adult,
    first_path: firstPath,
    locale,
    onboarded_at: new Date().toISOString(),
  };

  const invite = String(formData.get("invite") ?? "").slice(0, 32);
  if (invite) {
    const { data: row } = await admin
      .from("invites")
      .select("code, inviter_id, joined_id")
      .eq("code", invite)
      .maybeSingle();
    if (row && !row.joined_id && row.inviter_id !== playerId) {
      update.invited_by = row.inviter_id;
      await admin
        .from("invites")
        .update({ joined_id: playerId, joined_at: new Date().toISOString() })
        .eq("code", invite)
        .is("joined_id", null);
    }
  }

  const { error } = await admin.from("profiles").update(update).eq("id", playerId);
  if (error) throw new Error("Could not save onboarding");
  redirect(`/${locale}/garden`);
}
