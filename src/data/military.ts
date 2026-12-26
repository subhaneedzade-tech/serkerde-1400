export type EquipmentId = 'tank' | 'artillery' | 'fighter' | 'drone' | 'airDefense';
export type NavalId = 'patrol' | 'frigate' | 'submarine' | 'carrier';

export interface MilitaryUnitDef<T extends string = string> {
  id: T;
  name: string;
  description: string;
  cost: number; // gold florins / ducats (game internal scale)
  powerGain: number;
  batchSize: number;
}

export interface MilitaryState {
  soldiers: number;       // Piyada / Oxatanlar
  universities: number;   // Mədrəsə / Hərbi məktəb
  equipment: Record<EquipmentId, number>;
  naval: Record<NavalId, number>;
}

export const TRAINING_DURATION_MS = 6 * 60 * 1000; // 6 dəqiqə
export const TRAINING_BATCH_SIZE = 100; // +100 nəfər

export interface TrainingJob {
  id: string;
  target: 'soldiers' | EquipmentId;
  label: string;
  amount: number;
  startedAt: number;
  endsAt: number;
}

// Keys preserved internally for clean state wiring; all names & balance are 1400 AD medieval
export const EQUIPMENT_DEFS: MilitaryUnitDef<EquipmentId>[] = [
  {
    id: 'tank',
    name: 'Ağır süvari (Cəngavər)',
    description: 'Zirehli atlı hücum dəstəsi',
    cost: 420,
    powerGain: 20,
    batchSize: 100,
  },
  {
    id: 'artillery',
    name: 'Mancanaq',
    description: 'Qala divarlarını dağıdan mühasirə silahı',
    cost: 340,
    powerGain: 15,
    batchSize: 10,
  },
  {
    id: 'drone',
    name: 'Oxatan korpusu',
    description: 'Yüngül kəşfiyyat və ox yağışı dəstəsi',
    cost: 290,
    powerGain: 14,
    batchSize: 150,
  },
  {
    id: 'airDefense',
    name: 'Qala divarı və bürc',
    description: 'Mühasirəyə davamlı daş istehkam',
    cost: 580,
    powerGain: 24,
    batchSize: 2,
  },
  {
    id: 'fighter',
    name: 'İlk barıt topları',
    description: '1400-cü ilin qorxunc mühasirə bombarda topları',
    cost: 920,
    powerGain: 38,
    batchSize: 4,
  },
];

export const NAVAL_DEFS: MilitaryUnitDef<NavalId>[] = [
  {
    id: 'patrol',
    name: 'Qalera',
    description: 'Aralıq və Xəzər sahil keşik gəmisi',
    cost: 420,
    powerGain: 16,
    batchSize: 2,
  },
  {
    id: 'frigate',
    name: 'Karavela',
    description: 'Uzaq səfər və ticarət-müharibə gəmisi',
    cost: 980,
    powerGain: 38,
    batchSize: 1,
  },
  {
    id: 'submarine',
    name: 'Ticarət gəmisi (Koq)',
    description: 'Əsgər və təchizat daşıyan ağır koq',
    cost: 1250,
    powerGain: 48,
    batchSize: 1,
  },
  {
    id: 'carrier',
    name: 'Böyük döyüş gəmisi',
    description: 'Donanmanın toplu bayraqdar gəmisi',
    cost: 2800,
    powerGain: 110,
    batchSize: 1,
  },
];

export const SOLDIER_RECRUIT_OPTIONS = [
  { count: 1000, cost: 220, label: '+1 000 piyada' },
  { count: 3000, cost: 600, label: '+3 000 piyada' },
  { count: 8000, cost: 1450, label: '+8 000 piyada' },
];

export function getUniversityCost(currentCount: number): number {
  return Math.round(1400 * (1 + currentCount * 0.35));
}

export function computeMilitaryPower(state: MilitaryState): number {
  const soldierPower = state.soldiers / 90;
  let equipPower = 0;
  for (const def of EQUIPMENT_DEFS) {
    equipPower += (state.equipment[def.id] / def.batchSize) * def.powerGain;
  }
  let navalPower = 0;
  for (const def of NAVAL_DEFS) {
    navalPower += (state.naval[def.id] / def.batchSize) * def.powerGain;
  }
  const academyMultiplier = 1 + state.universities * 0.08;
  return Math.round((soldierPower + equipPower + navalPower) * academyMultiplier);
}

