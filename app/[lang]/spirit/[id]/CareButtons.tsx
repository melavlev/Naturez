"use client";

import { useActionState } from "react";
import { careForSpirit, type CareResult } from "../actions";

type Props = {
  lang: string;
  naturezId: string;
  foods: { id: string; label: string; amount: number }[];
  momentsLeft: number;
  closed: boolean;
  t: { feed: string; noFood: string; pet: string; play: string; talk: string; momentsLeft: string; closed: string; errors: Record<string, string> };
};

const btn =
  "min-h-12 border-[2.5px] border-ink bg-card px-4 font-display text-lg shadow-[3px_3px_0_0_var(--color-ink)] disabled:opacity-50 disabled:shadow-none";

export function CareButtons({ lang, naturezId, foods, momentsLeft, closed, t }: Props) {
  const [state, action, pending] = useActionState<CareResult, FormData>(careForSpirit, {});
  const available = foods.filter((f) => f.amount > 0);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="naturezId" value={naturezId} />
      <input type="hidden" name="kind" value="feed" />

      {available.length ? (
        <div className="flex flex-wrap gap-2">
          {available.map((f) => (
            <button key={f.id} type="submit" name="resource" value={f.id} disabled={pending} className={btn}>
              {t.feed.replace("{resource}", f.label)} ({f.amount})
            </button>
          ))}
        </div>
      ) : (
        <p>{t.noFood}</p>
      )}

      {closed ? <p className="font-bold">{t.closed}</p> : null}
      <div className="grid grid-cols-3 gap-2">
        {(["pet", "play", "talk"] as const).map((k) => (
          <button
            key={k}
            type="submit"
            formAction={(fd: FormData) => {
              fd.set("kind", k);
              return action(fd);
            }}
            disabled={pending || closed}
            className={btn}
          >
            {t[k]}
          </button>
        ))}
      </div>
      <p className="text-sm">{t.momentsLeft.replace("{n}", String(momentsLeft))}</p>
      {state.error ? (
        <p role="alert" className="font-bold">
          {t.errors[state.error]}
        </p>
      ) : null}
    </form>
  );
}
