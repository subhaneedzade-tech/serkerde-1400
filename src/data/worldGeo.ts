import { geoCentroid } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from 'geojson';
import world1400Raw from './world1400.json';

const COUNTRY_LON_LAT = new Map<string, [number, number]>();
const NEIGHBOR_MAP = new Map<string, Set<string>>();
const COUNTRY_COORDS = new Map<string, Array<[number, number]>>();
const COUNTRY_BBOX = new Map<string, [number, number, number, number]>();
const SHARED_BORDER_CACHE = new Map<string, { point: [number, number]; enemyPoint: [number, number] } | null>();

let loaded = false;

function sampleRingPoints(ring: Position[], out: Array<[number, number]>, maxPerRing = 80) {
  const step = Math.max(1, Math.floor(ring.length / maxPerRing));
  for (let i = 0; i < ring.length; i += step) {
    const pt = ring[i];
    if (Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1])) {
      out.push([pt[0], pt[1]]);
    }
  }
}

function extractGeometryPoints(geom: Geometry): {
  pts: Array<[number, number]>;
  bbox: [number, number, number, number];
} {
  const pts: Array<[number, number]> = [];
  let minX = 180;
  let minY = 90;
  let maxX = -180;
  let maxY = -90;

  const updateBbox = (p: [number, number]) => {
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
  };

  if (geom.type === 'Polygon') {
    const poly = geom as Polygon;
    if (poly.coordinates[0]) sampleRingPoints(poly.coordinates[0], pts, 140);
  } else if (geom.type === 'MultiPolygon') {
    const mpoly = geom as MultiPolygon;
    for (const polyCoords of mpoly.coordinates) {
      if (polyCoords[0]) sampleRingPoints(polyCoords[0], pts, 60);
    }
  }
  for (const p of pts) updateBbox(p);
  return { pts, bbox: [minX, minY, maxX, maxY] };
}

function bboxOverlaps(
  a: [number, number, number, number],
  b: [number, number, number, number],
  pad: number
): boolean {
  return !(
    a[2] + pad < b[0] ||
    b[2] + pad < a[0] ||
    a[3] + pad < b[1] ||
    b[3] + pad < a[1]
  );
}

function ensureLoaded() {
  if (loaded) return;
  loaded = true;

  const collection = world1400Raw as unknown as FeatureCollection<Geometry, { name?: string }>;
  const keys: string[] = [];

  for (const feat of collection.features as Array<Feature<Geometry, { name?: string }>>) {
    const englishName = feat.properties?.name ?? 'Unknown';
    const key = feat.id !== undefined && feat.id !== null ? String(feat.id) : englishName;
    keys.push(key);
    NEIGHBOR_MAP.set(key, new Set<string>());

    const c = geoCentroid(feat);
    if (Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1])) {
      COUNTRY_LON_LAT.set(key, [c[0], c[1]]);
    }
    if (feat.geometry) {
      const { pts, bbox } = extractGeometryPoints(feat.geometry);
      COUNTRY_COORDS.set(key, pts);
      COUNTRY_BBOX.set(key, bbox);
    }
  }

  // Detect authentic 1400 AD land-border neighbors via bbox pre-filter + boundary proximity
  const PAD = 1.6;
  const THRESH_SQ = 1.35 * 1.35;
  for (let i = 0; i < keys.length; i += 1) {
    const keyA = keys[i];
    const bboxA = COUNTRY_BBOX.get(keyA);
    const ptsA = COUNTRY_COORDS.get(keyA);
    if (!bboxA || !ptsA || ptsA.length === 0) continue;

    for (let j = i + 1; j < keys.length; j += 1) {
      const keyB = keys[j];
      const bboxB = COUNTRY_BBOX.get(keyB);
      const ptsB = COUNTRY_COORDS.get(keyB);
      if (!bboxB || !ptsB || ptsB.length === 0) continue;
      if (!bboxOverlaps(bboxA, bboxB, PAD)) continue;

      let touching = false;
      const stepA = Math.max(1, Math.floor(ptsA.length / 60));
      const stepB = Math.max(1, Math.floor(ptsB.length / 60));
      for (let a = 0; a < ptsA.length && !touching; a += stepA) {
        const pa = ptsA[a];
        if (pa[0] < bboxB[0] - PAD || pa[0] > bboxB[2] + PAD || pa[1] < bboxB[1] - PAD || pa[1] > bboxB[3] + PAD) {
          continue;
        }
        for (let b = 0; b < ptsB.length; b += stepB) {
          const pb = ptsB[b];
          const dx = pa[0] - pb[0];
          const dy = pa[1] - pb[1];
          if (dx * dx + dy * dy <= THRESH_SQ) {
            touching = true;
            break;
          }
        }
      }
      if (touching) {
        NEIGHBOR_MAP.get(keyA)?.add(keyB);
        NEIGHBOR_MAP.get(keyB)?.add(keyA);
      }
    }
  }

  // Ensure key enclaves/maritime-adjacent 1400 AD neighbors are linked accurately
  const explicitPairs: Array<[string, string]> = [
    ['031', '860'],
    ['031', '268'],
    ['643', '398'],
    ['643', 'novgorod_1400'],
    ['792', '100'],
    ['792', '300'],
    ['792', 'karaman_1400'],
    ['792', 'aydin_1400'],
    ['410', '156'],
  ];
  for (const [a, b] of explicitPairs) {
    if (NEIGHBOR_MAP.has(a) && NEIGHBOR_MAP.has(b)) {
      NEIGHBOR_MAP.get(a)?.add(b);
      NEIGHBOR_MAP.get(b)?.add(a);
    }
  }
}

