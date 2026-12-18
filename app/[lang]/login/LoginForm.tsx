"use client";

import { useActionState } from "react";
import { sendMagicLink, type LoginState } from "./actions";

type Strings = {
  email: string;
  submit: string;
  sent: string;
  resend: string;
  errorEmail: string;
  errorSend: string;
};

export function LoginForm({ lang, t, invite }: { lang: string; t: Strings; invite?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(sendMagicLink, { status: "idle" });

  if (state.status === "sent") {
    return (
      <div role="status" className="flex flex-col gap-4">
        <p className="text-lg font-bold">{t.sent}</p>
        <a href={`/${lang}/login`} className="min-h-11 content-center font-bold underline">
          {t.resend}
        </a>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="lang" value={lang} />
      {invite ? <input type="hidden" name="invite" value={invite} /> : null}
      <label htmlFor="email" className="font-bold">
        {t.email}
      </label>
      <input
        id="email"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        required
        dir="ltr"
        aria-invalid={state.status === "error" && state.error === "email"}
        aria-describedby={state.status === "error" ? "login-error" : undefined}
        className="min-h-12 border-[2.5px] border-ink bg-card px-3 text-lg"
      />
      {state.status === "error" ? (
        <p id="login-error" role="alert" className="font-bold text-[#9B2C2C]">
          {state.error === "email" ? t.errorEmail : t.errorSend}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-2 min-h-12 bg-ink px-5 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)] disabled:opacity-60"
      >
        {t.submit}
      </button>
    </form>
  );
}
