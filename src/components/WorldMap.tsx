import { useCallback, useEffect, useMemo, useRef } from 'react';
import { geoGraticule, geoMercator, geoPath } from 'd3-geo';
import type { Feature, FeatureCollection, Geometry, MultiPolygon, Polygon, Position } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';
import worldData50m from 'world-atlas/countries-50m.json';
import world1400Raw from '../data/world1400.json';
import {
  REALM_GROUP_LABELS,
  adjustHexColor,
  getCountryBaseColor,
  getCountryMeta,
  type CountryMeta,
} from '../data/countriesAz';
import type { ActiveWar, OccupiedTerritory, TradeRoute } from '../data/worldEvents';
import { getSharedBorderLonLat, hasCountrySeaAccess } from '../data/worldGeo';
import { getMedievalBannerDataUrl } from './MedievalBanner';

export interface SelectedCountry {
  key: string;
  englishName: string;
  meta: CountryMeta;
  color: string;
}

export interface CameraState {
  k: number;
  x: number;
  y: number;
}

export type MapRegionPreset = 'world' | 'europe' | 'caucasus';

export interface MapExpedition {
  id: string;
  countryKey: string;
  countryName: string;
  color: string;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  shipsLevel: number;
  startedAt: number;
  endsAt: number;
}

export interface MapDiscoveredZone {
  id: string;
  ownerCountryKey: string;
  ownerCountryName: string;
  color: string;
  x: number;
  y: number;
  discoveredAt: number;
}

export interface UnclaimedClickInfo {
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
}

export interface MapRebellion {
  id: string;
  countryKey: string;
  label: string;
  offsetX: number; // map-space offset from country centroid
  offsetY: number;
  startedAt: number;
  suppressStartedAt: number | null;
  suppressEndsAt: number | null;
  allyHelpActive?: boolean;
}

export interface MapCaravan {
  id: string;
  fromKey: string;
  toKey: string;
  startedAt: number;
  arriveAt: number; // startedAt + 10 min
  returnAt: number; // arriveAt + 10 min
}

export interface MapCity {
  id: string;
  name: string;
  isBorder: boolean;
  offsetX: number;
  offsetY: number;
  garrison: number;
  borderClosed: boolean;
}

export interface MapInvasion {
  id: string;
  enemyKey: string;
  enemyName: string;
  countryKey: string;
  offsetX: number;
  offsetY: number;
  enemyTroops: number;
  playerTroopsSent: number;
  frontProgress: number; // negative = enemy pushing deeper into player
  startedAt: number;
  allyAidKey?: string | null;
  allyAidStartedAt?: number | null;
  allyAidEndsAt?: number | null;
}

interface WorldMapProps {
  selectedKey: string | null;
  pendingKey: string | null;
  inspectedKey: string | null;
  activeWars?: ActiveWar[];
  occupiedTerritories?: OccupiedTerritory[];
  tradeRoutes?: TradeRoute[];
  oilPipelineCount?: number;
  industrialCenterCount?: number;
  expeditions?: MapExpedition[];
  discoveredZones?: MapDiscoveredZone[];
  rebellions?: MapRebellion[];
  caravans?: MapCaravan[];
  cities?: MapCity[];
  invasions?: MapInvasion[];
  relationMode?: boolean;
  relationNeighborKeys?: string[];
  hasConnectedAllies?: boolean;
  nowMs?: number;
  onSelectCountry: (country: SelectedCountry) => void;
  onClickUnclaimed?: (info: UnclaimedClickInfo) => void;
  onSuppressRebellion?: (rebellionId: string) => void;
  onRequestRebellionHelp?: (rebellionId: string) => void;
  onSendRelationCaravan?: (neighborKey: string) => void;
  onClickCity?: (city: MapCity) => void;
  onClickInvasion?: (invasion: MapInvasion) => void;
  focusRequest: { preset?: MapRegionPreset; countryKey?: string; nonce: number } | null;
  zoomRequest: { delta: number; nonce: number } | null;
  onZoomChange?: (zoom: number) => void;
}

interface ParsedCountry {
  index: number; // 1-based index for O(1) pick canvas RGB encoding
  key: string;
  englishName: string;
  meta: CountryMeta;
  path2d: Path2D;
  centroid: [number, number];
  bounds: [[number, number], [number, number]];
  mainBounds: [[number, number], [number, number]];
  mainArea: number;
  baseFill: string;
  hoverFill: string;
  selectedFill: string;
  label: string;
}

const MAP_WIDTH = 1440;
const MAP_HEIGHT = 790;
const IS_COARSE_MOBILE =
  typeof window !== 'undefined' &&
  (window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 900);
const BAKE_SCALE = IS_COARSE_MOBILE ? 1.5 : 2; // Lighter cache on phones for smooth panning
const PICK_SCALE = 1; // 1440 x 790 O(1) color-ID hit-test canvas
const MIN_ZOOM = 1;
const MAX_ZOOM = 16;
const UNCLAIMED_PICK_INDEX = 0xfffffe;

function ringAreaPx(ring: [number, number][]): number {
  let area = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    area += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(area * 0.5);
}

function getMainPolygonInfo(
  geometry: Geometry,
  project: (lonLat: [number, number]) => [number, number] | null
): {
  centroid: [number, number];
  mainBounds: [[number, number], [number, number]];
  mainArea: number;
} {
  let polygons: Position[][][] = [];
  if (geometry.type === 'Polygon') {
    polygons = [(geometry as Polygon).coordinates];
  } else if (geometry.type === 'MultiPolygon') {
    polygons = (geometry as MultiPolygon).coordinates;
  }

  let bestArea = -1;
  let bestCentroid: [number, number] = [MAP_WIDTH / 2, MAP_HEIGHT / 2];
  let bestBounds: [[number, number], [number, number]] = [
    [0, 0],
    [0, 0],
  ];

  for (const poly of polygons) {
    const outer = poly[0];
    if (!outer || outer.length < 3) continue;
    const pts: [number, number][] = [];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    let sumX = 0;
    let sumY = 0;

    for (const pos of outer) {
      const p = project([pos[0], pos[1]]);
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      pts.push(p);
      if (p[0] < minX) minX = p[0];
      if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0];
      if (p[1] > maxY) maxY = p[1];
      sumX += p[0];
      sumY += p[1];
    }

    if (pts.length < 3) continue;
    if (maxX - minX > MAP_WIDTH * 0.75) continue;

    const area = ringAreaPx(pts);
    if (area > bestArea) {
      bestArea = area;
      bestBounds = [
        [minX, minY],
        [maxX, maxY],
      ];
      let cx = 0;
      let cy = 0;
      let signedArea = 0;
      for (let i = 0; i < pts.length; i += 1) {
        const p0 = pts[i];
        const p1 = pts[(i + 1) % pts.length];
        const a = p0[0] * p1[1] - p1[0] * p0[1];
        signedArea += a;
        cx += (p0[0] + p1[0]) * a;
        cy += (p0[1] + p1[1]) * a;
      }
      signedArea *= 0.5;
      if (Math.abs(signedArea) > 1e-3) {
        bestCentroid = [cx / (6 * signedArea), cy / (6 * signedArea)];
      } else {
        bestCentroid = [sumX / pts.length, sumY / pts.length];
      }
    }
  }

  return {
    centroid: bestCentroid,
    mainBounds: bestBounds,
    mainArea: Math.max(0, bestArea),
  };
}

