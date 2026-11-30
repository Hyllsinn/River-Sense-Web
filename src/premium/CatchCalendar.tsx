// Copied from the River'Sense app (src/components/riversense/CatchCalendar.tsx); `sm:` sizes removed
// because the phone preview stays narrow on every screen.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  CATCH_VIEW_HEIGHT,
  FULL_MONTHS,
  MONTHS,
  WEEKDAYS,
  WEEKDAY_NAMES,
  monthLayout,
} from "./lib/catches/calendar";
import { dailyCatches, type CatchEntry } from "./lib/catches/storage";
import { usePressThen } from "./lib/use-press-then";
import { phoneScroll } from "./lib/phone-scroll";

/** Les carrés suivent la largeur : la largeur maximale découle de la hauteur de la vue
 * (mesuré : environ 40 px de noms de mois, puis 1,1 px de haut par pixel de large). */
const calendarWidth = (height: number) => Math.floor((height - 40) / 1.1);

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? "s" : ""}`;

/** Calendrier des sorties (gratuit) : 12 mini-mois, jours de pêche en couleur. Un clic sur un mois
 * l'ouvre en grand, même sans prise (décision du propriétaire du 25 novembre 2026). */
export function CatchYearCalendar({
  entries,
  year,
  onMonth,
  height = CATCH_VIEW_HEIGHT,
}: {
  entries: readonly CatchEntry[];
  year: number;
  onMonth: (month: number) => void;
  height?: number;
}) {
  const { pressed, press } = usePressThen<number>();
  return (
    <div
      className="mx-auto grid h-full grid-cols-3 content-between items-start gap-x-3 gap-y-0.5"
      style={{ maxWidth: calendarWidth(height) }}
    >
      {MONTHS.map((label, month) => {
        const days = dailyCatches(entries, year, month);
        const { days: length, offset } = monthLayout(year, month);
        return (
          <button
            key={label}
            type="button"
            onClick={() => press(month, () => onMonth(month))}
            // Appui : seuls les jours de pêche du mois changent de couleur.
            data-press-feedback="off"
            aria-label={`${FULL_MONTHS[month]} ${year} : ${plural(days.size, "jour")} de pêche`}
            className="group min-w-0 rounded-lg px-1 py-0.5 transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="mb-0.5 block text-center text-xs leading-4 font-semibold" aria-hidden>
              {label}
            </span>
            <span className="grid grid-cols-7 gap-[2px]" aria-hidden>
              {Array.from({ length: offset }, (_, i) => (
                <span key={`e${i}`} />
              ))}
              {Array.from({ length }, (_, i) => (
                <span
                  key={i}
                  data-fishing-day={days.has(i + 1) || undefined}
                  className={`aspect-square rounded-[2px] ${days.has(i + 1) ? (pressed === month ? "bg-active" : "bg-primary group-active:bg-active") : "bg-foreground/[0.08]"}`}
                />
              ))}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Mois agrandi : grille L à D, jours de pêche en couleur (badge à partir de 2 prises), prises du
 * jour sélectionné dessous, dans l'ordre de l'heure. Sans choix, le dernier jour de pêche. */
export function CatchMonthCalendar({
  entries,
  year,
  month,
  day,
  onDay,
  onClose,
  titleRef,
  renderCatch,
  listRef,
  restoreListScroll = null,
}: {
  /** Liste des prises du jour, pour lire son défilement en ouvrant une fiche. */
  listRef?: { current: HTMLUListElement | null };
  /** Retour d'une fiche : défilement de la liste à retrouver (page replacée sans animation). */
  restoreListScroll?: number | null;
  entries: readonly CatchEntry[];
  year: number;
  month: number;
  day: number | null;
  onDay: (day: number) => void;
  onClose: () => void;
  titleRef?: React.Ref<HTMLHeadingElement>;
  renderCatch: (entry: CatchEntry) => ReactNode;
}) {
  const days = dailyCatches(entries, year, month);
  const { days: length, offset } = monthLayout(year, month);
  const ownList = useRef<HTMLUListElement | null>(null);
  const [listMaxHeight, setListMaxHeight] = useState<number>();
  const restoring = useRef(restoreListScroll);
  const fishingDays = [...days.keys()].sort((a, b) => a - b);
  const selected = day !== null && days.has(day) ? day : (fishingDays.at(-1) ?? null);
  const selectedCatches = selected === null ? [] : (days.get(selected) ?? []);
  const total = [...days.values()].reduce((sum, list) => sum + list.length, 0);
  const monthName = FULL_MONTHS[month]!.toLowerCase();
  // Comme la carte des prises (29 novembre 2026) : la page défile jusqu'à masquer « Ajouter une
  // prise » ; les prises du jour prennent la place qui reste à l'écran et défilent au-delà.
  useEffect(() => {
    if (selected === null) return;
    const frame = requestAnimationFrame(() => {
      const node = ownList.current;
      if (!node) return;
      const panel = node.closest("section") ?? node;
      const phone = phoneScroll(node);
      const target = Math.max(
        0,
        panel.getBoundingClientRect().top - phone.top + phone.scrollY - 16,
      );
      const listTop = node.getBoundingClientRect().top - phone.top + phone.scrollY;
      setListMaxHeight(Math.max(120, (phone.height - (listTop - target) - 16) / phone.scale));
      phone.scrollTo({ top: target, behavior: restoring.current === null ? "smooth" : "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, year, month]);
  useEffect(() => {
    if (listMaxHeight === undefined || restoring.current === null || !ownList.current) return;
    ownList.current.scrollTop = restoring.current;
    restoring.current = null;
  }, [listMaxHeight]);
  return (
    <div>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3
            id="catch-month-title"
            ref={titleRef}
            tabIndex={-1}
            className="mb-1 text-xl font-semibold"
          >
            {FULL_MONTHS[month]} {year}
          </h3>
          <p className="text-sm text-muted-foreground">
            {total === 0
              ? "Aucune prise ce mois-ci"
              : `${plural(days.size, "jour")} de pêche · ${plural(total, "prise")}`}
          </p>
        </div>
        <button
          type="button"
          aria-label="Fermer le mois"
          className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-secondary transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
          onClick={onClose}
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((label, i) => (
          <abbr
            key={i}
            title={WEEKDAY_NAMES[i]}
            className="pb-1 text-xs font-semibold text-muted-foreground no-underline"
          >
            {label}
          </abbr>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`e${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const date = i + 1;
          const count = days.get(date)?.length ?? 0;
          if (!count)
            return (
              <span
                key={date}
                className="flex aspect-square items-center justify-center rounded-lg bg-foreground/[0.06] text-sm"
              >
                {date}
              </span>
            );
          return (
            <button
              key={date}
              type="button"
              aria-pressed={date === selected}
              aria-label={`${date} ${monthName} : ${plural(count, "prise")}`}
              onClick={() => onDay(date)}
              className={`relative flex aspect-square items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-ring ${date === selected ? "ring-2 ring-active ring-offset-2 ring-offset-background" : ""}`}
            >
              {date}
              {count > 1 && (
                <span
                  aria-hidden
                  className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-background text-[11px] font-bold text-primary ring-1 ring-primary"
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selected !== null && (
        <div className="mt-5 border-t border-border/60 pt-4">
          <p className="mb-3 font-semibold" aria-live="polite">
            {selected} {monthName} · {plural(selectedCatches.length, "prise")}
          </p>
          <ul
            ref={(node) => {
              ownList.current = node;
              if (listRef) listRef.current = node;
            }}
            data-day-catches
            className="space-y-3 overflow-y-auto"
            style={{ maxHeight: listMaxHeight }}
          >
            {selectedCatches.map(renderCatch)}
          </ul>
        </div>
      )}
    </div>
  );
}
