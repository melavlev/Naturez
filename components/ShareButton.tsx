"use client";

import { useState } from "react";

/** Shares through the phone's share sheet; falls back to copying the text and link. */
export function ShareButton({ text, url, label, copiedLabel }: { text: string; url: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {
        // The player closed the share sheet.
      }
      return;
    }
    await navigator.clipboard?.writeText(`${text} ${url}`);
    setCopied(true);
  }

  return (
    <button
      type="button"
      onClick={share}
      className="min-h-12 border-[2.5px] border-ink bg-card px-5 font-display text-lg shadow-[4px_4px_0_0_var(--color-ink)]"
    >
      {copied ? copiedLabel : label}
    </button>
  );
}
