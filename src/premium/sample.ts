import type { CatchSpeciesId } from "./lib/catches/catalog";
import type { CatchEntry } from "./lib/catches/storage";

/** Année du carnet de démonstration. Les prises sont fictives et ne changent pas. */
export const year = 2026;

// Coins de pêche fictifs autour de Paris, placés dans l'eau : chaque point est à l'intérieur des
// surfaces en eau de la BD TOPO de l'IGN (« Écoulement naturel »), à au moins 15 m de la rive.
const spots = [
  { latitude: 48.85079, longitude: 2.36029 }, // Seine, Paris (quai de Béthune)
  { latitude: 48.86737, longitude: 2.22905 }, // Seine, Suresnes
  { latitude: 48.82141, longitude: 2.39555 }, // Seine, Ivry-sur-Seine
  { latitude: 48.81116, longitude: 2.49188 }, // Marne, Saint-Maur-des-Fossés
  { latitude: 49.02024, longitude: 2.08783 }, // Oise, Neuville-sur-Oise
  { latitude: 48.53818, longitude: 2.65508 }, // Seine, Melun
  { latitude: 48.93337, longitude: 2.03783 }, // Seine, Poissy
] as const;

const sizes: Partial<Record<CatchSpeciesId, number>> = {
  perca_fluviatilis: 28,
  esox_lucius: 72,
  cyprinus_carpio: 64,
  sander_lucioperca: 55,
  tinca_tinca: 38,
  salmo_trutta: 34,
  squalius_cephalus: 41,
  barbus_barbus: 52,
  rutilus_rutilus: 22,
};

// Prises de chaque mois : [espèce, jour, heure]. Certains jours comptent plusieurs prises.
const months: (readonly [CatchSpeciesId, number, string])[][] = [
  [],
  [["perca_fluviatilis", 21, "14:10"]],
  [
    ["squalius_cephalus", 8, "10:25"],
    ["barbus_barbus", 22, "16:40"],
  ],
  [
    ["cyprinus_carpio", 7, "09:15"],
    ["sander_lucioperca", 21, "18:05"],
    ["tinca_tinca", 21, "19:20"],
  ],
  [
    ["barbus_barbus", 4, "08:30"],
    ["tinca_tinca", 11, "07:45"],
    ["squalius_cephalus", 18, "15:10"],
    ["sander_lucioperca", 25, "21:00"],
    ["salmo_trutta", 25, "06:50"],
  ],
  [
    ["tinca_tinca", 6, "06:40"],
    ["cyprinus_carpio", 6, "08:05"],
    ["salmo_trutta", 13, "07:20"],
    ["barbus_barbus", 14, "17:35"],
    ["perca_fluviatilis", 20, "10:00"],
    ["squalius_cephalus", 27, "18:45"],
    ["esox_lucius", 28, "09:30"],
  ],
  [
    ["sander_lucioperca", 4, "21:30"],
    ["cyprinus_carpio", 5, "06:15"],
    ["salmo_trutta", 11, "07:05"],
    ["squalius_cephalus", 12, "16:20"],
    ["barbus_barbus", 18, "18:10"],
    ["esox_lucius", 19, "08:40"],
    ["perca_fluviatilis", 19, "09:55"],
    ["tinca_tinca", 26, "07:30"],
  ],
  [
    ["sander_lucioperca", 2, "20:50"],
    ["perca_fluviatilis", 9, "09:10"],
    ["tinca_tinca", 15, "07:15"],
    ["barbus_barbus", 16, "17:25"],
    ["salmo_trutta", 23, "06:55"],
    ["cyprinus_carpio", 30, "08:35"],
  ],
  [
    ["squalius_cephalus", 6, "15:40"],
    ["sander_lucioperca", 13, "19:50"],
    ["barbus_barbus", 13, "17:05"],
    ["esox_lucius", 27, "10:20"],
  ],
  [
    ["esox_lucius", 4, "11:05"],
    ["tinca_tinca", 11, "14:30"],
    ["barbus_barbus", 25, "15:55"],
  ],
  [
    ["perca_fluviatilis", 8, "10:45"],
    ["rutilus_rutilus", 22, "14:15"],
  ],
  [],
];

/** Prises photographiées : les quatre photos de pêcheurs de l'aperçu (`use-catch-photo.ts`). */
const photographed: Partial<Record<CatchSpeciesId, string>> = {
  esox_lucius: "demo-brochet",
  perca_fluviatilis: "demo-perche",
  cyprinus_carpio: "demo-carpe",
  sander_lucioperca: "demo-sandre",
};
const photoMonths = {
  esox_lucius: 9,
  perca_fluviatilis: 10,
  cyprinus_carpio: 7,
  sander_lucioperca: 8,
};

let spot = 0;
export const entries: CatchEntry[] = months.flatMap((catches, month) =>
  catches.map(([speciesId, day, time], index) => {
    const [hour, minute] = time.split(":").map(Number) as [number, number];
    // Heure de Paris : UTC+1 en hiver, UTC+2 du 29 mars au 25 octobre 2026.
    const summer =
      (month > 2 && month < 9) || (month === 2 && day >= 29) || (month === 9 && day < 25);
    const offset = summer ? 2 : 1;
    const photoId =
      photoMonths[speciesId as keyof typeof photoMonths] === month
        ? photographed[speciesId]
        : undefined;
    const size = sizes[speciesId];
    return {
      id: photoId ?? `demo-${month}-${index}`,
      speciesId,
      caughtAt: new Date(Date.UTC(year, month, day, hour - offset, minute)).toISOString(),
      ...(size !== undefined ? { sizeCm: size + ((month * 7 + index * 5) % 9) - 4 } : {}),
      location: spots[spot++ % spots.length]!,
      ...(photoId ? { photo: {} } : {}),
      ...(photoId === "demo-brochet"
        ? { note: "Pris au leurre souple, le long du quai, après la pluie." }
        : {}),
    };
  }),
);
