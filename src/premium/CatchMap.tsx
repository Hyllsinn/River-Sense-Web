// Copied from the River'Sense app (src/components/riversense/CatchMap.tsx); `sm:` sizes removed
// because the phone preview stays narrow on every screen.
import { ChevronRight, Waves } from "lucide-react";
import { usePressThen } from "./lib/use-press-then";
import { phoneScroll } from "./lib/phone-scroll";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { FISH_SPECIES_IMAGES } from "./lib/fish-species-images";
import { speciesLabel } from "./lib/catches/catalog";
import {
  frameLocations,
  frameCatchArea,
  gesturePosition,
  moveMap,
  isCatchLocation,
  locatedCatches,
  mapTiles,
  labelArea,
  loadLabels,
  visibleLabels,
  type PlaceLabel,
  project,
  unproject,
  type CatchLocation,
} from "./lib/catches/map";
import { catchCalendar, type CatchEntry } from "./lib/catches/storage";

const control = "rounded-lg border border-border bg-background px-3 py-2 text-sm";

function markerKey(x: number, y: number) {
  return `${Math.round(x / 28)}:${Math.round(y / 28)}`;
}

type MapView = ReturnType<typeof frameLocations>;
/** État de la carte des prises gardé pendant qu'une fiche est ouverte (29 novembre 2026). */
export type CatchMapMemory = { view: MapView; selected: string; listScroll: number };

