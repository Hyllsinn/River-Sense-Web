import { useState, type ReactNode } from "react";
import { CloudRain, Thermometer, Wind } from "lucide-react";
import type { ActivityWeatherHour } from "./lib/activity-weather";
import { parisDayBounds } from "./lib/french-time";
import type { WeatherCondition, WeatherDay } from "./Weather";

// Copied from the River'Sense app (WeatherPremiumTile.tsx); `sm:` sizes removed because the
// phone preview stays narrow on every screen.

const HOUR = 3_600_000;
const hoursShown = [0, 6, 12, 18, 23];

function airPath(
  hours: readonly ActivityWeatherHour[],
  start: number,
  end: number,
  min: number,
  max: number,
) {
  let path = "";
  const width = 180;
  const dx = (HOUR / (end - start - HOUR)) * width;
  const yAt = (temperature: number) => 5 + ((max - temperature) / (max - min)) * 60;
  // Match the tangent on both sides of each point without overshooting the samples.
  const tangent = (left: number | undefined, right: number | undefined) => {
    if (left === undefined) return right ?? 0;
    if (right === undefined) return left;
    if (left * right <= 0) return 0;
    return (2 * left * right) / (left + right);
  };
  const neighborY = (index: number, time: number) => {
    const neighbor = hours[index];
    return neighbor?.time === time && neighbor.airC !== undefined ? yAt(neighbor.airC) : undefined;
  };

  for (const [index, hour] of hours.entries()) {
    if (hour.airC === undefined) continue;
    const x = ((hour.time - start) / (end - start - HOUR)) * width;
    const y = yAt(hour.airC);
    const previous = neighborY(index - 1, hour.time - HOUR);
    if (previous === undefined) {
      path += ` M${x},${y}`;
      continue;
    }
    const before = neighborY(index - 2, hour.time - 2 * HOUR);
    const after = neighborY(index + 1, hour.time + HOUR);
    const change = y - previous;
    const incoming = tangent(before === undefined ? undefined : previous - before, change);
    const outgoing = tangent(change, after === undefined ? undefined : after - y);
    path += ` C${x - (2 * dx) / 3},${previous + incoming / 3} ${x - dx / 3},${y - outgoing / 3} ${x},${y}`;
  }
  return path;
}

const localHour = new Intl.DateTimeFormat("fr-FR", {
  hour: "2-digit",
  hourCycle: "h23",
  timeZone: "Europe/Paris",
});

