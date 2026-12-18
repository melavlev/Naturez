"use client";

import { useActionState, useEffect, useState, startTransition } from "react";
import { Panel } from "@/components/Panel";
import { fill } from "@/lib/format";
import { submitActionForm, type ActState } from "../actions";

type Strings = {
  takePhoto: string;
  retake: string;
  locating: string;
  located: string;
  noLocation: string;
  locationWhy: string;
  treeSpecies: string;
  otherTree: string;
  otherTreeName: string;
  plantName: string;
  whichTree: string;
  noTrees: string;
  submit: string;
  listening: string;
  errors: Record<"type" | "photo" | "tree" | "server", string>;
};

type Location = { lat: number; lng: number; accuracy: number };

/** A photo counts as taken in the app when the file is fresh from the camera. */
const FRESH_MS = 2 * 60 * 1000;

async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode"))), "image/jpeg", 0.85),
  );
}

export function CaptureForm({
  lang,
  actionType,
  t,
  treeChoices,
  askPlantName,
  trees,
}: {
  lang: string;
  actionType: string;
  t: Strings;
  treeChoices: { id: string; label: string }[] | null;
  askPlantName: boolean;
  trees: { id: string; label: string }[] | null;
}) {
  const [state, action, pending] = useActionState<ActState, FormData>(submitActionForm, {});
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [capturedAt, setCapturedAt] = useState(0);
  const [inApp, setInApp] = useState(false);
  const [location, setLocation] = useState<Location | null>(null);
  const [locating, setLocating] = useState(false);
  const [treePick, setTreePick] = useState(treeChoices?.[0]?.id ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const now = Date.now();
    setLocalError(null);
    setCapturedAt(now);
    setInApp(now - file.lastModified < FRESH_MS);
    try {
      const blob = await compress(file);
      setPhoto(blob);
      setPreview(URL.createObjectURL(blob));
    } catch {
      setLocalError(t.errors.photo);
      return;
    }
    // Location is read once, now, for this photo only.
    if ("geolocation" in navigator) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy });
          setLocating(false);
        },
        () => {
          setLocation(null);
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 },
      );
    }
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!photo) return;
    const form = new FormData(event.currentTarget);
    form.set("photo", new File([photo], "photo.jpg", { type: "image/jpeg" }));
    form.set("capturedInApp", inApp ? "1" : "0");
    form.set("capturedAt", String(capturedAt));
    if (location) {
      form.set("lat", String(location.lat));
      form.set("lng", String(location.lng));
      form.set("accuracy", String(Math.round(location.accuracy)));
    }
    startTransition(() => action(form));
  }

  const error = localError ?? (state.error ? t.errors[state.error] : null);
  const noTrees = trees !== null && trees.length === 0;

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col gap-4">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="actionType" value={actionType} />

      <label className="flex min-h-14 cursor-pointer items-center justify-center bg-ink px-5 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
        {photo ? t.retake : t.takePhoto}
        <input type="file" accept="image/*" capture="environment" onChange={onPhoto} className="sr-only" />
      </label>

      {preview ? (
        <Panel className="p-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the photo just taken */}
          <img src={preview} alt="" className="max-h-72 w-full object-contain" />
        </Panel>
      ) : null}

      {photo ? (
        <p role="status" className="text-sm">
          {locating ? t.locating : location ? fill(t.located, { m: Math.round(location.accuracy) }) : t.noLocation}
          <br />
          {t.locationWhy}
        </p>
      ) : null}

      {treeChoices ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="treePick" className="font-bold">
            {t.treeSpecies}
          </label>
          <select
            id="treePick"
            name="treePick"
            value={treePick}
            onChange={(e) => setTreePick(e.target.value)}
            className="min-h-12 border-[2.5px] border-ink bg-card px-3 text-lg"
          >
            {treeChoices.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
            <option value="">{t.otherTree}</option>
          </select>
          {treePick === "" ? (
            <>
              <label htmlFor="plantText" className="mt-2 font-bold">
                {t.otherTreeName}
              </label>
              <input id="plantText" name="plantText" required maxLength={80} className="min-h-12 border-[2.5px] border-ink bg-card px-3 text-lg" />
            </>
          ) : null}
        </div>
      ) : null}

      {askPlantName ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="plantText" className="font-bold">
            {t.plantName}
          </label>
          <input id="plantText" name="plantText" required maxLength={80} className="min-h-12 border-[2.5px] border-ink bg-card px-3 text-lg" />
        </div>
      ) : null}

      {trees ? (
        noTrees ? (
          <p className="border-[2.5px] border-ink bg-gold/40 p-3 font-bold">{t.noTrees}</p>
        ) : (
          <div className="flex flex-col gap-1">
            <label htmlFor="treeId" className="font-bold">
              {t.whichTree}
            </label>
            <select id="treeId" name="treeId" required className="min-h-12 border-[2.5px] border-ink bg-card px-3 text-lg">
              {trees.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.label}
                </option>
              ))}
            </select>
          </div>
        )
      ) : null}

      {error ? (
        <p role="alert" className="border-[2.5px] border-ink bg-gold/40 p-3 font-bold">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={!photo || pending || locating || noTrees}
        className="mt-auto min-h-14 bg-ink px-6 font-display text-xl text-paper shadow-[4px_4px_0_0_var(--color-spirit-shorshon)] disabled:opacity-50"
      >
        {pending ? t.listening : t.submit}
      </button>
    </form>
  );
}
