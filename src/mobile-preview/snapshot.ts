import { formatRain, formatWind } from "./lib/display-format";
import type { ActivityWeatherHour } from "./lib/activity-weather";
import type { FishFeedingDisplay } from "./lib/fish-feeding-display.types";
import type { HydroBundle, HydroPart, Point } from "./lib/hydrology/types";
import type { ThermalWeather } from "./lib/thermal-types";
import type { WeatherDay } from "./Weather";

// Fixed Paris / Seine example. It does not roll over at midnight and none of its
// values are live observations or forecasts.
const place = "Paris";
const river = "La Seine";
const insee = "75056";
const date = "2026-11-08";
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
    sunrise: `07:${54 + day}`,
    sunset: `17:${15 - day}`,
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

// [max °C, min °C, pluie mm, vent max km/h, code météo, heures de pluie]
const weatherDays = [
  [14, 7, 0, 10, 2, []],
  [13, 6, 0, 8, 1, []],
  [13, 7, 0.3, 12, 3, [16]],
  [12, 8, 4.2, 15, 61, [10, 11, 12, 13, 14, 15]],
  [14, 9, 1.8, 18, 80, [14, 15, 16]],
  [14, 7, 0, 10, 2, []],
] as const;

/**
 * Heures fictives de la météo Premium (bandes sur l'activité, tuiles détaillées), tirées des
 * mêmes valeurs que les tuiles : mini à 7 h, maxi à 15 h, pluie sur les heures indiquées.
 */
const weatherHours: ActivityWeatherHour[] = Array.from({ length: 6 * 24 + 1 }, (_, slot) => {
  const index = Math.min(5, Math.floor(slot / 24));
  const hour = slot - index * 24;
  const [max, min, rain, wind, code, rainHours] = weatherDays[index]!;
  // 0 at 7 h, 1 at 15 h, cosine in between, back down overnight.
  const warmth =
    hour >= 7 && hour <= 15
      ? (1 - Math.cos(((hour - 7) / 8) * Math.PI)) / 2
      : (1 + Math.cos((((hour + 24 - 15) % 24) / 16) * Math.PI)) / 2;
  const raining = (rainHours as readonly number[]).includes(hour);
  const daylight = hour >= 9 && hour <= 17;
  const sunny = daylight && !raining && (code === 1 || (code === 2 && (hour < 12 || hour > 14)));
  return {
    time: midnight + slot * hourMs,
    airC: round(min + (max - min) * warmth),
    windKmh: Math.round(wind * (0.45 + 0.55 * Math.sin((hour / 23) * Math.PI))),
    windFrom: 230 + index * 8 + Math.round(10 * Math.sin(hour / 4)),
    sunshineSeconds: sunny ? 3_000 : 0,
    precipitationMm: raining ? round(rain / rainHours.length) : 0,
    code: raining ? (code === 3 ? 51 : code) : sunny ? code : daylight ? 3 : Math.min(code, 3),
  };
});

const weather: WeatherDay[] = weatherDays.map(([max, min, rain, wind, weatherCode], index) => {
  const key = isoDay(index);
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
    max: `${max}°`,
    min: `${min}°`,
    rain: formatRain(rain),
    wind: formatWind(wind),
    weatherCode,
  };
});

export const demo = { place, river, bundle, thermal, weather, weatherHours };

export const FISH_SPECIES_IMAGES: Readonly<Record<string, string>> = Object.fromEntries(
  species.map(([id]) => [id, `/demo-fish/${id}.webp`]),
);