export function WeatherPremiumTile({
  day,
  label,
  condition,
  icon,
  hours,
}: {
  day: WeatherDay;
  label: string;
  condition: WeatherCondition;
  icon: ReactNode;
  hours: readonly ActivityWeatherHour[];
}) {
  const [wind, setWind] = useState(false);
  const { start, end } = parisDayBounds(day.key);
  const dayHours = hours.filter(({ time }) => time >= start && time < end);
  const windValues = dayHours.flatMap(({ windKmh }) => (windKmh === undefined ? [] : [windKmh]));
  const airValues = dayHours.flatMap(({ airC }) => (airC === undefined ? [] : [airC]));
  const lowest = airValues.length ? Math.min(...airValues) : 0;
  const highest = airValues.length ? Math.max(...airValues) : 0;
  const step = Math.max(1, Math.ceil((highest - lowest) / 2));
  const center = Math.round((highest + lowest) / 2);
  const min = Math.min(Math.floor(lowest), center - step);
  const max = Math.max(Math.ceil(highest), center + step);
  const buttonClass =
    "flex min-h-9 min-w-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-lg border border-border bg-secondary text-secondary-foreground px-px text-[9px] font-semibold tabular-nums aria-pressed:border-active aria-pressed:bg-active aria-pressed:text-active-foreground";

  const path = airPath(dayHours, start, end, min, max);

  return (
    <article
      aria-label={`${day.label} · ${label}`}
      data-condition={condition}
      className="absolute inset-0 flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border/60 bg-card/20 text-foreground"
    >
      <div className="shrink-0 px-2.5 pt-2.5">
        <p className="text-[10px] font-semibold tracking-wide text-muted-foreground uppercase">
          {day.label}
        </p>
        <div className="mt-0.5 flex items-center gap-1.5">
          <span className="shrink-0">{icon}</span>
          <span className="font-display text-xl leading-none font-semibold tabular-nums">
            {day.max ?? "—"}
          </span>
          <span className="text-xs text-muted-foreground tabular-nums">{day.min ?? "—"}</span>
        </div>
        {/* Temps à gauche, pluie calée à droite, icône tout à droite (29 novembre 2026). */}
        <div className="mt-0.5 -mr-1.5 flex items-center justify-between gap-1.5 text-[10px] font-medium text-muted-foreground">
          <p className="min-w-0 truncate">{label}</p>
          {day.rain && (
            <span
              data-rain
              aria-label={`Pluie : ${day.rain}`}
              className="flex shrink-0 items-center gap-1 tabular-nums"
            >
              {day.rain}
              <CloudRain className="size-3 text-water" aria-hidden />
            </span>
          )}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-1 pt-1">
        {wind ? (
          <div className="grid min-h-0 flex-1 grid-cols-5 items-center text-center text-[10px] tabular-nums">
            {hoursShown.map((h) => {
              const sample = dayHours.find(({ time }) =>
                localHour
                  .formatToParts(time)
                  .some((part) => part.type === "hour" && Number(part.value) === h),
              );
              const speed = sample?.windKmh;
              const bearing = sample?.windFrom;
              const calm = speed === 0;
              const directed = speed !== undefined && speed > 0 && bearing !== undefined;
              const length = speed === undefined ? 7 : Math.min(13, 4 + speed * 0.32);
              const label = calm
                ? "Vent calme"
                : directed
                  ? `Vent venant de ${bearing}°`
                  : "Direction indisponible";
              return (
                <div key={h} title={label}>
                  <svg
                    viewBox="0 0 32 32"
                    className={`mx-auto h-8 w-full ${directed ? "text-water" : "text-muted-foreground"}`}
                    role="img"
                    aria-label={label}
                  >
                    <g
                      fill="none"
                      stroke="currentColor"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {calm ? (
                        <circle
                          cx="16"
                          cy="16"
                          r="3"
                          strokeWidth={2}
                          vectorEffect="non-scaling-stroke"
                        />
                      ) : (
                        <path
                          d={
                            directed
                              ? `M16 ${16 + length} V${16 - length} m-3 3 l3 -3 3 3`
                              : "M7 16h18m-14-4-4 4 4 4m10-8 4 4-4 4"
                          }
                          transform={directed ? `rotate(${bearing + 180} 16 16)` : undefined}
                          strokeWidth={2}
                          vectorEffect="non-scaling-stroke"
                        />
                      )}
                    </g>
                  </svg>
                  <span>{speed === undefined ? "—" : Math.round(speed)}</span>
                </div>
              );
            })}
          </div>
        ) : airValues.length >= 2 ? (
          <div className="grid min-h-0 flex-1 grid-cols-[19px_minmax(0,1fr)]">
            <div className="flex flex-col justify-between pr-0.5 text-right text-[10px] text-muted-foreground">
              <span>{max}°</span>
              <span>{((min + max) / 2).toLocaleString("fr-FR")}°</span>
              <span>{min}°</span>
            </div>
            <svg
              className="h-full min-h-0 w-full overflow-visible"
              viewBox="0 0 180 70"
              preserveAspectRatio="none"
              role="img"
              aria-label="Température horaire de l’air"
            >
              <path
                d="M0 5H180 M0 35H180 M0 65H180"
                stroke="var(--color-border)"
                strokeWidth="0.8"
                vectorEffect="non-scaling-stroke"
              />
              {path.match(/M/g)?.length === 1 && (
                <path
                  d={`${path} V70 H${path.match(/^\s*M([\d.]+)/)?.[1] ?? 0} Z`}
                  fill="color-mix(in oklab, var(--color-primary) 14%, transparent)"
                />
              )}
              <path
                d={path}
                fill="none"
                stroke="var(--color-primary)"
                strokeWidth="2.2"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        ) : (
          <p className="flex min-h-0 flex-1 items-center justify-center text-center text-xs">
            Température horaire indisponible
          </p>
        )}
        <div
          className={`grid grid-cols-5 text-center text-[9px] text-muted-foreground ${wind ? "" : "ml-[19px]"}`}
        >
          {hoursShown.map((h) => (
            <span key={h} className="whitespace-nowrap">
              {h} h
            </span>
          ))}
        </div>
      </div>
      <div className="mt-0.5 grid shrink-0 grid-cols-2 gap-1 px-1 pb-1">
        <button
          type="button"
          aria-label="Afficher la température de l’air"
          aria-pressed={!wind}
          onClick={() => setWind(false)}
          className={buttonClass}
        >
          <Thermometer className="size-2.5 shrink-0" aria-hidden />{" "}
          <span>{day.min && day.max ? `${day.min.replace("°", "")}/${day.max}C` : "—"}</span>
        </button>
        <button
          type="button"
          aria-label="Afficher le vent en kilomètres par heure"
          aria-pressed={wind}
          onClick={() => setWind(true)}
          className={buttonClass}
        >
          <Wind className="size-2.5 shrink-0" aria-hidden />{" "}
          <span>
            {windValues.length
              ? `${Math.round(Math.min(...windValues))}/${Math.round(Math.max(...windValues))}kmh`
              : "—"}
          </span>
        </button>
      </div>
    </article>
  );
}
