import type { CatchEntry } from "./storage";

export type LoadedCatchPhoto = { url: string; full: boolean };

/** Démonstration du site : chaque prise photographiée de l'exemple a la photo de son espèce, servie
 * depuis `public/premium/prises` (dans l'appli, la photo et sa miniature viennent du stockage du
 * téléphone). La même image sert de miniature et de photo de la fiche. */
export function useCatchPhoto(
  entry: Pick<CatchEntry, "photo"> & { speciesId?: string },
  size: "thumbnail" | "image",
): LoadedCatchPhoto | null {
  if (!entry.photo || !entry.speciesId) return null;
  return { url: `/premium/prises/${entry.speciesId}.webp`, full: size === "image" };
}
