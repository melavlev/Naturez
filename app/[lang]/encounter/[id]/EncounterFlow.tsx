"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useState } from "react";
import { fill } from "@/lib/format";
import { answerEncounter, type EncounterState } from "../actions";

type Strings = {
  panel1: string;
  panel2: string;
  skip: string;
  next: string;
  question: string;
  questionHelp: string;
  adopted: string;
  adoptedBody: string;
  bud: string;
  budBody: string;
  budCount: string;
  guaranteed: string;
  toSpirit: string;
  toGarden: string;
  gone: string;
};

type Spirit = { id: string; name: string; epithet: string; line: string; image: string; accent: string };

const panel = "border-[3px] border-paper/80 bg-ink";
const button =
  "min-h-12 px-6 font-display text-xl text-ink shadow-[4px_4px_0_0_var(--color-paper)] disabled:opacity-60";

export function EncounterFlow({
  lang,
  encounterId,
  spirit,
  pathName,
  choices,
  buds,
  budsMax,
  t,
}: {
  lang: string;
  encounterId: string;
  spirit: Spirit;
  pathName: string;
  choices: { id: string; label: string }[];
  buds: number;
  budsMax: number;
  t: Strings;
}) {
  const [step, setStep] = useState(0);
  const [state, action, pending] = useActionState<EncounterState, FormData>(answerEncounter, { outcome: "pending" });

  if (state.outcome === "adopted") {
    return (
      <section className="flex flex-1 flex-col items-center gap-4 text-center" aria-live="polite">
        <Image src={spirit.image} alt="" width={240} height={240} className="rounded-full" priority />
        <h1 className="font-display text-3xl">{fill(t.adopted, { name: spirit.name })}</h1>
        <p className="text-lg">{fill(t.adoptedBody, { path: pathName })}</p>
        <p className="font-display text-xl" style={{ color: spirit.accent }}>
          “{spirit.line}”
        </p>
        <Link
          href={`/${lang}/spirit/${state.naturezId}`}
          className={`${button} mt-auto flex items-center`}
          style={{ background: spirit.accent }}
        >
          {fill(t.toSpirit, { name: spirit.name })}
        </Link>
      </section>
    );
  }

  if (state.outcome === "bud" || state.outcome === "gone") {
    return (
      <section className="flex flex-1 flex-col gap-4" aria-live="polite">
        {state.outcome === "bud" ? (
          <>
            <h1 className="font-display text-3xl">{t.bud}</h1>
            <p className="text-lg">{fill(t.budBody, { n: budsMax })}</p>
            <p className="font-bold">{fill(t.budCount, { n: Math.min(state.buds, budsMax), max: budsMax })}</p>
          </>
        ) : (
          <p className="text-lg">{t.gone}</p>
        )}
        <Link href={`/${lang}/garden`} className={`${button} mt-auto flex items-center justify-center bg-gold`}>
          {t.toGarden}
        </Link>
      </section>
    );
  }

  if (step < 2) {
    return (
      <section className="flex flex-1 flex-col gap-4">
        <div className={`${panel} flex flex-1 items-end p-5`}>
          <p className="font-display text-3xl leading-tight" aria-live="polite">
            {step === 0 ? t.panel1 : t.panel2}
          </p>
        </div>
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setStep(2)} className="min-h-11 px-2 font-bold underline">
            {t.skip}
          </button>
          <button type="button" onClick={() => setStep(step + 1)} className={`${button} bg-gold`}>
            {t.next}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="flex flex-1 flex-col gap-4">
      <div className={`${panel} flex flex-col items-center gap-3 p-5 text-center`}>
        <Image src={spirit.image} alt="" width={200} height={200} className="rounded-full" priority />
        <h1 className="font-display text-3xl" style={{ color: spirit.accent }}>
          {spirit.name}
        </h1>
        <p className="font-display text-xl">“{spirit.line}”</p>
      </div>

      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="encounterId" value={encounterId} />
        <fieldset className="flex flex-col gap-2">
          <legend className="font-display text-2xl">{t.question}</legend>
          <p className="mb-1">{buds >= budsMax ? t.guaranteed : t.questionHelp}</p>
          {choices.map((c) => (
            <button
              key={c.id}
              type="submit"
              name="choice"
              value={c.id}
              disabled={pending}
              className="min-h-14 border-[2.5px] border-paper bg-paper px-4 text-start font-display text-xl text-ink shadow-[4px_4px_0_0_var(--accent)] disabled:opacity-60"
              style={{ ["--accent" as string]: spirit.accent }}
            >
              {c.label}
            </button>
          ))}
        </fieldset>
        {buds > 0 ? <p className="text-sm">{fill(t.budCount, { n: Math.min(buds, budsMax), max: budsMax })}</p> : null}
      </form>
    </section>
  );
}