export function createInitialMilitaryState(economy: number, key: string): MilitaryState {
  const presets: Record<string, Partial<MilitaryState>> = {
    '031': {
      soldiers: 18000,
      universities: 2,
      equipment: { tank: 3200, artillery: 38, fighter: 6, drone: 4200, airDefense: 14 },
      naval: { patrol: 10, frigate: 2, submarine: 2, carrier: 0 },
    },
    '860': {
      soldiers: 85000,
      universities: 5,
      equipment: { tank: 24000, artillery: 160, fighter: 18, drone: 18000, airDefense: 32 },
      naval: { patrol: 4, frigate: 0, submarine: 0, carrier: 0 },
    },
    '792': {
      soldiers: 68000,
      universities: 4,
      equipment: { tank: 16000, artillery: 140, fighter: 24, drone: 14000, airDefense: 28 },
      naval: { patrol: 24, frigate: 10, submarine: 6, carrier: 1 },
    },
    '818': {
      soldiers: 46000,
      universities: 4,
      equipment: { tank: 11000, artillery: 90, fighter: 14, drone: 10000, airDefense: 22 },
      naval: { patrol: 18, frigate: 8, submarine: 4, carrier: 1 },
    },
    '156': {
      soldiers: 120000,
      universities: 6,
      equipment: { tank: 18000, artillery: 220, fighter: 42, drone: 24000, airDefense: 48 },
      naval: { patrol: 36, frigate: 20, submarine: 14, carrier: 3 },
    },
    '250': {
      soldiers: 52000,
      universities: 4,
      equipment: { tank: 9500, artillery: 95, fighter: 18, drone: 9000, airDefense: 26 },
      naval: { patrol: 14, frigate: 8, submarine: 6, carrier: 1 },
    },
    '826': {
      soldiers: 38000,
      universities: 3,
      equipment: { tank: 6800, artillery: 70, fighter: 16, drone: 14000, airDefense: 22 },
      naval: { patrol: 20, frigate: 12, submarine: 8, carrier: 1 },
    },
    '276': {
      soldiers: 44000,
      universities: 4,
      equipment: { tank: 8200, artillery: 85, fighter: 16, drone: 7800, airDefense: 30 },
      naval: { patrol: 8, frigate: 4, submarine: 4, carrier: 0 },
    },
    '380': {
      soldiers: 26000,
      universities: 4,
      equipment: { tank: 3800, artillery: 60, fighter: 20, drone: 4800, airDefense: 24 },
      naval: { patrol: 32, frigate: 18, submarine: 14, carrier: 2 },
    },
    '616': {
      soldiers: 42000,
      universities: 2,
      equipment: { tank: 9200, artillery: 65, fighter: 10, drone: 8500, airDefense: 18 },
      naval: { patrol: 4, frigate: 2, submarine: 0, carrier: 0 },
    },
    '398': {
      soldiers: 48000,
      universities: 1,
      equipment: { tank: 14000, artillery: 45, fighter: 4, drone: 16000, airDefense: 10 },
      naval: { patrol: 2, frigate: 0, submarine: 0, carrier: 0 },
    },
    '643': {
      soldiers: 34000,
      universities: 2,
      equipment: { tank: 6500, artillery: 50, fighter: 8, drone: 6000, airDefense: 14 },
      naval: { patrol: 4, frigate: 0, submarine: 0, carrier: 0 },
    },
    '356': {
      soldiers: 64000,
      universities: 3,
      equipment: { tank: 11000, artillery: 110, fighter: 16, drone: 14000, airDefense: 24 },
      naval: { patrol: 12, frigate: 6, submarine: 4, carrier: 0 },
    },
    '392': {
      soldiers: 42000,
      universities: 3,
      equipment: { tank: 6200, artillery: 40, fighter: 6, drone: 9200, airDefense: 20 },
      naval: { patrol: 16, frigate: 6, submarine: 4, carrier: 0 },
    },
    '466': {
      soldiers: 32000,
      universities: 2,
      equipment: { tank: 7500, artillery: 30, fighter: 0, drone: 8000, airDefense: 12 },
      naval: { patrol: 4, frigate: 0, submarine: 0, carrier: 0 },
    },
  };

  if (presets[key]) {
    const p = presets[key];
    return {
      soldiers: p.soldiers ?? 12000,
      universities: p.universities ?? 1,
      equipment: p.equipment ?? { tank: 1800, artillery: 18, fighter: 2, drone: 2400, airDefense: 8 },
      naval: p.naval ?? { patrol: 4, frigate: 0, submarine: 0, carrier: 0 },
    };
  }

  const tier = Math.max(0.25, Math.min(5, Math.sqrt(economy / 30000)));
  return {
    soldiers: Math.round((6000 + tier * 14000) / 500) * 500,
    universities: Math.max(1, Math.min(4, Math.floor(tier * 1.1))),
    equipment: {
      tank: Math.round(tier * 1800),
      artillery: Math.round(tier * 24),
      fighter: Math.round(tier * 3),
      drone: Math.round(tier * 2400),
      airDefense: Math.round(tier * 6),
    },
    naval: {
      patrol: Math.round(tier * 4),
      frigate: tier > 1.2 ? Math.floor(tier * 1.6) : 0,
      submarine: tier > 1.8 ? Math.floor(tier * 1.1) : 0,
      carrier: 0,
    },
  };
}

export function formatCount(value: number): string {
  return value.toLocaleString('az-AZ').replace(/,/g, ' ');
}

export function formatPopulation(millions: number): string {
  if (millions >= 1000) {
    return `${(millions / 1000).toFixed(2)} mlrd`;
  }
  if (millions >= 1) {
    return `${millions.toFixed(1)} mln`;
  }
  return `${Math.round(millions * 1000)} min`;
}
