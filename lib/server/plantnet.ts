import "server-only";
import type { PlantNetResult } from "@/lib/game/verification";

export type PlantNetResponse = {
  results: PlantNetResult[];
  remainingIdentificationRequests?: number;
};

/**
 * Identifies a plant with Pl@ntNet. Server only: the key never reaches the browser.
 * Returns null on any failure, so verification falls back to the photo-and-location level.
 */
export async function identifyPlant(jpeg: Buffer, organ = "auto"): Promise<PlantNetResponse | null> {
  const key = process.env.PLANTNET_API_KEY;
  if (!key) return null;
  const url = new URL("https://my-api.plantnet.org/v2/identify/all");
  url.searchParams.set("api-key", key);
  url.searchParams.set("lang", "he");
  url.searchParams.set("nb-results", "5");

  const form = new FormData();
  form.append("images", new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }), "photo.jpg");
  form.append("organs", organ);

  try {
    const res = await fetch(url, { method: "POST", body: form, signal: AbortSignal.timeout(9000) });
    if (res.status === 404) return { results: [] }; // Pl@ntNet answers 404 when it finds no plant
    if (!res.ok) return null;
    const body = (await res.json()) as PlantNetResponse;
    return { results: body.results ?? [], remainingIdentificationRequests: body.remainingIdentificationRequests };
  } catch {
    return null;
  }
}
