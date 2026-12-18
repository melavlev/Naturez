import voices from "@/content/spirits.json";
import { speciesById, type Species } from "@/lib/game/config";
import type { Locale } from "@/lib/i18n";

type Voice = (typeof voices.spirits)["shorshon"];

export type SpiritView = {
  id: string;
  name: string;
  epithet: string;
  origin: string;
  inspiredBy: string;
  line: string;
  accent: string;
  image: string;
  species: Species;
};

/** Everything a screen needs to show a spirit in the player's language. */
export function spiritView(speciesId: string, locale: Locale): SpiritView | null {
  const species = speciesById(speciesId);
  const voice = (voices.spirits as Record<string, Voice>)[speciesId];
  if (!species || !voice) return null;
  const he = locale === "he";
  return {
    id: species.id,
    name: he ? species.nameHe : voice.nameEn,
    epithet: he ? species.epithetHe : voice.epithetEn,
    origin: he ? voice.originHe : voice.originEn,
    inspiredBy: he ? species.inspiredByHe : voice.inspiredByEn,
    line: he ? voice.lineHe : voice.lineEn,
    accent: species.accent,
    image: `/spirits/${species.id}.png`,
    species,
  };
}

/** Care resources each path's spirits eat. */
export const FOOD_BY_PATH: Record<string, string[]> = {
  planting: ["water"],
  gardening: ["water", "good_soil", "seeds"],
  foraging: ["wild_plants", "seeds"],
  birding: ["feathers", "seeds"],
  volunteering: ["golden_seed"],
};
