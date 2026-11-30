// Copied from the River'Sense app (src/components/riversense/CatchSpeciesTable.tsx); `sm:` sizes removed
// because the phone preview stays narrow on every screen.
import { Fish } from "lucide-react";
import type { CSSProperties } from "react";
import { CATCH_SPECIES, type CatchSpeciesId } from "./lib/catches/catalog";
import { catchCalendar, type CatchEntry } from "./lib/catches/storage";
import { FISH_SPECIES_IMAGES } from "./lib/fish-species-images";

// Approved natural palette; extend the fish-derived tones to older carnet entries.
const SPECIES_BAR_COLORS: Record<CatchSpeciesId, string> = {
  alburnus_alburnus: "#BDC8C9",
  anguilla_anguilla: "#7D8670",
  barbus_barbus: "#B4A88A",
  micropterus_salmoides: "#82936C",
  abramis_brama: "#B5BEC0",
  esox_lucius: "#718752",
  carassius_carassius: "#B59C66",
  cyprinus_carpio: "#C69B58",
  cyprinus_carpio_mirror: "#BFA277",
  squalius_cephalus: "#ABB09A",
  rutilus_rutilus: "#B7BCB5",
  gobio_gobio: "#A5977E",
  thymallus_thymallus: "#A49AAE",
  perca_fluviatilis: "#A4B45D",
  lepomis_gibbosus: "#A6AA69",
  ameiurus_melas: "#8E8B75",
  scardinius_erythrophthalmus: "#B6AF83",
  sander_lucioperca: "#99B0B9",
  silurus_glanis: "#7C8F96",
  tinca_tinca: "#8F9965",
  oncorhynchus_mykiss: "#BA9BA6",
  salmo_trutta: "#B58B73",
  leuciscus_leuciscus: "#AEB8B3",
  other: "#AAB7B8",
};

const IMAGE_BOUNDS: Record<
  string,
  { width: number; height: number; left: number; top: number; ratio: number }
> = {
  micropterus_salmoides: {
    width: 147.80600461893764,
    height: 114.51612903225808,
    left: -24.480369515011546,
    top: -5.64516129032258,
    ratio: 1.7459677419354838,
  },
  squalius_cephalus: {
    width: 180.2816901408451,
    height: 129.0909090909091,
    left: -41.40845070422535,
    top: -18.181818181818183,
    ratio: 1.6136363636363635,
  },
  rutilus_rutilus: {
    width: 182.33618233618233,
    height: 125.1101321585903,
    left: -43.3048433048433,
    top: -13.656387665198238,
    ratio: 1.5462555066079295,
  },
  salmo_trutta: {
    width: 121.67300380228137,
    height: 119.83122362869199,
    left: -10.836501901140684,
    top: -11.39240506329114,
    ratio: 2.219409282700422,
  },
  oncorhynchus_mykiss: {
    width: 105.72687224669603,
    height: 116.03260869565217,
    left: -2.2026431718061676,
    top: -3.260869565217391,
    ratio: 2.467391304347826,
  },
  barbus_barbus: {
    width: 124.5136186770428,
    height: 115.44715447154472,
    left: -13.424124513618677,
    top: -7.723577235772358,
    ratio: 2.089430894308943,
  },
  perca_fluviatilis: {
    width: 176.79558011049724,
    height: 125.66371681415929,
    left: -38.39779005524862,
    top: -16.8141592920354,
    ratio: 1.6017699115044248,
  },
  cyprinus_carpio_mirror: {
    width: 102.89389067524115,
    height: 107.01754385964912,
    left: 0.0,
    top: -4.010025062656641,
    ratio: 2.338345864661654,
  },
  tinca_tinca: {
    width: 176.3085399449036,
    height: 135.88516746411483,
    left: -38.29201101928375,
    top: -26.794258373205743,
    ratio: 1.736842105263158,
  },
  thymallus_thymallus: {
    width: 124.75633528265107,
    height: 120.85106382978724,
    left: -12.280701754385964,
    top: -11.914893617021278,
    ratio: 2.1829787234042555,
  },
  abramis_brama: {
    width: 182.85714285714286,
    height: 128.50678733031674,
    left: -42.285714285714285,
    top: -17.647058823529413,
    ratio: 1.583710407239819,
  },
  cyprinus_carpio: {
    width: 128.5140562248996,
    height: 112.6984126984127,
    left: -14.257028112449799,
    top: -5.952380952380952,
    ratio: 1.9761904761904763,
  },
  esox_lucius: {
    width: 111.49825783972125,
    height: 123.47826086956522,
    left: -6.2717770034843205,
    top: -15.217391304347828,
    ratio: 2.4956521739130433,
  },
  silurus_glanis: {
    width: 105.6105610561056,
    height: 114.51612903225808,
    left: -2.8052805280528053,
    top: -6.854838709677419,
    ratio: 2.443548387096774,
  },
  sander_lucioperca: {
    width: 169.76127320954907,
    height: 134.59715639810426,
    left: -34.748010610079575,
    top: -27.96208530805687,
    ratio: 1.7867298578199051,
  },
};

