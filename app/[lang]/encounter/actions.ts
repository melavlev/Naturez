"use server";

import { redirect } from "next/navigation";
import { getPlayerId } from "@/lib/auth";
import { speciesById } from "@/lib/game/config";
import { adoptionGuaranteed } from "@/lib/game/encounter";
import { stageForXp } from "@/lib/game/stages";
import { hasLocale } from "@/lib/i18n";
import { createAdminClient } from "@/lib/supabase/admin";

export type EncounterState =
  | { outcome: "pending" }
  | { outcome: "adopted"; naturezId: string }
  | { outcome: "bud"; buds: number }
  | { outcome: "gone" };

/** The identification mini-game (S7): a right answer, or enough buds, adopts the spirit. */
export async function answerEncounter(_prev: EncounterState, formData: FormData): Promise<EncounterState> {
  const lang = String(formData.get("lang") ?? "he");
  const playerId = await getPlayerId();
  if (!playerId) redirect(`/${hasLocale(lang) ? lang : "he"}/login`);

  const encounterId = String(formData.get("encounterId") ?? "");
  const choice = String(formData.get("choice") ?? "");
  const admin = createAdminClient();

  const { data: encounter } = await admin
    .from("encounters")
    .select("id, species_id, choices, outcome")
    .eq("id", encounterId)
    .eq("player_id", playerId)
    .maybeSingle();
  if (!encounter || encounter.outcome) return { outcome: "gone" };
  const species = speciesById(encounter.species_id);
  if (!species || !(encounter.choices as string[]).includes(choice)) return { outcome: "gone" };

  const { data: budRow } = await admin
    .from("buds")
    .select("count")
    .eq("player_id", playerId)
    .eq("species_id", species.id)
    .maybeSingle();
  const buds = budRow?.count ?? 0;

  // Claim the encounter first so a double tap cannot adopt twice.
  const correct = choice === species.id || adoptionGuaranteed(buds);
  const { data: claimed } = await admin
    .from("encounters")
    .update({ outcome: correct ? "adopted" : "bud" })
    .eq("id", encounterId)
    .is("outcome", null)
    .select("id");
  if (!claimed?.length) return { outcome: "gone" };

  if (!correct) {
    await admin.from("buds").upsert({ player_id: playerId, species_id: species.id, count: buds + 1 });
    return { outcome: "bud", buds: buds + 1 };
  }

  const [{ data: active }, { data: pool }] = await Promise.all([
    admin.from("naturez").select("id").eq("owner_id", playerId).eq("is_active", true).maybeSingle(),
    admin.from("xp_pools").select("xp").eq("player_id", playerId).eq("path", species.path).maybeSingle(),
  ]);
  const xp = pool?.xp ?? 0;
  const { data: spirit, error } = await admin
    .from("naturez")
    .insert({
      owner_id: playerId,
      species_id: species.id,
      xp,
      stage: stageForXp(xp).id,
      is_active: !active,
    })
    .select("id")
    .single();
  if (error || !spirit) {
    await admin.from("encounters").update({ outcome: null }).eq("id", encounterId);
    return { outcome: "pending" };
  }
  if (xp > 0) await admin.rpc("add_pool_xp", { p_player: playerId, p_path: species.path, p_xp: -xp });
  if (buds > 0) await admin.from("buds").upsert({ player_id: playerId, species_id: species.id, count: 0 });
  return { outcome: "adopted", naturezId: spirit.id };
}