export function getCountryLonLat(key: string): [number, number] | null {
  ensureLoaded();
  return COUNTRY_LON_LAT.get(key) ?? null;
}

/**
 * Returns true if the two 1400 AD realms share a land border.
 */
export function areCountriesNeighbors(keyA: string, keyB: string): boolean {
  if (keyA === keyB) return false;
  ensureLoaded();
  return NEIGHBOR_MAP.get(keyA)?.has(keyB) ?? false;
}

/**
 * Returns all real land-neighbor country keys for the given 1400 AD realm.
 */
export function getNeighborKeys(key: string): string[] {
  ensureLoaded();
  const set = NEIGHBOR_MAP.get(key);
  return set ? Array.from(set) : [];
}

/**
 * Returns the closest shared-border midpoint (in lon/lat) between two neighboring
 * 1400 AD realms so cavalry, infantry, and cannons clash directly on the frontier.
 */
export function getSharedBorderLonLat(
  keyA: string,
  keyB: string
): { point: [number, number]; enemyPoint: [number, number] } | null {
  ensureLoaded();
  const cacheKey = `${keyA}|${keyB}`;
  if (SHARED_BORDER_CACHE.has(cacheKey)) {
    return SHARED_BORDER_CACHE.get(cacheKey) ?? null;
  }

  const ptsA = COUNTRY_COORDS.get(keyA);
  const ptsB = COUNTRY_COORDS.get(keyB);
  const cA = COUNTRY_LON_LAT.get(keyA);
  const cB = COUNTRY_LON_LAT.get(keyB);
  if (!ptsA || !ptsB || ptsA.length === 0 || ptsB.length === 0) {
    SHARED_BORDER_CACHE.set(cacheKey, null);
    return null;
  }

  let bestDistSq = Infinity;
  let bestA: [number, number] = ptsA[0];
  let bestB: [number, number] = ptsB[0];

  const avgLat = cA && cB ? (cA[1] + cB[1]) / 2 : 0;
  const cosLat = Math.cos(toRad(avgLat));

  for (let i = 0; i < ptsA.length; i += 1) {
    const a = ptsA[i];
    for (let j = 0; j < ptsB.length; j += 1) {
      const b = ptsB[j];
      const dx = (a[0] - b[0]) * cosLat;
      const dy = a[1] - b[1];
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestA = a;
        bestB = b;
      }
    }
  }

  const mid: [number, number] = [(bestA[0] + bestB[0]) / 2, (bestA[1] + bestB[1]) / 2];
  const enemyPoint: [number, number] = cB ?? bestB;
  const result = { point: mid, enemyPoint };
  SHARED_BORDER_CACHE.set(cacheKey, result);
  return result;
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineKm(a: [number, number], b: [number, number]): number {
  const R = 6371;
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);
  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Checks whether `transitKey` lies along the passage corridor between
 * two distant, non-neighboring warring realms.
 */
export function isCountryOnFlightCorridor(
  fromKey: string,
  toKey: string,
  transitKey: string
): boolean {
  if (transitKey === fromKey || transitKey === toKey) return false;
  if (areCountriesNeighbors(fromKey, toKey)) return false;

  const a = getCountryLonLat(fromKey);
  const b = getCountryLonLat(toKey);
  const p = getCountryLonLat(transitKey);
  if (!a || !b || !p) return false;

  const totalDistKm = haversineKm(a, b);
  if (totalDistKm < 1150) return false;

  const cosLat = Math.cos(toRad((a[1] + b[1]) / 2));
  const ax = a[0] * cosLat;
  const ay = a[1];
  const bx = b[0] * cosLat;
  const by = b[1];
  const px = p[0] * cosLat;
  const py = p[1];

  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return false;

  const t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
  if (t < 0.16 || t > 0.84) return false;

  const projX = ax + t * dx;
  const projY = ay + t * dy;
  const perpDeg = Math.hypot(px - projX, py - projY);
  const segDeg = Math.sqrt(lenSq);

  return perpDeg <= Math.min(11, Math.max(4.5, segDeg * 0.24));
}

const LANDLOCKED_COUNTRY_KEYS = new Set<string>([
  '643', // Grand Duchy of Moscow
  '417', // Chagatai Khanate
  '231', // Ethiopia
  '466', // Mali
  'kanem_1400',
  'shoa_1400',
  'alwa_1400',
  'makkura_1400',
  'zimbabwe_1400',
  'kashmir_1400',
  'tibet_1400',
  'navarre_1400',
  'aymara_1400',
  '756',
]);

/**
 * Returns true if the 1400 AD realm borders an ocean, sea, or the Caspian Sea.
 */
export function hasCountrySeaAccess(key: string): boolean {
  return !LANDLOCKED_COUNTRY_KEYS.has(key);
}
