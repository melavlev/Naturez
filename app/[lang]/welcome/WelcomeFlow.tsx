"use client";

import { useActionState, useState } from "react";
import { Panel } from "@/components/Panel";
import { completeWelcome, type WelcomeState } from "./actions";

type Strings = {
  panel1: string;
  panel2: string;
  panel3: string;
  next: string;
  skip: string;
  birthYear: string;
  birthYearHelp: string;
  pathTitle: string;
  paths: { planting: string; foraging: string; gardening: string };
  finish: string;
  errorYear: string;
  under16: string;
};

const PATH_COLORS = {
  planting: "var(--color-spirit-shorshon)",
  foraging: "var(--color-spirit-hubeizon)",
  gardening: "var(--color-spirit-dvornit)",
} as const;

export function WelcomeFlow({ lang, t, invite }: { lang: string; t: Strings; invite?: string }) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<WelcomeState, FormData>(completeWelcome, {});
  const panels = [t.panel1, t.panel2];

  if (step < panels.length) {
    return (
      <div className="flex flex-1 flex-col gap-4">
        <Panel tone className="flex flex-1 items-center p-6">
          <p className="font-display text-4xl leading-tight" aria-live="polite">
            {panels[step]}
          </p>
        </Panel>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setStep(panels.length)} className="min-h-11 px-2 font-bold underline">
            {t.skip}
          </button>
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="min-h-12 bg-ink px-6 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)]"
          >
            {t.next}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      {invite ? <input type="hidden" name="invite" value={invite} /> : null}
      <Panel tone className="p-6">
        <p className="font-display text-3xl leading-tight">{t.panel3}</p>
      </Panel>

      <fieldset className="border-[2.5px] border-ink bg-card p-4">
        <legend className="px-1 font-bold">{t.pathTitle}</legend>
        <div className="grid grid-cols-3 gap-2">
          {(Object.keys(t.paths) as (keyof Strings["paths"])[]).map((p, i) => (
            <label
              key={p}
              className="flex min-h-14 cursor-pointer items-center justify-center border-[2.5px] border-ink bg-paper px-2 text-center font-display text-lg has-[:checked]:shadow-[4px_4px_0_0_var(--accent)] has-[:checked]:bg-card has-[:focus-visible]:outline has-[:focus-visible]:outline-2"
              style={{ ["--accent" as string]: PATH_COLORS[p] }}
            >
              <input type="radio" name="path" value={p} defaultChecked={i === 0} className="sr-only" />
              {t.paths[p]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-1 border-[2.5px] border-ink bg-card p-4">
        <label htmlFor="birthYear" className="font-bold">
          {t.birthYear}
        </label>
        <input
          id="birthYear"
          name="birthYear"
          type="number"
          inputMode="numeric"
          min={1910}
          max={new Date().getFullYear()}
          required
          dir="ltr"
          aria-describedby="birthYear-help"
          className="min-h-12 border-[2.5px] border-ink bg-paper px-3 text-lg"
        />
        <p id="birthYear-help" className="text-sm">
          {t.birthYearHelp}
        </p>
      </div>

      {state.error ? (
        <p role="alert" className="border-[2.5px] border-ink bg-gold/40 p-3 font-bold">
          {state.error === "under16" ? t.under16 : t.errorYear}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="mt-auto min-h-12 bg-ink px-6 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)] disabled:opacity-60"
      >
        {t.finish}
      </button>
    </form>
  );
}