function AerialMap({
  initial,
  entries = [],
  showRivers = false,
  onPick,
  marker,
  onSelect,
  overlay,
  height = 300,
  viewRef,
}: {
  initial: ReturnType<typeof frameLocations>;
  /** Reçoit la vue courante (centre et zoom), pour la retrouver plus tard. */
  viewRef?: { current: MapView | null };
  /** Hauteur de la carte en pixels (fiche de prise : carte réduite). */
  height?: number;
  showRivers?: boolean;
  entries?: Array<CatchEntry & { location: CatchLocation }>;
  marker?: CatchLocation | undefined;
  onPick?: (location: CatchLocation) => void;
  onSelect?: (id: string) => void;
  /** Posé en bas au centre de la carte, au-dessus du repère. */
  overlay?: ReactNode;
}) {
  const [view, setView] = useState(initial);
  if (viewRef) viewRef.current = view;
  const zoomFrame = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (zoomFrame.current !== null) cancelAnimationFrame(zoomFrame.current);
    },
    [],
  );
  const [width, setWidth] = useState(0);
  const [tileError, setTileError] = useState(false);
  const surface = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const { center, zoom } = view;
  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const detail =
    (typeof window === "undefined" ? 1 : window.devicePixelRatio || 1) > 1 || zoom % 1 >= 0.45
      ? 1
      : 0;
  const fallback = mapTiles(
    center,
    zoom,
    width,
    height,
    Math.min(detail, 19 - Math.floor(zoom)) - 1,
  );
  const sharp = mapTiles(center, zoom, width, height, detail);
  const { left, top } = sharp;
  const [labels, setLabels] = useState<PlaceLabel[]>([]);
  const labelsUrl = width > 0 && zoom >= 10 ? labelArea(center, zoom, width, height) : "";
  useEffect(() => {
    if (!labelsUrl) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      void loadLabels(labelsUrl, controller.signal)
        .then((places) => {
          if (!controller.signal.aborted) setLabels(places);
        })
        .catch(() => undefined);
    }, 220);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [labelsUrl]);
  // Fade across the native IGN hydrography levels, before the aerial overzoom.
  const riverOpacity = Math.max(0, Math.min(1, (18 - zoom) / (18 - 6)));
  const riverLayers =
    showRivers && width > 0 && zoom >= 6 && riverOpacity > 0
      ? [
          // Les tuiles IGN des niveaux 13 et 14 omettent les grandes rivières (l'Aulne, par
          // exemple), tracées en trait jusqu'au niveau 12 puis en surface à partir du 15 :
          // le niveau 12, agrandi, passe dessous pour qu'elles ne disparaissent jamais.
          ...(Math.floor(zoom) >= 13 && Math.floor(zoom) <= 14
            ? [mapTiles(center, zoom, width, height, 12 - Math.floor(zoom), "hydrography")]
            : []),
          mapTiles(center, zoom, width, height, 0, "hydrography"),
        ]
      : [];
  const names = visibleLabels(labels, zoom, left, top, width, height);
  const tiles = [
    ...fallback.tiles.map((tile) => ({ ...tile, size: fallback.size })),
    ...sharp.tiles.map((tile) => ({ ...tile, size: sharp.size })),
  ];
  const markerPoint = marker ? project(marker, zoom) : undefined;
  const groups = new Map<
    string,
    { x: number; y: number; items: Array<CatchEntry & { location: CatchLocation }> }
  >();
  for (const entry of entries) {
    const point = project(entry.location, zoom);
    const x = point.x - left;
    const y = point.y - top;
    if (x < 0 || x > width || y < 0 || y > height) continue;
    const key = markerKey(x, y);
    const group = groups.get(key);
    if (group) group.items.push(entry);
    else groups.set(key, { x, y, items: [entry] });
  }
  function stopZoom() {
    if (zoomFrame.current !== null) cancelAnimationFrame(zoomFrame.current);
    zoomFrame.current = null;
  }

  function openGroup(group: Array<CatchEntry & { location: CatchLocation }>) {
    const first = group[0];
    if (!first) return;
    stopZoom();
    const locations = group.map((entry) => entry.location);
    const distinct = locations.some(
      (location) =>
        location.latitude !== first.location.latitude ||
        location.longitude !== first.location.longitude,
    );
    const select = () => onSelect?.(group.map((entry) => entry.id).join(","));
    const detailZoom = 16;
    if (zoom >= detailZoom) {
      select();
      return;
    }

    const target = frameLocations(locations);
    let targetZoom = detailZoom;
    let split = false;
    if (distinct) {
      // Use the same grouping grid as the markers at the new center.
      const projected = locations.map((location) => project(location, 0));
      const origin = project(target.center, 0);
      for (
        let candidate = Math.min(detailZoom, zoom + 0.125);
        ;
        candidate = Math.min(detailZoom, candidate + 0.125)
      ) {
        const scale = 2 ** candidate;
        const representatives = new Map<string, { x: number; y: number }>();
        for (const point of projected) {
          const x = (point.x - origin.x) * scale + width / 2;
          const y = (point.y - origin.y) * scale + height / 2;
          const key = markerKey(x, y);
          if (!representatives.has(key)) representatives.set(key, { x, y });
        }
        const markers = [...representatives.values()];
        const separated =
          markers.length > 1 &&
          markers.every((point, index) =>
            markers
              .slice(0, index)
              .every((other) => Math.hypot(point.x - other.x, point.y - other.y) >= 32),
          );
        if (separated) {
          targetZoom = candidate;
          split = true;
          break;
        }
        if (candidate === detailZoom) break;
      }
    }
    const from = project(center, 0);
    const to = project(target.center, 0);
    const started = Date.now();
    function animate() {
      const progress = Math.min(1, (Date.now() - started) / 320);
      const eased = 1 - (1 - progress) ** 3;
      setView({
        center: unproject(from.x + (to.x - from.x) * eased, from.y + (to.y - from.y) * eased, 0),
        zoom: zoom + (targetZoom - zoom) * eased,
      });
      if (progress < 1) zoomFrame.current = requestAnimationFrame(animate);
      else {
        zoomFrame.current = null;
        if (!split) select();
      }
    }
    zoomFrame.current = requestAnimationFrame(animate);
  }

  function zoomAt(x: number, y: number, scale: number) {
    const point = { x, y };
    setView((current) => moveMap(current, point, point, scale));
  }
  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    function wheel(event: WheelEvent) {
      event.preventDefault();
      stopZoom();
      const rect = node!.getBoundingClientRect();
      const scale = screenScale(node!, rect);
      const point = {
        x: (event.clientX - rect.left - rect.width / 2) / scale,
        y: (event.clientY - rect.top - rect.height / 2) / scale,
      };
      setView((current) =>
        moveMap(current, point, point, 2 ** (-Math.max(-120, Math.min(120, event.deltaY)) / 220)),
      );
    }
    node.addEventListener("wheel", wheel, { passive: false });
    return () => node.removeEventListener("wheel", wheel);
  }, []);
  return (
    <div className="relative">
      <div
        ref={surface}
        tabIndex={0}
        aria-label="Carte aérienne IGN. Faites glisser pour déplacer et pincez pour zoomer."
        style={{ height }}
        className="relative touch-none select-none cursor-grab overflow-hidden rounded-xl bg-secondary active:cursor-grabbing"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          stopZoom();
          if (!pointers.current.size) moved.current = false;
          pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          (event.target as HTMLElement).setPointerCapture(event.pointerId);
          if (pointers.current.size > 1) moved.current = true;
        }}
        onPointerMove={(event) => {
          const points = pointers.current;
          const previous = points.get(event.pointerId);
          if (!previous) return;
          if (
            !moved.current &&
            Math.hypot(event.clientX - previous.x, event.clientY - previous.y) < 5
          )
            return;
          const from = gesturePosition([...points.values()]);
          points.set(event.pointerId, { x: event.clientX, y: event.clientY });
          const to = gesturePosition([...points.values()]);
          if (!from || !to) return;
          moved.current = true;
          const rect = event.currentTarget.getBoundingClientRect();
          const scale = screenScale(event.currentTarget, rect);
          const offset = (point: { x: number; y: number }) => ({
            x: (point.x - rect.left) / scale - width / 2,
            y: (point.y - rect.top) / scale - height / 2,
          });
          setView((current) =>
            moveMap(current, offset(from), offset(to), to.distance / from.distance),
          );
        }}
        onLostPointerCapture={(event) => pointers.current.delete(event.pointerId)}
        onClickCapture={(event) => {
          if (moved.current && event.detail) {
            event.stopPropagation();
            event.preventDefault();
          }
        }}
        onDoubleClick={(event) => {
          if ((event.target as HTMLElement).closest("button, a")) return;
          const rect = event.currentTarget.getBoundingClientRect();
          const scale = screenScale(event.currentTarget, rect);
          zoomAt(
            (event.clientX - rect.left) / scale - width / 2,
            (event.clientY - rect.top) / scale - height / 2,
            2,
          );
        }}
        onKeyDown={(event) => {
          if (event.target !== event.currentTarget) return;
          const offsets: Record<string, [number, number]> = {
            ArrowLeft: [80, 0],
            ArrowRight: [-80, 0],
            ArrowUp: [0, 80],
            ArrowDown: [0, -80],
          };
          const offset = offsets[event.key];
          if (offset) {
            event.preventDefault();
            setView((current) =>
              moveMap(current, { x: 0, y: 0 }, { x: offset[0], y: offset[1] }, 1),
            );
          } else if (event.key === "+" || event.key === "-") {
            event.preventDefault();
            zoomAt(0, 0, event.key === "+" ? 2 : 0.5);
          }
        }}
      >
        {width > 0 &&
          tiles.map((tile) => (
            <img
              key={tile.url}
              src={tile.url}
              alt=""
              draggable={false}
              onError={() => setTileError(true)}
              className="pointer-events-none absolute max-w-none"
              style={{ left: tile.x, top: tile.y, width: tile.size, height: tile.size }}
            />
          ))}
        {riverLayers.length > 0 && (
          <div className="pointer-events-none absolute inset-0" style={{ opacity: riverOpacity }}>
            {riverLayers.flatMap((layer) =>
              layer.tiles.map((tile) => (
                <img
                  key={tile.url}
                  src={tile.url}
                  alt=""
                  draggable={false}
                  data-river-tile
                  className="pointer-events-none absolute max-w-none"
                  style={{
                    left: tile.x,
                    top: tile.y,
                    width: layer.size,
                    height: layer.size,
                  }}
                />
              )),
            )}
          </div>
        )}
        {names.map((place) => (
          <span
            key={place.name}
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] font-medium text-white"
            style={{
              left: place.x,
              top: place.y,
              WebkitTextStroke: "0.6px #18241e",
              paintOrder: "stroke fill",
              textShadow: "0 1px 3px #18241e, 0 0 2px #18241e",
            }}
          >
            {place.name}
          </span>
        ))}
        {onPick && (
          <button
            type="button"
            data-press-feedback="off"
            className="absolute inset-0 cursor-crosshair bg-transparent"
            style={{ WebkitTapHighlightColor: "transparent" }}
            aria-label="Placer le repère sur la carte"
            onClick={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              const scale = screenScale(event.currentTarget, rect);
              const x = event.detail ? (event.clientX - rect.left) / scale : width / 2;
              const y = event.detail ? (event.clientY - rect.top) / scale : height / 2;
              onPick(unproject(left + x, top + y, zoom));
            }}
          />
        )}
        {markerPoint && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute z-10 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-primary shadow-md"
            style={{ left: markerPoint.x - left, top: markerPoint.y - top }}
          />
        )}
        {[...groups.values()].map(({ x, y, items }) => (
          <button
            type="button"
            key={items[0]?.id}
            aria-label={`Afficher ${items.length} prise(s)`}
            className="absolute grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-primary text-xs font-bold text-primary-foreground"
            style={{ left: x, top: y }}
            onClick={() => openGroup(items)}
          >
            {items.length}
          </button>
        ))}
        {overlay && (
          <div
            className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex justify-center px-3"
            onPointerDown={(event) => event.stopPropagation()}
          >
            {overlay}
          </div>
        )}
      </div>
      {tileError && (
        <p
          role="status"
          className="pointer-events-none absolute top-2 left-2 rounded-md bg-background/90 px-2 py-1 text-xs"
        >
          Certaines images IGN sont indisponibles.
        </p>
      )}
    </div>
  );
}

