import trees from "@/content/plants/trees.json";
import { balance, type ActionType } from "./config";

/**
 * Actions open in the first pilot week. Foraging and remedies wait for the expert-reviewed
 * allow-list (CLAUDE.md, rule 4); recruiting and tree milestones are awarded by the system.
 */
export const PLAYABLE_NOW = ["plant_tree", "care_tree", "sow_plant", "tend_bed", "compost_add", "compost_turn"] as const;

/** Actions whose photo is checked with Pl@ntNet. */
export const PLANT_ID_ACTIONS = new Set<string>(["plant_tree", "care_tree", "sow_plant"]);

/** Actions that need one of the player's trees. */
export const NEEDS_TREE = new Set<string>(["care_tree"]);

export const isPlayable = (id: string) => (PLAYABLE_NOW as readonly string[]).includes(id);

export const playableActions = (): ActionType[] =>
  balance.actionTypes.filter((a) => isPlayable(a.id));

export type TreeOption = { id: string; he: string; en: string; genus: string };
export const treeOptions: TreeOption[] = trees.trees;
export const treeById = (id: string) => treeOptions.find((t) => t.id === id);
export const treeByHebrewName = (name: string) => treeOptions.find((t) => t.he === name);
