import Link from "next/link";
import { ScreenHeader } from "@/components/ScreenHeader";
import { requirePlayer } from "@/lib/auth";
import { balance } from "@/lib/game/config";
import { spiritView } from "@/lib/spirits";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../../dictionaries";
import { EncounterFlow } from "./EncounterFlow";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

/** S7 · encounter and adoption. */
export default async function Encounter({ params }: PageProps<"/[lang]/encounter/[id]">) {
  const [dict, locale, { id }] = await Promise.all([getDictionary(), getLocale(), params]);
  const profile = await requirePlayer(locale);
  const supabase = await createClient();
  const { data: encounter } = await supabase
    .from("encounters")
    .select("id, species_id, choices, outcome")
    .eq("id", id)
    .maybeSingle();
  const spirit = encounter ? spiritView(encounter.species_id, locale) : null;

  if (!encounter || !spirit || encounter.outcome) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
        <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />
        <p className="text-lg">{dict.encounter.gone}</p>
        <Link href={`/${locale}/garden`} className="font-bold underline">
          {dict.encounter.toGarden}
        </Link>
      </main>
    );
  }

  const { data: budRow } = await supabase
    .from("buds")
    .select("count")
    .eq("player_id", profile.id)
    .eq("species_id", spirit.id)
    .maybeSingle();

  const choices = (encounter.choices as string[])
    .map((c) => spiritView(c, locale))
    .filter((c) => c !== null)
    .map((c) => ({ id: c.id, label: c.inspiredBy }));

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 bg-night px-4 pb-8 pt-4 text-paper">
      <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} onDark />
      <EncounterFlow
        lang={locale}
        encounterId={encounter.id}
        spirit={{ id: spirit.id, name: spirit.name, epithet: spirit.epithet, line: spirit.line, image: spirit.image, accent: spirit.accent }}
        pathName={dict.paths[spirit.species.path as keyof typeof dict.paths]}
        choices={choices}
        buds={budRow?.count ?? 0}
        budsMax={balance.encounter.budsForGuaranteedAdoption}
        t={dict.encounter}
      />
    </main>
  );
}
