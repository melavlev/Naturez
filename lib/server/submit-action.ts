import "server-only";
import { randomUUID } from "node:crypto";
import { careAt, wake } from "@/lib/game/care";
import { actionTypeById, speciesById } from "@/lib/game/config";
import { NEEDS_TREE, PLANT_ID_ACTIONS, isPlayable, treeByHebrewName, treeById } from "@/lib/game/catalog";
import { startOfLocalDay } from "@/lib/game/day";
import { earnsEncounter, pickEncounterSpecies } from "@/lib/game/encounter";
import { evolvesBetween, stageForXp } from "@/lib/game/stages";
import { isDuplicateHash, matchPlant, scoreAction, type PlantCheck } from "@/lib/game/verification";
import { rewardForAction } from "@/lib/game/xp";
import { createAdminClient } from "@/lib/supabase/admin";
import { MAX_UPLOAD_BYTES, differenceHash, normalisePhoto } from "./photo";
import { identifyPlant } from "./plantnet";

export type SubmitInput = {
  actionTypeId: string;
  photo: File;
  capturedInApp: boolean;
  capturedAt: number;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  treePickId: string | null;
  plantText: string | null;
  treeId: string | null;
};

export type SubmitResult = { ok: true; actionId: string } | { ok: false; error: "type" | "photo" | "tree" | "server" };

const finite = (n: number | null) => (n !== null && Number.isFinite(n) ? n : null);