export function CatchLocationEditor({
  value,
  onChange,
}: {
  value: CatchLocation | undefined;
  onChange: (value: CatchLocation | undefined) => void;
}) {
  const [draftMarker, setDraftMarker] = useState<CatchLocation>();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(0);
  useEffect(
    () => () => {
      request.current++;
    },
    [],
  );
  function gps() {
    if (!navigator.geolocation) {
      setError("Position GPS indisponible. Placez le repère sur la carte.");
      return;
    }
    const id = ++request.current;
    setPending(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request.current !== id) return;
        setPending(false);
        if (isCatchLocation(coords))
          onChange({ latitude: coords.latitude, longitude: coords.longitude });
      },
      () => {
        if (request.current !== id) return;
        setPending(false);
        setError("Position GPS indisponible. Placez le repère sur la carte.");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  }
  function pick(location: CatchLocation | undefined) {
    request.current++;
    setPending(false);
    setError("");
    onChange(location);
    setOpen(false);
  }
  return (
    <div className="my-3 space-y-2">
      <p className="text-sm font-semibold">
        {value ? "Lieu de la prise ajouté" : "Lieu de la prise (facultatif)"}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={control} disabled={pending || open} onClick={gps}>
          {pending ? "Recherche GPS…" : "Utiliser ma position"}
        </button>
        <button
          type="button"
          className={control}
          aria-expanded={open}
          onClick={() => {
            request.current++;
            setPending(false);
            setDraftMarker(value);
            setOpen(!open);
          }}
        >
          {open ? "Fermer la carte" : "Placer sur la carte"}
        </button>
        {value && (
          <button type="button" className={control} onClick={() => pick(undefined)}>
            Retirer le lieu
          </button>
        )}
      </div>
      {error && (
        <p role="status" className="text-sm">
          {error}
        </p>
      )}
      {open && (
        <>
          <p className="text-sm text-muted-foreground">
            Touchez la carte pour placer ou déplacer le repère.
          </p>
          <AerialMap
            initial={frameLocations(value ? [value] : [])}
            marker={draftMarker}
            onPick={setDraftMarker}
          />
          <button
            type="button"
            className="rounded-lg bg-active px-3 py-2 text-sm font-semibold text-active-foreground disabled:opacity-50"
            disabled={!draftMarker}
            onClick={() => {
              if (draftMarker) pick(draftMarker);
            }}
          >
            Valider la position
          </button>
        </>
      )}
    </div>
  );
}

