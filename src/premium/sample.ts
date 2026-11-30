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
  barbus_barbus: 52,
  rutilus_rutilus: 22,
  abramis_brama: 45,
  micropterus_salmoides: 38,
  silurus_glanis: 124,
  thymallus_thymallus: 33,
  leuciscus_leuciscus: 24,
};

// Prises de chaque mois : [espèce, jour, heure]. Une seule prise par espèce : sur la carte, chaque
// photo n'apparaît qu'une fois (demande du propriétaire du 30 novembre 2026).
const months: (readonly [CatchSpeciesId, number, string])[][] = [
  [],
  [["perca_fluviatilis", 21, "14:10"]],
  [["sander_lucioperca", 21, "18:05"]],
  [
    ["tinca_tinca", 11, "07:45"],
    ["leuciscus_leuciscus", 28, "11:40"],
  ],
  [
    ["salmo_trutta", 25, "06:50"],
    ["abramis_brama", 30, "19:05"],
  ],
  [["cyprinus_carpio", 6, "08:05"]],
  [["micropterus_salmoides", 26, "17:50"]],
  [
    ["barbus_barbus", 16, "17:25"],
    ["silurus_glanis", 23, "22:10"],
  ],
  [["thymallus_thymallus", 27, "11:15"]],
  [["esox_lucius", 4, "11:05"]],
  [["rutilus_rutilus", 22, "14:15"]],
  [],
];

let spot = 0;
export const entries: CatchEntry[] = months.flatMap((catches, month) =>
  catches.map(([speciesId, day, time], index) => {
    const [hour, minute] = time.split(":").map(Number) as [number, number];
    // Heure de Paris : UTC+1 en hiver, UTC+2 du 29 mars au 25 octobre 2026.
    const summer =
      (month > 2 && month < 9) || (month === 2 && day >= 29) || (month === 9 && day < 25);
    const offset = summer ? 2 : 1;
    const size = sizes[speciesId];
    return {
      id: `demo-${month}-${index}`,
      speciesId,
      caughtAt: new Date(Date.UTC(year, month, day, hour - offset, minute)).toISOString(),
      ...(size !== undefined ? { sizeCm: size + ((month * 7 + index * 5) % 9) - 4 } : {}),
      location: spots[spot++ % spots.length]!,
      // Toutes les prises de l'exemple sont photographiées (`use-catch-photo.ts`).
      photo: {},
      ...(speciesId === "esox_lucius" && month === 9
        ? { note: "Pris au leurre souple, le long du quai, après la pluie." }
        : {}),
    };
  }),
);
