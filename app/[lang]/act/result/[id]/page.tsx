import Link from "next/link";
import { Panel } from "@/components/Panel";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ShareButton } from "@/components/ShareButton";
import { requirePlayer } from "@/lib/auth";
import { speciesById, type StageId } from "@/lib/game/config";
import { fill } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../../../dictionaries";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

type Details = {
  level?: "treegrowKit" | "photoPlantIdConfirmed" | "photoTimeLocation" | "selfReport";
  xp_target?: "active" | "pool" | "none";
  evolved_to?: StageId | null;
  resource?: string | null;
  resource_amount?: number;
};

/** S6 · result of the checks: XP, trust in words, resources, Pl@ntNet credit and an encounter if one appeared. */
export default async function ActionResult({ params }: PageProps<"/[lang]/act/result/[id]">) {
  const [dict, locale, { id }] = await Promise.all([getDictionary(), getLocale(), params]);
  await requirePlayer(locale);
  const supabase = await createClient();
  const t = dict.result;

  const { data: action } = await supabase
    .from("actions")
    .select("id, action_type_id, status, xp_awarded, details, naturez_id")
    .eq("id", id)
    .maybeSingle();

  if (!action) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
        <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
        <p className="text-lg">{t.notFound}</p>
        <Link href={`/${locale}/garden`} className="font-bold underline">
          {t.home}
        </Link>
      </main>
    );
  }

  const [{ data: photo }, { data: encounter }, { data: spirit }] = await Promise.all([
    supabase.from("action_photos").select("plantnet_result").eq("action_id", id).maybeSingle(),
    supabase.from("encounters").select("id, outcome").eq("action_id", id).maybeSingle(),
    action.naturez_id
      ? supabase.from("naturez").select("species_id, nickname").eq("id", action.naturez_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const details = (action.details ?? {}) as Details;
  const levelKey = action.status === "review" ? "review" : (details.level ?? "photoTimeLocation");
  const resourceNames = t.resourceNames as Record<string, string>;
  const plantnet = photo?.plantnet_result as { results?: { score: number; species: { scientificNameWithoutAuthor?: string; commonNames?: string[] } }[] } | null;
  const topPlant = plantnet?.results?.[0];
  const spiritName = spirit ? (spirit.nickname ?? speciesById(spirit.species_id)?.nameHe ?? "") : "";
  const hitLimit = action.xp_awarded === 0 && details.xp_target === "none" && action.status === "verified";

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />

      <Panel tone className="p-6 text-center">
        <p className="font-display text-5xl">{action.xp_awarded > 0 ? fill(t.xpEarned, { xp: action.xp_awarded }) : t.noXp}</p>
        <p className="mt-3 text-lg font-bold">{(t.levels as Record<string, string>)[levelKey]}</p>
      </Panel>

      {details.evolved_to && spiritName ? (
        <Panel tone className="p-5 text-center">
          <p aria-hidden="true" className="-rotate-3 font-sfx text-6xl font-bold leading-none">
            {t.evolvedSfx}
          </p>
          <p className="mt-2 font-display text-2xl">
            {fill(t.evolved, { name: spiritName, stage: (dict.spirit.stages as Record<string, string>)[details.evolved_to] })}
          </p>
        </Panel>
      ) : null}

      {hitLimit ? <p className="border-[2.5px] border-ink bg-card p-3">{t.limit}</p> : null}

      {details.resource && (details.resource_amount ?? 0) > 0 ? (
        <Panel className="p-4">
          <p className="text-lg">
            {t.resources}: <b>{details.resource_amount} {resourceNames[details.resource] ?? details.resource}</b>
          </p>
          {action.xp_awarded > 0 ? (
            <p className="mt-1">{details.xp_target === "active" ? fill(t.toSpirit, { name: spiritName }) : t.toPool}</p>
          ) : null}
        </Panel>
      ) : null}

      {topPlant ? (
        <Panel className="p-4">
          <p className="font-bold">{t.plantnetSaw}</p>
          <p className="text-lg">
            {topPlant.species.commonNames?.[0] ?? topPlant.species.scientificNameWithoutAuthor}{" "}
            <i lang="la" dir="ltr">
              ({topPlant.species.scientificNameWithoutAuthor})
            </i>{" "}
            · {Math.round(topPlant.score * 100)}%
          </p>
          <p className="mt-2 text-sm">
            <a href="https://plantnet.org" target="_blank" rel="noreferrer" className="underline">
              {t.plantnetCredit}
            </a>
          </p>
        </Panel>
      ) : null}

      {encounter && !encounter.outcome ? (
        <Link
          href={`/${locale}/encounter/${encounter.id}`}
          className="flex min-h-16 items-center justify-center bg-night px-5 text-center font-display text-2xl text-paper shadow-[6px_6px_0_0_var(--color-spirit-shorshon)]"
        >
          {t.encounter}
        </Link>
      ) : null}

      {action.status === "verified" ? (
        <ShareButton
          label={dict.share.button}
          copiedLabel={dict.share.copied}
          url="https://naturez.vercel.app"
          text={fill(dict.share.text, {
            what: fill(dict.share.what, { action: (dict.actionNames as Record<string, string>)[action.action_type_id] ?? "" }),
          })}
        />
      ) : null}

      <div className="mt-auto flex items-center justify-between gap-3">
        <Link href={`/${locale}/garden`} className="min-h-11 content-center font-bold underline">
          {t.home}
        </Link>
        <Link href={`/${locale}/act`} className="min-h-11 content-center font-bold underline">
          {t.another}
        </Link>
      </div>
    </main>
  );
}
