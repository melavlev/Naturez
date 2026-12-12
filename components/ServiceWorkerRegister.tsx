"use client";

import { useEffect } from "react";

/** Registers /sw.js so the app can be installed and show an offline page. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Registration failure only disables offline support; the app keeps working.
    });
  }, []);
  return null;
}
