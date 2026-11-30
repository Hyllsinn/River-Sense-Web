import { localReferenceTowns } from "./local-reference-towns";
import { referenceTowns } from "./reference-towns";

export type CatchLocation = { latitude: number; longitude: number };
export const france = { latitude: 46.6, longitude: 2.5 };
export function isCatchLocation(value: unknown): value is CatchLocation {
  if (!value || typeof value !== "object") return false;
  const { latitude, longitude } = value as CatchLocation;
  return (
    Number.isFinite(latitude) &&
    Math.abs(latitude) <= 85 &&
    Number.isFinite(longitude) &&
    Math.abs(longitude) <= 180
  );
}

export function locatedCatches<T extends { location?: CatchLocation }>(
  entries: readonly T[],
): Array<T & { location: CatchLocation }> {
  return entries.filter((entry): entry is T & { location: CatchLocation } =>
    isCatchLocation(entry.location),
  );
}
export function project(location: CatchLocation, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sine = Math.sin((location.latitude * Math.PI) / 180);
  return {
    x: ((location.longitude + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * size,
  };
}
export function unproject(x: number, y: number, zoom: number): CatchLocation {
  const size = 256 * 2 ** zoom;
  return {
    longitude: Math.max(-180, Math.min(180, (x / size) * 360 - 180)),
    latitude: Math.max(
      -85,
      Math.min(85, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / size))) * 180) / Math.PI),
    ),
  };
}
export function mapTiles(
  center: CatchLocation,
  zoom: number,
  width: number,
  height: number,
  detail = 0,
  layer: "photo" | "hydrography" = "photo",
) {
  const hydrography = layer === "hydrography";
  const tileZoom = Math.min(hydrography ? 18 : 19, Math.floor(zoom) + detail);
  const source = hydrography
    ? "LAYER=HYDROGRAPHY.HYDROGRAPHY&FORMAT=image%2Fpng&TILEMATRIXSET=PM_6_18"
    : "LAYER=ORTHOIMAGERY.ORTHOPHOTOS&FORMAT=image%2Fjpeg&TILEMATRIXSET=PM_0_19";
  const size = 256 * 2 ** (zoom - tileZoom);
  const pixel = project(center, zoom);
  const left = pixel.x - width / 2;
  const top = pixel.y - height / 2;
  const tiles = [];
  for (
    let col = Math.max(0, Math.floor(left / size));
    col < Math.min(2 ** tileZoom, Math.ceil((left + width) / size));
    col++
  ) {
    for (
      let row = Math.max(0, Math.floor(top / size));
      row < Math.min(2 ** tileZoom, Math.ceil((top + height) / size));
      row++
    ) {
      const tile = `&TILEMATRIX=${tileZoom}&TILEROW=${row}&TILECOL=${col}`;
      const base =
        "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&STYLE=normal";
      tiles.push({
        x: col * size - left,
        y: row * size - top,
        url: `${base}&${source}${tile}`,
      });
    }
  }
  return { left, top, size, tiles };
}

type Point = { x: number; y: number };
export function gesturePosition(points: readonly Point[]) {
  const first = points[0];
  if (!first) return undefined;
  const second = points[1];
  return second
    ? {
        x: (first.x + second.x) / 2,
        y: (first.y + second.y) / 2,
        distance: Math.max(1, Math.hypot(second.x - first.x, second.y - first.y)),
      }
    : { ...first, distance: 1 };
}
export function moveMap(
  view: { center: CatchLocation; zoom: number },
  from: Point,
  to: Point,
  scale: number,
) {
  const zoom = Math.max(4.5, Math.min(23, view.zoom + Math.log2(scale)));
  const ratio = 2 ** (zoom - view.zoom);
  const center = project(view.center, view.zoom);
  return {
    center: unproject((center.x + from.x) * ratio - to.x, (center.y + from.y) * ratio - to.y, zoom),
    zoom,
  };
}

export function frameLocations(locations: readonly CatchLocation[]) {
  if (!locations.length) return { center: france, zoom: 6 };
  if (locations.length === 1) return { center: locations[0]!, zoom: 16 };
  let west = Infinity,
    east = -Infinity,
    north = Infinity,
    south = -Infinity;
  for (const location of locations) {
    const point = project(location, 0);
    west = Math.min(west, point.x);
    east = Math.max(east, point.x);
    north = Math.min(north, point.y);
    south = Math.max(south, point.y);
  }
  const span = Math.max(east - west, south - north);
  return {
    center: unproject((west + east) / 2, (north + south) / 2, 0),
    zoom: span ? Math.max(6, Math.min(16, Math.floor(Math.log2(220 / span)))) : 16,
  };
}

