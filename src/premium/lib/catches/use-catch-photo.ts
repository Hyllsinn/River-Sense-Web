import type { CatchEntry } from "./storage";

export type LoadedCatchPhoto = { url: string; full: boolean };

/** Démonstration du site : les prises photographiées de l'exemple ont une photo fixe, servie
 * depuis `public/premium` (dans l'appli, la photo vient du stockage du téléphone). */
const DEMO_PHOTOS: Readonly<Record<string, string>> = {
  "demo-brochet": "/premium/galerie-brochet.webp",
  "demo-perche": "/premium/galerie-perche.webp",
  "demo-carpe": "/premium/galerie-carpe.webp",
  "demo-sandre": "/premium/galerie-sandre.webp",
};

export function useCatchPhoto(
  entry: Pick<CatchEntry, "id" | "photo">,
  size: "thumbnail" | "image",
): LoadedCatchPhoto | null {
  const url = entry.photo ? DEMO_PHOTOS[entry.id] : undefined;
  return url ? { url, full: size === "image" } : null;
}