export async function submitAction(playerId: string, input: SubmitInput): Promise<SubmitResult> {
  const action = actionTypeById(input.actionTypeId);
  if (!action || !isPlayable(action.id)) return { ok: false, error: "type" };
  if (!input.photo || input.photo.size === 0 || input.photo.size > MAX_UPLOAD_BYTES || !input.photo.type.startsWith("image/"))
    return { ok: false, error: "photo" };

  const now = new Date();
  const admin = createAdminClient();

  // The tree this action is about, for tree care.
  let tree: { id: string; species_name: string } | null = null;
  if (NEEDS_TREE.has(action.id)) {
    if (!input.treeId) return { ok: false, error: "tree" };
    const { data } = await admin
      .from("trees")
      .select("id, species_name")
      .eq("id", input.treeId)
      .eq("owner_id", playerId)
      .maybeSingle();
    if (!data) return { ok: false, error: "tree" };
    tree = data;
  }

  let jpeg: Buffer;
  let hash: string;
  try {
    jpeg = await normalisePhoto(Buffer.from(await input.photo.arrayBuffer()));
    hash = await differenceHash(jpeg);
  } catch {
    return { ok: false, error: "photo" };
  }

  // Duplicates: compare with recent photos, except earlier photos of the same tree.
  const { data: recent } = await admin
    .from("action_photos")
    .select("phash, actions!inner(tree_id)")
    .order("id", { ascending: false })
    .limit(5000);
  const others = (recent ?? [])
    .filter((r) => !(tree && (r.actions as unknown as { tree_id: string | null }).tree_id === tree.id))
    .map((r) => r.phash as string);
  const duplicate = isDuplicateHash(hash, others);

  // Plant identification.
  let plant: PlantCheck = "not_applicable";
  let plantnet: Awaited<ReturnType<typeof identifyPlant>> = null;
  const picked = input.treePickId ? treeById(input.treePickId) : undefined;
  const reportedName = tree?.species_name ?? picked?.he ?? input.plantText?.trim() ?? null;
  if (PLANT_ID_ACTIONS.has(action.id)) {
    plantnet = await identifyPlant(jpeg);
    if (!plantnet) plant = "skipped";
    else {
      const genus = picked?.genus ?? (tree ? treeByHebrewName(tree.species_name)?.genus : undefined) ?? null;
      plant = matchPlant(plantnet.results, { genus, text: reportedName }) ? "matched" : "unmatched";
    }
  }

  const capturedAt = Math.min(input.capturedAt || now.getTime(), now.getTime());
  const outcome = scoreAction({
    capturedInApp: input.capturedInApp,
    captureAgeSec: (now.getTime() - capturedAt) / 1000,
    accuracyM: finite(input.accuracyM),
    duplicate,
    plant,
    kit: "none",
  });

  const lat = finite(input.lat);
  const lng = finite(input.lng);

  // A planted tree gets its own record (needed later for care, moments and the map).
  if (action.id === "plant_tree" && lat !== null && lng !== null && reportedName) {
    const { data: newTree } = await admin
      .from("trees")
      .insert({
        owner_id: playerId,
        species_name: reportedName.slice(0, 80),
        planted_at: new Date(capturedAt).toISOString().slice(0, 10),
        lat,
        lng,
      })
      .select("id, species_name")
      .single();
    if (newTree) tree = newTree;
  }

  // Daily limit: count today's actions of this type that earned something.
  const { count: earnedToday } = await admin
    .from("actions")
    .select("id", { count: "exact", head: true })
    .eq("player_id", playerId)
    .eq("action_type_id", action.id)
    .gt("xp_awarded", 0)
    .gte("performed_at", startOfLocalDay(now).toISOString());

  const { data: active } = await admin
    .from("naturez")
    .select("id, species_id, xp, satiety, mood, energy, last_cared_at, is_hibernating, stage")
    .eq("owner_id", playerId)
    .eq("is_active", true)
    .maybeSingle();
  const activeSpecies = active ? speciesById(active.species_id) : undefined;

  const reward = rewardForAction({
    action,
    multiplier: outcome.score,
    countedToday: earnedToday ?? 0,
    activeSpiritPath: activeSpecies?.path ?? null,
  });

  const evolvedTo =
    active && reward.xpTarget === "active" ? (evolvesBetween(active.xp, active.xp + reward.xp)?.id ?? null) : null;

  const actionId = randomUUID();
  const { error: actionError } = await admin.from("actions").insert({
    id: actionId,
    player_id: playerId,
    action_type_id: action.id,
    naturez_id: reward.xpTarget === "active" ? active?.id : null,
    tree_id: tree?.id ?? null,
    performed_at: new Date(capturedAt).toISOString(),
    lat,
    lng,
    details: { level: outcome.level, xp_target: reward.xpTarget, evolved_to: evolvedTo, species: reportedName, accuracy_m: finite(input.accuracyM), resource: reward.resource, resource_amount: reward.resourceAmount },
    trust_score: outcome.score,
    status: outcome.status,
    xp_awarded: reward.xp,
  });
  if (actionError) return { ok: false, error: "server" };

  const storagePath = `${playerId}/${actionId}/1.jpg`;
  await admin.storage.from("action-photos").upload(storagePath, jpeg, { contentType: "image/jpeg", upsert: false });
  await admin.from("action_photos").insert({
    action_id: actionId,
    storage_path: storagePath,
    phash: hash,
    captured_in_app: input.capturedInApp,
    plantnet_result: plantnet
      ? { results: plantnet.results.slice(0, 5), remaining: plantnet.remainingIdentificationRequests ?? null }
      : null,
  });
  await admin.from("verifications").insert(
    outcome.checks.map((c) => ({ action_id: actionId, check_name: c.check, passed: c.passed, score_delta: c.delta, detail: c.detail ?? {} })),
  );

  // Rewards.
  if (reward.resource && reward.resourceAmount > 0) {
    await admin.rpc("add_resource", { p_player: playerId, p_resource: reward.resource, p_amount: reward.resourceAmount });
  }
  if (active) {
    const state = {
      satiety: active.satiety,
      mood: active.mood,
      energy: active.energy,
      lastCaredAt: new Date(active.last_cared_at),
      isHibernating: active.is_hibernating,
    };
    const awake = outcome.status === "verified" && careAt(state, now).isHibernating ? wake(state, now) : null;
    const xp = active.xp + (reward.xpTarget === "active" ? reward.xp : 0);
    const update: Record<string, unknown> = {};
    if (reward.xpTarget === "active") {
      update.xp = xp;
      update.stage = stageForXp(xp).id;
    }
    if (awake) {
      Object.assign(update, {
        satiety: awake.satiety,
        mood: awake.mood,
        energy: awake.energy,
        last_cared_at: awake.lastCaredAt.toISOString(),
        is_hibernating: false,
      });
    }
    if (Object.keys(update).length) await admin.from("naturez").update(update).eq("id", active.id);
  }
  if (reward.xpTarget === "pool") {
    await admin.rpc("add_pool_xp", { p_player: playerId, p_path: action.path, p_xp: reward.xp });
  }

  // Encounter chance.
  if (outcome.status === "verified" && earnsEncounter(outcome.score)) {
    const { data: owned } = await admin.from("naturez").select("species_id").eq("owner_id", playerId);
    const adopted = (owned ?? []).map((n) => n.species_id as string);
    const species = pickEncounterSpecies(action.path, adopted, Math.random());
    if (species) {
      const decoys = ["shorshon", "haruvit", "hubeizon", "olshit", "tolaon", "dvornit"]
        .filter((id) => id !== species.id)
        .sort(() => Math.random() - 0.5)
        .slice(0, 2);
      const choices = [species.id, ...decoys].sort(() => Math.random() - 0.5);
      await admin.from("encounters").insert({ player_id: playerId, action_id: actionId, species_id: species.id, choices });
    }
  }

  return { ok: true, actionId };
}
