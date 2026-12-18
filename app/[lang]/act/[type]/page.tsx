import { notFound } from "next/navigation";
import { ScreenHeader } from "@/components/ScreenHeader";
import { requirePlayer } from "@/lib/auth";
import { NEEDS_TREE, isPlayable, treeOptions } from "@/lib/game/catalog";
import { actionTypeById } from "@/lib/game/config";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../../dictionaries";
import { CaptureForm } from "./CaptureForm";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

/** S5 · photograph the action. In-app camera, location only at the moment of capture. */
export default async function CaptureAction({ params }: PageProps<"/[lang]/act/[type]">) {
  const [dict, locale, { type }] = await Promise.all([getDictionary(), getLocale(), params]);
  const profile = await requirePlayer(locale);
  const action = actionTypeById(type);
  if (!action || !isPlayable(type)) notFound();

  let trees: { id: string; label: string }[] = [];
  if (NEEDS_TREE.has(type)) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("trees")
      .select("id, species_name, planted_at")
      .eq("owner_id", profile.id)
      .order("planted_at", { ascending: false })
      .limit(50);
    trees = (data ?? []).map((t) => ({
      id: t.id,
      label: `${t.species_name} · ${new Date(t.planted_at).toLocaleDateString(locale === "he" ? "he-IL" : "en-GB")}`,
    }));
  }

  const names = dict.actionNames as Record<string, string>;
  const help = dict.actionHelp as Record<string, string>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <ScreenHeader
        poweredBy={dict.brand.poweredBy}
        logoAlt={dict.brand.logoAlt}
        back={{ href: `/${locale}/act`, label: dict.act.back }}
      />
      <h1 className="font-display text-3xl">{names[type]}</h1>
      <p className="text-lg">{help[type]}</p>
      <CaptureForm
        lang={locale}
        actionType={type}
        t={dict.act}
        treeChoices={type === "plant_tree" ? treeOptions.map((o) => ({ id: o.id, label: locale === "he" ? o.he : o.en })) : null}
        askPlantName={type === "sow_plant"}
        trees={NEEDS_TREE.has(type) ? trees : null}
      />
    </main>
  );
}
