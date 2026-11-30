import { formatRain, formatWind } from "./lib/display-format";
import type { ActivityWeatherHour } from "./lib/activity-weather";
import type { FishFeedingDisplay } from "./lib/fish-feeding-display.types";
import type { HydroBundle, HydroPart, Point } from "./lib/hydrology/types";
import type { ThermalWeather } from "./lib/thermal-types";
import type { WeatherDay } from "./Weather";
import {
  PARIS_PRECIPITATION_MM,
  PARIS_SUNRISE,
  PARIS_SUNSET,
  PARIS_SUNSHINE_S,
  PARIS_TEMPERATURE_C,
  PARIS_WEATHER_CODE,
  PARIS_WIND_FROM_DEG,
  PARIS_WIND_KMH,
} from "./weather-paris";

// Fixed Paris / Seine example. It does not roll over at midnight and none of its
// values are live observations or forecasts.
const place = "Paris";
const river = "La Seine";
const insee = "75056";
// Lundi 9 novembre 2026 : premier jour de la météo réelle de `weather-paris.ts`.
const date = "2026-11-09";
const dayMs = 86_400_000;
const hourMs = 3_600_000;
const midnight = Date.parse(date + "T00:00:00+01:00");
const isoDay = (offset: number) =>
  new Date(midnight + offset * dayMs + 12 * hourMs).toISOString().slice(0, 10);
const round = (value: number) => Math.round(value * 100) / 100;

// Keep a fixed curve phase for each species, independent of the display order.
const species = [
  ["perca_fluviatilis", "Perche", 8, 16, 0],
  ["esox_lucius", "Brochet", 10, 15, 1],
  ["sander_lucioperca", "Sandre", 6, 19, 2],
  ["cyprinus_carpio", "Carpe", 10, 17, 3],
  ["barbus_barbus", "Barbeau", 7, 18, 5],
  ["squalius_cephalus", "Chevesne", 9, 15, 6],
  ["tinca_tinca", "Tanche", 8, 17, 7],
  ["abramis_brama", "Brème", 11, 16, 8],
  ["rutilus_rutilus", "Gardon", 9, 14, 9],
  ["salmo_trutta", "Truite fario", 8, 17, 11],
  ["micropterus_salmoides", "Black-bass", 10, 16, 12],
  ["silurus_glanis", "Silure", 5, 21, 13],
  ["thymallus_thymallus", "Ombre", 9, 15, 14],
] as const;

const fishFeeding: FishFeedingDisplay = {
  modelVersion: "demo",
  waterbodyId: "demo-paris-seine",
  days: Array.from({ length: 6 }, (_, day) => ({
    targetDate: isoDay(day),
    sunrise: PARIS_SUNRISE[day]!,
    sunset: PARIS_SUNSET[day]!,
    points: [],
    families: [
      {
        activityGroup: "demo",
        label: "Espèces",
        points: [],
        species: species.map(([speciesId, label, morning, evening, phase]) => ({
          speciesId,
          label,
          points: Array.from({ length: 24 }, (_, hour) => ({
            hour: `${String(hour).padStart(2, "0")}:00`,
            time: new Date(midnight + day * dayMs + hour * hourMs).toISOString(),
            value: Math.round(
              Math.max(
                0,
                Math.min(
                  98,
                  17 +
                    45 * Math.exp(-((hour - morning - day / 5) ** 2) / 10) +
                    42 * Math.exp(-((hour - evening + day / 4) ** 2) / 12) +
                    8 * Math.sin(hour * 0.87 + phase + day) +
                    5 * Math.cos(hour * 1.7 + day - phase),
                ),
              ),
            ),
          })),
        })),
      },
    ],
  })),
};

