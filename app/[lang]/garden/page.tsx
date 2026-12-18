import Image from "next/image";
import Link from "next/link";
import { Meter } from "@/components/Meter";
import { Panel } from "@/components/Panel";
import { ScreenHeader } from "@/components/ScreenHeader";
import { requirePlayer } from "@/lib/auth";
import { seasonOf } from "@/lib/game/battle";
import { careAt } from "@/lib/game/care";
import { balance, type StageId } from "@/lib/game/config";
import { GAME_TIME_ZONE } from "@/lib/game/day";
import { stageProgress } from "@/lib/game/stages";
import { fill } from "@/lib/format";
import { spiritView } from "@/lib/spirits";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../dictionaries";
import { signOut } from "../login/actions";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

function greetingKey(hour: number): "morning" | "noon" | "evening" | "night" {
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 17) return "noon";
  if (hour >= 17 && hour < 22) return "evening";
  return "night";
}

/** S3 · the garden (home). */
export default async function Garden() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const profile = await requirePlayer(locale);
  const t = dict.garden;
  const ts = dict.spirit;
  const supabase = await createClient();
  const now = new Date();

  const [{ data: spirits }, { data: pools }, { count: actionCount }, { count: treeCount }] = await Promise.all([
    supabase
      .from("naturez")
      .select("id, species_id, nickname, stage, xp, satiety, mood, energy, last_cared_at, is_hibernating, is_active")
      .eq("owner_id", profile.id)
      .order("adopted_at"),
    supabase.from("xp_pools").select("path, xp").eq("player_id", profile.id).gt("xp", 0),
    supabase.from("actions").select("id", { count: "exact", head: true }).eq("player_id", profile.id).eq("status", "verified"),
    supabase.from("trees").select("id", { count: "exact", head: true }).eq("owner_id", profile.id).eq("status", "alive"),
  ]);

  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: GAME_TIME_ZONE }).format(now));
  const active = spirits?.find((s) => s.is_active) ?? null;
  const activeView = active ? spiritView(active.species_id, locale) : null;
  const care = active
    ? careAt(
        { satiety: active.satiety, mood: active.mood, energy: active.energy, lastCaredAt: new Date(active.last_cared_at), isHibernating: active.is_hibernating },
        now,
      )
    : null;
  const progress = active ? stageProgress(active.xp) : null;
  const stages = ts.stages as Record<StageId, string>;
  const meters = ts.meters as Record<string, string>;
  const seasons = t.season as Record<string, string>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} />

      <div>
        <h1 className="font-display text-3xl">
          {t[greetingKey(hour)]}, {profile.display_name}
        </h1>
        <p className="font-bold">{seasons[seasonOf(now)]}</p>
      </div>

      {active && activeView && care && progress ? (
        <Link href={`/${locale}/spirit/${active.id}`} className="block">
          <Panel className="p-0">
            <div className="flex items-center gap-4 bg-night p-4 text-paper">
              <Image
                src={activeView.image}
                alt=""
                width={104}
                height={104}
                className={`rounded-full border-2 border-paper/60 ${care.isHibernating ? "grayscale" : ""}`}
                priority
              />
              <div className="flex flex-col gap-1">
                <p className="font-display text-2xl" style={{ color: activeView.accent }}>
                  {active.nickname ?? activeView.name}
                </p>
                <p className="font-bold">{stages[active.stage as StageId]}</p>
                <p className="text-sm">
                  {care.isHibernating ? fill(ts.hibernating, { name: activeView.name }) : `“${activeView.line}”`}
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 p-4">
              <Meter
                label={progress.next ? fill(t.toNext, { xp: progress.xpToNext, stage: stages[progress.next.id] }) : ts.maxStage}
                value={progress.fraction * 100}
                accent={activeView.accent}
              />
              <div className="grid grid-cols-3 gap-3">
                <Meter label={meters.satiety} value={care.satiety} accent={activeView.accent} />
                <Meter label={meters.mood} value={care.mood} accent={activeView.accent} />
                <Meter label={meters.energy} value={care.energy} accent={activeView.accent} />
              </div>
            </div>
          </Panel>
        </Link>
      ) : (
        <Panel tone className="p-5">
          <p className="font-display text-2xl">{t.noSpirit}</p>
          <p className="mt-2 text-lg">{t.noSpiritBody}</p>
        </Panel>
      )}

      {(pools ?? []).map((p) => (
        <p key={p.path} className="border-[2.5px] border-ink bg-card p-3">
          {fill(t.pool, { xp: p.xp, path: dict.paths[p.path as keyof typeof dict.paths] })}
        </p>
      ))}

      <section aria-labelledby="your-spirits">
        <h2 id="your-spirits" className="mb-2 font-display text-xl">
          {t.yourSpirits}
        </h2>
        <ul className="grid grid-cols-6 gap-2">
          {balance.species.map((s) => {
            const mine = spirits?.find((n) => n.species_id === s.id);
            const view = spiritView(s.id, locale);
            return (
              <li key={s.id}>
                {mine && view ? (
                  <Link href={`/${locale}/spirit/${mine.id}`} aria-label={view.name} className="block">
                    <Image src={view.image} alt="" width={56} height={56} className="aspect-square w-full rounded-full border-2 border-ink" />
                  </Link>
                ) : (
                  <span
                    role="img"
                    aria-label={t.hidden}
                    className="flex aspect-square w-full items-center justify-center rounded-full border-2 border-dashed border-ink/50 font-display text-ink/50"
                  >
                    ?
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="green" className="grid grid-cols-2 gap-2">
        <h2 id="green" className="col-span-2 font-display text-xl">
          {t.green}
        </h2>
        <div className="border-[2.5px] border-ink bg-card p-3">
          <p className="font-display text-3xl">{actionCount ?? 0}</p>
          <p className="text-sm font-bold">{t.greenPersonal}</p>
        </div>
        <div className="border-[2.5px] border-ink bg-card p-3">
          <p className="font-display text-3xl">{treeCount ?? 0}</p>
          <p className="text-sm font-bold">{t.greenWorld}</p>
        </div>
      </section>

      <Link
        href={`/${locale}/act`}
        className="flex min-h-14 items-center justify-center bg-ink px-5 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)]"
      >
        + {t.act}
      </Link>

      <form action={signOut} className="mt-auto">
        <input type="hidden" name="lang" value={locale} />
        <button type="submit" className="min-h-11 px-2 font-bold underline">
          {t.signOut}
        </button>
      </form>
    </main>
  );
}
