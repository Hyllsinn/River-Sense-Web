import {
  CalendarDays,
  ChartColumn,
  ChartSpline,
  ChevronLeft,
  ChevronRight,
  List,
} from "lucide-react";
import { lazy, Suspense, useRef, useState } from "react";

import { PreviewPhone } from "../mobile-preview/PreviewPhone";
import { CatchChart } from "./CatchChart";
import { CatchLogIcon } from "./CatchLogIcon";
import { CatchMonthCalendar, CatchYearCalendar } from "./CatchCalendar";
import type { CatchMapMemory } from "./CatchMap";
import { CatchCard, CatchSheet } from "./CatchSheet";
import { CatchSpeciesTable } from "./CatchSpeciesTable";
import { CATCH_SPECIES } from "./lib/catches/catalog";
import { CATCH_VIEW_HEIGHT } from "./lib/catches/calendar";
import { annualCounts } from "./lib/catches/storage";
import { entries, year } from "./sample";

const CatchMap = lazy(() => import("./CatchMap").then((m) => ({ default: m.CatchMap })));

const control =
  "rounded-full border border-border bg-secondary px-4 py-2 text-sm transition-colors hover:bg-muted disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-ring";
const viewHeight = CATCH_VIEW_HEIGHT;
const counts = annualCounts(entries, year);
const DEMO_NOTICE = "Démonstration : les prises de l’exemple ne peuvent pas être modifiées.";

