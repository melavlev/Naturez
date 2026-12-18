"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { getPlayerId } from "@/lib/auth";
import { careAt, feed, isAsleepAt, moment, type CareState } from "@/lib/game/care";
import { speciesById } from "@/lib/game/config";
import { localMinutes, startOfLocalDay } from "@/lib/game/day";
import { hasLocale } from "@/lib/i18n";
import { FOOD_BY_PATH } from "@/lib/spirits";
import { createAdminClient } from "@/lib/supabase/admin";

export type CareResult = { error?: "closed" | "food" | "gone" };

const MOMENTS = new Set(["pet", "play", "talk"]);

/** A care moment (S8): feed with a resource, or pet, play, talk. All under a minute. */
export async function careForSpirit(_prev: CareResult, formData: FormData): Promise<CareResult> {
  const lang = String(formData.get("lang") ?? "he");
  const playerId = await getPlayerId();
  if (!playerId) redirect(`/${hasLocale(lang) ? lang : "he"}/login`);

  const naturezId = String(formData.get("naturezId") ?? "");
  const kind = String(formData.get("kind") ?? "");
  const admin = createAdminClient();
  const { data: spirit } = await admin
    .from("naturez")
    .select("id, species_id, satiety, mood, energy, last_cared_at, is_hibernating")
    .eq("id", naturezId)
    .eq("owner_id", playerId)
    .maybeSingle();
  const species = spirit ? speciesById(spirit.species_id) : undefined;
  if (!spirit || !species) return { error: "gone" };

  const now = new Date();
  const state: CareState = {
    satiety: spirit.satiety,
    mood: spirit.mood,
    energy: spirit.energy,
    lastCaredAt: new Date(spirit.last_cared_at),
    isHibernating: spirit.is_hibernating,
  };

  let next: CareState;
  let resource: string | null = null;
  if (kind === "feed") {
    resource = String(formData.get("resource") ?? "");
    if (!FOOD_BY_PATH[species.path]?.includes(resource)) return { error: "food" };
    const { data: stock } = await admin
      .from("resources")
      .select("amount")
      .eq("player_id", playerId)
      .eq("resource", resource)
      .maybeSingle();
    if (!stock || stock.amount < 1) return { error: "food" };
    await admin.rpc("add_resource", { p_player: playerId, p_resource: resource, p_amount: -1 });
    next = feed(state, 1, now);
  } else if (MOMENTS.has(kind)) {
    if (isAsleepAt(species.sleepsBetween, localMinutes(now))) return { error: "closed" };
    const { count } = await admin
      .from("care_events")
      .select("id", { count: "exact", head: true })
      .eq("naturez_id", spirit.id)
      .in("kind", [...MOMENTS])
      .gte("created_at", startOfLocalDay(now).toISOString());
    next = moment(state, count ?? 0, now);
  } else {
    return { error: "gone" };
  }

  await admin
    .from("naturez")
    .update({
      satiety: next.satiety,
      mood: next.mood,
      energy: next.energy,
      last_cared_at: next.lastCaredAt.toISOString(),
      is_hibernating: careAt(next, now).isHibernating,
    })
    .eq("id", spirit.id);
  await admin.from("care_events").insert({ naturez_id: spirit.id, player_id: playerId, kind, resource });
  refresh();
  return {};
}

/** Makes a spirit the active one: XP from its path now flows to it. */
export async function makeActive(formData: FormData) {
  const lang = String(formData.get("lang") ?? "he");
  const playerId = await getPlayerId();
  if (!playerId) redirect(`/${hasLocale(lang) ? lang : "he"}/login`);
  const naturezId = String(formData.get("naturezId") ?? "");
  const admin = createAdminClient();
  const { data: spirit } = await admin.from("naturez").select("id").eq("id", naturezId).eq("owner_id", playerId).maybeSingle();
  if (!spirit) return;
  await admin.from("naturez").update({ is_active: false }).eq("owner_id", playerId).eq("is_active", true);
  await admin.from("naturez").update({ is_active: true }).eq("id", spirit.id);
  refresh();
}
