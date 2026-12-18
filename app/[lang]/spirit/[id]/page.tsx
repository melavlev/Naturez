import Image from "next/image";
import Link from "next/link";
import { Meter } from "@/components/Meter";
import { Panel } from "@/components/Panel";
import { ScreenHeader } from "@/components/ScreenHeader";
import { requirePlayer } from "@/lib/auth";
import { careAt, careLevel, isAsleepAt } from "@/lib/game/care";
import { balance, type StageId } from "@/lib/game/config";
import { localMinutes, startOfLocalDay } from "@/lib/game/day";
import { effectiveStats, stageProgress } from "@/lib/game/stages";
import { fill } from "@/lib/format";
import { FOOD_BY_PATH, spiritView } from "@/lib/spirits";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../../dictionaries";
import { makeActive } from "../actions";
import { CareButtons } from "./CareButtons";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

const TABS = ["state", "care", "skills"] as const;
type Tab = (typeof TABS)[number];

/** S8 · a spirit's page: status, care and skills. */
export default async function SpiritPage({ params, searchParams }: PageProps<"/[lang]/spirit/[id]">) {
  const [dict, locale, { id }, query] = await Promise.all([getDictionary(), getLocale(), params, searchParams]);
  const profile = await requirePlayer(locale);
  const t = dict.spirit;
  const supabase = await createClient();

  const { data: row } = await supabase
    .from("naturez")
    .select("id, species_id, nickname, stage, xp, satiety, mood, energy, last_cared_at, is_hibernating, is_active")
    .eq("id", id)
    .maybeSingle();
  const spirit = row ? spiritView(row.species_id, locale) : null;
  if (!row || !spirit) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
        <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} back={{ href: `/${locale}/garden`, label: t.back }} />
        <p className="text-lg">{t.notFound}</p>
      </main>
    );
  }

  const tab: Tab = TABS.includes(query.tab as Tab) ? (query.tab as Tab) : "state";
  const now = new Date();
  const care = careAt(
    { satiety: row.satiety, mood: row.mood, energy: row.energy, lastCaredAt: new Date(row.last_cared_at), isHibernating: row.is_hibernating },
    now,
  );
  const progress = stageProgress(row.xp);
  const stages = t.stages as Record<StageId, string>;
  const name = row.nickname ?? spirit.name;
  const resourceNames = dict.result.resourceNames as Record<string, string>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <ScreenHeader poweredBy={dict.brand.poweredBy} logoAlt={dict.brand.logoAlt} back={{ href: `/${locale}/garden`, label: t.back }} />

      <Panel className="p-0">
        <div className="flex items-center gap-4 bg-night p-4 text-paper">
          <Image
            src={spirit.image}
            alt=""
            width={112}
            height={112}
            className={`rounded-full border-2 border-paper/60 ${care.isHibernating ? "grayscale" : ""}`}
            priority
          />
          <div className="flex flex-col gap-1">
            <h1 className="font-display text-3xl" style={{ color: spirit.accent }}>
              {name}
            </h1>
            <p>
              {spirit.epithet} · {spirit.origin}
            </p>
            <p className="font-bold">
              {stages[row.stage as StageId]}
              {row.is_active ? ` · ${t.active}` : ""}
            </p>
          </div>
        </div>
        <p className="p-4 font-display text-xl">“{spirit.line}”</p>
      </Panel>

      {care.isHibernating ? (
        <Panel tone className="p-4">
          <p className="font-display text-xl">{fill(t.hibernating, { name })}</p>
          <p>{t.hibernatingBody}</p>
        </Panel>
      ) : null}

      <nav aria-label={name} className="grid grid-cols-3 border-[2.5px] border-ink">
        {TABS.map((k, i) => (
          <Link
            key={k}
            href={`/${locale}/spirit/${row.id}?tab=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={`flex min-h-12 items-center justify-center font-bold ${i > 0 ? "border-s-[2.5px] border-ink" : ""} ${tab === k ? "bg-ink text-paper" : "bg-card"}`}
          >
            {(t.tabs as Record<Tab, string>)[k]}
          </Link>
        ))}
      </nav>

      {tab === "state" ? <StateTab /> : null}
      {tab === "care" ? await CareTab() : null}
      {tab === "skills" ? await SkillsTab() : null}

      {!row.is_active ? (
        <form action={makeActive} className="mt-auto">
          <input type="hidden" name="lang" value={locale} />
          <input type="hidden" name="naturezId" value={row.id} />
          <button type="submit" className="min-h-12 w-full border-[2.5px] border-ink bg-card font-display text-lg">
            {t.makeActive}
          </button>
        </form>
      ) : null}
    </main>
  );

  function StateTab() {
    const stats = effectiveStats(spirit!.species, row!.stage as StageId);
    const statNames = t.stats as Record<string, string>;
    return (
      <section className="flex flex-col gap-4">
        <Panel className="p-4">
          <Meter label={progress.next ? fill(t.toNext, { xp: progress.xpToNext, stage: stages[progress.next.id] }) : t.maxStage} value={progress.fraction * 100} accent={spirit!.accent} />
        </Panel>
        <dl className="grid grid-cols-2 gap-2">
          {(Object.keys(stats) as (keyof typeof stats)[]).map((k) => (
            <div key={k} className="border-[2.5px] border-ink bg-card p-3">
              <dt className="text-sm font-bold">{statNames[k]}</dt>
              <dd className="font-display text-3xl">{stats[k]}</dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }

  async function CareTab() {
    const level = careLevel(care);
    const foods = FOOD_BY_PATH[spirit!.species.path] ?? [];
    const [{ data: stock }, { count }] = await Promise.all([
      supabase.from("resources").select("resource, amount").eq("player_id", profile.id).in("resource", foods),
      supabase
        .from("care_events")
        .select("id", { count: "exact", head: true })
        .eq("naturez_id", row!.id)
        .in("kind", ["pet", "play", "talk"])
        .gte("created_at", startOfLocalDay(now).toISOString()),
    ]);
    const amounts = new Map((stock ?? []).map((s) => [s.resource as string, s.amount as number]));
    const meters = t.meters as Record<string, string>;
    return (
      <section className="flex flex-col gap-4">
        <Panel className="flex flex-col gap-3 p-4">
          <p className="font-bold">{(t.careLevels as Record<string, string>)[level]}</p>
          <Meter label={meters.satiety} value={care.satiety} accent={spirit!.accent} />
          <Meter label={meters.mood} value={care.mood} accent={spirit!.accent} />
          <Meter label={meters.energy} value={care.energy} accent={spirit!.accent} />
        </Panel>
        <CareButtons
          lang={locale}
          naturezId={row!.id}
          foods={foods.map((f) => ({ id: f, label: resourceNames[f] ?? f, amount: amounts.get(f) ?? 0 }))}
          momentsLeft={Math.max(0, balance.care.mood.momentsPerDay - (count ?? 0))}
          closed={isAsleepAt(spirit!.species.sleepsBetween, localMinutes(now))}
          t={{
            feed: t.feed,
            noFood: t.noFood,
            pet: t.pet,
            play: t.play,
            talk: t.talk,
            momentsLeft: t.momentsLeft,
            closed: fill(t.asleepClock, { name }),
            errors: { closed: fill(t.asleepClock, { name }), food: t.noFood, gone: t.notFound },
          }}
        />
      </section>
    );
  }

  async function SkillsTab() {
    const { data: skills } = await supabase
      .from("skills")
      .select("id, name_he, name_en, unlock_stage, kind, power")
      .eq("species_id", spirit!.id);
    const order = balance.stages.map((s) => s.id);
    const reached = order.indexOf(row!.stage as StageId);
    const kinds = t.kinds as Record<string, string>;
    return (
      <ul className="flex flex-col gap-2">
        {(skills ?? [])
          .sort((a, b) => order.indexOf(a.unlock_stage) - order.indexOf(b.unlock_stage))
          .map((s) => {
            const open = order.indexOf(s.unlock_stage) <= reached;
            return (
              <li key={s.id} className={`border-[2.5px] p-3 ${open ? "border-ink bg-card" : "border-ink/40 bg-paper text-ink/70"}`}>
                <p className="font-display text-xl">{locale === "en" && s.name_en ? s.name_en : s.name_he}</p>
                <p className="text-sm">
                  {kinds[s.kind]}
                  {s.power ? ` · ${s.power}` : ""}
                  {open ? "" : ` · ${fill(t.skillLocked, { stage: stages[s.unlock_stage as StageId] })}`}
                </p>
              </li>
            );
          })}
      </ul>
    );
  }
}