function station(metric: "H" | "Q"): HydroPart {
  // Five days, every 3 hours, like the app's level and flow window (ticks J-4, J-2, J0).
  const points: Point[] = Array.from({ length: 41 }, (_, index) => {
    // Rise, dip, rise, then a calm last day: the display smoothing (centred, then trailing
    // over the last hours) stays free of a hook at the right edge.
    const u = Math.min(index / 30, 1);
    const variation = 0.45 * Math.sin(u * u * (3 - 2 * u) * Math.PI * 2.2 - 0.4);
    return {
      time: new Date(midnight - (40 - index) * 3 * hourMs).toISOString(),
      value: round(metric === "H" ? 91 + variation * 13 : 35 + variation * 8),
    };
  });
  const last = points[points.length - 1]!;
  return {
    station: `demo-${metric}`,
    last,
    daily: {},
    points,
    start: points[0]!.time,
    end: last.time,
    ...(metric === "H" && {
      relative: {
        // Écarts au niveau médian en centimètres, comme les données réelles.
        value: round(last.value - 90),
        p25: -4,
        p75: 36,
        points: points.map(({ time, value }) => ({ time, value: round(value - 90) })),
      },
    }),
  };
}

const thermal: ThermalWeather = {
  status: "estimated",
  latestWaterTemperatureC: 12.4,
  history: [13.6, 13.2, 12.9, 12.7, 12.5, 12.4].map((waterTemperatureC, index) => ({
    date: isoDay(index - 5),
    waterTemperatureC,
  })),
};

const bundle: HydroBundle = {
  insee,
  river: "demo-seine",
  date,
  generatedAt: new Date(midnight).toISOString(),
  expiresAt: new Date(midnight + dayMs).toISOString(),
  complete: true,
  parts: { H: station("H"), Q: station("Q") },
  thermal,
  fishFeeding,
  turbidity: {
    status: "ready",
    version: "demo",
    days: [9, 11, 18, 27, 22, 16].map((percent, index) => ({ date: isoDay(index - 5), percent })),
  },
};

/**
 * Météo Premium (bandes sur l'activité, tuiles détaillées) : la vraie météo de Paris heure par
 * heure du 9 au 14 novembre 2026 (`weather-paris.ts`). Les tuiles en tirent leurs mini, maxi,
 * pluie et vent, pour que chiffres et courbes concordent.
 */
const weatherHours: ActivityWeatherHour[] = PARIS_TEMPERATURE_C.map((airC, slot) => ({
  time: midnight + slot * hourMs,
  airC,
  windKmh: PARIS_WIND_KMH[slot]!,
  windFrom: PARIS_WIND_FROM_DEG[slot]!,
  sunshineSeconds: PARIS_SUNSHINE_S[slot]!,
  precipitationMm: PARIS_PRECIPITATION_MM[slot]!,
  code: PARIS_WEATHER_CODE[slot]!,
}));

/** Code du jour : la pluie la plus forte s'il a plu, sinon le ciel le plus fréquent en journée. */
function dayCode(hours: readonly ActivityWeatherHour[]): number {
  const rainy = hours.filter((hour) => (hour.precipitationMm ?? 0) > 0);
  if (rainy.length) return Math.max(...rainy.map((hour) => hour.code ?? 0));
  const daytime = hours.slice(8, 18).map((hour) => Math.min(hour.code ?? 3, 3));
  const counts = new Map<number, number>();
  for (const code of daytime) counts.set(code, (counts.get(code) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]![0];
}

const weather: WeatherDay[] = Array.from({ length: 6 }, (_, index) => {
  const key = isoDay(index);
  const hours = weatherHours.slice(index * 24, index * 24 + 24);
  const temperatures = hours.map((hour) => hour.airC!);
  return {
    key,
    label:
      index === 0
        ? "Aujourd’hui"
        : new Intl.DateTimeFormat("fr-FR", {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: "Europe/Paris",
          }).format(new Date(key + "T12:00:00Z")),
    max: `${Math.round(Math.max(...temperatures))}°`,
    min: `${Math.round(Math.min(...temperatures))}°`,
    rain: formatRain(hours.reduce((sum, hour) => sum + (hour.precipitationMm ?? 0), 0)),
    wind: formatWind(Math.max(...hours.map((hour) => hour.windKmh ?? 0))),
    weatherCode: dayCode(hours),
  };
});

export const demo = { place, river, bundle, thermal, weather, weatherHours };

export const FISH_SPECIES_IMAGES: Readonly<Record<string, string>> = Object.fromEntries(
  species.map(([id]) => [id, `/demo-fish/${id}.webp`]),
);
