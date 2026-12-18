import Link from "next/link";
import { Panel } from "@/components/Panel";
import { ScreenHeader } from "@/components/ScreenHeader";
import { requirePlayer } from "@/lib/auth";
import { playableActions } from "@/lib/game/catalog";
import { startOfLocalDay } from "@/lib/game/day";
import { fill } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { getDictionary, getLocale } from "../dictionaries";

/** Depends on who is signed in, so it renders per request. */
export const instant = false;

const PATH_ACCENT: Record<string, string> = {
  planting: "var(--color-spirit-shorshon)",
  gardening: "var(--color-spirit-dvornit)",
};

/** S4 · choose an action. Actions that reached today's limit are greyed with "tomorrow". */
export default async function ChooseAction() {
  const [dict, locale] = await Promise.all([getDictionary(), getLocale()]);
  const profile = await requirePlayer(locale);
  const supabase = await createClient();
  const { data: today } = await supabase
    .from("actions")
    .select("action_type_id")
    .eq("player_id", profile.id)
    .gt("xp_awarded", 0)
    .gte("performed_at", startOfLocalDay(new Date()).toISOString());
  const done = new Map<string, number>();
  for (const row of today ?? []) done.set(row.action_type_id, (done.get(row.action_type_id) ?? 0) + 1);

  const actions = playableActions();
  const paths = [...new Set(actions.map((a) => a.path))];
  const t = dict.act;
  const names = dict.actionNames as Record<string, string>;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-4 pb-8 pt-4">
      <ScreenHeader
        poweredBy={dict.brand.poweredBy}
        logoAlt={dict.brand.logoAlt}
        back={{ href: `/${locale}/garden`, label: t.back }}
      />
      <h1 className="font-display text-3xl">{t.title}</h1>

      {paths.map((path) => (
        <section key={path} aria-labelledby={`path-${path}`} className="flex flex-col gap-2">
          <h2 id={`path-${path}`} className="font-display text-xl">
            {dict.paths[path as keyof typeof dict.paths]}
          </h2>
          <ul className="flex flex-col gap-2">
            {actions
              .filter((a) => a.path === path)
              .map((a) => {
                const full = (done.get(a.id) ?? 0) >= a.dailyLimit;
                const body = (
                  <>
                    <span className="font-bold">{names[a.id]}</span>
                    <span className="shrink-0 text-sm font-bold">{full ? t.tomorrow : fill(t.xp, { xp: a.baseXp })}</span>
                  </>
                );
                return (
                  <li key={a.id}>
                    {full ? (
                      <div
                        aria-disabled="true"
                        className="flex min-h-14 items-center justify-between gap-3 border-[2.5px] border-ink/40 bg-paper px-4 text-ink/60"
                      >
                        {body}
                      </div>
                    ) : (
                      <Link
                        href={`/${locale}/act/${a.id}`}
                        className="flex min-h-14 items-center justify-between gap-3 border-[2.5px] border-ink bg-card px-4 shadow-[4px_4px_0_0_var(--accent)]"
                        style={{ ["--accent" as string]: PATH_ACCENT[path] ?? "var(--color-ink)" }}
                      >
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}

      <Panel tone className="p-4">
        <p className="font-display text-xl">
          {dict.paths.foraging} · {t.soon}
        </p>
        <p className="mt-1">{t.soonBody}</p>
      </Panel>
    </main>
  );
}
