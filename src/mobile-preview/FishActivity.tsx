import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Fish, Sunrise, Sunset, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import type { HydroBundle } from "./lib/hydrology/types";
import { activityWeatherBands, type ActivityWeatherHour } from "./lib/activity-weather";
import type { ActivityLoadState } from "./lib/fish-feeding-display.types";
import { FISH_SPECIES_IMAGES } from "./snapshot";
import { isImagePrepared, prepareImage } from "./lib/image-loading";
import { CHART_SIDE_SPACE } from "./lib/chart-layout";
import { activityMarkerPosition } from "./lib/french-time";
import { ChartFrame } from "./ChartFrame";
import { Panel } from "./Panel";

function dayWeekdayLabel(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", { weekday: "short" })
    .format(new Date(date + "T12:00:00"))
    .replace(".", "")
    .toLowerCase();
}

function dayDateLabel(date: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "short",
  })
    .format(new Date(date + "T12:00:00"))
    .replace(".", "");
}

export function FishActivity({
  bundle,
  activity,
  weatherHours,
}: {
  bundle?: HydroBundle | undefined;
  activity?: ActivityLoadState;
  weatherHours?: readonly ActivityWeatherHour[] | undefined;
}) {
  // Version Premium de l'appli : « Météo sur le graphique » activée par défaut.
  const [showWeather, setShowWeather] = useState(true);
  const fallback = {
    values: [] as number[],
    hours: [] as string[],
    sunrise: null,
    sunset: null,
    dawnPosition: 0.3,
    duskPosition: 0.8,
    message: "L'activité est calculée dès que les données locales sont disponibles.",
  };
  const display = activity ? activity.display : bundle?.fishFeeding;
  const loading = activity?.loading ?? false;
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const day = display?.days[selectedDayIndex] ?? display?.days[0];
  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string>();
  const navigation = useRef(0);
  const species = day?.families.flatMap((family) => family.species) ?? [];
  const selectedIndex = Math.max(
    0,
    species.findIndex((fish) => fish.speciesId === selectedSpeciesId),
  );
  const selectedSpecies = species[selectedIndex];
  const selectedImage = selectedSpecies && FISH_SPECIES_IMAGES[selectedSpecies.speciesId];
  const previousSpecies = species[(selectedIndex - 1 + species.length) % species.length];
  const nextSpecies = species[(selectedIndex + 1) % species.length];
  const previousImage = previousSpecies && FISH_SPECIES_IMAGES[previousSpecies.speciesId];
  const nextImage = nextSpecies && FISH_SPECIES_IMAGES[nextSpecies.speciesId];

  const firstTargetDate = display?.days[0]?.targetDate;
  useEffect(() => {
    navigation.current++;
    setSelectedDayIndex(0);
    setSelectedSpeciesId(undefined);
  }, [display?.waterbodyId, display?.modelVersion, firstTargetDate]);

  // Load neighbouring portraits before the user presses an arrow.
  useEffect(() => {
    for (const src of new Set([previousImage, nextImage])) {
      if (src) {
        void prepareImage(src).catch(() => {});
      }
    }
  }, [previousImage, nextImage]);

  // Invalidate pending selections after leaving the river/day or changing targets.
  const invalidateNavigation = useCallback(() => {
    navigation.current++;
  }, []);
  useEffect(() => {
    invalidateNavigation();
    return invalidateNavigation;
  }, [selectedDayIndex, invalidateNavigation]);

  function chooseSpecies(fish: typeof selectedSpecies) {
    if (!fish) return;
    const request = ++navigation.current;
    const src = FISH_SPECIES_IMAGES[fish.speciesId];
    if (!src || isImagePrepared(src)) {
      setSelectedSpeciesId(fish.speciesId);
      return;
    }
    // Keep fish and curve together until the requested portrait is decoded.
    void prepareImage(src, "high")
      .catch(() => {})
      .then(() => {
        if (request === navigation.current) setSelectedSpeciesId(fish.speciesId);
      });
  }

  const selectedPoints =
    selectedSpecies?.points ?? (day?.families.length ? undefined : day?.points);
  const values = selectedPoints?.map((point) => Math.min(98, point.value)) ?? fallback.values;
  const hours =
    selectedPoints?.map((point) => {
      const hour = Number(point.hour.slice(0, 2));
      return `${hour}h${point.hour.slice(3) === "00" ? "" : point.hour.slice(3)}`;
    }) ?? fallback.hours;
  const sunrise = day?.sunrise ?? fallback.sunrise;
  const sunset = day?.sunset ?? fallback.sunset;
  const ready = values.length > 0;
  const weatherEnabled = showWeather;
  const weatherLabel = "Météo sur le graphique";
  const weatherBands =
    weatherEnabled && ready && day && selectedPoints && weatherHours
      ? activityWeatherBands(weatherHours, day, selectedPoints)
      : undefined;

  return (
    <Panel
      title={"Activité des poissons"}
      icon={<Fish className="size-5" />}
      aside={
        <button
          type="button"
          aria-label={weatherLabel}
          aria-pressed={weatherEnabled}
          title={weatherLabel}
          disabled={!ready}
          onClick={() => setShowWeather((shown) => !shown)}
          className={`relative inline-flex size-9 items-center justify-center rounded-full border transition-colors ${
            weatherEnabled
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-secondary text-secondary-foreground enabled:hover:bg-muted"
          }`}
        >
          <ActivityWeatherIcon />
        </button>
      }
    >
      {loading && (
        <p role="status" className="mb-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {ready ? "Actualisation…" : "Chargement de l’activité…"}
        </p>
      )}
      {selectedSpecies && (
        <div
          className="-mt-4 mb-1 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-3"
          role="group"
          aria-label="Choisir une espèce"
        >
          <button
            type="button"
            aria-label="Espèce précédente"
            disabled={species.length < 2}
            onClick={() => chooseSpecies(previousSpecies)}
            className="flex size-11 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground transition-colors hover:bg-muted disabled:opacity-30"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <div className="col-start-2 flex min-w-0 items-center justify-center">
            {selectedImage && (
              <img
                src={selectedImage}
                alt={selectedSpecies.label}
                width={720}
                height={320}
                decoding="async"
                className="mx-auto h-28 w-full max-w-[17rem] object-contain "
              />
            )}
          </div>
          <button
            type="button"
            aria-label="Espèce suivante"
            disabled={species.length < 2}
            onClick={() => chooseSpecies(nextSpecies)}
            className="flex size-11 items-center justify-center rounded-full border border-border bg-secondary text-secondary-foreground transition-colors hover:bg-muted disabled:opacity-30"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>
      )}

      {ready ? (
        <>
          <ChartFrame
            axisWidth={CHART_SIDE_SPACE}
            rightPadding={CHART_SIDE_SPACE}
            plotBackground={
              weatherBands?.length ? <WeatherBandColors bands={weatherBands} /> : undefined
            }
            xLabels={hours}
            xLabelEvery={4}
            xLabelIndices={selectedPoints?.flatMap((point, index) =>
              point.hour.endsWith(":00") &&
              Number(point.hour.slice(0, 2)) % 4 === 0 &&
              selectedPoints.findIndex((p) => p.hour === point.hour) === index
                ? [index]
                : [],
            )}
            yDomain={[0, 100]}
            yTicks={[0, 25, 50, 75, 100]}
            variant="area"
            color="var(--color-primary)"
            values={values}
            markers={
              sunrise && sunset
                ? [
                    {
                      x: "sunrise",
                      position: day
                        ? activityMarkerPosition(day.targetDate, sunrise, selectedPoints ?? [])
                        : fallback.dawnPosition,
                      label: (
                        <>
                          <Sunrise className="size-3.5 text-sand" aria-hidden />
                          {sunrise}
                        </>
                      ),
                    },
                    {
                      x: "sunset",
                      position: day
                        ? activityMarkerPosition(day.targetDate, sunset, selectedPoints ?? [])
                        : fallback.duskPosition,
                      label: (
                        <>
                          <Sunset className="size-3.5 text-sand" aria-hidden />
                          {sunset}
                        </>
                      ),
                    },
                  ]
                : []
            }
            height={210}
          />
          {display && display.days.length > 0 && (
            <div
              role="tablist"
              aria-label="Jour de prévision de l'activité"
              className="mt-3 grid grid-cols-6 gap-0.5 rounded-xl border border-border bg-card/40 p-1"
            >
              {display.days.slice(0, 6).map((forecastDay, index) => {
                const active = index === selectedDayIndex;
                return (
                  <button
                    key={forecastDay.targetDate}
                    type="button"
                    role="tab"
                    data-press-feedback="off"
                    aria-selected={active}
                    aria-label={`${dayWeekdayLabel(forecastDay.targetDate)}, ${dayDateLabel(forecastDay.targetDate)}`}
                    onClick={() => setSelectedDayIndex(index)}
                    className={
                      "flex min-w-0 flex-col items-center rounded-lg py-1.5 transition-colors " +
                      (active
                        ? "bg-primary text-primary-foreground shadow-sm"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground")
                    }
                  >
                    <span className="text-[9px] font-medium leading-none whitespace-nowrap uppercase">
                      {dayWeekdayLabel(forecastDay.targetDate)}
                    </span>
                    <span className="mt-1 text-[clamp(7px,2.65cqw,9px)] leading-none font-semibold whitespace-nowrap tabular-nums">
                      {dayDateLabel(forecastDay.targetDate)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
          {!day && (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{fallback.message}</p>
          )}
        </>
      ) : (
        <div className="flex h-[210px] items-center justify-center rounded-lg border border-dashed border-border px-5 text-center text-sm text-muted-foreground">
          {loading
            ? "La courbe s’affichera à la fin du chargement et des relances."
            : activity?.selected
              ? "Actualise les données pour afficher l’activité."
              : "Choisis une commune et une rivière pour afficher l’activité."}
        </div>
      )}
    </Panel>
  );
}

function ActivityWeatherIcon() {
  return (
    <svg
      className="size-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 2v2M5 5l1.5 1.5M19 5l-1.5 1.5M20 12h2" />
      <path d="M10 8.5a4 4 0 0 1 5.95 4.15" />
      <path d="M13 18H7a4 4 0 1 1 3.9-5H13a2.5 2.5 0 0 1 0 5Z" />
      <path d="M6 21v1m4-1v1m4-1v1" />
    </svg>
  );
}

type WeatherBand = ReturnType<typeof activityWeatherBands>[number];

// Teintes du mode sombre. Les blocs clairs les remplacent par --activity-weather-* (styles.css).
const weatherPalette = {
  sun: { fill: "#efc328", opacity: 0.44 },
  rain: { fill: "#47b8e9", opacity: 0.44 },
  neutral: { fill: "#97a3b5", opacity: 0.29 },
};

const weatherBandTones = {
  sun: "sun",
  rain: "rain",
  "partly-cloudy": "sun",
  cloudy: "neutral",
  fog: "neutral",
  "clear-night": "neutral",
  "cloudy-night": "neutral",
} satisfies Record<WeatherBand["kind"], keyof typeof weatherPalette>;

function WeatherBandColors({ bands }: { bands: WeatherBand[] }) {
  const gradientId = "riversense-weather-" + useId().replace(/:/g, "");
  const periods: { start: number; end: number; tone: keyof typeof weatherPalette }[] = [];
  for (const { start, end, kind } of bands) {
    const tone = weatherBandTones[kind];
    const previous = periods.at(-1);
    if (previous?.tone === tone && previous.end === start) previous.end = end;
    else periods.push({ start, end, tone });
  }

  const stops = periods.flatMap((period, index) => {
    const previous = periods[index - 1];
    const next = periods[index + 1];
    const { tone } = period;
    const { fill, opacity } = weatherPalette[tone];
    const halfFade = (other: typeof period) =>
      Math.min(1.6, (period.end - period.start) / 2, (other.end - other.start) / 2);
    const startFade = previous?.end === period.start ? halfFade(previous) : 0;
    const endFade = next?.start === period.end ? halfFade(next) : 0;
    return [
      ...(startFade ? [] : [{ offset: period.start, tone, fill, opacity: 0 }]),
      { offset: period.start + startFade, tone, fill, opacity },
      { offset: period.end - endFade, tone, fill, opacity },
      ...(endFade ? [] : [{ offset: period.end, tone, fill, opacity: 0 }]),
    ];
  });

  return (
    <>
      <defs>
        <linearGradient id={gradientId}>
          {stops.map(({ offset, tone, fill, opacity }, index) => (
            <stop
              key={index}
              offset={`${offset}%`}
              stopColor={fill}
              stopOpacity={opacity}
              style={{
                stopColor: `var(--activity-weather-${tone}, ${fill})`,
                ...(opacity
                  ? { stopOpacity: `var(--activity-weather-${tone}-opacity, ${opacity})` }
                  : {}),
              }}
            />
          ))}
        </linearGradient>
        <linearGradient id={`${gradientId}-fade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="white" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
        <mask
          id={`${gradientId}-mask`}
          maskUnits="userSpaceOnUse"
          x="0"
          y="0"
          width="100"
          height="100"
        >
          <rect width="100" height="100" fill={`url(#${gradientId}-fade)`} />
        </mask>
      </defs>
      <rect
        width="100"
        height="100"
        fill={`url(#${gradientId})`}
        mask={`url(#${gradientId}-mask)`}
      />
    </>
  );
}
