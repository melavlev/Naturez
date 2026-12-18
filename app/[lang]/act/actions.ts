"use server";

import { redirect } from "next/navigation";
import { getPlayerId } from "@/lib/auth";
import { hasLocale } from "@/lib/i18n";
import { submitAction } from "@/lib/server/submit-action";

export type ActState = { error?: "type" | "photo" | "tree" | "server" };

const num = (v: FormDataEntryValue | null) => (v === null || v === "" ? null : Number(v));
const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : null);

export async function submitActionForm(_prev: ActState, formData: FormData): Promise<ActState> {
  const lang = String(formData.get("lang") ?? "he");
  const locale = hasLocale(lang) ? lang : "he";
  const playerId = await getPlayerId();
  if (!playerId) redirect(`/${locale}/login`);

  const photo = formData.get("photo");
  if (!(photo instanceof File)) return { error: "photo" };

  const result = await submitAction(playerId, {
    actionTypeId: String(formData.get("actionType") ?? ""),
    photo,
    capturedInApp: formData.get("capturedInApp") === "1",
    capturedAt: Number(formData.get("capturedAt")) || Date.now(),
    lat: num(formData.get("lat")),
    lng: num(formData.get("lng")),
    accuracyM: num(formData.get("accuracy")),
    treePickId: str(formData.get("treePick")),
    plantText: str(formData.get("plantText")),
    treeId: str(formData.get("treeId")),
  });
  if (!result.ok) return { error: result.error };
  redirect(`/${locale}/act/result/${result.actionId}`);
}