export function CatchSpeciesTable({
  entries,
  year,
  species,
}: {
  entries: readonly CatchEntry[];
  year: number;
  species: readonly { id: CatchSpeciesId; label: string }[];
}) {
  const counts = new Map<CatchSpeciesId, number>();
  for (const entry of entries) {
    if (catchCalendar(entry.caughtAt).year === year)
      counts.set(entry.speciesId, (counts.get(entry.speciesId) ?? 0) + 1);
  }
  // Keep older catalogue entries visible when they have catches in this year.
  const currentIds = new Set(species.map((entry) => entry.id));
  const rows = [
    ...species,
    ...CATCH_SPECIES.filter((entry) => !currentIds.has(entry.id) && counts.has(entry.id)),
  ]
    .map((entry) => ({ ...entry, count: counts.get(entry.id) ?? 0 }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr"));
  const max = Math.max(1, ...rows.map((entry) => entry.count));
  // Four regular intervals, like the annual chart; totals appear beside the bars.
  const guides = [0, 25, 50, 75, 100];
  // Keep the base size from eight species upward; enlarge gradually to 1.5× for one.
  const imageScale = 1 + Math.max(0, 8 - Math.max(1, rows.length)) / 14;

  return (
    <div
      role="region"
      aria-label={`Prises par espèce en ${year}`}
      tabIndex={0}
      className="h-full overflow-y-auto outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <table
        className="w-full table-fixed border-collapse text-left"
        aria-label={`Espèces pêchées en ${year}`}
        style={
          {
            "--fish-scale": imageScale,
            "--fish-width": "clamp(4.75rem, 24vw, 7rem)",
            "--count-space": `${String(max).length * 0.5 + 0.25}rem`,
          } as CSSProperties
        }
      >
        <colgroup>
          <col className="w-[calc(var(--fish-width)_+_0.25rem)]" />
          <col />
        </colgroup>
        <thead className="sr-only">
          <tr>
            <th scope="col" className="p-0">
              <span className="sr-only">Espèce</span>
            </th>
            <th scope="col" className="p-0 font-normal">
              Prises
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((entry) => (
            <tr key={entry.id}>
              <th scope="row" aria-label={entry.label} className="p-0 pr-1 font-normal">
                <span
                  className="flex h-[calc(2.109375rem*var(--fish-scale))] w-[var(--fish-width)] shrink-0 items-center justify-center"
                  aria-hidden="true"
                >
                  {FISH_SPECIES_IMAGES[entry.id] && IMAGE_BOUNDS[entry.id] ? (
                    <span
                      className="relative block overflow-hidden"
                      style={{
                        width: `min(100%, calc(2.109375rem * var(--fish-scale) * ${IMAGE_BOUNDS[entry.id]!.ratio}))`,
                        aspectRatio: IMAGE_BOUNDS[entry.id]!.ratio,
                      }}
                    >
                      <img
                        src={FISH_SPECIES_IMAGES[entry.id]}
                        alt=""
                        width={80}
                        height={40}
                        loading="lazy"
                        decoding="async"
                        className="absolute max-w-none"
                        style={{
                          width: `${IMAGE_BOUNDS[entry.id]!.width}%`,
                          height: `${IMAGE_BOUNDS[entry.id]!.height}%`,
                          left: `${IMAGE_BOUNDS[entry.id]!.left}%`,
                          top: `${IMAGE_BOUNDS[entry.id]!.top}%`,
                        }}
                      />
                    </span>
                  ) : (
                    <Fish className="size-5 text-primary" />
                  )}
                </span>
              </th>
              <td className="relative p-0 pr-[var(--count-space)] align-middle">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 right-[var(--count-space)]"
                >
                  {guides.map((position) => (
                    <span
                      key={position}
                      className="absolute inset-y-0 border-l border-dashed border-border/60"
                      style={position === 100 ? { right: 0 } : { left: `${position}%` }}
                    />
                  ))}
                </div>
                <div className="relative h-1.5">
                  <div
                    data-species-bar
                    className="relative h-full rounded-full"
                    style={{
                      width: `${(entry.count / max) * 100}%`,
                      backgroundColor: SPECIES_BAR_COLORS[entry.id],
                    }}
                  >
                    <span className="absolute left-full top-1/2 ml-1 -translate-y-1/2 text-xs font-medium leading-none whitespace-nowrap tabular-nums">
                      {entry.count}
                    </span>
                  </div>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