export function CatchBookPreview() {
  // Rendu Premium de l'appli (carnet.tsx) : graphique, calendrier, espèces et carte.
  const [overview, setOverview] = useState<"chart" | "calendar" | "species" | "map">("chart");
  const [addCatchOpen, setAddCatchOpen] = useState(false);
  const [month, setMonth] = useState<number | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  const mapMemory = useRef<CatchMapMemory | null>(null);
  const detailTitle = useRef<HTMLHeadingElement>(null);
  const dayList = useRef<HTMLUListElement | null>(null);
  const dayListScroll = useRef<number | null>(null);
  const view = overview;
  const sheetEntry = sheetId === null ? undefined : entries.find((entry) => entry.id === sheetId);
  function openMonth(next: number) {
    dayListScroll.current = null;
    setDay(null);
    setMonth(next);
  }
  function showView(next: typeof overview) {
    mapMemory.current = null;
    dayListScroll.current = null;
    setMonth(null);
    setOverview(next);
  }

  return (
    <PreviewPhone caption="Aperçu interactif du carnet" appWidth={390}>
      <button
        type="button"
        aria-expanded={addCatchOpen}
        aria-controls="preview-add-catch"
        onClick={() => setAddCatchOpen((open) => !open)}
        className="panel relative flex w-full flex-col items-center gap-2 overflow-hidden p-6 transition-colors hover:border-primary"
      >
        {/* Fonds de l'appli (carnet.tsx) : photo claire « beige doux » en mode clair, photo
            assombrie en mode sombre. */}
        <img
          src="/premium/ajouter-prise-clair.webp"
          alt=""
          aria-hidden="true"
          className="add-catch-light pointer-events-none absolute inset-0 size-full object-cover"
        />
        <img
          src="/premium/ajouter-prise-fond.webp"
          alt=""
          aria-hidden="true"
          className="add-catch-dark pointer-events-none absolute inset-0 size-full object-cover opacity-55"
        />
        <span
          aria-hidden="true"
          className="add-catch-dark pointer-events-none absolute inset-0 bg-gradient-to-t from-background/60 via-background/20 to-background/60"
        />
        <CatchLogIcon className="add-catch-label relative h-12 w-14 text-primary drop-shadow" />
        <span className="add-catch-label relative font-display text-lg font-semibold drop-shadow">
          Ajouter une prise
        </span>
      </button>
      <section
        id="preview-add-catch"
        className="inner-panel mt-3 p-4"
        aria-labelledby="preview-add-catch-title"
        hidden={!addCatchOpen}
      >
        <h2 id="preview-add-catch-title" className="section-title">
          Photographier une prise
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Dans River’Sense, prenez votre poisson en photo. L’IA analyse l’image et vous propose une
          espèce, que vous pouvez confirmer ou corriger avant d’enregistrer la prise.
        </p>
      </section>
      {sheetEntry ? (
        <section className="panel mt-5 overflow-hidden p-0" aria-labelledby="catch-sheet-title">
          <CatchSheet
            key={sheetEntry.id}
            entry={sheetEntry}
            // Démonstration : « Modifier » reste désactivé.
            disabled
            onClose={() => setSheetId(null)}
            onSave={() => DEMO_NOTICE}
            onDelete={() => DEMO_NOTICE}
          />
        </section>
      ) : (
        <section
          className="panel mt-5 p-4"
          aria-labelledby={month === null ? "catch-chart-title" : "catch-month-title"}
        >
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2
              id="catch-chart-title"
              className="section-title flex min-w-0 items-center gap-2 whitespace-nowrap"
            >
              <ChartSpline className="size-5 shrink-0 text-primary" aria-hidden />
              Mes prises
            </h2>
            <div
              role="group"
              aria-label="Vue des prises"
              className="relative flex shrink-0 rounded-full border border-border bg-secondary p-0.5"
            >
              <span
                aria-hidden
                className={`pointer-events-none absolute left-0.5 top-0.5 h-10 w-10 border border-foreground/30 bg-muted shadow-sm transition-[transform,translate,border-radius] duration-200 ease-out motion-reduce:transition-none ${view === "map" ? "translate-x-[300%] rounded-r-[1.25rem]" : view === "species" ? "translate-x-[200%]" : view === "calendar" ? "translate-x-full" : "translate-x-0 rounded-l-[1.25rem]"}`}
              />
              <button
                type="button"
                aria-label="Afficher le graphique annuel"
                data-press-feedback="off"
                aria-pressed={view === "chart"}
                aria-controls="catch-overview-content"
                title="Graphique annuel"
                className={`relative flex h-10 w-10 items-center justify-center rounded-l-full border border-transparent transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring ${view === "chart" ? "text-primary" : "text-muted-foreground hover:text-secondary-foreground"}`}
                onClick={() => showView("chart")}
              >
                <ChartColumn className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Afficher le calendrier des sorties"
                data-press-feedback="off"
                aria-pressed={view === "calendar"}
                aria-controls="catch-overview-content"
                title="Calendrier des sorties"
                className={`relative flex h-10 w-10 items-center justify-center border border-transparent transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring ${view === "calendar" ? "text-primary" : "text-muted-foreground hover:text-secondary-foreground"}`}
                onClick={() => showView("calendar")}
              >
                <CalendarDays className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Afficher les espèces"
                aria-pressed={view === "species"}
                data-press-feedback="off"
                aria-controls="catch-overview-content"
                title="Espèces"
                className={`relative flex h-10 w-10 items-center justify-center border border-transparent transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring ${view === "species" ? "text-primary" : "text-muted-foreground hover:text-secondary-foreground"}`}
                onClick={() => showView("species")}
              >
                <List className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Afficher la carte"
                aria-pressed={view === "map"}
                data-press-feedback="off"
                aria-controls="catch-overview-content"
                title="Carte"
                className={`relative flex h-10 w-10 items-center justify-center rounded-r-full border border-transparent transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-ring ${view === "map" ? "text-primary" : "text-muted-foreground hover:text-secondary-foreground"}`}
                onClick={() => showView("map")}
              >
                <MapOverviewIcon />
              </button>
            </div>
          </div>
          <div
            id="catch-overview-content"
            // Les quatre vues ont la même hauteur, ajustée à l'écran ; le mois agrandi
            // garde la sienne.
            // La carte peut s'allonger : la liste des prises départagées passe dessous.
            style={
              month !== null
                ? undefined
                : view === "map"
                  ? { minHeight: viewHeight }
                  : { height: viewHeight }
            }
          >
            {month !== null ? (
              <CatchMonthCalendar
                entries={entries}
                year={year}
                month={month}
                day={day}
                onDay={setDay}
                onClose={() => {
                  dayListScroll.current = null;
                  setMonth(null);
                }}
                titleRef={detailTitle}
                listRef={dayList}
                restoreListScroll={dayListScroll.current}
                renderCatch={(entry) => (
                  <CatchCard
                    key={entry.id}
                    entry={entry}
                    onOpen={(id) => {
                      dayListScroll.current = dayList.current?.scrollTop ?? 0;
                      setSheetId(id);
                    }}
                  />
                )}
              />
            ) : view === "chart" ? (
              <CatchChart
                counts={counts}
                year={year}
                // Place des nombres au-dessus des barres et des noms des mois dessous.
                height={viewHeight - 52}
                onMonth={(next) => {
                  if (counts[next]) openMonth(next);
                }}
              />
            ) : view === "calendar" ? (
              <CatchYearCalendar
                entries={entries}
                year={year}
                onMonth={openMonth}
                height={viewHeight}
              />
            ) : view === "species" ? (
              <CatchSpeciesTable entries={entries} year={year} species={CATCH_SPECIES} />
            ) : (
              <Suspense fallback={<p>Chargement de la carte…</p>}>
                <CatchMap
                  key={year}
                  entries={entries}
                  year={year}
                  height={viewHeight}
                  memory={mapMemory.current}
                  onOpen={(id, memory) => {
                    mapMemory.current = memory;
                    setSheetId(id);
                  }}
                />
              </Suspense>
            )}
          </div>
          <div
            className="mt-5 flex items-center justify-center gap-2"
            role="group"
            aria-label="Année des prises"
          >
            <button type="button" disabled aria-label="Année précédente" className={control}>
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-semibold" aria-live="polite">
              {year}
            </span>
            <button type="button" disabled aria-label="Année suivante" className={control}>
              <ChevronRight className="size-4" />
            </button>
          </div>
        </section>
      )}
    </PreviewPhone>
  );
}

function MapOverviewIcon({ className = "size-5" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <path d="M3 19c3-4 7-2 8-7s7-3 10-8" />
      <circle cx="14.5" cy="14" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}
