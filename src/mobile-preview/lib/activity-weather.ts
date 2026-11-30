// Copied from the River'Sense app (src/lib/activity-weather.ts): weather bands of the Premium
// "Météo sur le graphique" layer. Only the display part is kept; the demo hours are fixed.
import { parisInstants, weatherInstant } from "./french-time";
import type { FishFeedingDisplayDay, FishFeedingDisplayPoint } from "./fish-feeding-display.types";

const HOUR = 3_600_000;
const PRECIPITATION_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 99,
]);

export type ActivityWeatherHour = {
  time: number;
  sunshineSeconds: number | null;
  precipitationMm: number | null;
  code: number | null;
  airC?: number;
  windKmh?: number;
  windFrom?: number;
};

type WeatherBandKind =
  "sun" | "rain" | "partly-cloudy" | "cloudy" | "fog" | "clear-night" | "cloudy-night";
type Band = { start: number; end: number; kind: WeatherBandKind };

export function activityWeatherBands(
  hours: readonly ActivityWeatherHour[],
  day: FishFeedingDisplayDay,
  points: readonly FishFeedingDisplayPoint[],
) {
  const first = points[0];
  const last = points.at(-1);
  const start = first && weatherInstant(first.time ?? `${day.targetDate}T${first.hour}`);
  const end = last && weatherInstant(last.time ?? `${day.targetDate}T${last.hour}`);
  const sunrise = day.sunrise ? parisInstants(day.targetDate, day.sunrise)[0] : undefined;
  const sunset = day.sunset ? parisInstants(day.targetDate, day.sunset)[0] : undefined;
  const bands: Band[] = [];
  if (start !== undefined && end !== undefined && end > start) {
    const position = (time: number) => ((time - start) / (end - start)) * 100;
    for (const [index, hour] of hours.entries()) {
      const from = Math.max(hour.time - HOUR, hours[index - 1]?.time ?? start, start);
      const to = Math.min(hour.time, end);
      if (to <= from) continue;
      const addBand = (left: number, right: number, kind: WeatherBandKind) => {
        if (right > left) bands.push({ start: position(left), end: position(right), kind });
      };

      const { code, precipitationMm, sunshineSeconds } = hour;
      if ((precipitationMm ?? 0) > 0 || (code !== null && PRECIPITATION_CODES.has(code))) {
        addBand(from, to, "rain");
      } else if (sunshineSeconds !== null && sunshineSeconds > 0) {
        addBand(from, to, "sun");
      } else if (code === 45 || code === 48) {
        addBand(from, to, "fog");
      } else if (code === 3) {
        addBand(from, to, "cloudy");
      } else if (code === 0 || code === 1 || code === 2) {
        if (sunrise === undefined || sunset === undefined) {
          if (code !== 0) addBand(from, to, "cloudy");
          continue;
        }
        const night = code === 0 ? "clear-night" : "cloudy-night";
        addBand(from, Math.min(to, sunrise), night);
        addBand(
          Math.max(from, sunrise),
          Math.min(to, sunset),
          code === 0 ? "sun" : "partly-cloudy",
        );
        addBand(Math.max(from, sunset), to, night);
      }
    }
  }

  return bands;
}