export function frameCatchArea(entries: readonly { location: CatchLocation; caughtAt: string }[]) {
  if (entries.length < 2) return frameLocations(entries.map((entry) => entry.location));

  // Count catches within 25 km of each recorded spot using spherical distance.
  const radians = Math.PI / 180;
  const radius = 2 * Math.sin(25 / (2 * 6371));
  const spots = new Map<string, { location: CatchLocation; count: number; latest: number }>();
  for (const { location, caughtAt } of entries) {
    const key = `${location.latitude}:${location.longitude}`;
    const spot = spots.get(key);
    const time = Date.parse(caughtAt);
    if (spot) {
      spot.count++;
      spot.latest = Math.max(spot.latest, time);
    } else {
      spots.set(key, { location, count: 1, latest: time });
    }
  }

  const cells = new Map<string, number[]>();
  const points = Array.from(spots.values(), (spot, index) => {
    const lat = spot.location.latitude * radians;
    const lon = spot.location.longitude * radians;
    const x = Math.cos(lat) * Math.cos(lon);
    const y = Math.cos(lat) * Math.sin(lon);
    const z = Math.sin(lat);
    const cell = [x, y, z].map((coordinate) => Math.floor(coordinate / radius));
    const key = cell.join(":");
    const bucket = cells.get(key);
    if (bucket) bucket.push(index);
    else cells.set(key, [index]);
    return { ...spot, x, y, z, cell };
  });
  let best: CatchLocation[] = [];
  let bestCount = 0;
  let bestLatest = -Infinity;
  for (const point of points) {
    const [cx = 0, cy = 0, cz = 0] = point.cell;
    const nearby: CatchLocation[] = [];
    let count = 0;
    let latest = -Infinity;
    for (let x = cx - 1; x <= cx + 1; x++) {
      for (let y = cy - 1; y <= cy + 1; y++) {
        for (let z = cz - 1; z <= cz + 1; z++) {
          for (const index of cells.get(`${x}:${y}:${z}`) ?? []) {
            const candidate = points[index]!;
            const distanceSquared =
              (point.x - candidate.x) ** 2 +
              (point.y - candidate.y) ** 2 +
              (point.z - candidate.z) ** 2;
            if (distanceSquared > radius ** 2) continue;
            nearby.push(candidate.location);
            count += candidate.count;
            latest = Math.max(latest, candidate.latest);
          }
        }
      }
    }
    if (count > bestCount || (count === bestCount && latest > bestLatest)) {
      best = nearby;
      bestCount = count;
      bestLatest = latest;
    }
  }
  return frameLocations(best);
}

export type PlaceLabel = CatchLocation & { name: string; rank: number };

export function labelArea(center: CatchLocation, zoom: number, width: number, height: number) {
  const level = Math.max(6, Math.floor(zoom));
  const point = project(center, level);
  const step = level >= 10 ? 128 : 512;
  const x = Math.floor(point.x / step) * step;
  const y = Math.floor(point.y / step) * step;
  const padding = Math.ceil(Math.max(width, height) / step) * step;
  const southwest = unproject(x - padding, y + step + padding, level);
  const northeast = unproject(x + step + padding, y - padding, level);
  const minPopulation = level < 8 ? 7000 : level < 10 ? 900 : level < 12 ? 100 : 0;
  const bbox = [
    southwest.longitude,
    southwest.latitude,
    northeast.longitude,
    northeast.latitude,
  ].join(",");
  const filter = `BBOX(geometrie,${bbox},'CRS:84') AND population >= ${minPopulation}`;
  return `https://data.geopf.fr/wfs?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:commune&SRSNAME=CRS:84&COUNT=80&OUTPUTFORMAT=application/json&PROPERTYNAME=geometrie,nom_officiel&sortBy=population%20D&CQL_FILTER=${encodeURIComponent(filter)}`;
}

export async function loadLabels(url: string, signal: AbortSignal): Promise<PlaceLabel[]> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error("ign_labels_unavailable");
  const data = (await response.json()) as {
    features?: {
      geometry?: { coordinates?: unknown };
      properties?: { nom_officiel?: unknown };
    }[];
  };
  if (!Array.isArray(data.features)) throw Error("ign_labels_unavailable");
  return data.features.flatMap(({ geometry, properties }) => {
    if (typeof properties?.nom_officiel !== "string") return [];
    let west = Infinity,
      south = Infinity,
      east = -Infinity,
      north = -Infinity;
    function bounds(value: unknown) {
      if (!Array.isArray(value)) return;
      if (typeof value[0] === "number" && typeof value[1] === "number") {
        west = Math.min(west, value[0]);
        east = Math.max(east, value[0]);
        south = Math.min(south, value[1]);
        north = Math.max(north, value[1]);
      } else for (const child of value) bounds(child);
    }
    bounds(geometry?.coordinates);
    const point = { longitude: (west + east) / 2, latitude: (south + north) / 2 };
    return isCatchLocation(point) ? [{ ...point, name: properties.nom_officiel, rank: 1 }] : [];
  });
}

