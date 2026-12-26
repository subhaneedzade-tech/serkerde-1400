import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './firebase';
import type { RememberedServer, SavedGameSnapshot } from '../types/persistence';

const SP_STORAGE_KEY = 'serkerde_sp_save_v1';
const MP_SAVE_PREFIX = 'serkerde_mp_save_v1_';
const MP_SERVERS_KEY = 'serkerde_mp_servers_v1';

export interface CloudMpServerEntry {
  roomCode: string;
  serverName: string;
  ownerId: string;
  hostName: string;
  phase: 'lobby' | 'playing';
  isPublished: boolean;
  playerCount: number;
  onlineCount: number;
  countryKey: string;
  countryName: string;
  dayCount: number;
}

function stripUndefined<T>(value: T): T {
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value
      .filter((v) => v !== undefined)
      .map((v) => stripUndefined(v)) as unknown as T;
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function clampNum(n: unknown, min: number, max: number, fallback = 0): number {
  const num = Number(n);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

function buildCompactSnapshotMap(save: SavedGameSnapshot): Record<string, unknown> {
  return stripUndefined({
    version: 1,
    savedAt: save.savedAt,
    controlledCountry: {
      key: String(save.controlledCountry.key).slice(0, 40),
      englishName: String(save.controlledCountry.englishName || '').slice(0, 80),
      color: String(save.controlledCountry.color || '#c28b38').slice(0, 24),
      meta: save.controlledCountry.meta,
    },
    taxConfig: save.taxConfig,
    industry: save.industry,
    investments: save.investments,
    military: save.military,
    expeditions: save.expeditions.slice(-12),
    discoveredZones: save.discoveredZones.slice(-40),
    rebellions: save.rebellions.slice(-12),
    trainingQueue: save.trainingQueue.slice(-16),
    caravans: save.caravans.slice(-12),
    cities: save.cities.slice(0, 12),
    invasions: save.invasions.slice(-8),
    tradeRoutes: save.tradeRoutes.slice(-16),
    activeWars: save.activeWars.slice(-12),
    occupiedTerritories: save.occupiedTerritories.slice(-30),
    relations: save.relations,
    diplomaticPacts: save.diplomaticPacts,
    diplomaticPactLevels: save.diplomaticPactLevels,
    countryWeariness: save.countryWeariness,
    newsItems: save.newsItems.slice(0, 20),
  });
}

function hydrateSnapshotFromDoc(data: Record<string, unknown>): SavedGameSnapshot | null {
  const snap = data.snapshot as Record<string, unknown> | undefined;
  if (!snap || typeof snap !== 'object') return null;
  const controlledCountry = snap.controlledCountry as SavedGameSnapshot['controlledCountry'] | undefined;
  if (!controlledCountry || !controlledCountry.key) return null;
  return {
    version: 1,
    savedAt: Number(snap.savedAt) || Date.now(),
    controlledCountry,
    liveEconomy: clampNum(data.liveEconomy, 0, 1e12, 0),
    taxConfig: snap.taxConfig as SavedGameSnapshot['taxConfig'],
    industry: snap.industry as SavedGameSnapshot['industry'],
    investments: snap.investments as SavedGameSnapshot['investments'],
    military: snap.military as SavedGameSnapshot['military'],
    livePopulationM: clampNum(data.livePopulationM, 0, 10000, 1),
    rawMaterials: clampNum(data.rawMaterials, 0, 1e8, 120),
    dayCount: Math.round(clampNum(data.dayCount, 1, 100000, 1)),
    inflationPressure: clampNum(data.inflationPressure, 0, 100, 0),
    peaceWelfarePenalty: clampNum(data.peaceWelfarePenalty, 0, 100, 0),
    allyAidCooldownUntil: clampNum(data.allyAidCooldownUntil, 0, 9999999999999, 0),
    expeditions: Array.isArray(snap.expeditions) ? (snap.expeditions as SavedGameSnapshot['expeditions']) : [],
    discoveredZones: Array.isArray(snap.discoveredZones) ? (snap.discoveredZones as SavedGameSnapshot['discoveredZones']) : [],
    rebellions: Array.isArray(snap.rebellions) ? (snap.rebellions as SavedGameSnapshot['rebellions']) : [],
    trainingQueue: Array.isArray(snap.trainingQueue) ? (snap.trainingQueue as SavedGameSnapshot['trainingQueue']) : [],
    caravans: Array.isArray(snap.caravans) ? (snap.caravans as SavedGameSnapshot['caravans']) : [],
    cities: Array.isArray(snap.cities) ? (snap.cities as SavedGameSnapshot['cities']) : [],
    invasions: Array.isArray(snap.invasions) ? (snap.invasions as SavedGameSnapshot['invasions']) : [],
    tradeRoutes: Array.isArray(snap.tradeRoutes) ? (snap.tradeRoutes as SavedGameSnapshot['tradeRoutes']) : [],
    activeWars: Array.isArray(snap.activeWars) ? (snap.activeWars as SavedGameSnapshot['activeWars']) : [],
    occupiedTerritories: Array.isArray(snap.occupiedTerritories) ? (snap.occupiedTerritories as SavedGameSnapshot['occupiedTerritories']) : [],
    relations: (snap.relations as SavedGameSnapshot['relations']) || {},
    diplomaticPacts: (snap.diplomaticPacts as SavedGameSnapshot['diplomaticPacts']) || {},
    diplomaticPactLevels: (snap.diplomaticPactLevels as SavedGameSnapshot['diplomaticPactLevels']) || {},
    countryWeariness: (snap.countryWeariness as SavedGameSnapshot['countryWeariness']) || {},
    newsItems: Array.isArray(snap.newsItems) ? (snap.newsItems as SavedGameSnapshot['newsItems']) : [],
  };
}

// ============================================================================
// LOCAL STORAGE (Immediate, Offline-Safe, Zero Latency)
// ============================================================================

export function saveSingleplayerLocal(snapshot: SavedGameSnapshot): void {
  try {
    window.localStorage.setItem(SP_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSingleplayerLocal(): SavedGameSnapshot | null {
  try {
    const raw = window.localStorage.getItem(SP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameSnapshot;
    if (!parsed || parsed.version !== 1 || !parsed.controlledCountry?.key) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearSingleplayerLocal(): void {
  try {
    window.localStorage.removeItem(SP_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function saveMultiplayerPlayerLocal(roomCode: string, snapshot: SavedGameSnapshot): void {
  const code = roomCode.trim().toUpperCase();
  if (!code) return;
  try {
    window.localStorage.setItem(`${MP_SAVE_PREFIX}${code}`, JSON.stringify(snapshot));
  } catch {
    // ignore
  }
}

export function loadMultiplayerPlayerLocal(roomCode: string): SavedGameSnapshot | null {
  const code = roomCode.trim().toUpperCase();
  if (!code) return null;
  try {
    const raw = window.localStorage.getItem(`${MP_SAVE_PREFIX}${code}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedGameSnapshot;
    if (!parsed || parsed.version !== 1 || !parsed.controlledCountry?.key) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function loadRememberedServers(): RememberedServer[] {
  try {
    const raw = window.localStorage.getItem(MP_SERVERS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as RememberedServer[];
    if (!Array.isArray(list)) return [];
    return list
      .filter((s) => s && typeof s.code === 'string' && s.code.length >= 4)
      .sort((a, b) => b.lastPlayedAt - a.lastPlayedAt)
      .slice(0, 20);
  } catch {
    return [];
  }
}

export function upsertRememberedServer(entry: RememberedServer): RememberedServer[] {
  const existing = loadRememberedServers().filter((s) => s.code !== entry.code);
  const next = [entry, ...existing].slice(0, 20);
  try {
    window.localStorage.setItem(MP_SERVERS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function removeRememberedServer(code: string): RememberedServer[] {
  const next = loadRememberedServers().filter((s) => s.code !== code.toUpperCase());
  try {
    window.localStorage.setItem(MP_SERVERS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// ============================================================================
// FIRESTORE CLOUD SYNC (When Google Account is Signed In)
// ============================================================================

export async function saveSingleplayerCloud(save: SavedGameSnapshot): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `users/${user.uid}/saves/singleplayer`;
  const ref = doc(db, 'users', user.uid, 'saves', 'singleplayer');
  const common = {
    countryKey: String(save.controlledCountry.key).slice(0, 40) || 'unknown',
    countryName: String(save.controlledCountry.meta.nameAz || save.controlledCountry.key).slice(0, 80) || 'Dövlət',
    dayCount: Math.round(clampNum(save.dayCount, 1, 100000, 1)),
    liveEconomy: clampNum(save.liveEconomy, 0, 1e12, 0),
    rawMaterials: clampNum(save.rawMaterials, 0, 1e8, 0),
    livePopulationM: clampNum(save.livePopulationM, 0, 10000, 0),
    inflationPressure: clampNum(save.inflationPressure, 0, 100, 0),
    peaceWelfarePenalty: clampNum(save.peaceWelfarePenalty, 0, 100, 0),
    allyAidCooldownUntil: clampNum(save.allyAidCooldownUntil, 0, 9999999999999, 0),
    snapshot: buildCompactSnapshotMap(save),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadSingleplayerCloud(): Promise<SavedGameSnapshot | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const path = `users/${user.uid}/saves/singleplayer`;
  const ref = doc(db, 'users', user.uid, 'saves', 'singleplayer');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) return null;
    return hydrateSnapshotFromDoc(snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function clearSingleplayerCloud(): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `users/${user.uid}/saves/singleplayer`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'saves', 'singleplayer'));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveMultiplayerPlayerCloud(
  roomCode: string,
  serverName: string,
  hostName: string,
  save: SavedGameSnapshot
): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const code = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code.length < 4) return;
  const path = `users/${user.uid}/mpSaves/${code}`;
  const ref = doc(db, 'users', user.uid, 'mpSaves', code);
  const common = {
    serverName: String(serverName || `Server ${code}`).trim().slice(0, 48) || `Server ${code}`,
    hostName: String(hostName || 'Hökmdar').trim().slice(0, 32) || 'Hökmdar',
    countryKey: String(save.controlledCountry.key).slice(0, 40) || 'unknown',
    countryName: String(save.controlledCountry.meta.nameAz || save.controlledCountry.key).slice(0, 80) || 'Dövlət',
    dayCount: Math.round(clampNum(save.dayCount, 1, 100000, 1)),
    liveEconomy: clampNum(save.liveEconomy, 0, 1e12, 0),
    rawMaterials: clampNum(save.rawMaterials, 0, 1e8, 0),
    livePopulationM: clampNum(save.livePopulationM, 0, 10000, 0),
    inflationPressure: clampNum(save.inflationPressure, 0, 100, 0),
    peaceWelfarePenalty: clampNum(save.peaceWelfarePenalty, 0, 100, 0),
    allyAidCooldownUntil: clampNum(save.allyAidCooldownUntil, 0, 9999999999999, 0),
    snapshot: buildCompactSnapshotMap(save),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        ownerId: user.uid,
        roomCode: code,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function loadMultiplayerPlayerCloud(
  roomCode: string
): Promise<SavedGameSnapshot | null> {
  const user = auth.currentUser;
  if (!user) return null;
  const code = roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code.length < 4) return null;
  const path = `users/${user.uid}/mpSaves/${code}`;
  try {
    const snap = await getDoc(doc(db, 'users', user.uid, 'mpSaves', code));
    if (!snap.exists()) return null;
    return hydrateSnapshotFromDoc(snap.data() as Record<string, unknown>);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function upsertCloudMpServer(params: {
  roomCode: string;
  serverName: string;
  hostName: string;
  phase: 'lobby' | 'playing';
  isPublished: boolean;
  playerCount: number;
  onlineCount: number;
  countryKey: string;
  countryName: string;
  dayCount: number;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const code = params.roomCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  if (code.length < 4) return;
  const path = `mpServers/${code}`;
  const ref = doc(db, 'mpServers', code);
  const common = {
    serverName: String(params.serverName || `Server ${code}`).trim().slice(0, 48) || `Server ${code}`,
    hostName: String(params.hostName || 'Hökmdar').trim().slice(0, 32) || 'Hökmdar',
    phase: params.phase === 'playing' ? 'playing' : 'lobby',
    isPublished: Boolean(params.isPublished),
    playerCount: Math.round(clampNum(params.playerCount, 0, 8, 1)),
    onlineCount: Math.round(clampNum(params.onlineCount, 0, 8, 1)),
    countryKey: String(params.countryKey || '').slice(0, 40),
    countryName: String(params.countryName || '').slice(0, 80),
    dayCount: Math.round(clampNum(params.dayCount, 1, 100000, 1)),
    updatedAt: serverTimestamp(),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      const data = existing.data();
      if (data.ownerId !== user.uid) return; // Never overwrite someone else's server record
      await updateDoc(ref, common);
    } else {
      await setDoc(ref, {
        roomCode: code,
        ownerId: user.uid,
        ...common,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function listCloudPublishedServers(): Promise<CloudMpServerEntry[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'mpServers';
  try {
    const q = query(
      collection(db, path),
      where('isPublished', '==', true),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudMpServerEntry);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listCloudMyServers(): Promise<CloudMpServerEntry[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const path = 'mpServers';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', user.uid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as CloudMpServerEntry);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}