/** Mini-carte de la fiche de prise, pour tous : photo aérienne centrée sur le lieu de la prise. */
export function CatchMiniMap({ location }: { location: CatchLocation }) {
  const initial = frameLocations([location]);
  initial.zoom = 14;
  return (
    <AerialMap
      key={`${location.latitude}:${location.longitude}`}
      initial={initial}
      marker={location}
      showRivers
      height={150}
    />
  );
}

/** Carte des prises (Premium). `height` : hauteur totale de la vue, ligne de décompte comprise. */
export function CatchMap({
  entries,
  year,
  height = 340,
  onOpen,
  memory,
}: {
  entries: readonly CatchEntry[];
  year: number;
  height?: number;
  /** Ouvre la fiche de la prise touchée dans la liste, avec l'état de la carte à retrouver en
   * fermant la fiche (29 novembre 2026). */
  onOpen?: (id: string, memory: CatchMapMemory) => void;
  /** État à retrouver : même vue, même liste ouverte. */
  memory?: CatchMapMemory | null;
}) {
  const [selected, setSelected] = useState(memory?.selected ?? "");
  const viewRef = useRef<MapView | null>(null);
  const restoring = useRef(!!memory);
  const restoreScroll = useRef<number | null>(memory?.listScroll ?? null);
  const { pressed, press } = usePressThen<string>();
  const allLocated = locatedCatches(entries);
  const located = allLocated.filter((entry) => catchCalendar(entry.caughtAt).year === year);
  const initial = memory?.view ?? frameCatchArea(located.length ? located : allLocated);
  const mapKey = `${year}:${initial.center.latitude}:${initial.center.longitude}:${initial.zoom}`;
  const selection = new Set(selected.split(","));
  const list = useRef<HTMLUListElement>(null);
  const [listMaxHeight, setListMaxHeight] = useState<number>();
  // Prises départagées au zoom maximal (29 novembre 2026) : la page défile jusqu'à masquer le
  // bouton « Ajouter une prise » ; la liste, sous la carte, prend toute la place qui reste à
  // l'écran et défile à l'intérieur au-delà.
  useEffect(() => {
    if (!selected) return;
    const frame = requestAnimationFrame(() => {
      const node = list.current;
      if (!node) return;
      const panel = node.closest("section") ?? node;
      const phone = phoneScroll(node);
      const target = Math.max(
        0,
        panel.getBoundingClientRect().top - phone.top + phone.scrollY - 16,
      );
      const listTop = node.getBoundingClientRect().top - phone.top + phone.scrollY;
      setListMaxHeight(Math.max(120, (phone.height - (listTop - target) - 16) / phone.scale));
      // Retour d'une fiche : la page reprend sa place sans animation.
      phone.scrollTo({ top: target, behavior: restoring.current ? "instant" : "smooth" });
      restoring.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [selected]);
  // La liste ne défile qu'une fois sa hauteur posée : sa position revient ensuite.
  useEffect(() => {
    if (listMaxHeight === undefined || restoreScroll.current === null || !list.current) return;
    list.current.scrollTop = restoreScroll.current;
    restoreScroll.current = null;
  }, [listMaxHeight]);
  const listed = located
    .filter((entry) => selection.has(entry.id))
    .sort((a, b) => b.caughtAt.localeCompare(a.caughtAt));
  return (
    <div>
      <div className="flex flex-col gap-2" style={{ height }}>
        <p className="h-5 text-sm leading-5 text-muted-foreground">
          {located.length
            ? `${located.length} prise(s) géolocalisée(s)`
            : "Aucune prise géolocalisée pour cette année."}
        </p>
        <AerialMap
          key={mapKey}
          initial={initial}
          entries={located}
          onSelect={setSelected}
          height={height - 28}
          viewRef={viewRef}
        />
      </div>
      {selected && listed.length > 0 && (
        <ul
          ref={list}
          data-map-catches
          className="mt-3 space-y-1 overflow-y-auto"
          style={{ maxHeight: listMaxHeight }}
        >
          {listed.map((entry) => (
            <li key={entry.id}>
              <button
                type="button"
                disabled={!onOpen}
                data-press-feedback="off"
                aria-label={`Voir la prise : ${speciesLabel(entry.speciesId)}, ${new Date(
                  entry.caughtAt,
                ).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`}
                onClick={() =>
                  onOpen &&
                  press(entry.id, () =>
                    onOpen(entry.id, {
                      view: viewRef.current ?? initial,
                      selected,
                      listScroll: list.current?.scrollTop ?? 0,
                    }),
                  )
                }
                className={`inner-panel flex w-full items-center gap-3 px-3 py-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring ${pressed === entry.id ? "!border-active !bg-active [&_*]:!text-active-foreground" : ""}`}
              >
                {FISH_SPECIES_IMAGES[entry.speciesId] && (
                  <img
                    src={FISH_SPECIES_IMAGES[entry.speciesId]}
                    alt=""
                    className="h-10 w-16 object-contain"
                  />
                )}
                <span className="min-w-0 flex-1">
                  {speciesLabel(entry.speciesId)} ·{" "}
                  {new Date(entry.caughtAt).toLocaleDateString("fr-FR", {
                    timeZone: "Europe/Paris",
                  })}
                </span>
                {onOpen && <ChevronRight className="size-4 shrink-0 opacity-70" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function FishingLocationMap({
  center,
  onConfirm,
  busy,
}: {
  center: CatchLocation | undefined;
  onConfirm: (point: CatchLocation) => void;
  busy: boolean;
}) {
  const [marker, setMarker] = useState<CatchLocation>();
  const initial = frameLocations(center ? [center] : []);
  if (center) initial.zoom = 13;
  return (
    <div className="mt-3">
      <AerialMap
        key={center ? `${center.latitude}:${center.longitude}` : "france"}
        initial={initial}
        showRivers
        marker={marker}
        onPick={setMarker}
        overlay={
          // Bouton flottant sur la carte, beige clair et texte vert pour ressortir sur la photo
          // aérienne (choix A du 29 novembre 2026). Sans repère, rien ne masque la carte.
          marker ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onConfirm(marker)}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-full bg-[#e9ead7] px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-[#174a3e] shadow-[0_6px_18px_-4px_rgb(0_0_0/0.55)] ring-1 ring-[#174a3e]/25 disabled:opacity-60"
            >
              <Waves className="size-4" aria-hidden />
              Rechercher les rivières ici
            </button>
          ) : null
        }
      />
    </div>
  );
}

/** Site : l'aperçu réduit le carnet (CSS `zoom`). Les positions du pointeur sont ramenées aux
 * pixels CSS de la carte, comme dans l'appli. */
function screenScale(node: HTMLElement, rect: DOMRect): number {
  return node.offsetWidth ? rect.width / node.offsetWidth : 1;
}
