export interface MpPlayer {
  id: string;
  name: string;
  countryKey: string | null;
  countryName: string | null;
  economy: number;
  welfare: number;
  power: number;
  shipsLevel: number;
  online: boolean;
}

export interface MpWar {
  id: string;
  attackerKey: string;
  defenderKey: string;
  attackerId: string;
  defenderId: string;
  isNeighbor: boolean;
  frontProgress: number; // positive = attacker advancing, negative = defender advancing
  startedAt: number;
}

export interface MpOccupied {
  loserKey: string;
  winnerKey: string;
  winnerColor: string;
  since: number;
  capturePct: number;
}

export interface MpPeaceOffer {
  id: string;
  warId: string;
  fromPlayerId: string;
  fromCountryKey: string;
  toPlayerId: string;
  toCountryKey: string;
  moneyM: number; // positive = sender receives money from recipient
  landPct: number; // positive = sender takes land from recipient
  createdAt: number;
}

export interface MpExpedition {
  id: string;
  playerId: string;
  countryKey: string;
  countryName: string;
  color: string;
  startX: number; // map space 0..1440
  startY: number; // map space 0..790
  targetX: number; // map space 0..1440
  targetY: number; // map space 0..790
  shipsLevel: number;
  startedAt: number;
  endsAt: number;
}

export interface MpDiscoveredZone {
  id: string;
  ownerPlayerId: string;
  ownerCountryKey: string;
  ownerCountryName: string;
  color: string;
  x: number; // map space 0..1440
  y: number; // map space 0..790
  discoveredAt: number;
}

export interface MpEvent {
  id: string;
  text: string;
  kind: 'info' | 'war' | 'peace' | 'attack' | 'explore';
  at: number;
}

export interface MpRoomSnapshot {
  code: string;
  serverName: string;
  hostId: string;
  hostName: string;
  phase: 'lobby' | 'playing';
  isPublished: boolean;
  createdAt: number;
  updatedAt: number;
  players: MpPlayer[];
  wars: MpWar[];
  occupiedTerritories: MpOccupied[];
  peaceOffers: MpPeaceOffer[];
  expeditions: MpExpedition[];
  discoveredZones: MpDiscoveredZone[];
  events: MpEvent[];
}

export interface MpRoomDirectoryEntry {
  code: string;
  serverName: string;
  hostId: string;
  hostName: string;
  phase: 'lobby' | 'playing';
  isPublished: boolean;
  playerCount: number;
  onlineCount: number;
  memberIds: string[];
  countries: Array<{ key: string; name: string }>;
  createdAt: number;
  updatedAt: number;
  lastActiveAt: number;
}
