import { isCatchLocation, type CatchLocation } from "./map";
import { isCatchSpecies, type CatchSpeciesId } from "./catalog";

export const CATCH_STORAGE_KEY = "riversense.catches.v1";
export type CatchEntry = {
  id: string;
  speciesId: CatchSpeciesId;
  caughtAt: string;
  sizeCm?: number;
  location?: CatchLocation;
  /** Prise photographiée (`catch-photos.ts`). `assetId` : photo de la galerie du téléphone
   * (natif) ; absent sur le web, où la photo est dans le stockage du navigateur. */
  photo?: CatchPhotoLink;
  /** Note libre du pêcheur sur sa prise (demande du propriétaire du 29 novembre 2026). */
  note?: string;
};
export const CATCH_NOTE_MAX = 500;
/** Note nettoyée : caractères de contrôle retirés (sauf retours à la ligne), espaces en trop
 * enlevés, 500 caractères au plus ; vide = pas de note. */
export function cleanCatchNote(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const note = value
    .replace(/\r\n?/g, "\n")
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, CATCH_NOTE_MAX)
    .trim();
  return note || undefined;
}
function noteField(value: unknown): { note: string } | Record<string, never> {
  const note = cleanCatchNote(value);
  return note ? { note } : {};
}
export type CatchPhotoLink = { assetId?: string };
const ASSET_ID = /^[\w:/.~+=-]{1,200}$/;
/** Seul le lien est gardé ; tout autre contenu (image, adresse temporaire) est écarté. */
function photoLink(value: unknown): { photo: CatchPhotoLink } | Record<string, never> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const assetId = (value as Record<string, unknown>)["assetId"];
  return {
    photo: typeof assetId === "string" && ASSET_ID.test(assetId) ? { assetId } : {},
  };
}
type StorageAccess = Pick<Storage, "getItem" | "setItem">;
const MAX_ENTRIES = 50_000;

function validEntry(value: unknown): value is CatchEntry {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return (
    typeof row["id"] === "string" &&
    /^[a-zA-Z0-9-]{1,80}$/.test(row["id"]) &&
    isCatchSpecies(row["speciesId"]) &&
    typeof row["caughtAt"] === "string" &&
    Number.isFinite(Date.parse(row["caughtAt"])) &&
    Date.parse(row["caughtAt"]) >= Date.UTC(1900, 0, 1) &&
    Date.parse(row["caughtAt"]) <= Date.now() + 60_000 &&
    (row["sizeCm"] === undefined ||
      (typeof row["sizeCm"] === "number" && Number.isFinite(row["sizeCm"]) && row["sizeCm"] > 0))
  );
}

/** Corrupt data is never silently overwritten. Images and temporary URLs are never persisted:
 * a photographed catch keeps only its photo link (`photo`). */
export function readCatches(storage: StorageAccess): CatchEntry[] {
  const raw = storage.getItem(CATCH_STORAGE_KEY);
  if (raw === null) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== "object") throw new Error("catch_storage_invalid");
  const data = parsed as { version?: unknown; entries?: unknown };
  if (
    data.version !== 1 ||
    !Array.isArray(data.entries) ||
    data.entries.length > MAX_ENTRIES ||
    !data.entries.every(validEntry) ||
    new Set(data.entries.map((r) => r.id)).size !== data.entries.length
  )
    throw new Error("catch_storage_invalid");
  return data.entries.map(({ id, speciesId, caughtAt, sizeCm, location, photo, note }) => ({
    id,
    speciesId,
    caughtAt,
    ...(sizeCm === undefined ? {} : { sizeCm }),
    ...(isCatchLocation(location)
      ? {
          location: {
            latitude: location.latitude,
            longitude: location.longitude,
          },
        }
      : {}),
    ...photoLink(photo),
    ...noteField(note),
  }));
}

export function writeCatches(storage: StorageAccess, entries: readonly CatchEntry[]): void {
  if (
    entries.length > MAX_ENTRIES ||
    !entries.every(
      (entry) =>
        validEntry(entry) && (entry.location === undefined || isCatchLocation(entry.location)),
    ) ||
    new Set(entries.map((r) => r.id)).size !== entries.length
  )
    throw new Error("catch_storage_invalid");
  storage.setItem(
    CATCH_STORAGE_KEY,
    JSON.stringify({
      version: 1,
      entries: entries.map(({ id, speciesId, caughtAt, sizeCm, location, photo, note }) => ({
        id,
        speciesId,
        caughtAt,
        ...(sizeCm === undefined ? {} : { sizeCm }),
        ...(isCatchLocation(location)
          ? {
              location: {
                latitude: location.latitude,
                longitude: location.longitude,
              },
            }
          : {}),
        ...photoLink(photo),
        ...noteField(note),
      })),
    }),
  );
}

const calendar = new Intl.DateTimeFormat("fr-FR", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "numeric",
  day: "numeric",
});
/** Jour civil de la prise à Paris ; `month` de 0 à 11, `day` de 1 à 31. */
export function catchCalendar(caughtAt: string): {
  year: number;
  month: number;
  day: number;
} {
  const parts = calendar.formatToParts(new Date(caughtAt));
  return {
    year: Number(parts.find((p) => p.type === "year")?.value),
    month: Number(parts.find((p) => p.type === "month")?.value) - 1,
    day: Number(parts.find((p) => p.type === "day")?.value),
  };
}
export function monthlyCatches(
  entries: readonly CatchEntry[],
  year: number,
  month?: number,
): CatchEntry[] {
  return entries
    .filter((entry) => {
      const date = catchCalendar(entry.caughtAt);
      return date.year === year && (month === undefined || date.month === month);
    })
    .sort((a, b) => Date.parse(b.caughtAt) - Date.parse(a.caughtAt));
}
export function annualCounts(entries: readonly CatchEntry[], year: number): number[] {
  const counts = Array<number>(12).fill(0);
  for (const entry of monthlyCatches(entries, year)) {
    const month = catchCalendar(entry.caughtAt).month;
    counts[month] = (counts[month] ?? 0) + 1;
  }
  return counts;
}

/** Prises du mois rangées par jour (1 à 31), chaque jour dans l'ordre de l'heure. */
export function dailyCatches(
  entries: readonly CatchEntry[],
  year: number,
  month: number,
): Map<number, CatchEntry[]> {
  const days = new Map<number, CatchEntry[]>();
  for (const entry of [...monthlyCatches(entries, year, month)].reverse()) {
    const day = catchCalendar(entry.caughtAt).day;
    days.set(day, [...(days.get(day) ?? []), entry]);
  }
  return days;
}