function drawCompassRose(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.globalAlpha = 0.28;

  ctx.strokeStyle = '#d4b27a';
  ctx.lineWidth = r * 0.032;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.lineTo(r * 0.14, -r * 0.14);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#e6c580' : '#bfa06e';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -r * 0.96);
    ctx.lineTo(-r * 0.14, -r * 0.14);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(28, 20, 12, 0.55)';
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = '#e8d0a2';
  ctx.font = `700 ${Math.max(5, r * 0.27)}px "Cinzel", "Source Serif 4", Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('Ş', 0, -r * 1.06);

  ctx.restore();
}

function quadPoint(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number
): [number, number] {
  const mt = 1 - t;
  return [
    mt * mt * p0x + 2 * mt * t * cx + t * t * p1x,
    mt * mt * p0y + 2 * mt * t * cy + t * t * p1y,
  ];
}

function quadTangent(
  p0x: number,
  p0y: number,
  cx: number,
  cy: number,
  p1x: number,
  p1y: number,
  t: number
): [number, number] {
  const mt = 1 - t;
  return [
    2 * mt * (cx - p0x) + 2 * t * (p1x - cx),
    2 * mt * (cy - p0y) + 2 * t * (p1y - cy),
  ];
}

/** Authentic 1400 AD feathered arrow volley projectile */
function drawArrowSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  size: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Wooden shaft
  ctx.strokeStyle = '#efe0b8';
  ctx.lineWidth = Math.max(1.0, size * 0.14);
  ctx.beginPath();
  ctx.moveTo(-size * 0.9, 0);
  ctx.lineTo(size * 0.72, 0);
  ctx.stroke();
  // Steel broadhead tip
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(size * 1.12, 0);
  ctx.lineTo(size * 0.56, -size * 0.24);
  ctx.lineTo(size * 0.56, size * 0.24);
  ctx.closePath();
  ctx.fill();
  // Crimson fletching feathers
  ctx.fillStyle = '#c83e37';
  ctx.beginPath();
  ctx.moveTo(-size * 0.65, 0);
  ctx.lineTo(-size * 1.05, -size * 0.3);
  ctx.lineTo(-size * 0.92, 0);
  ctx.lineTo(-size * 1.05, size * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Glowing arcing stone boulder / fire-pot launched by a siege cannon or trebuchet */
function drawCannonballSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  flicker: number
) {
  ctx.save();
  ctx.translate(x, y);
  // Warm burning ember trail glow
  const glowR = scale * (0.9 + flicker * 0.35);
  const grad = ctx.createRadialGradient(0, 0, scale * 0.1, 0, 0, glowR);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
  grad.addColorStop(0.5, 'rgba(234, 88, 12, 0.65)');
  grad.addColorStop(1, 'rgba(124, 45, 18, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, glowR, 0, Math.PI * 2);
  ctx.fill();
  // Dark iron/stone siege shot core
  ctx.fillStyle = '#292524';
  ctx.strokeStyle = '#fb923c';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(2.0, scale * 0.42), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** 1400 AD mounted cavalry rider with lance & fluttering heraldic pennant */
function drawCavalryUnit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingRight: boolean,
  size: number,
  bannerColor: string,
  gallopPhase: number
) {
  ctx.save();
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);

  const bob = Math.sin(gallopPhase) * (size * 0.12);
  ctx.translate(0, bob);

  // Ground shadow
  ctx.fillStyle = 'rgba(16, 10, 6, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.52, size * 0.95, size * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();

  // Animated horse legs
  const legSwing = Math.sin(gallopPhase * 1.4) * size * 0.32;
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = Math.max(1.1, size * 0.16);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.42, size * 0.1);
  ctx.lineTo(-size * 0.58 - legSwing, size * 0.5);
  ctx.moveTo(-size * 0.2, size * 0.12);
  ctx.lineTo(-size * 0.28 + legSwing * 0.6, size * 0.48);
  ctx.moveTo(size * 0.32, size * 0.08);
  ctx.lineTo(size * 0.56 + legSwing, size * 0.48);
  ctx.moveTo(size * 0.16, size * 0.12);
  ctx.lineTo(size * 0.28 - legSwing * 0.6, size * 0.48);
  ctx.stroke();

  // Horse body & neck
  ctx.fillStyle = '#5c3a23';
  ctx.strokeStyle = '#24140b';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.62, size * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Horse head & neck
  ctx.beginPath();
  ctx.moveTo(size * 0.4, -size * 0.1);
  ctx.lineTo(size * 0.74, -size * 0.46);
  ctx.lineTo(size * 0.94, -size * 0.26);
  ctx.lineTo(size * 0.56, size * 0.1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Caparison / cloth saddle in realm color
  ctx.fillStyle = bannerColor;
  ctx.beginPath();
  ctx.moveTo(-size * 0.35, -size * 0.08);
  ctx.lineTo(size * 0.25, -size * 0.08);
  ctx.lineTo(size * 0.18, size * 0.22);
  ctx.lineTo(-size * 0.42, size * 0.22);
  ctx.closePath();
  ctx.fill();

  // Armored rider & helmet
  ctx.fillStyle = '#cbd5e1';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 0.65;
  ctx.fillRect(-size * 0.18, -size * 0.62, size * 0.36, size * 0.48);
  ctx.strokeRect(-size * 0.18, -size * 0.62, size * 0.36, size * 0.48);
  ctx.beginPath();
  ctx.arc(0, -size * 0.8, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Forward-pointing lance & fluttering pennant
  ctx.strokeStyle = '#d6c3a1';
  ctx.lineWidth = Math.max(1.0, size * 0.1);
  ctx.beginPath();
  ctx.moveTo(-size * 0.15, -size * 0.42);
  ctx.lineTo(size * 1.48, -size * 0.56);
  ctx.stroke();
  ctx.fillStyle = bannerColor;
  ctx.beginPath();
  ctx.moveTo(size * 1.15, -size * 0.54);
  ctx.lineTo(size * 0.72, -size * 0.76 + Math.sin(gallopPhase * 2) * size * 0.08);
  ctx.lineTo(size * 0.74, -size * 0.36);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

/** 1400 AD foot infantry soldier with shield & spear */
function drawInfantryUnit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingRight: boolean,
  size: number,
  shieldColor: string,
  marchPhase: number
) {
  ctx.save();
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);

  const bob = Math.abs(Math.sin(marchPhase)) * (size * 0.09);
  ctx.translate(0, -bob);

  ctx.fillStyle = 'rgba(16, 10, 6, 0.34)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.55, size * 0.45, size * 0.18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Raised spear
  ctx.strokeStyle = '#d6c3a1';
  ctx.lineWidth = Math.max(0.95, size * 0.1);
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, size * 0.35);
  ctx.lineTo(size * 0.48, -size * 0.98);
  ctx.stroke();
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.moveTo(size * 0.54, -size * 1.18);
  ctx.lineTo(size * 0.36, -size * 0.88);
  ctx.lineTo(size * 0.58, -size * 0.82);
  ctx.closePath();
  ctx.fill();

  // Body & steel helmet
  ctx.fillStyle = '#94a3b8';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 0.6;
  ctx.fillRect(-size * 0.22, -size * 0.24, size * 0.44, size * 0.72);
  ctx.strokeRect(-size * 0.22, -size * 0.24, size * 0.44, size * 0.72);
  ctx.beginPath();
  ctx.arc(0, -size * 0.44, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Round heraldic shield
  ctx.fillStyle = shieldColor;
  ctx.strokeStyle = '#e6c36c';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.arc(size * 0.24, size * 0.08, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e6c36c';
  ctx.beginPath();
  ctx.arc(size * 0.24, size * 0.08, size * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** 1400 AD wheeled wooden bombard cannon (replaces modern tanks!) */
function drawSiegeCannon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  facingRight: boolean,
  size: number,
  fireFlash: boolean
) {
  ctx.save();
  ctx.translate(x, y);
  if (!facingRight) ctx.scale(-1, 1);

  ctx.fillStyle = 'rgba(16, 10, 6, 0.36)';
  ctx.beginPath();
  ctx.ellipse(0, size * 0.45, size * 0.82, size * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wooden carriage
  ctx.fillStyle = '#6c4223';
  ctx.strokeStyle = '#24140a';
  ctx.lineWidth = 0.75;
  ctx.beginPath();
  ctx.moveTo(-size * 0.85, size * 0.32);
  ctx.lineTo(size * 0.35, size * 0.14);
  ctx.lineTo(size * 0.32, size * 0.38);
  ctx.lineTo(-size * 0.85, size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Bronze/iron bombard barrel tilted gently upward
  ctx.save();
  ctx.rotate(-0.18);
  ctx.fillStyle = '#44403c';
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 0.8;
  ctx.fillRect(-size * 0.48, -size * 0.28, size * 1.45, size * 0.36);
  ctx.strokeRect(-size * 0.48, -size * 0.28, size * 1.45, size * 0.36);
  // Gold reinforcing rings
  ctx.fillStyle = '#d4a64a';
  ctx.fillRect(-size * 0.2, -size * 0.3, size * 0.12, size * 0.4);
  ctx.fillRect(size * 0.38, -size * 0.3, size * 0.12, size * 0.4);

  if (fireFlash) {
    // Gunpowder blast puff & ember flash
    ctx.beginPath();
    ctx.arc(size * 1.18, -size * 0.1, size * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 1.38, -size * 0.12, size * 0.36, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(249, 115, 22, 0.8)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(size * 1.56, -size * 0.22, size * 0.42, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(214, 204, 188, 0.55)';
    ctx.fill();
  }
  ctx.restore();

  // Spoked wooden wheel
  ctx.fillStyle = '#5a3519';
  ctx.strokeStyle = '#1e120a';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(size * 0.08, size * 0.22, size * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#b48a4c';
  ctx.lineWidth = 0.65;
  ctx.beginPath();
  ctx.moveTo(size * 0.08 - size * 0.28, size * 0.22);
  ctx.lineTo(size * 0.08 + size * 0.28, size * 0.22);
  ctx.moveTo(size * 0.08, size * 0.22 - size * 0.28);
  ctx.lineTo(size * 0.08, size * 0.22 + size * 0.28);
  ctx.stroke();

  ctx.restore();
}

/** Authentic 1400 AD wooden war galley with billowing sail & pennant */
function drawWarGalley(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  sailAccent: string,
  bobPhase: number
) {
  ctx.save();
  ctx.translate(x, y + Math.sin(bobPhase) * 1.6);
  ctx.rotate(Math.sin(bobPhase * 0.8) * 0.045);

  // Water ripple ring
  ctx.strokeStyle = 'rgba(226, 206, 168, 0.35)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, size * 0.35, size * 1.15, size * 0.24, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Oars
  ctx.strokeStyle = '#c4a87a';
  ctx.lineWidth = 0.8;
  for (let o = -2; o <= 2; o += 1) {
    ctx.beginPath();
    ctx.moveTo(o * size * 0.28, size * 0.14);
    ctx.lineTo(o * size * 0.32 + Math.sin(bobPhase * 2 + o) * 1.5, size * 0.42);
    ctx.stroke();
  }

  // Wooden curved hull
  ctx.fillStyle = '#5e381d';
  ctx.strokeStyle = '#1f1209';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-size * 0.95, 0);
  ctx.lineTo(-size * 0.65, size * 0.34);
  ctx.lineTo(size * 0.72, size * 0.34);
  ctx.lineTo(size * 1.05, -size * 0.08);
  ctx.lineTo(size * 0.55, 0.08 * size);
  ctx.lineTo(-size * 0.55, 0.08 * size);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Mast
  ctx.strokeStyle = '#3b2413';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -size * 1.05);
  ctx.stroke();

  // Billowing square sail
  ctx.fillStyle = '#f2e8d0';
  ctx.strokeStyle = '#8b6f47';
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(-size * 0.48, -size * 0.85);
  ctx.quadraticCurveTo(size * 0.06, -size * 0.92, size * 0.5, -size * 0.85);
  ctx.quadraticCurveTo(size * 0.66, -size * 0.5, size * 0.44, -size * 0.2);
  ctx.quadraticCurveTo(0, -size * 0.26, -size * 0.44, -size * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Realm cross/emblem stripe on sail
  ctx.fillStyle = sailAccent;
  ctx.fillRect(-size * 0.08, -size * 0.78, size * 0.16, size * 0.52);

  // Top pennant
  ctx.fillStyle = sailAccent;
  ctx.beginPath();
  ctx.moveTo(0, -size * 1.05);
  ctx.lineTo(size * 0.48, -size * 0.96);
  ctx.lineTo(0, -size * 0.88);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawFrontlineCaptureClip(
  ctx: CanvasRenderingContext2D,
  loser: ParsedCountry,
  winnerCentroid: [number, number],
  winnerColor: string,
  progress01: number,
  totalScale: number,
  solidMode = false
) {
  if (progress01 <= 0.01) return;
  const [[x0, y0], [x1, y1]] = loser.mainBounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const radius = Math.hypot(x1 - x0, y1 - y0) * 0.65;

  // Direction pointing from loser center toward winner center
  let dx = winnerCentroid[0] - cx;
  let dy = winnerCentroid[1] - cy;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;

  // Sweep a half-plane advancing from the border facing the winner across loser's territory
  const pStart = -radius + radius * 2 * Math.min(1, progress01);
  const perpX = -dy;
  const perpY = dx;
  const far = radius * 2.5;

  // Edge near winner
  const e0x = cx + dx * radius * 1.8;
  const e0y = cy + dy * radius * 1.8;
  // Moving frontline edge
  const f0x = cx + dx * (radius - (pStart + radius));
  const f0y = cy + dy * (radius - (pStart + radius));

  ctx.save();
  ctx.clip(loser.path2d);

  ctx.fillStyle = winnerColor;
  ctx.globalAlpha = solidMode ? 1.0 : 0.56;
  ctx.beginPath();
  ctx.moveTo(e0x + perpX * far, e0y + perpY * far);
  ctx.lineTo(e0x - perpX * far, e0y - perpY * far);
  ctx.lineTo(f0x - perpX * far, f0y - perpY * far);
  ctx.lineTo(f0x + perpX * far, f0y + perpY * far);
  ctx.closePath();
  ctx.fill();

  if (solidMode) {
    ctx.globalAlpha = 0.92;
    ctx.strokeStyle = 'rgba(10, 22, 34, 0.85)';
    ctx.lineWidth = Math.max(0.7, 1.4 / totalScale);
    ctx.beginPath();
    ctx.moveTo(f0x - perpX * far, f0y - perpY * far);
    ctx.lineTo(f0x + perpX * far, f0y + perpY * far);
    ctx.stroke();
  } else {
    // Glowing animated frontline boundary line
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.0 / totalScale;
    ctx.setLineDash([4 / totalScale, 3 / totalScale]);
    ctx.beginPath();
    ctx.moveTo(f0x - perpX * far, f0y - perpY * far);
    ctx.lineTo(f0x + perpX * far, f0y + perpY * far);
    ctx.stroke();
  }

  ctx.restore();
}

function getCapturedRegionCentroid(
  loser: ParsedCountry,
  winnerCentroid: [number, number],
  progress01: number
): [number, number] {
  const [[x0, y0], [x1, y1]] = loser.mainBounds;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = Math.max(4, (x1 - x0) * 0.5);
  const ry = Math.max(4, (y1 - y0) * 0.5);
  let dx = winnerCentroid[0] - cx;
  let dy = winnerCentroid[1] - cy;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len;
  dy /= len;
  const shift = (1 - Math.min(0.95, progress01)) * 0.58;
  return [cx + dx * rx * shift, cy + dy * ry * shift];
}

/** Border skirmish with medieval cavalry, infantry, and wheeled siege cannons (NO tanks!) */
function drawBorderTankBattle(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  atkDirX: number,
  atkDirY: number,
  atkColor: string,
  defColor: string,
  nowSec: number,
  phaseOffset: number,
  zoomK: number
) {
  const len = Math.hypot(atkDirX, atkDirY) || 1;
  const dx = atkDirX / len;
  const dy = atkDirY / len;
  const px = -dy;
  const py = dx;

  const unitSize = Math.min(11.5, Math.max(6.2, 5.2 + zoomK * 1.15));
  const sep = Math.min(28, Math.max(15, 13 + zoomK * 2.5));
  const spread = Math.min(28, Math.max(12, 10 + zoomK * 2.6));
  const atkRight = dx >= 0;

  // Crossed-swords parchment frontline indicator
  ctx.save();
  ctx.setLineDash([4, 4]);
  ctx.strokeStyle = 'rgba(244, 206, 114, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bx - px * (spread + 10), by - py * (spread + 10));
  ctx.lineTo(bx + px * (spread + 10), by + py * (spread + 10));
  ctx.stroke();
  ctx.restore();

  // Lane 0: Charging cavalry vs infantry clash; Lane 1: Siege bombard cannon duel
  const swayC = Math.sin(nowSec * 0.9 + phaseOffset * 4) * 3.8;
  const cax = bx - dx * (sep - swayC) - px * spread * 0.55;
  const cay = by - dy * (sep - swayC) - py * spread * 0.55;
  const cfx = bx + dx * (sep - swayC) - px * spread * 0.55;
  const cfy = by + dy * (sep - swayC) - py * spread * 0.55;

  drawCavalryUnit(ctx, cax, cay, atkRight, unitSize * 0.95, atkColor, nowSec * 5.2 + phaseOffset);
  drawCavalryUnit(ctx, cfx, cfy, !atkRight, unitSize * 0.95, defColor, nowSec * 5.0 + phaseOffset + 1.4);

  // Flanking foot infantry soldiers behind cavalry
  drawInfantryUnit(
    ctx,
    cax - dx * unitSize * 1.15 + px * unitSize * 0.7,
    cay - dy * unitSize * 1.15 + py * unitSize * 0.7,
    atkRight,
    unitSize * 0.78,
    atkColor,
    nowSec * 4.2 + phaseOffset
  );
  drawInfantryUnit(
    ctx,
    cfx + dx * unitSize * 1.15 + px * unitSize * 0.7,
    cfy + dy * unitSize * 1.15 + py * unitSize * 0.7,
    !atkRight,
    unitSize * 0.78,
    defColor,
    nowSec * 4.0 + phaseOffset + 0.9
  );

  // Subtle steel spark clash at the midpoint
  const spark = Math.abs(Math.sin(nowSec * 3.5 + phaseOffset * 7));
  if (spark > 0.65) {
    const mx = (cax + cfx) / 2;
    const my = (cay + cfy) / 2;
    ctx.save();
    ctx.strokeStyle = `rgba(254, 240, 138, ${(spark - 0.5) * 1.5})`;
    ctx.lineWidth = 1.4;
    for (let s = 0; s < 4; s += 1) {
      const ang = (s * Math.PI) / 2 + nowSec * 2;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ang) * 2, my + Math.sin(ang) * 2);
      ctx.lineTo(mx + Math.cos(ang) * 7, my + Math.sin(ang) * 7);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Opposing wheeled siege cannons firing glowing stone boulders across the border
  const gax = bx - dx * (sep * 1.18) + px * spread * 0.55;
  const gay = by - dy * (sep * 1.18) + py * spread * 0.55;
  const gfx = bx + dx * (sep * 1.18) + px * spread * 0.55;
  const gfy = by + dy * (sep * 1.18) + py * spread * 0.55;

  const shotA = (nowSec * 0.25 + phaseOffset) % 1;
  const shotD = (nowSec * 0.23 + phaseOffset + 0.52) % 1;
  drawSiegeCannon(ctx, gax, gay, atkRight, unitSize * 0.9, shotA < 0.14);
  drawSiegeCannon(ctx, gfx, gfy, !atkRight, unitSize * 0.9, shotD < 0.14);

  const drawArcShot = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    phase: number
  ) => {
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2 - Math.min(26, Math.hypot(x1 - x0, y1 - y0) * 0.45);
    if (phase >= 0.06 && phase < 0.85) {
      const t = (phase - 0.06) / 0.79;
      const [sx, sy] = quadPoint(x0, y0, cx, cy, x1, y1, t);
      drawCannonballSilhouette(ctx, sx, sy, 4.2, Math.abs(Math.sin(nowSec * 14)));
    } else if (phase >= 0.85) {
      const bp = (phase - 0.85) / 0.15;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x1, y1, 2.5 + bp * 11, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(214, 198, 174, ${(1 - bp) * 0.65})`;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x1, y1, 1.5 + bp * 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(249, 115, 22, ${(1 - bp) * 0.8})`;
      ctx.fill();
      ctx.restore();
    }
  };
  drawArcShot(gax, gay, gfx, gfy, shotA);
  drawArcShot(gfx, gfy, gax, gay, shotD);
}

/** Ranged medieval siege bombardment: arcing fire-shot & feathered arrow volleys (NO jets or rockets!) */
function drawWarArcEffects(
  ctx: CanvasRenderingContext2D,
  sx0: number,
  sy0: number,
  sx1: number,
  sy1: number,
  midOffsetSign: number,
  nowSec: number,
  phaseOffset: number,
  viaX?: number,
  viaY?: number,
  corridorColor?: string
) {
  const dist = Math.hypot(sx1 - sx0, sy1 - sy0);
  if (dist < 10) return;

  let cx: number;
  let cy: number;
  if (viaX !== undefined && viaY !== undefined) {
    cx = 2 * viaX - 0.5 * (sx0 + sx1);
    cy = 2 * viaY - 0.5 * (sy0 + sy1);
  } else {
    const nx = -(sy1 - sy0) / dist;
    const ny = (sx1 - sx0) / dist;
    const arch = Math.min(130, Math.max(24, dist * 0.28)) * midOffsetSign;
    cx = (sx0 + sx1) / 2 + nx * arch;
    cy = (sy0 + sy1) / 2 + ny * arch;
  }

  // Subtle parchment dashed campaign trajectory
  ctx.save();
  ctx.setLineDash([4, 6]);
  ctx.strokeStyle =
    corridorColor ??
    (viaX !== undefined ? 'rgba(234, 198, 118, 0.56)' : 'rgba(218, 112, 82, 0.34)');
  ctx.lineWidth = viaX !== undefined ? 1.5 : 1.05;
  ctx.beginPath();
  ctx.moveTo(sx0, sy0);
  ctx.quadraticCurveTo(cx, cy, sx1, sy1);
  ctx.stroke();
  ctx.restore();

  // Arcing glowing bombard stone / fire-pot with gunpowder smoke puffs
  const shotT = (nowSec * 0.068 + phaseOffset) % 1;
  ctx.save();
  for (let i = 0; i < 5; i += 1) {
    const puffT = Math.max(0, shotT - 0.025 - i * 0.024);
    if (puffT <= 0.01) continue;
    const [px, py] = quadPoint(sx0, sy0, cx, cy, sx1, sy1, puffT);
    const pr = 1.6 + i * 0.75;
    const pa = (1 - i / 5) * 0.32;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fillStyle = i < 2 ? `rgba(251, 146, 60, ${pa * 1.25})` : `rgba(214, 204, 188, ${pa})`;
    ctx.fill();
  }
  const [mx, my] = quadPoint(sx0, sy0, cx, cy, sx1, sy1, shotT);
  if (shotT < 0.94) {
    drawCannonballSilhouette(
      ctx,
      mx,
      my,
      Math.min(7.5, Math.max(4.6, dist * 0.026)),
      Math.abs(Math.sin(nowSec * 11 + phaseOffset * 10))
    );
  }
  ctx.restore();

  // Dusty earth & fire burst on siege shot impact
  if (shotT > 0.87) {
    const p = (shotT - 0.87) / 0.13;
    const alpha = (1 - p) * 0.88;
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx1, sy1, 4 + p * 20, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(214, 194, 162, ${alpha * 0.8})`;
    ctx.lineWidth = Math.max(0.8, 2.2 - p * 1.4);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(sx1, sy1, 2 + p * 12, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(234, 88, 12, ${alpha * 0.55})`;
    ctx.fill();
    ctx.restore();
  }

  // Volley of 3 feathered medieval arrows arcing across the campaign path
  const volleyT = (nowSec * 0.048 + phaseOffset + 0.4) % 1;
  const arrowSize = Math.min(9.5, Math.max(5.8, dist * 0.036));
  for (let a = 0; a < 3; a += 1) {
    const localT = (volleyT + a * 0.045) % 1;
    if (localT > 0.94) continue;
    const [ax, ay] = quadPoint(sx0, sy0, cx, cy, sx1, sy1, localT);
    const [adx, ady] = quadTangent(sx0, sy0, cx, cy, sx1, sy1, localT);
    const spreadY = (a - 1) * 4.5;
    drawArrowSilhouette(ctx, ax, ay + spreadY, Math.atan2(ady, adx), arrowSize);
  }
}

export function WorldMap({
  selectedKey,
  pendingKey,
  inspectedKey,
  activeWars = [],
  occupiedTerritories = [],
  tradeRoutes = [],
  oilPipelineCount = 0,
  industrialCenterCount = 0,
  expeditions = [],
  discoveredZones = [],
  rebellions = [],
  caravans = [],
  cities = [],
  invasions = [],
  relationMode = false,
  relationNeighborKeys = [],
  hasConnectedAllies = false,
  nowMs = 0,
  onSelectCountry,
  onClickUnclaimed,
  onSuppressRebellion,
  onRequestRebellionHelp,
  onSendRelationCaravan,
  onClickCity,
  onClickInvasion,
  focusRequest,
  zoomRequest,
  onZoomChange,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const staticOverlayKeyRef = useRef<string>('');
  const coastalCacheRef = useRef<
    Map<string, Array<{ land: [number, number]; sea: [number, number] }>>
  >(new Map());
  const tooltipRef = useRef<HTMLDivElement | null>(null);
  const tooltipFlagRef = useRef<HTMLImageElement | null>(null);
  const tooltipNameRef = useRef<HTMLSpanElement | null>(null);
  const tooltipSubRef = useRef<HTMLDivElement | null>(null);

  const camRef = useRef<CameraState>({ k: 1, x: 0, y: 0 });
  const hoveredKeyRef = useRef<string | null>(null);
  const selectedKeyRef = useRef<string | null>(selectedKey);
  const pendingKeyRef = useRef<string | null>(pendingKey);
  const inspectedKeyRef = useRef<string | null>(inspectedKey);
  const activeWarsRef = useRef<ActiveWar[]>(activeWars);
  const occupiedRef = useRef<OccupiedTerritory[]>(occupiedTerritories);
  const tradeRoutesRef = useRef<TradeRoute[]>(tradeRoutes);
  const oilPipelineCountRef = useRef<number>(oilPipelineCount);
  const industrialCenterCountRef = useRef<number>(industrialCenterCount);
  const expeditionsRef = useRef<MapExpedition[]>(expeditions);
  const discoveredZonesRef = useRef<MapDiscoveredZone[]>(discoveredZones);
  const rebellionsRef = useRef<MapRebellion[]>(rebellions);
  const caravansRef = useRef<MapCaravan[]>(caravans);
  const citiesRef = useRef<MapCity[]>(cities);
  const invasionsRef = useRef<MapInvasion[]>(invasions);
  const relationModeRef = useRef<boolean>(relationMode);
  const relationNeighborKeysRef = useRef<string[]>(relationNeighborKeys);
  const rebellionElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const cityElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const cityLayerRef = useRef<HTMLDivElement | null>(null);
  const invasionElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const relationBtnElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const warAnimRafRef = useRef<number | null>(null);
  const lastWarFrameMsRef = useRef<number>(0);
  const isInteractingRef = useRef<boolean>(false);
  const settleTimerRef = useRef<number | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 1280,
    height: 720,
    dpr: 1,
  });
  const rafRef = useRef<number | null>(null);
  const animRafRef = useRef<number | null>(null);
  const lastReportedZoomRef = useRef<number>(1);
  const lastDragEndRef = useRef<number>(0);

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pendingPointerMoveRef = useRef<{ clientX: number; clientY: number } | null>(null);
  const hoverRafRef = useRef<number | null>(null);
  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    camX: number;
    camY: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    cam: CameraState;
  } | null>(null);

  // Build vector data + pre-baked high-res bitmap canvas + O(1) color-ID pick canvas ONCE
  const mapAssets = useMemo(() => {
    const rawTopo = worldData50m as unknown as Topology & { default?: Topology };
    const topology = rawTopo?.objects ? rawTopo : rawTopo.default!;
    const objects = topology.objects as {
      countries: GeometryCollection<{ name?: string }>;
      land: GeometryCollection;
    };
    const landFeature = feature(topology, objects.land);
    const collection = world1400Raw as unknown as FeatureCollection<Geometry, { name?: string }>;

    // Full-bleed rectangular Mercator projection (100% edge-to-edge ocean & land, ZERO oval margins!)
    const proj = geoMercator()
      .scale(MAP_WIDTH / (2 * Math.PI))
      .translate([MAP_WIDTH / 2, MAP_HEIGHT * 0.65]);
    const pathGen = geoPath(proj);
    const graticule = geoGraticule().step([20, 20]);
    const tropics: Feature<Geometry> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'MultiLineString',
        coordinates: [
          Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 23.436]),
          Array.from({ length: 73 }, (_, i) => [-180 + i * 5, -23.436]),
        ],
      },
    };
    const equator: Feature<Geometry> = {
      type: 'Feature',
      properties: {},
      geometry: {
        type: 'LineString',
        coordinates: Array.from({ length: 73 }, (_, i) => [-180 + i * 5, 0]),
      },
    };

    const parsed: ParsedCountry[] = [];
    for (const feat of collection.features) {
      const englishName = feat.properties?.name ?? 'Unknown';
      const key = feat.id !== undefined && feat.id !== null ? String(feat.id) : englishName;
      const meta = getCountryMeta(key, englishName);
      const svgPath = pathGen(feat) ?? '';
      if (!svgPath) continue;

      const path2d = new Path2D(svgPath);
      const bounds = pathGen.bounds(feat);
      const { centroid, mainBounds, mainArea } = getMainPolygonInfo(
        feat.geometry,
        (lonLat) => proj(lonLat)
      );
      const baseFill = getCountryBaseColor(key, meta.region);
      parsed.push({
        index: parsed.length + 1,
        key,
        englishName,
        meta,
        path2d,
        centroid,
        bounds,
        mainBounds,
        mainArea,
        baseFill,
        hoverFill: adjustHexColor(baseFill, 28),
        selectedFill: adjustHexColor(baseFill, 22),
        label: meta.nameAz,
      });
    }

    // Sort largest realms first so smaller historical polities (Shirvan, Georgia, Moscow, Trebizond, Byzantium, Aydin, Granada) render crisply ON TOP
    parsed.sort((a, b) => b.mainArea - a.mainArea);
    parsed.forEach((c, idx) => {
      c.index = idx + 1;
    });

    const byKey = new Map(parsed.map((c) => [c.key, c]));
    const byIndex = new Map(parsed.map((c) => [c.index, c]));

    const landPath = new Path2D(pathGen(landFeature) ?? '');
    const graticulePath = new Path2D(pathGen(graticule()) ?? '');
    const tropicsPath = new Path2D(pathGen(tropics) ?? '');
    const equatorPath = new Path2D(pathGen(equator) ?? '');
    const compassPos = proj([-34, -26]) ?? [MAP_WIDTH * 0.36, MAP_HEIGHT * 0.72];

    // Pre-compute area-weighted label anchors for multi-province 1400 AD empires
    const groupAccum = new Map<
      string,
      { sumX: number; sumY: number; area: number; minX: number; minY: number; maxX: number; maxY: number; count: number }
    >();
    for (const c of parsed) {
      const g = c.meta.realmGroup;
      if (!g) continue;
      const w = Math.max(1, c.mainArea);
      const cur = groupAccum.get(g) ?? {
        sumX: 0,
        sumY: 0,
        area: 0,
        minX: Infinity,
        minY: Infinity,
        maxX: -Infinity,
        maxY: -Infinity,
        count: 0,
      };
      cur.sumX += c.centroid[0] * w;
      cur.sumY += c.centroid[1] * w;
      cur.area += w;
      cur.minX = Math.min(cur.minX, c.mainBounds[0][0]);
      cur.minY = Math.min(cur.minY, c.mainBounds[0][1]);
      cur.maxX = Math.max(cur.maxX, c.mainBounds[1][0]);
      cur.maxY = Math.max(cur.maxY, c.mainBounds[1][1]);
      cur.count += 1;
      groupAccum.set(g, cur);
    }
    const empireLabels = Array.from(groupAccum.entries())
      .filter(([g, acc]) => acc.count >= 2 && REALM_GROUP_LABELS[g])
      .map(([g, acc]) => ({
        group: g,
        label: REALM_GROUP_LABELS[g],
        cx: acc.sumX / acc.area,
        cy: acc.sumY / acc.area,
        bounds: [
          [acc.minX, acc.minY],
          [acc.maxX, acc.maxY],
        ] as [[number, number], [number, number]],
      }));

    let bakedCanvas: HTMLCanvasElement | null = null;
    let pickCanvas: HTMLCanvasElement | null = null;
    let pickData: Uint8ClampedArray | null = null;

    if (typeof document !== 'undefined') {
      // 1. Pre-bake the entire rich cartographic world map ONCE onto a 2560x1320 bitmap
      bakedCanvas = document.createElement('canvas');
      bakedCanvas.width = MAP_WIDTH * BAKE_SCALE;
      bakedCanvas.height = MAP_HEIGHT * BAKE_SCALE;
      const bctx = bakedCanvas.getContext('2d');

      if (bctx) {
        bctx.scale(BAKE_SCALE, BAKE_SCALE);
        // Full-bleed antique 1400 AD cartographic ocean across the ENTIRE rectangle (NO oval clip!)
        const oceanGrad = bctx.createRadialGradient(
          MAP_WIDTH * 0.52,
          MAP_HEIGHT * 0.46,
          80,
          MAP_WIDTH * 0.5,
          MAP_HEIGHT * 0.5,
          MAP_WIDTH * 0.56
        );
        oceanGrad.addColorStop(0, '#3a5763');
        oceanGrad.addColorStop(0.5, '#2b424c');
        oceanGrad.addColorStop(0.86, '#1f3038');
        oceanGrad.addColorStop(1, '#162328');
        bctx.fillStyle = oceanGrad;
        bctx.fillRect(-20, -20, MAP_WIDTH + 40, MAP_HEIGHT + 40);

        // Delicate antique parchment ocean grain & wave lines
        const tile = document.createElement('canvas');
        tile.width = 160;
        tile.height = 160;
        const tctx = tile.getContext('2d');
        if (tctx) {
          let seed = 4219;
          const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
          };
          for (let i = 0; i < 420; i += 1) {
            const x = rand() * 160;
            const y = rand() * 160;
            const alpha = 0.022 + rand() * 0.028;
            tctx.fillStyle =
              rand() > 0.5
                ? `rgba(232, 208, 162, ${alpha})`
                : `rgba(14, 10, 6, ${alpha * 1.4})`;
            tctx.fillRect(x, y, 1.1, 1.1);
          }
          tctx.strokeStyle = 'rgba(218, 190, 142, 0.055)';
          tctx.lineWidth = 0.8;
          for (let y = 12; y < 160; y += 26) {
            tctx.beginPath();
            for (let x = 0; x <= 160; x += 16) {
              const wy = y + Math.sin((x / 160) * Math.PI * 2 + y) * 2.2;
              if (x === 0) tctx.moveTo(x, wy);
              else tctx.lineTo(x, wy);
            }
            tctx.stroke();
          }
          const pattern = bctx.createPattern(tile, 'repeat');
          if (pattern) {
            bctx.fillStyle = pattern;
            bctx.fillRect(-20, -20, MAP_WIDTH + 40, MAP_HEIGHT + 40);
          }
        }

        // Antique golden rhumb/graticule lines, Tropics & Equator
        bctx.strokeStyle = 'rgba(218, 190, 138, 0.11)';
        bctx.lineWidth = 0.45;
        bctx.stroke(graticulePath);

        bctx.save();
        bctx.setLineDash([4, 4]);
        bctx.strokeStyle = 'rgba(226, 196, 138, 0.17)';
        bctx.lineWidth = 0.6;
        bctx.stroke(tropicsPath);
        bctx.restore();

        bctx.strokeStyle = 'rgba(226, 196, 138, 0.22)';
        bctx.lineWidth = 0.7;
        bctx.stroke(equatorPath);

        drawCompassRose(bctx, compassPos[0], compassPos[1], 24);

        // Soft coastal shallow-water halos (baked ONCE = ZERO runtime cost!)
        bctx.lineJoin = 'round';
        bctx.lineCap = 'round';

        bctx.strokeStyle = 'rgba(84, 118, 120, 0.16)';
        bctx.lineWidth = 18;
        bctx.stroke(landPath);

        bctx.strokeStyle = 'rgba(116, 146, 140, 0.2)';
        bctx.lineWidth = 10;
        bctx.stroke(landPath);

        bctx.strokeStyle = 'rgba(168, 180, 156, 0.24)';
        bctx.lineWidth = 4.4;
        bctx.stroke(landPath);

        bctx.strokeStyle = 'rgba(226, 206, 168, 0.38)';
        bctx.lineWidth = 1.45;
        bctx.stroke(landPath);

        // Subtle continent drop depth
        bctx.save();
        bctx.translate(1.1, 1.35);
        bctx.fillStyle = 'rgba(14, 10, 6, 0.5)';
        bctx.fill(landPath);
        bctx.restore();

        // Calm antique parchment wilderness base (Sahara, Alps, Siberia, unclaimed coasts)
        bctx.fillStyle = '#8b7b62';
        bctx.fill(landPath);

        // All authentic Year 1400 AD realms rendered largest-first so enclaves & small states stay crisp on top
        bctx.lineJoin = 'round';
        bctx.lineCap = 'round';
        for (const c of parsed) {
          bctx.fillStyle = c.baseFill;
          bctx.fill(c.path2d);
        }

        // Warm parchment sunlit sheen clipped strictly to land (baked once!)
        bctx.save();
        bctx.clip(landPath);
        const landLight = bctx.createLinearGradient(0, 0, MAP_WIDTH * 0.25, MAP_HEIGHT);
        landLight.addColorStop(0, 'rgba(248, 232, 192, 0.12)');
        landLight.addColorStop(0.5, 'rgba(240, 220, 175, 0.02)');
        landLight.addColorStop(1, 'rgba(22, 16, 10, 0.16)');
        bctx.fillStyle = landLight;
        bctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
        bctx.restore();

        // Crisp dark-ink borders around every authentic Year 1400 AD realm
        for (const c of parsed) {
          bctx.strokeStyle = c.meta.realmGroup
            ? 'rgba(22, 14, 8, 0.65)'
            : 'rgba(22, 14, 8, 0.88)';
          bctx.lineWidth = c.meta.realmGroup ? 0.72 : 0.92;
          bctx.stroke(c.path2d);
        }

        // Crisp sepia coastline rim
        bctx.strokeStyle = 'rgba(20, 13, 8, 0.85)';
        bctx.lineWidth = 0.72;
        bctx.stroke(landPath);

        // Very subtle warm vignette inside the full-bleed map (keeps full screen bright & readable)
        const rimVig = bctx.createRadialGradient(
          MAP_WIDTH * 0.5,
          MAP_HEIGHT * 0.48,
          MAP_HEIGHT * 0.44,
          MAP_WIDTH * 0.5,
          MAP_HEIGHT * 0.5,
          MAP_WIDTH * 0.62
        );
        rimVig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        rimVig.addColorStop(1, 'rgba(14, 10, 6, 0.24)');
        bctx.fillStyle = rimVig;
        bctx.fillRect(0, 0, MAP_WIDTH, MAP_HEIGHT);
      }

      // 2. Pre-bake O(1) color-ID pick canvas (instant hit-testing, ZERO isPointInPath loops!)
      pickCanvas = document.createElement('canvas');
      pickCanvas.width = MAP_WIDTH * PICK_SCALE;
      pickCanvas.height = MAP_HEIGHT * PICK_SCALE;
      const pctx = pickCanvas.getContext('2d', { willReadFrequently: true });
      if (pctx) {
        pctx.imageSmoothingEnabled = false;
        pctx.fillStyle = 'rgb(0, 0, 0)';
        pctx.fillRect(0, 0, pickCanvas.width, pickCanvas.height);
        pctx.scale(PICK_SCALE, PICK_SCALE);
        // Mark unclaimed land separately from ocean so hover displays "Kəşf edilməmiş ərazi"
        pctx.fillStyle = `rgb(${(UNCLAIMED_PICK_INDEX >> 16) & 255}, ${(UNCLAIMED_PICK_INDEX >> 8) & 255}, ${UNCLAIMED_PICK_INDEX & 255})`;
        pctx.fill(landPath);
        // Draw larger countries first so tiny enclaves win on overlap
        const sortedForPick = [...parsed].sort((a, b) => b.mainArea - a.mainArea);
        for (const c of sortedForPick) {
          const r = (c.index >> 16) & 255;
          const g = (c.index >> 8) & 255;
          const b = c.index & 255;
          pctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
          pctx.fill(c.path2d);
        }
        pickData = pctx.getImageData(0, 0, pickCanvas.width, pickCanvas.height).data;
      }
    }

    return {
      countries: parsed,
      byKey,
      byIndex,
      empireLabels,
      projection: proj,
      bakedCanvas,
      pickData,
      pickWidth: MAP_WIDTH * PICK_SCALE,
      pickHeight: MAP_HEIGHT * PICK_SCALE,
    };
  }, []);

  // Cover-fit: map fills 100% of the viewport edge-to-edge on EVERY screen aspect ratio (zero void borders!)
  const getViewportFit = useCallback(() => {
    const { width, height } = sizeRef.current;
    const baseScale = Math.max(width / MAP_WIDTH, height / MAP_HEIGHT);
    const offsetX = (width - MAP_WIDTH * baseScale) / 2;
    const offsetY = (height - MAP_HEIGHT * baseScale) / 2;
    return { baseScale, offsetX, offsetY };
  }, []);

  const clampCamera = useCallback((next: CameraState): CameraState => {
    const { width, height } = sizeRef.current;
    const k = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, next.k));
    const baseScale = Math.max(width / MAP_WIDTH, height / MAP_HEIGHT);
    const offsetX = (width - MAP_WIDTH * baseScale) / 2;
    const offsetY = (height - MAP_HEIGHT * baseScale) / 2;
    const scaledW = MAP_WIDTH * baseScale * k;
    const scaledH = MAP_HEIGHT * baseScale * k;

    // Guarantee screen left/right/top/bottom are ALWAYS strictly inside the map rectangle
    const minTx = Math.min(0, width - scaledW);
    const maxTx = 0;
    const minTy = Math.min(0, height - scaledH);
    const maxTy = 0;

    const rawTx = offsetX + next.x * baseScale;
    const rawTy = offsetY + next.y * baseScale;
    const tx = Math.max(minTx, Math.min(maxTx, rawTx));
    const ty = Math.max(minTy, Math.min(maxTy, rawTy));

    return {
      k,
      x: (tx - offsetX) / baseScale,
      y: (ty - offsetY) / baseScale,
    };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, dpr } = sizeRef.current;
    const cam = camRef.current;
    const { baseScale, offsetX, offsetY } = getViewportFit();
    const totalScale = baseScale * cam.k;
    const tx = offsetX + cam.x * baseScale;
    const ty = offsetY + cam.y * baseScale;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Matching antique ocean base (never dark void bars!)
    ctx.fillStyle = '#233640';
    ctx.fillRect(0, 0, width, height);

    // 2. Single GPU drawImage of the pre-baked high-res cartographic map! (<0.5ms!)
    if (mapAssets.bakedCanvas) {
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = isInteractingRef.current ? 'low' : 'high';
      ctx.drawImage(
        mapAssets.bakedCanvas,
        tx,
        ty,
        MAP_WIDTH * totalScale,
        MAP_HEIGHT * totalScale
      );
    }

    const hoveredKey = hoveredKeyRef.current;
    const selected = selectedKeyRef.current;
    const pending = pendingKeyRef.current;
    const inspected = inspectedKeyRef.current;
    const occupiedNow = occupiedRef.current;
    const warsNow = activeWarsRef.current;
    const tradeNow = tradeRoutesRef.current;
    const oilCountNow = oilPipelineCountRef.current;
    const indCountNow = industrialCenterCountRef.current;
    const isMoving = isInteractingRef.current;

    // 3. Cached offscreen static overlay (vector deep-zoom, highlights, occupied, trade routes, oil pipelines & country labels)
    // Rebuilt ONLY when camera, selection, hover, routes, pipelines, or viewport actually change — zero per-frame label cost during war animations!
    const tradeKey = tradeNow.length > 0 ? tradeNow.map((t) => t.partnerKey).join(',') : '';
    const warsKey =
      warsNow.length > 0
        ? warsNow
            .map(
              (w) =>
                `${w.id}:${w.attackerKey}:${w.defenderKey}:${(w.attackerAllies ?? []).length}:${(w.defenderAllies ?? []).length}`
            )
            .join(',')
        : '';
    const occKey =
      occupiedNow.length > 0
        ? occupiedNow.map((o) => `${o.loserKey}>${o.winnerKey}:${o.capturePct ?? 100}`).join(',')
        : '';
    const overlayKey = `${cam.k.toFixed(3)}|${cam.x.toFixed(1)}|${cam.y.toFixed(1)}|${width}|${height}|${dpr}|${hoveredKey ?? ''}|${selected ?? ''}|${pending ?? ''}|${inspected ?? ''}|${occKey}|${tradeKey}|${warsKey}|${oilCountNow}|${indCountNow}|${isMoving ? 1 : 0}`;

    let overlayCanvas = staticOverlayRef.current;
    if (!overlayCanvas && typeof document !== 'undefined') {
      overlayCanvas = document.createElement('canvas');
      staticOverlayRef.current = overlayCanvas;
    }

    if (overlayCanvas && staticOverlayKeyRef.current !== overlayKey) {
      const targetW = Math.floor(width * dpr);
      const targetH = Math.floor(height * dpr);
      if (overlayCanvas.width !== targetW || overlayCanvas.height !== targetH) {
        overlayCanvas.width = targetW;
        overlayCanvas.height = targetH;
      }
      const octx = overlayCanvas.getContext('2d');
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        octx.clearRect(0, 0, width, height);

        octx.save();
        octx.translate(tx, ty);
        octx.scale(totalScale, totalScale);

        // Crisp vector redraw of visible countries ONLY after zoom settles past 2.6x
        if (!isMoving && cam.k >= 2.6) {
          const visMinX = -tx / totalScale - 10 / totalScale;
          const visMaxX = (width - tx) / totalScale + 10 / totalScale;
          const visMinY = -ty / totalScale - 10 / totalScale;
          const visMaxY = (height - ty) / totalScale + 10 / totalScale;

          for (const c of mapAssets.countries) {
            const [[bx0, by0], [bx1, by1]] = c.bounds;
            if (bx1 < visMinX || bx0 > visMaxX || by1 < visMinY || by0 > visMaxY) continue;
            octx.fillStyle = c.baseFill;
            octx.fill(c.path2d);
            octx.strokeStyle = c.meta.realmGroup
              ? 'rgba(22, 14, 8, 0.7)'
              : 'rgba(22, 14, 8, 0.88)';
            octx.lineWidth = Math.max(0.22, (c.meta.realmGroup ? 0.95 : 1.3) / totalScale);
            octx.stroke(c.path2d);
          }
        }

        // Hovered country highlight
        if (hoveredKey && hoveredKey !== selected && hoveredKey !== pending) {
          const hc = mapAssets.byKey.get(hoveredKey);
          if (hc) {
            octx.fillStyle = hc.hoverFill;
            octx.fill(hc.path2d);
            octx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
            octx.lineWidth = 1.4 / totalScale;
            octx.stroke(hc.path2d);
          }
        }

        // Inspected foreign country
        if (inspected && inspected !== selected) {
          const ic = mapAssets.byKey.get(inspected);
          if (ic) {
            octx.strokeStyle = '#f1f5f9';
            octx.lineWidth = 2.0 / totalScale;
            octx.stroke(ic.path2d);
          }
        }

        // Pending confirmation preview
        if (pending && !selected) {
          const pc = mapAssets.byKey.get(pending);
          if (pc) {
            octx.fillStyle = pc.hoverFill;
            octx.fill(pc.path2d);
            octx.save();
            octx.setLineDash([5 / totalScale, 3 / totalScale]);
            octx.strokeStyle = '#fde047';
            octx.lineWidth = 2.2 / totalScale;
            octx.stroke(pc.path2d);
            octx.restore();
          }
        }

        // Officially annexed / occupied territories — FULL solid winner color after peace treaty!
        if (occupiedNow.length > 0) {
          for (const occ of occupiedNow) {
            const lc = mapAssets.byKey.get(occ.loserKey);
            if (!lc) continue;
            const wc = mapAssets.byKey.get(occ.winnerKey);
            const isPlayerWinner = occ.winnerKey === selected;
            const fillCol = isPlayerWinner && wc ? wc.selectedFill : wc ? wc.baseFill : occ.winnerColor;
            const pct = occ.capturePct ?? 100;
            if (pct < 100) {
              drawFrontlineCaptureClip(
                octx,
                lc,
                wc ? wc.centroid : [lc.centroid[0] - 20, lc.centroid[1]],
                fillCol,
                Math.max(0.08, Math.min(0.95, pct / 100)),
                totalScale,
                true
              );
              if (isPlayerWinner) {
                octx.save();
                octx.clip(lc.path2d);
                octx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
                octx.lineWidth = 1.6 / totalScale;
                octx.stroke(lc.path2d);
                octx.restore();
              }
            } else {
              octx.save();
              octx.fillStyle = fillCol;
              octx.globalAlpha = 1.0;
              octx.fill(lc.path2d);
              octx.strokeStyle = isPlayerWinner ? '#fde047' : 'rgba(8, 20, 32, 0.85)';
              octx.lineWidth = (isPlayerWinner ? 2.0 : 1.1) / totalScale;
              octx.stroke(lc.path2d);
              octx.restore();
            }
          }
        }

        // Controlled country highlight (crisp gold double border)
        if (selected) {
          const sc = mapAssets.byKey.get(selected);
          if (sc) {
            octx.fillStyle = sc.selectedFill;
            octx.fill(sc.path2d);
            octx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
            octx.lineWidth = 6 / totalScale;
            octx.stroke(sc.path2d);
            octx.strokeStyle = '#fde047';
            octx.lineWidth = 2.2 / totalScale;
            octx.stroke(sc.path2d);
          }
        }

        octx.restore();

        // Trade routes (subtle golden/teal dashed arcs in screen space)
        if (selected && tradeNow.length > 0) {
          const sc = mapAssets.byKey.get(selected);
          if (sc) {
            const sx0 = tx + sc.centroid[0] * totalScale;
            const sy0 = ty + sc.centroid[1] * totalScale;
            octx.save();
            octx.setLineDash([5, 5]);
            octx.lineWidth = 1.65;
            for (const route of tradeNow) {
              const pc = mapAssets.byKey.get(route.partnerKey);
              if (!pc) continue;
              const sx1 = tx + pc.centroid[0] * totalScale;
              const sy1 = ty + pc.centroid[1] * totalScale;
              const dist = Math.hypot(sx1 - sx0, sy1 - sy0);
              if (dist < 6) continue;
              const nx = -(sy1 - sy0) / dist;
              const ny = (sx1 - sx0) / dist;
              const arch = Math.min(72, Math.max(18, dist * 0.2));
              const cx = (sx0 + sx1) / 2 + nx * arch;
              const cy = (sy0 + sy1) / 2 + ny * arch;
              octx.strokeStyle = 'rgba(45, 212, 191, 0.68)';
              octx.beginPath();
              octx.moveTo(sx0, sy0);
              octx.quadraticCurveTo(cx, cy, sx1, sy1);
              octx.stroke();

              // Partner node dot
              octx.fillStyle = '#2dd4bf';
              octx.beginPath();
              octx.arc(sx1, sy1, 3.2, 0, Math.PI * 2);
              octx.fill();
              octx.strokeStyle = '#091826';
              octx.lineWidth = 1.1;
              octx.stroke();
              octx.lineWidth = 1.65;
            }
            octx.restore();
          }
        }

        // Industrial Center subtle hubs inside player's territory (cached!)
        if (selected && indCountNow > 0) {
          const sc = mapAssets.byKey.get(selected);
          if (sc) {
            const [[bx0, by0], [bx1, by1]] = sc.mainBounds;
            const bw = bx1 - bx0;
            const bh = by1 - by0;
            const showHubs = Math.min(8, indCountNow);
            octx.save();
            for (let hi = 0; hi < showHubs; hi += 1) {
              const ang = hi * 2.39996 + 0.4;
              const rad = Math.min(0.36, 0.12 + hi * 0.035);
              const px = tx + (sc.centroid[0] + Math.cos(ang) * bw * rad) * totalScale;
              const py = ty + (sc.centroid[1] + Math.sin(ang) * bh * rad) * totalScale;
              octx.fillStyle = 'rgba(251, 191, 36, 0.25)';
              octx.beginPath();
              octx.arc(px, py, 5.2, 0, Math.PI * 2);
              octx.fill();
              octx.fillStyle = '#fbbf24';
              octx.strokeStyle = '#091826';
              octx.lineWidth = 1;
              octx.beginPath();
              octx.rect(px - 2.3, py - 2.3, 4.6, 4.6);
              octx.fill();
              octx.stroke();
            }
            octx.restore();
          }
        }

        // Offshore Oil Pipelines & Sea Rigs along player's REAL coastline (cached!)
        if (selected && oilCountNow > 0 && hasCountrySeaAccess(selected)) {
          const sc = mapAssets.byKey.get(selected);
          const pickData = mapAssets.pickData;
          const pickW = mapAssets.pickWidth;
          const pickH = mapAssets.pickHeight;
          if (sc && pickData) {
            let anchors = coastalCacheRef.current.get(selected);
            if (!anchors) {
              anchors = [];
              const [[bx0, by0], [bx1, by1]] = sc.mainBounds;
              const xStart = Math.max(2, Math.floor(bx0) - 2);
              const xEnd = Math.min(pickW - 3, Math.ceil(bx1) + 2);
              const yStart = Math.max(2, Math.floor(by0) - 2);
              const yEnd = Math.min(pickH - 3, Math.ceil(by1) + 2);
              const w = xEnd - xStart + 1;
              const h = yEnd - yStart + 1;
              if (w > 2 && h > 2) {
                const targetIdx = sc.index;
                const getId = (gx: number, gy: number) => {
                  const rx = Math.round(gx);
                  const ry = Math.round(gy);
                  if (rx < 0 || ry < 0 || rx >= pickW || ry >= pickH) return 0;
                  const off = (ry * pickW + rx) * 4;
                  return (pickData[off] << 16) | (pickData[off + 1] << 8) | pickData[off + 2];
                };
                const rawCandidates: Array<{ land: [number, number]; sea: [number, number] }> = [];
                const step = Math.max(1, Math.floor(Math.max(w, h) / 48));
                const dirs: Array<[number, number]> = [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1],
                  [0.7, 0.7],
                  [-0.7, 0.7],
                  [0.7, -0.7],
                  [-0.7, -0.7],
                ];
                for (let py = yStart; py <= yEnd; py += step) {
                  for (let px = xStart; px <= xEnd; px += step) {
                    if (getId(px, py) !== targetIdx) continue;
                    // Look outward for immediate ocean/Caspian pixel (id === 0)
                    for (const [dx, dy] of dirs) {
                      const nx = px + dx * 2;
                      const ny = py + dy * 2;
                      if (getId(nx, ny) === 0) {
                        const seaDist = Math.max(4, Math.min(11, Math.round(Math.min(w, h) * 0.14)));
                        const sx = Math.max(4, Math.min(pickW - 4, px + dx * seaDist));
                        const sy = Math.max(4, Math.min(pickH - 4, py + dy * seaDist));
                        // Verify destination is actually open water
                        if (getId(sx, sy) === 0) {
                          rawCandidates.push({ land: [px, py], sea: [sx, sy] });
                          break;
                        }
                      }
                    }
                  }
                }
                // Spread anchors evenly along coastline so rigs never pile on top of each other
                if (rawCandidates.length > 0) {
                  const pickMax = 10;
                  const minGap = Math.max(2.5, Math.hypot(w, h) * 0.08);
                  for (const cand of rawCandidates) {
                    if (anchors.length >= pickMax) break;
                    const tooClose = anchors.some(
                      (a) => Math.hypot(a.sea[0] - cand.sea[0], a.sea[1] - cand.sea[1]) < minGap
                    );
                    if (!tooClose) anchors.push(cand);
                  }
                  if (anchors.length === 0) anchors.push(rawCandidates[0]);
                }
              }
              coastalCacheRef.current.set(selected, anchors);
            }

            const drawCount = Math.min(oilCountNow, anchors.length);
            for (let oi = 0; oi < drawCount; oi += 1) {
              const a = anchors[oi];
              const lx = tx + a.land[0] * totalScale;
              const ly = ty + a.land[1] * totalScale;
              const sx = tx + a.sea[0] * totalScale;
              const sy = ty + a.sea[1] * totalScale;

              // Wooden 1400 AD pier & anchored trading/war galley (replaces oil rig!)
              octx.save();
              octx.strokeStyle = '#5a3a1e';
              octx.lineWidth = 2.6;
              octx.beginPath();
              octx.moveTo(lx, ly);
              octx.lineTo(sx, sy);
              octx.stroke();
              octx.strokeStyle = '#d4b27a';
              octx.lineWidth = 0.8;
              octx.beginPath();
              octx.moveTo(lx, ly);
              octx.lineTo(sx, sy);
              octx.stroke();

              // Miniature wooden dockyard quay + anchored sail galley
              octx.fillStyle = '#4e3118';
              octx.strokeStyle = '#e6c57a';
              octx.lineWidth = 0.9;
              octx.fillRect(lx - 2.6, ly - 2.6, 5.2, 5.2);
              octx.strokeRect(lx - 2.6, ly - 2.6, 5.2, 5.2);
              drawWarGalley(octx, sx, sy, 6.2, '#b94338', 0);
              octx.restore();
            }
          }
        }

        // Transparent Country Names drawn in pure screen space (cached!)
        // Replaced with WINNER's name on fully annexed countries!
        const fullOccByLoser = new Map<string, OccupiedTerritory>();
        for (const occ of occupiedNow) {
          if ((occ.capturePct ?? 100) >= 100) {
            fullOccByLoser.set(occ.loserKey, occ);
          }
        }

        octx.textAlign = 'center';
        octx.textBaseline = 'middle';

        // 1) Grand antique serif titles across unified multi-province 1400 AD empires!
        const selectedGroup = selected ? mapAssets.byKey.get(selected)?.meta.realmGroup : undefined;
        const groupedWithEmpireLabel = new Set(mapAssets.empireLabels.map((e) => e.group));
        for (const emp of mapAssets.empireLabels) {
          if (cam.k >= 3.2) continue;
          const [[x0, y0], [x1, y1]] = emp.bounds;
          const screenW = (x1 - x0) * totalScale;
          const screenH = (y1 - y0) * totalScale;
          const isPlayerEmp = emp.group === selectedGroup;
          if (!isPlayerEmp && (screenW < 42 || screenH < 18)) continue;
          const sx = tx + emp.cx * totalScale;
          const sy = ty + emp.cy * totalScale;
          if (sx < -80 || sx > width + 80 || sy < -30 || sy > height + 30) continue;

          const fontSize = Math.min(
            isPlayerEmp ? 16 : 14,
            Math.max(8.5, Math.min(screenW * 0.1, screenH * 0.25))
          );
          octx.font = `700 ${fontSize.toFixed(1)}px "Cinzel", "Source Serif 4", Georgia, serif`;
          octx.lineJoin = 'round';
          octx.strokeStyle = 'rgba(20, 13, 8, 0.82)';
          octx.lineWidth = isPlayerEmp ? 3.2 : 2.5;
          octx.strokeText(emp.label, sx, sy);
          octx.fillStyle = isPlayerEmp ? 'rgba(254, 243, 199, 0.96)' : 'rgba(245, 234, 204, 0.78)';
          octx.fillText(emp.label, sx, sy);
        }

        // 2) Individual realm names (only hide members of multi-province unified empires at low zoom)
        for (const c of mapAssets.countries) {
          const [[x0, y0], [x1, y1]] = c.mainBounds;
          const screenW = (x1 - x0) * totalScale;
          const screenH = (y1 - y0) * totalScale;
          const fullOcc = fullOccByLoser.get(c.key);
          const isSelected = c.key === selected;
          const isPlayerAnnexedFull = fullOcc?.winnerKey === selected;

          if (
            c.meta.realmGroup &&
            groupedWithEmpireLabel.has(c.meta.realmGroup) &&
            !fullOcc &&
            !isSelected &&
            cam.k < 3.2
          ) {
            continue;
          }

          const displayLabel = fullOcc
            ? getCountryMeta(fullOcc.winnerKey, fullOcc.winnerKey).nameAz
            : c.label;

          if (!isSelected && !isPlayerAnnexedFull && (screenW < 28 || screenH < 12)) continue;

          const sx = tx + c.centroid[0] * totalScale;
          const sy = ty + c.centroid[1] * totalScale;
          if (sx < -60 || sx > width + 60 || sy < -24 || sy > height + 24) continue;

          const fontSize = Math.min(
            isSelected || isPlayerAnnexedFull ? 14.5 : 12.2,
            Math.max(8, Math.min(screenW * 0.135, screenH * 0.34))
          );
          const alpha =
            isSelected || isPlayerAnnexedFull
              ? 0.96
              : fullOcc
                ? Math.min(0.84, Math.max(0.45, ((screenW - 28) / 56) * 0.38 + 0.4))
                : Math.min(0.68, Math.max(0.28, ((screenW - 28) / 56) * 0.38 + 0.28));

          octx.font = `${isSelected || isPlayerAnnexedFull || fullOcc ? 700 : 600} ${fontSize.toFixed(1)}px "Cinzel", "IBM Plex Sans", Georgia, serif`;

          if (!isMoving || isSelected || isPlayerAnnexedFull) {
            octx.lineJoin = 'round';
            octx.strokeStyle =
              isSelected || isPlayerAnnexedFull
                ? 'rgba(20, 13, 8, 0.9)'
                : `rgba(20, 13, 8, ${(alpha * 0.85).toFixed(2)})`;
            octx.lineWidth = isSelected || isPlayerAnnexedFull ? 3 : 2.0;
            octx.strokeText(displayLabel, sx, sy);
          }

          octx.fillStyle =
            isSelected || isPlayerAnnexedFull
              ? 'rgba(254, 243, 199, 0.98)'
              : `rgba(244, 234, 206, ${alpha.toFixed(2)})`;
          octx.fillText(displayLabel, sx, sy);

          if (isSelected) {
            octx.beginPath();
            octx.arc(sx, sy + fontSize * 0.9, 3.2, 0, Math.PI * 2);
            octx.fillStyle = '#fde047';
            octx.fill();
            octx.strokeStyle = '#1c1209';
            octx.lineWidth = 1.2;
            octx.stroke();
          }
        }

        // Draw WINNER's country name directly on partially annexed territories!
        for (const occ of occupiedNow) {
          const pct = occ.capturePct ?? 100;
          if (pct >= 100 || pct < 8) continue;
          const lc = mapAssets.byKey.get(occ.loserKey);
          if (!lc) continue;
          const wc = mapAssets.byKey.get(occ.winnerKey);
          const [[x0, y0], [x1, y1]] = lc.mainBounds;
          const screenW = (x1 - x0) * totalScale;
          const screenH = (y1 - y0) * totalScale;
          const isPlayerWin = occ.winnerKey === selected;
          if (!isPlayerWin && (screenW < 34 || screenH < 16)) continue;

          const [cx, cy] = getCapturedRegionCentroid(
            lc,
            wc ? wc.centroid : [lc.centroid[0] - 20, lc.centroid[1]],
            pct / 100
          );
          const sx = tx + cx * totalScale;
          const sy = ty + cy * totalScale;
          if (sx < -60 || sx > width + 60 || sy < -24 || sy > height + 24) continue;

          const winnerLabel = getCountryMeta(occ.winnerKey, occ.winnerKey).nameAz;
          const fontSize = Math.min(
            isPlayerWin ? 12.5 : 10.5,
            Math.max(8, Math.min(screenW * 0.13, screenH * 0.28))
          );
          octx.font = `600 ${fontSize.toFixed(1)}px "IBM Plex Sans", system-ui, sans-serif`;
          octx.lineJoin = 'round';
          octx.strokeStyle = 'rgba(6, 16, 26, 0.9)';
          octx.lineWidth = 2.6;
          octx.strokeText(winnerLabel, sx, sy);
          octx.fillStyle = isPlayerWin ? '#fef08a' : '#f1f5f9';
          octx.fillText(winnerLabel, sx, sy);
        }
      }
      staticOverlayKeyRef.current = overlayKey;
    }

    // Blit cached static overlay in a single GPU copy (<0.3ms!)
    if (overlayCanvas) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(overlayCanvas, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 4. Lightweight active war frontline wedges + pulsing outlines (only for active wars!)
    if (warsNow.length > 0) {
      const pulse = 0.45 + 0.35 * Math.sin(performance.now() * 0.005);
      ctx.save();
      ctx.translate(tx, ty);
      ctx.scale(totalScale, totalScale);
      for (const war of warsNow) {
        const atk = mapAssets.byKey.get(war.attackerKey);
        const def = mapAssets.byKey.get(war.defenderKey);
        if (atk && def) {
          if (war.frontProgress > 0) {
            drawFrontlineCaptureClip(
              ctx,
              def,
              atk.centroid,
              atk.baseFill,
              Math.min(1, war.frontProgress / 100),
              totalScale
            );
          } else if (war.frontProgress < 0) {
            drawFrontlineCaptureClip(
              ctx,
              atk,
              def.centroid,
              def.baseFill,
              Math.min(1, Math.abs(war.frontProgress) / 100),
              totalScale
            );
          }
        }
        if (atk) {
          ctx.strokeStyle = `rgba(248, 113, 113, ${(0.55 + pulse * 0.4).toFixed(2)})`;
          ctx.lineWidth = 2.1 / totalScale;
          ctx.stroke(atk.path2d);
        }
        if (def) {
          ctx.strokeStyle = `rgba(251, 146, 60, ${(0.55 + pulse * 0.4).toFixed(2)})`;
          ctx.lineWidth = 2.1 / totalScale;
          ctx.stroke(def.path2d);
        }
      }
      ctx.restore();
    }

    // 5. Slow, stately medieval warfare visuals (cavalry, infantry, siege cannons, arrows & galleys)
    if (warsNow.length > 0) {
      const nowSec = performance.now() / 2800;
      for (let i = 0; i < warsNow.length; i += 1) {
        const war = warsNow[i];
        const atk = mapAssets.byKey.get(war.attackerKey);
        const def = mapAssets.byKey.get(war.defenderKey);
        if (!atk || !def) continue;

        const ax = tx + atk.centroid[0] * totalScale;
        const ay = ty + atk.centroid[1] * totalScale;
        const dx = tx + def.centroid[0] * totalScale;
        const dy = ty + def.centroid[1] * totalScale;

        const playerIsAttacker = selected === war.attackerKey;
        const playerIsDefender = selected === war.defenderKey;

        // Draw ACTIVE allied coalition fighting (rockets, bombers & border tanks when neighbor!)
        const drawAllyCombat = (
          allyKeys: string[] | undefined,
          targetKey: string,
          targetX: number,
          targetY: number,
          targetFill: string,
          corridorColor: string,
          phaseBase: number
        ) => {
          if (!allyKeys || allyKeys.length === 0) return;
          for (let ai = 0; ai < allyKeys.length; ai += 1) {
            const aKey = allyKeys[ai];
            const ac = mapAssets.byKey.get(aKey);
            if (!ac) continue;
            const sx = tx + ac.centroid[0] * totalScale;
            const sy = ty + ac.centroid[1] * totalScale;
            const dist = Math.hypot(targetX - sx, targetY - sy);
            if (dist < 10) continue;

            // Active rockets & planes launched by the ally toward its target!
            drawWarArcEffects(
              ctx,
              sx,
              sy,
              targetX,
              targetY,
              ai % 2 === 0 ? 1 : -1,
              nowSec * 0.95,
              phaseBase + ai * 0.31,
              undefined,
              undefined,
              corridorColor
            );

            // If ally shares a land border with the target, show ground tanks fighting!
            const shared = getSharedBorderLonLat(aKey, targetKey);
            if (shared) {
              const projPt = mapAssets.projection(shared.point);
              const bx = projPt ? tx + projPt[0] * totalScale : (sx + targetX) / 2;
              const by = projPt ? ty + projPt[1] * totalScale : (sy + targetY) / 2;
              drawBorderTankBattle(
                ctx,
                bx,
                by,
                targetX - sx,
                targetY - sy,
                ac.baseFill,
                targetFill,
                nowSec * 0.9,
                phaseBase + ai * 0.29,
                cam.k
              );
            }
          }
        };

        drawAllyCombat(
          war.attackerAllies,
          war.defenderKey,
          dx,
          dy,
          def.baseFill,
          playerIsDefender ? 'rgba(248, 113, 113, 0.56)' : 'rgba(52, 211, 153, 0.56)',
          i * 0.23 + 0.14
        );
        drawAllyCombat(
          war.defenderAllies,
          war.attackerKey,
          ax,
          ay,
          atk.baseFill,
          playerIsDefender ? 'rgba(52, 211, 153, 0.56)' : 'rgba(248, 113, 113, 0.56)',
          i * 0.23 + 0.58
        );

        const hasRecentEnemyStrike =
          war.lastEnemyStrikeAt !== undefined && Date.now() - war.lastEnemyStrikeAt < 11500;
        const showNavalSeaStrike =
          hasRecentEnemyStrike &&
          war.lastEnemyStrikeType === 'naval' &&
          (playerIsAttacker || playerIsDefender);

        if (showNavalSeaStrike) {
          const tgtX = playerIsAttacker ? ax : dx;
          const tgtY = playerIsAttacker ? ay : dy;
          const seaX = tgtX + (playerIsAttacker ? -52 : 52);
          const seaY = tgtY + 34;
          // Draw authentic 1400 AD wooden war galley firing cannonballs from sea!
          drawWarGalley(
            ctx,
            seaX,
            seaY,
            Math.min(13, Math.max(8, 7 + cam.k * 1.1)),
            playerIsAttacker ? def.baseFill : atk.baseFill,
            nowSec * 2.1
          );
          drawWarArcEffects(ctx, seaX, seaY, tgtX, tgtY, -1, nowSec * 1.15, i * 0.49 + 0.12);
        }

        if (war.isNeighbor) {
          // Neighboring nations fight with TANKS directly along their shared border region
          const border = getSharedBorderLonLat(war.attackerKey, war.defenderKey);
          const projPt = border ? mapAssets.projection(border.point) : null;
          const bx = projPt ? tx + projPt[0] * totalScale : (ax + dx) / 2;
          const by = projPt ? ty + projPt[1] * totalScale : (ay + dy) / 2;
          drawBorderTankBattle(
            ctx,
            bx,
            by,
            dx - ax,
            dy - ay,
            atk.baseFill,
            def.baseFill,
            nowSec,
            i * 0.37,
            cam.k
          );
          // If enemy fires missiles or airstrikes during a neighbor war, also visualize the rocket arc!
          if (
            hasRecentEnemyStrike &&
            (war.lastEnemyStrikeType === 'missile' || war.lastEnemyStrikeType === 'air')
          ) {
            const enemyX = playerIsAttacker ? dx : ax;
            const enemyY = playerIsAttacker ? dy : ay;
            const targetX = playerIsAttacker ? ax : dx;
            const targetY = playerIsAttacker ? ay : dy;
            drawWarArcEffects(ctx, enemyX, enemyY, targetX, targetY, 1, nowSec * 1.1, i * 0.37 + 0.25);
          }
          continue;
        }

        // Non-neighboring nations fight with slow BOMBERS & ROCKETS
        let viaX: number | undefined;
        let viaY: number | undefined;
        let atkUsesOverflight = false;
        let defUsesOverflight = false;
        if (war.overflightTransitKey && war.overflightGrantedToKey) {
          const tc = mapAssets.byKey.get(war.overflightTransitKey);
          if (tc) {
            viaX = tx + tc.centroid[0] * totalScale;
            viaY = ty + tc.centroid[1] * totalScale;
            if (war.overflightGrantedToKey === war.attackerKey) atkUsesOverflight = true;
            if (war.overflightGrantedToKey === war.defenderKey) defUsesOverflight = true;
          }
        }

        drawWarArcEffects(
          ctx,
          ax,
          ay,
          dx,
          dy,
          1,
          nowSec,
          i * 0.37,
          atkUsesOverflight ? viaX : undefined,
          atkUsesOverflight ? viaY : undefined
        );
        drawWarArcEffects(
          ctx,
          dx,
          dy,
          ax,
          ay,
          1,
          nowSec * 0.92,
          i * 0.37 + 0.51,
          defUsesOverflight ? viaX : undefined,
          defUsesOverflight ? viaY : undefined
        );
      }
    }

    // Draw discovered unclaimed zones claimed by fleets
    const zonesNow = discoveredZonesRef.current;
    if (zonesNow.length > 0) {
      for (const z of zonesNow) {
        const zx = tx + z.x * totalScale;
        const zy = ty + z.y * totalScale;
        const radius = Math.max(8, Math.min(26, 12 * Math.sqrt(cam.k)));
        ctx.save();
        ctx.beginPath();
        ctx.arc(zx, zy, radius, 0, Math.PI * 2);
        ctx.fillStyle = z.color;
        ctx.globalAlpha = 0.52;
        ctx.fill();
        ctx.globalAlpha = 0.92;
        ctx.lineWidth = Math.max(1.2, 1.5);
        ctx.strokeStyle = '#fde68a';
        ctx.stroke();

        // Flag pole marker inside discovered territory
        ctx.beginPath();
        ctx.moveTo(zx, zy + 4);
        ctx.lineTo(zx, zy - 7);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(zx, zy - 7);
        ctx.lineTo(zx + 7, zy - 4.5);
        ctx.lineTo(zx, zy - 2);
        ctx.closePath();
        ctx.fillStyle = z.color;
        ctx.fill();

        if (cam.k >= 1.4) {
          ctx.font = `600 ${Math.min(12, Math.max(9, 8.5 + cam.k * 0.6))}px "Inter", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#fef3c7';
          ctx.strokeStyle = 'rgba(20, 14, 10, 0.85)';
          ctx.lineWidth = 3;
          ctx.strokeText(z.ownerCountryName, zx, zy + radius + 11);
          ctx.fillText(z.ownerCountryName, zx, zy + radius + 11);
        }
        ctx.restore();
      }
    }

    // Draw active fleet exploration voyages
    const expNow = expeditionsRef.current;
    if (expNow.length > 0) {
      const nowMs = Date.now();
      for (const ex of expNow) {
        const sx = tx + ex.startX * totalScale;
        const sy = ty + ex.startY * totalScale;
        const exX = tx + ex.targetX * totalScale;
        const exY = ty + ex.targetY * totalScale;
        const totalDur = Math.max(1, ex.endsAt - ex.startedAt);
        const progress = Math.max(0.05, Math.min(0.98, (nowMs - ex.startedAt) / totalDur));
        const curX = sx + (exX - sx) * progress;
        const curY = sy + (exY - sy) * progress;
        const bob = Math.sin(performance.now() * 0.004 + ex.startX) * 1.8;

        ctx.save();
        // Dashed nautical route
        ctx.beginPath();
        ctx.setLineDash([5, 5]);
        ctx.moveTo(sx, sy);
        ctx.lineTo(exX, exY);
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.setLineDash([]);

        // Pulsing target ring
        const pulse = 5 + ((performance.now() * 0.012) % 9);
        ctx.beginPath();
        ctx.arc(exX, exY, pulse, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.55)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(exX, exY, 3.5, 0, Math.PI * 2);
        ctx.fillStyle = '#fde047';
        ctx.fill();

        // Wooden explorer ship silhouette sailing along route
        const shipX = curX;
        const shipY = curY + bob;
        ctx.beginPath();
        ctx.moveTo(shipX - 7, shipY);
        ctx.lineTo(shipX + 7, shipY);
        ctx.lineTo(shipX + 4.5, shipY + 4.2);
        ctx.lineTo(shipX - 4.5, shipY + 4.2);
        ctx.closePath();
        ctx.fillStyle = '#5c3a1e';
        ctx.fill();
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // Mast & white sail
        ctx.beginPath();
        ctx.moveTo(shipX, shipY);
        ctx.lineTo(shipX, shipY - 9);
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(shipX, shipY - 8.5);
        ctx.lineTo(shipX + 6, shipY - 4);
        ctx.lineTo(shipX, shipY - 1.5);
        ctx.closePath();
        ctx.fillStyle = '#fef9c3';
        ctx.fill();
        ctx.restore();
      }
    }

    // Helper: strictly guarantee a point lies inside the country's real polygon via O(1) pickData
    const clampInsideCountry = (
      country: ParsedCountry,
      ox: number,
      oy: number
    ): [number, number] => {
      const data = mapAssets.pickData;
      if (!data) return [country.centroid[0], country.centroid[1]];
      const isInside = (wx: number, wy: number) => {
        const px = Math.floor(wx * PICK_SCALE);
        const py = Math.floor(wy * PICK_SCALE);
        if (px < 0 || py < 0 || px >= mapAssets.pickWidth || py >= mapAssets.pickHeight) {
          return false;
        }
        const off = (py * mapAssets.pickWidth + px) * 4;
        const idx = (data[off] << 16) | (data[off + 1] << 8) | data[off + 2];
        return idx === country.index;
      };
      // Try full offset then shrink smoothly toward the centroid so it NEVER lands on a neighbor
      for (const scale of [1, 0.72, 0.5, 0.3, 0.15, 0]) {
        const candX = country.centroid[0] + ox * scale;
        const candY = country.centroid[1] + oy * scale;
        if (isInside(candX, candY)) return [candX, candY];
      }
      return [country.centroid[0], country.centroid[1]];
    };

    // Draw relation caravans along dashed lines (10 min out + 10 min return)
    const caravansNow = caravansRef.current;
    if (caravansNow.length > 0) {
      const nowTime = Date.now();
      for (const c of caravansNow) {
        const fromC = mapAssets.byKey.get(c.fromKey);
        const toC = mapAssets.byKey.get(c.toKey);
        if (!fromC || !toC) continue;
        const sx = tx + fromC.centroid[0] * totalScale;
        const sy = ty + fromC.centroid[1] * totalScale;
        const ex = tx + toC.centroid[0] * totalScale;
        const ey = ty + toC.centroid[1] * totalScale;
        const isOut = nowTime < c.arriveAt;
        const p = isOut
          ? Math.max(0.04, Math.min(0.98, (nowTime - c.startedAt) / Math.max(1, c.arriveAt - c.startedAt)))
          : Math.max(0.04, Math.min(0.98, (nowTime - c.arriveAt) / Math.max(1, c.returnAt - c.arriveAt)));
        const cx = isOut ? sx + (ex - sx) * p : ex + (sx - ex) * p;
        const cy = isOut ? sy + (ey - sy) * p : ey + (sy - ey) * p;

        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([6, 5]);
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.strokeStyle = isOut ? 'rgba(56, 189, 248, 0.85)' : 'rgba(52, 211, 153, 0.85)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Caravan wagon marker
        ctx.beginPath();
        ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
        ctx.fillStyle = isOut ? '#38bdf8' : '#34d399';
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw neighbor border invasions & 30-second ally relief marches
    const invNow = invasionsRef.current;
    if (invNow.length > 0) {
      const pulsePhase = (performance.now() * 0.008) % (Math.PI * 2);
      const nowTime = Date.now();
      for (const inv of invNow) {
        const playerC = mapAssets.byKey.get(inv.countryKey);
        const enemyC = mapAssets.byKey.get(inv.enemyKey);
        if (!playerC || !enemyC) continue;
        const [wx, wy] = clampInsideCountry(playerC, inv.offsetX, inv.offsetY);
        const ix = tx + wx * totalScale;
        const iy = ty + wy * totalScale;
        const ex = tx + enemyC.centroid[0] * totalScale;
        const ey = ty + enemyC.centroid[1] * totalScale;

        ctx.save();
        ctx.beginPath();
        ctx.setLineDash([5, 4]);
        ctx.moveTo(ex, ey);
        ctx.lineTo(ix, iy);
        ctx.strokeStyle = 'rgba(244, 63, 94, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);

        const ringR = 9 + Math.sin(pulsePhase + inv.offsetX) * 3.5;
        ctx.beginPath();
        ctx.arc(ix, iy, ringR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(225, 29, 72, 0.32)';
        ctx.fill();
        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.restore();

        // Ally 30s relief force along dashed emerald line
        if (inv.allyAidKey && inv.allyAidStartedAt && inv.allyAidEndsAt) {
          const allyC = mapAssets.byKey.get(inv.allyAidKey);
          if (allyC) {
            const ax = tx + allyC.centroid[0] * totalScale;
            const ay = ty + allyC.centroid[1] * totalScale;
            const prog = Math.max(
              0.05,
              Math.min(1, (nowTime - inv.allyAidStartedAt) / Math.max(1, inv.allyAidEndsAt - inv.allyAidStartedAt))
            );
            const mx = ax + (ix - ax) * prog;
            const my = ay + (iy - ay) * prog;
            ctx.save();
            ctx.beginPath();
            ctx.setLineDash([6, 4]);
            ctx.moveTo(ax, ay);
            ctx.lineTo(ix, iy);
            ctx.strokeStyle = 'rgba(52, 211, 153, 0.9)';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.setLineDash([]);

            ctx.beginPath();
            ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = '#10b981';
            ctx.fill();
            ctx.strokeStyle = '#fef3c7';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.restore();
          }
        }

        const el = invasionElsRef.current.get(inv.id);
        if (el) {
          el.style.transform = `translate3d(${ix}px, ${iy}px, 0) translate(-50%, -125%)`;
        }
      }
    }

    // Sync zoomed-in city markers (visible when cam.k >= 2.2)
    if (cityLayerRef.current) {
      const showCities = cam.k >= 2.2 && Boolean(selectedKeyRef.current);
      cityLayerRef.current.style.opacity = showCities ? '1' : '0';
      cityLayerRef.current.style.visibility = showCities ? 'visible' : 'hidden';
      // Keep the fullscreen wrapper non-interactive so dragging/panning near castles always works!
      cityLayerRef.current.style.pointerEvents = 'none';
      if (showCities && selectedKeyRef.current) {
        const playerC = mapAssets.byKey.get(selectedKeyRef.current);
        if (playerC) {
          for (const city of citiesRef.current) {
            const [wx, wy] = clampInsideCountry(playerC, city.offsetX, city.offsetY);
            const cx = tx + wx * totalScale;
            const cy = ty + wy * totalScale;
            const el = cityElsRef.current.get(city.id);
            if (el) {
              el.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
            }
          }
        }
      }
    }

    // Sync "Əlaqə yarat" buttons on neighboring countries when relationMode is active
    if (relationModeRef.current) {
      for (const nKey of relationNeighborKeysRef.current) {
        const nC = mapAssets.byKey.get(nKey);
        if (!nC) continue;
        const nx = tx + nC.centroid[0] * totalScale;
        const ny = ty + nC.centroid[1] * totalScale;
        const el = relationBtnElsRef.current.get(nKey);
        if (el) {
          el.style.transform = `translate3d(${nx}px, ${ny}px, 0) translate(-50%, -50%)`;
        }
      }
    }

    // Draw pulsing rebellion flame markers STRICTLY inside player borders & sync DOM buttons
    const rebNow = rebellionsRef.current;
    if (rebNow.length > 0) {
      const pulsePhase = (performance.now() * 0.008) % (Math.PI * 2);
      for (const r of rebNow) {
        const country = mapAssets.byKey.get(r.countryKey);
        if (!country) continue;
        const [wx, wy] = clampInsideCountry(country, r.offsetX, r.offsetY);
        const rx = tx + wx * totalScale;
        const ry = ty + wy * totalScale;
        const suppressing = r.suppressEndsAt !== null;
        const ringR = 8 + Math.sin(pulsePhase + r.offsetX) * 3.5;

        ctx.save();
        ctx.beginPath();
        ctx.arc(rx, ry, ringR, 0, Math.PI * 2);
        ctx.fillStyle = suppressing
          ? 'rgba(251, 191, 36, 0.25)'
          : 'rgba(244, 63, 94, 0.30)';
        ctx.fill();
        ctx.strokeStyle = suppressing ? '#fbbf24' : '#fb7185';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(rx, ry, 4.2, 0, Math.PI * 2);
        ctx.fillStyle = suppressing ? '#f59e0b' : '#e11d48';
        ctx.fill();
        ctx.strokeStyle = '#fef3c7';
        ctx.lineWidth = 1.1;
        ctx.stroke();
        ctx.restore();

        const el = rebellionElsRef.current.get(r.id);
        if (el) {
          el.style.transform = `translate3d(${rx}px, ${ry}px, 0) translate(-50%, -120%)`;
        }
      }
    }

    if (Math.abs(cam.k - lastReportedZoomRef.current) > 0.04) {
      lastReportedZoomRef.current = cam.k;
      onZoomChange?.(cam.k);
    }
  }, [getViewportFit, mapAssets, onZoomChange]);

  const scheduleDraw = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      draw();
    });
  }, [draw]);

  const markInteracting = useCallback(() => {
    isInteractingRef.current = true;
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      isInteractingRef.current = false;
      settleTimerRef.current = null;
      scheduleDraw();
    }, 140);
  }, [scheduleDraw]);

  const animateToCamera = useCallback(
    (target: CameraState, durationMs = 300) => {
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
      }
      const start = { ...camRef.current };
      const goal = clampCamera(target);
      const t0 = performance.now();
      isInteractingRef.current = true;

      const step = (now: number) => {
        const progress = Math.min(1, (now - t0) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        camRef.current = {
          k: start.k + (goal.k - start.k) * eased,
          x: start.x + (goal.x - start.x) * eased,
          y: start.y + (goal.y - start.y) * eased,
        };
        if (progress < 1) {
          draw();
          animRafRef.current = window.requestAnimationFrame(step);
        } else {
          animRafRef.current = null;
          isInteractingRef.current = false;
          draw();
        }
      };

      animRafRef.current = window.requestAnimationFrame(step);
    },
    [clampCamera, draw]
  );

  useEffect(() => {
    selectedKeyRef.current = selectedKey;
    scheduleDraw();
  }, [selectedKey, scheduleDraw]);

  useEffect(() => {
    pendingKeyRef.current = pendingKey;
    scheduleDraw();
  }, [pendingKey, scheduleDraw]);

  useEffect(() => {
    inspectedKeyRef.current = inspectedKey;
    scheduleDraw();
  }, [inspectedKey, scheduleDraw]);

  useEffect(() => {
    occupiedRef.current = occupiedTerritories;
    scheduleDraw();
  }, [occupiedTerritories, scheduleDraw]);

  useEffect(() => {
    tradeRoutesRef.current = tradeRoutes;
    scheduleDraw();
  }, [tradeRoutes, scheduleDraw]);

  useEffect(() => {
    oilPipelineCountRef.current = oilPipelineCount;
    scheduleDraw();
  }, [oilPipelineCount, scheduleDraw]);

  useEffect(() => {
    industrialCenterCountRef.current = industrialCenterCount;
    scheduleDraw();
  }, [industrialCenterCount, scheduleDraw]);

  useEffect(() => {
    expeditionsRef.current = expeditions;
    scheduleDraw();
  }, [expeditions, scheduleDraw]);

  useEffect(() => {
    discoveredZonesRef.current = discoveredZones;
    scheduleDraw();
  }, [discoveredZones, scheduleDraw]);

  useEffect(() => {
    rebellionsRef.current = rebellions;
    scheduleDraw();
  }, [rebellions, scheduleDraw]);

  useEffect(() => {
    caravansRef.current = caravans;
    scheduleDraw();
  }, [caravans, scheduleDraw]);

  useEffect(() => {
    citiesRef.current = cities;
    scheduleDraw();
  }, [cities, scheduleDraw]);

  useEffect(() => {
    invasionsRef.current = invasions;
    scheduleDraw();
  }, [invasions, scheduleDraw]);

  useEffect(() => {
    relationModeRef.current = relationMode;
    relationNeighborKeysRef.current = relationNeighborKeys;
    scheduleDraw();
  }, [relationMode, relationNeighborKeys, scheduleDraw]);

  useEffect(() => {
    activeWarsRef.current = activeWars;
    if (warAnimRafRef.current !== null) {
      window.cancelAnimationFrame(warAnimRafRef.current);
      warAnimRafRef.current = null;
    }
    if (
      activeWars.length === 0 &&
      expeditions.length === 0 &&
      rebellions.length === 0 &&
      caravans.length === 0 &&
      invasions.length === 0
    ) {
      scheduleDraw();
      return;
    }
    // Throttle animation gently (~7 FPS on mobile, ~15 FPS on desktop) & pause during active touch drag/pinch
    const frameIntervalMs = IS_COARSE_MOBILE ? 140 : 66;
    const tick = (now: number) => {
      if (!isInteractingRef.current && now - lastWarFrameMsRef.current >= frameIntervalMs) {
        lastWarFrameMsRef.current = now;
        draw();
      }
      warAnimRafRef.current = window.requestAnimationFrame(tick);
    };
    warAnimRafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (warAnimRafRef.current !== null) {
        window.cancelAnimationFrame(warAnimRafRef.current);
        warAnimRafRef.current = null;
      }
    };
  }, [activeWars, expeditions.length, rebellions.length, caravans.length, invasions.length, draw, scheduleDraw]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      const isTouch = window.matchMedia('(pointer: coarse)').matches || rect.width < 900;
      const dpr = isTouch ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const width = Math.max(1, Math.floor(rect.width));
      const height = Math.max(1, Math.floor(rect.height));
      sizeRef.current = { width, height, dpr };
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      camRef.current = clampCamera(camRef.current);
      staticOverlayKeyRef.current = '';
      draw();
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);
    return () => {
      ro.disconnect();
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (animRafRef.current !== null) window.cancelAnimationFrame(animRafRef.current);
      if (hoverRafRef.current !== null) window.cancelAnimationFrame(hoverRafRef.current);
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
    };
  }, [draw, clampCamera]);

  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.countryKey) {
      const target = mapAssets.byKey.get(focusRequest.countryKey);
      if (target) {
        const [[x0, y0], [x1, y1]] = target.mainBounds;
        const dx = Math.max(10, x1 - x0);
        const dy = Math.max(10, y1 - y0);
        const cx = (x0 + x1) / 2;
        const cy = (y0 + y1) / 2;
        const k = Math.max(
          2,
          Math.min(10, Math.min((MAP_WIDTH * 0.42) / dx, (MAP_HEIGHT * 0.42) / dy))
        );
        animateToCamera({ k, x: MAP_WIDTH / 2 - cx * k, y: MAP_HEIGHT / 2 - cy * k });
      }
      return;
    }

    if (focusRequest.preset === 'world') {
      animateToCamera({ k: 1, x: 0, y: 0 });
    } else if (focusRequest.preset === 'europe') {
      const pt = mapAssets.projection([16, 48]);
      if (pt) {
        const k = 3.2;
        animateToCamera({ k, x: MAP_WIDTH / 2 - pt[0] * k, y: MAP_HEIGHT / 2 - pt[1] * k });
      }
    } else if (focusRequest.preset === 'caucasus') {
      const pt = mapAssets.projection([40, 40]);
      if (pt) {
        const k = 4.8;
        animateToCamera({ k, x: MAP_WIDTH / 2 - pt[0] * k, y: MAP_HEIGHT / 2 - pt[1] * k });
      }
    }
  }, [focusRequest, mapAssets, animateToCamera]);

  useEffect(() => {
    if (!zoomRequest) return;
    const prev = camRef.current;
    const nextK = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.k * zoomRequest.delta));
    const ratio = nextK / prev.k;
    animateToCamera(
      {
        k: nextK,
        x: MAP_WIDTH / 2 - (MAP_WIDTH / 2 - prev.x) * ratio,
        y: MAP_HEIGHT / 2 - (MAP_HEIGHT / 2 - prev.y) * ratio,
      },
      200
    );
  }, [zoomRequest, animateToCamera]);

  const clientToMapSpace = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: MAP_WIDTH / 2, y: MAP_HEIGHT / 2 };
      const rect = canvas.getBoundingClientRect();
      const { baseScale, offsetX, offsetY } = getViewportFit();
      return {
        x: (clientX - rect.left - offsetX) / baseScale,
        y: (clientY - rect.top - offsetY) / baseScale,
      };
    },
    [getViewportFit]
  );

  // Instant O(1) color-ID pixel lookup! (0.001ms!)
  const hitTestRaw = useCallback(
    (
      clientX: number,
      clientY: number
    ): { kind: 'country'; country: ParsedCountry } | { kind: 'unclaimed' } | null => {
      const data = mapAssets.pickData;
      if (!data) return null;
      const mapPt = clientToMapSpace(clientX, clientY);
      const cam = camRef.current;
      const worldX = (mapPt.x - cam.x) / cam.k;
      const worldY = (mapPt.y - cam.y) / cam.k;
      const px = Math.floor(worldX * PICK_SCALE);
      const py = Math.floor(worldY * PICK_SCALE);
      if (px < 0 || py < 0 || px >= mapAssets.pickWidth || py >= mapAssets.pickHeight) {
        return null;
      }
      const offset = (py * mapAssets.pickWidth + px) * 4;
      const index = (data[offset] << 16) | (data[offset + 1] << 8) | data[offset + 2];
      if (index === 0) return null;
      if (index === UNCLAIMED_PICK_INDEX) return { kind: 'unclaimed' };
      const found = mapAssets.byIndex.get(index);
      return found ? { kind: 'country', country: found } : null;
    },
    [clientToMapSpace, mapAssets]
  );

  const hideTooltip = useCallback(() => {
    if (tooltipRef.current) {
      tooltipRef.current.style.opacity = '0';
    }
  }, []);

  const showUnclaimedTooltip = useCallback((clientX: number, clientY: number) => {
    const el = tooltipRef.current;
    if (!el) return;
    if (tooltipFlagRef.current) {
      tooltipFlagRef.current.className = 'hidden';
      tooltipFlagRef.current.removeAttribute('src');
    }
    if (tooltipNameRef.current) {
      tooltipNameRef.current.textContent = 'Kəşf edilməmiş ərazi';
    }
    if (tooltipSubRef.current) {
      tooltipSubRef.current.textContent = '1400-cü ildə dövlət yoxdur';
    }
    const x = Math.min(clientX + 14, window.innerWidth - 220);
    const y = Math.max(70, clientY - 50);
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    el.style.opacity = '1';
  }, []);

  const showTooltip = useCallback(
    (country: ParsedCountry, clientX: number, clientY: number) => {
      const el = tooltipRef.current;
      if (!el) return;
      if (tooltipFlagRef.current) {
        tooltipFlagRef.current.src = getMedievalBannerDataUrl(country.key);
        tooltipFlagRef.current.className = 'inline-block h-3.5 w-5 shrink-0 rounded-[2px] border border-amber-200/40 object-cover';
      }
      if (tooltipNameRef.current) {
        const ownSuffix = country.key === selectedKeyRef.current ? ' · Kontrolunda' : '';
        tooltipNameRef.current.textContent = `${country.meta.nameAz}${ownSuffix}`;
      }
      if (tooltipSubRef.current) {
        tooltipSubRef.current.textContent = country.meta.capital
          ? `${country.meta.region} · ${country.meta.capital}`
          : country.meta.region;
      }
      const x = Math.min(clientX + 14, window.innerWidth - 220);
      const y = Math.max(70, clientY - 50);
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      el.style.opacity = '1';
    },
    []
  );

  const handleWheel = useCallback(
    (e: React.WheelEvent<HTMLCanvasElement>) => {
      e.preventDefault();
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
        animRafRef.current = null;
      }
      markInteracting();
      const factor = e.deltaY < 0 ? 1.24 : 1 / 1.24;
      const mapPt = clientToMapSpace(e.clientX, e.clientY);
      const prev = camRef.current;
      const nextK = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.k * factor));
      const ratio = nextK / prev.k;
      camRef.current = clampCamera({
        k: nextK,
        x: mapPt.x - (mapPt.x - prev.x) * ratio,
        y: mapPt.y - (mapPt.y - prev.y) * ratio,
      });
      scheduleDraw();
    },
    [clientToMapSpace, clampCamera, markInteracting, scheduleDraw]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (e.pointerType === 'touch') {
        hideTooltip();
      }
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (animRafRef.current !== null) {
        window.cancelAnimationFrame(animRafRef.current);
        animRafRef.current = null;
      }

      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointersRef.current.size === 2) {
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mid = clientToMapSpace((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        pinchStartRef.current = { dist, midX: mid.x, midY: mid.y, cam: { ...camRef.current } };
        dragStartRef.current = null;
        return;
      }

      if (pointersRef.current.size === 1) {
        dragStartRef.current = {
          clientX: e.clientX,
          clientY: e.clientY,
          camX: camRef.current.x,
          camY: camRef.current.y,
          moved: false,
        };
      }
    },
    [clientToMapSpace, hideTooltip]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (pointersRef.current.has(e.pointerId)) {
        pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      if (pointersRef.current.size === 2 && pinchStartRef.current) {
        markInteracting();
        const pts = Array.from(pointersRef.current.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const ratio = dist / Math.max(10, pinchStartRef.current.dist);
        const start = pinchStartRef.current;
        const clampedK = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, start.cam.k * ratio));
        camRef.current = clampCamera({
          k: clampedK,
          x: start.midX - (start.midX - start.cam.x) * (clampedK / start.cam.k),
          y: start.midY - (start.midY - start.cam.y) * (clampedK / start.cam.k),
        });
        hideTooltip();
        scheduleDraw();
        return;
      }

      const start = dragStartRef.current;
      if (start) {
        const dxClient = e.clientX - start.clientX;
        const dyClient = e.clientY - start.clientY;
        if (!start.moved && Math.hypot(dxClient, dyClient) > 5) {
          start.moved = true;
          hideTooltip();
          e.currentTarget.setPointerCapture(e.pointerId);
          e.currentTarget.style.cursor = 'grabbing';
        }
        if (start.moved) {
          markInteracting();
          const { baseScale } = getViewportFit();
          camRef.current = clampCamera({
            k: camRef.current.k,
            x: start.camX + dxClient / baseScale,
            y: start.camY + dyClient / baseScale,
          });
          scheduleDraw();
          return;
        }
      }

      // Throttled O(1) hover update (desktop mouse only)
      if (e.pointerType !== 'touch') {
        pendingPointerMoveRef.current = { clientX: e.clientX, clientY: e.clientY };
        if (hoverRafRef.current === null) {
          hoverRafRef.current = window.requestAnimationFrame(() => {
            hoverRafRef.current = null;
            const pos = pendingPointerMoveRef.current;
            if (!pos) return;
            const rawHit = hitTestRaw(pos.clientX, pos.clientY);
            const hit = rawHit?.kind === 'country' ? rawHit.country : null;
            const nextKey = hit?.key ?? null;
            if (nextKey !== hoveredKeyRef.current) {
              hoveredKeyRef.current = nextKey;
              if (canvasRef.current) {
                canvasRef.current.style.cursor =
                  hit || (rawHit?.kind === 'unclaimed' && selectedKeyRef.current)
                    ? 'pointer'
                    : 'grab';
              }
              scheduleDraw();
            }
            if (hit) {
              showTooltip(hit, pos.clientX, pos.clientY);
            } else if (rawHit?.kind === 'unclaimed') {
              showUnclaimedTooltip(pos.clientX, pos.clientY);
            } else {
              hideTooltip();
            }
          });
        }
      }
    },
    [
      clampCamera,
      getViewportFit,
      hideTooltip,
      hitTestRaw,
      markInteracting,
      scheduleDraw,
      showTooltip,
      showUnclaimedTooltip,
    ]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const start = dragStartRef.current;
      pointersRef.current.delete(e.pointerId);
      if (pointersRef.current.size < 2) {
        pinchStartRef.current = null;
      }
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      e.currentTarget.style.cursor = hoveredKeyRef.current ? 'pointer' : 'grab';

      if (start?.moved) {
        lastDragEndRef.current = Date.now();
        dragStartRef.current = null;
        return;
      }

      if (start && Date.now() - lastDragEndRef.current >= 80) {
        const rawHit = hitTestRaw(e.clientX, e.clientY);
        if (rawHit?.kind === 'country') {
          const hit = rawHit.country;
          onSelectCountry({
            key: hit.key,
            englishName: hit.englishName,
            meta: hit.meta,
            color: hit.baseFill,
          });
        } else if (rawHit?.kind === 'unclaimed' && onClickUnclaimed) {
          const mapPt = clientToMapSpace(e.clientX, e.clientY);
          const cam = camRef.current;
          const targetX = Math.max(0, Math.min(MAP_WIDTH, (mapPt.x - cam.x) / cam.k));
          const targetY = Math.max(0, Math.min(MAP_HEIGHT, (mapPt.y - cam.y) / cam.k));
          const playerCountry = selectedKeyRef.current
            ? mapAssets.byKey.get(selectedKeyRef.current)
            : null;
          const startX = playerCountry ? playerCountry.centroid[0] : MAP_WIDTH / 2;
          const startY = playerCountry ? playerCountry.centroid[1] : MAP_HEIGHT / 2;
          onClickUnclaimed({ targetX, targetY, startX, startY });
        }
      }
      dragStartRef.current = null;
    },
    [clientToMapSpace, hitTestRaw, mapAssets.byKey, onClickUnclaimed, onSelectCountry]
  );

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden select-none touch-none bg-[#233640]"
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-grab"
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          if (hoveredKeyRef.current !== null) {
            hoveredKeyRef.current = null;
            scheduleDraw();
          }
          hideTooltip();
        }}
        role="img"
        aria-label="İnteraktiv dünya strategiya xəritəsi"
      />

      {/* Zoomed-in clickable medieval cities (shown automatically at zoom >= 2.2x) */}
      <div
        ref={cityLayerRef}
        className="pointer-events-none fixed inset-0 z-15 overflow-hidden transition-opacity duration-200"
        style={{ opacity: 0, visibility: 'hidden' }}
      >
        {cities.map((city) => (
          <div
            key={city.id}
            ref={(node) => {
              if (node) cityElsRef.current.set(city.id, node);
              else cityElsRef.current.delete(city.id);
            }}
            className="pointer-events-auto absolute left-0 top-0"
            style={{ willChange: 'transform' }}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClickCity?.(city);
              }}
              className={`touch-manipulation flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold shadow-md transition-transform hover:scale-105 cursor-pointer whitespace-nowrap sm:gap-1 sm:px-2 sm:text-[10px] ${
                city.borderClosed
                  ? 'border-rose-400 bg-rose-950/92 text-rose-100'
                  : city.isBorder
                    ? 'border-amber-300/80 bg-[#2a1f14]/92 text-amber-100'
                    : 'border-emerald-300/80 bg-[#13261d]/92 text-emerald-100'
              }`}
            >
              <span>{city.borderClosed ? '🔒' : city.isBorder ? '🏰' : '🏛'}</span>
              <span>{city.name}</span>
              {city.garrison > 0 && (
                <span
                  className="text-sky-300 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {city.garrison}
                </span>
              )}
            </button>
          </div>
        ))}
      </div>

      {/* Neighbor "Əlaqə yarat" buttons when Yeni əlaqələr yarat mode is active */}
      {relationMode && relationNeighborKeys.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {relationNeighborKeys.map((nKey) => (
            <div
              key={nKey}
              ref={(node) => {
                if (node) relationBtnElsRef.current.set(nKey, node);
                else relationBtnElsRef.current.delete(nKey);
              }}
              className="pointer-events-auto absolute left-0 top-0"
              style={{ willChange: 'transform' }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSendRelationCaravan?.(nKey);
                }}
                className="touch-manipulation rounded-md border border-sky-200/85 bg-sky-600/95 px-2 py-0.5 text-[9px] font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-sky-500 cursor-pointer whitespace-nowrap sm:px-2.5 sm:py-1 sm:text-[10px]"
              >
                Əlaqə yarat
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Map-anchored neighbor border invasion alerts */}
      {invasions.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {invasions.map((inv) => {
            const allyLeft =
              inv.allyAidEndsAt && nowMs < inv.allyAidEndsAt
                ? Math.max(0, Math.ceil((inv.allyAidEndsAt - nowMs) / 1000))
                : 0;
            return (
              <div
                key={inv.id}
                ref={(node) => {
                  if (node) invasionElsRef.current.set(inv.id, node);
                  else invasionElsRef.current.delete(inv.id);
                }}
                className="pointer-events-auto absolute left-0 top-0"
                style={{ willChange: 'transform' }}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onClickInvasion?.(inv);
                  }}
                  className="touch-manipulation flex flex-col items-center rounded-md border border-rose-200/85 bg-rose-800/95 px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-rose-700 cursor-pointer whitespace-nowrap sm:px-2.5 sm:py-1 sm:text-[10px]"
                >
                  <span className="text-[9px] font-normal text-rose-100">
                    {inv.enemyName}: {inv.enemyTroops} qoşun
                  </span>
                  <span>
                    {allyLeft > 0
                      ? `Kömək gəlir · ${allyLeft} san`
                      : `Qoşun göndər (${inv.playerTroopsSent})`}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Map-anchored clickable "Üsyanı yatır" rebellion buttons */}
      {rebellions.length > 0 && (
        <div className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
          {rebellions.map((r) => {
            const suppressing = r.suppressEndsAt !== null;
            const leftSec = suppressing
              ? Math.max(0, Math.ceil(((r.suppressEndsAt ?? 0) - nowMs) / 1000))
              : 0;
            const mins = Math.floor(leftSec / 60);
            const secs = leftSec % 60;
            return (
              <div
                key={r.id}
                ref={(node) => {
                  if (node) rebellionElsRef.current.set(r.id, node);
                  else rebellionElsRef.current.delete(r.id);
                }}
                className="pointer-events-auto absolute left-0 top-0 flex flex-col items-center gap-1"
                style={{ willChange: 'transform' }}
              >
                {suppressing ? (
                  <div className="flex flex-col items-center rounded-md border border-amber-300/70 bg-[#2a1d0f]/95 px-2 py-1 text-[10px] font-semibold text-amber-200 shadow-lg whitespace-nowrap">
                    <span>{r.label}</span>
                    <span
                      className="text-amber-300 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      Yatırılır · {mins}:{String(secs).padStart(2, '0')}
                    </span>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSuppressRebellion?.(r.id);
                      }}
                      className="touch-manipulation flex flex-col items-center rounded-md border border-rose-300/80 bg-rose-700/95 px-1.5 py-0.5 text-[9px] font-semibold text-white shadow-lg transition-transform hover:scale-105 hover:bg-rose-600 cursor-pointer whitespace-nowrap sm:px-2.5 sm:py-1 sm:text-[10px]"
                    >
                      <span className="text-[8px] font-normal text-rose-100/90 sm:text-[9px]">
                        Üsyan · {r.label}
                      </span>
                      <span>Üsyanı yatır</span>
                    </button>
                    {hasConnectedAllies && !r.allyHelpActive && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRequestRebellionHelp?.(r.id);
                        }}
                        className="touch-manipulation rounded border border-emerald-300/70 bg-emerald-700/92 px-1.5 py-0.5 text-[8px] font-semibold text-white shadow hover:bg-emerald-600 cursor-pointer whitespace-nowrap sm:px-2 sm:text-[9px]"
                      >
                        Kömək istə
                      </button>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Zero-rerender DOM tooltip with historical 1400 AD heraldic banner */}
      <div
        ref={tooltipRef}
        className="pointer-events-none fixed left-0 top-0 z-30 rounded-md border border-amber-300/30 bg-[#1c1610]/96 px-3 py-1.5 shadow-xl transition-opacity duration-100"
        style={{ opacity: 0, willChange: 'transform, opacity' }}
      >
        <div className="flex items-center gap-2 text-sm font-medium text-amber-50 whitespace-nowrap">
          <img ref={tooltipFlagRef} alt="" className="hidden" aria-hidden="true" />
          <span ref={tooltipNameRef} />
        </div>
        <div ref={tooltipSubRef} className="mt-0.5 text-xs text-amber-200/70 whitespace-nowrap" />
      </div>
    </div>
  );
}