type MapLabel = { name: string; x: number; y: number; span: number };
const regionalTowns = referenceTowns.map(([name, longitude, latitude]) => ({
  name,
  longitude,
  latitude,
}));
const localTowns = localReferenceTowns.map(([name, longitude, latitude]) => ({
  name,
  longitude,
  latitude,
}));
const overviewTowns = [...regionalTowns, ...localTowns];
/** Commune de référence la plus proche du lieu de la prise (hors ligne), pour « Près de … ». */
export function nearestTown(location: CatchLocation): string {
  const cos = Math.cos((location.latitude * Math.PI) / 180);
  let best = localTowns[0]!;
  let bestDistance = Infinity;
  for (const town of localTowns) {
    const dx = (town.longitude - location.longitude) * cos;
    const dy = town.latitude - location.latitude;
    const distance = dx * dx + dy * dy;
    if (distance < bestDistance) {
      best = town;
      bestDistance = distance;
    }
  }
  return best.name;
}
let overviewLayout: { zoom: number; labels: MapLabel[] } | undefined;

function placeLabels(candidates: readonly (CatchLocation & { name: string })[], zoom: number) {
  const placed: MapLabel[] = [];
  const names = new Set<string>();
  const offsets = zoom >= 8 ? [0, -16, 16] : [0];
  for (const label of candidates) {
    if (names.has(label.name)) continue;
    const { x, y } = project(label, zoom);
    const span = label.name.length * 6.1 + 8;
    for (const offset of offsets) {
      const labelY = y + offset;
      if (
        placed.some(
          (item) => Math.abs(item.y - labelY) < 16 && Math.abs(item.x - x) < (item.span + span) / 2,
        )
      )
        continue;
      placed.push({ name: label.name, x, y: labelY, span });
      names.add(label.name);
      break;
    }
  }
  return placed;
}

export function visibleLabels(
  labels: readonly PlaceLabel[],
  zoom: number,
  left: number,
  top: number,
  width: number,
  height: number,
) {
  if (width <= 0 || height <= 0) return [];
  const isOverview = zoom < 10;
  const candidates = isOverview ? overviewTowns : [...labels, ...localTowns, ...regionalTowns];
  const layoutZoom = isOverview ? Math.floor(zoom * 2) / 2 : zoom;
  const scale = 2 ** (zoom - layoutZoom);
  let layout: MapLabel[];
  if (isOverview) {
    // Resolve collisions in world coordinates, independently of panning and network replies.
    if (overviewLayout?.zoom !== layoutZoom)
      overviewLayout = { zoom: layoutZoom, labels: placeLabels(candidates, layoutZoom) };
    layout = overviewLayout.labels;
  } else {
    const nearby = candidates.filter((label) => {
      const point = project(label, zoom);
      const x = point.x - left;
      const y = point.y - top;
      return x >= -220 && x <= width + 220 && y >= -50 && y <= height + 50;
    });
    layout = placeLabels(nearby, zoom);
  }

  const shown = layout.flatMap((label) => {
    const x = label.x * scale - left;
    const y = label.y * scale - top;
    if (x < label.span / 2 || x > width - label.span / 2 || y < 14 || y > height - 24) return [];
    return [{ ...label, x, y }];
  });
  if (shown.length) return shown;

  // A label may be rejected near the edge even when its town is in the view.
  // Prefer an in-view town, then show a directional label for the closest nearby town.
  let fallback: (typeof shown)[number] | undefined;
  let bestDistance = Infinity;
  let bestInside = false;
  for (const label of candidates) {
    const point = project(label, zoom);
    const x = point.x - left;
    const y = point.y - top;
    const inside = x >= 0 && x <= width && y >= 0 && y <= height;
    if (bestInside && !inside) continue;
    const distance = inside
      ? Math.hypot(x - width / 2, y - height / 2)
      : Math.hypot(x - Math.max(0, Math.min(width, x)), y - Math.max(0, Math.min(height, y)));
    const name = inside ? label.name : `Vers ${label.name}`;
    const span = name.length * 6.5 + 14;
    if (span > width || (inside === bestInside && distance >= bestDistance)) continue;
    fallback = {
      name,
      span,
      x: Math.max(span / 2, Math.min(width - span / 2, x)),
      y: Math.max(14, Math.min(height - 24, y)),
    };
    bestDistance = distance;
    bestInside = inside;
  }
  return fallback ? [fallback] : shown;
}
