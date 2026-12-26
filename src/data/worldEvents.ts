export interface ActiveWar {
  id: string;
  attackerKey: string;
  defenderKey: string;
  startedAt: number;
  durationMs: number;
  /** True if attacker and defender share a real land border (cavalry/infantry clash on border). False = sea/siege bombardment only. */
  isNeighbor: boolean;
  /** Frontline progress from -65 (defender pushes into attacker) to +65 (attacker pushes into defender). */
  frontProgress: number;
  attackerAidBonus: number;
  defenderAidBonus: number;
  attackerAllies: string[];
  defenderAllies: string[];
  lastEnemyStrikeType?: 'ground' | 'air' | 'missile' | 'naval';
  lastEnemyStrikeAt?: number;
  lastAllyStrikeKey?: string;
  lastAllyStrikeAt?: number;
  lastEnemyAllyStrikeKey?: string;
  lastEnemyAllyStrikeAt?: number;
  reportedMilestone: number;
  overflightGrantedToKey?: string;
  overflightTransitKey?: string;
}

export interface CountryWarWeariness {
  ecoLostPct: number;
  powerLostPct: number;
  inflationAdded: number;
  popLostPct: number;
}

export interface OccupiedTerritory {
  loserKey: string;
  winnerKey: string;
  winnerColor: string;
  since: number;
  capturePct?: number;
}

export interface OverflightRequest {
  id: string;
  warId: string;
  requesterKey: string;
  targetKey: string;
}

export type WarAidType = 'finance' | 'army' | 'resources';

export interface WarAidDef {
  id: WarAidType;
  label: string;
  shortDesc: string;
  economyCost: number;
  soldierCost: number;
  warPowerBoost: number;
  relationGain: number;
}

export const WAR_AID_DEFS: WarAidDef[] = [
  {
    id: 'finance',
    label: 'Qızıl yardımı',
    shortDesc: 'Xəzinədən 1.2K qızıl dəstək',
    economyCost: 1200,
    soldierCost: 0,
    warPowerBoost: 140,
    relationGain: 2,
  },
  {
    id: 'army',
    label: 'Qoşun yardımı',
    shortDesc: '1 500 piyada göndər',
    economyCost: 0,
    soldierCost: 1500,
    warPowerBoost: 360,
    relationGain: 4,
  },
  {
    id: 'resources',
    label: 'Ərzaq və silah yardımı',
    shortDesc: 'Taxıl, at və zireh (600 qızıl)',
    economyCost: 600,
    soldierCost: 0,
    warPowerBoost: 100,
    relationGain: 1,
  },
];

export type RelationAgreementId =
  | 'trade'
  | 'military'
  | 'diplomatic'
  | 'energy'
  | 'tech'
  | 'nonaggression';

export interface RelationAgreementDef {
  id: RelationAgreementId;
  label: string;
  shortLabel: string;
  shortDesc: string;
  economyCost: number;
  relationGain: number;
}

export const RELATION_AGREEMENT_DEFS: RelationAgreementDef[] = [
  {
    id: 'diplomatic',
    label: 'Elçilik və məktublaşma',
    shortLabel: 'Elçilik',
    shortDesc: 'Saraylararası daimi elçi mübadiləsi',
    economyCost: 150,
    relationGain: 5,
  },
  {
    id: 'trade',
    label: 'Karvan ticarət sazişi',
    shortLabel: 'Karvan',
    shortDesc: 'Gömrük güzəşti və mal mübadiləsi',
    economyCost: 250,
    relationGain: 6,
  },
  {
    id: 'energy',
    label: 'Xammal və duz müqaviləsi',
    shortLabel: 'Xammal',
    shortDesc: 'Dəmir, duz, taxıl və ipək axını',
    economyCost: 460,
    relationGain: 7,
  },
  {
    id: 'tech',
    label: 'Mədrəsə və elm mübadiləsi',
    shortLabel: 'Elm',
    shortDesc: 'Alimlər, əlyazmalar və sənətkarlıq',
    economyCost: 360,
    relationGain: 6,
  },
  {
    id: 'nonaggression',
    label: 'Sülh və andlı pakt',
    shortLabel: 'Sülh paktı',
    shortDesc: 'Qarşılıqlı hücum etməmə zəmanəti',
    economyCost: 200,
    relationGain: 8,
  },
  {
    id: 'military',
    label: 'Hərbi ittifaq fərmanı',
    shortLabel: 'İttifaq',
    shortDesc: 'Birgə səfər və qala müdafiəsi',
    economyCost: 750,
    relationGain: 9,
  },
];

export const RELATION_AGREEMENT_MAP = new Map<RelationAgreementId, RelationAgreementDef>(
  RELATION_AGREEMENT_DEFS.map((d) => [d.id, d])
);

export const GLOBAL_DIPLOMACY_PAIRS: Array<[string, string]> = [
  ['031', '860'], // Şirvanşahlar - Teymurilər
  ['818', '380'], // Məmlüklər - Venesiya
  ['826', '620'], // İngiltərə - Portuqaliya
  ['616', '440'], // Polşa - Litva
  ['208', '752'], // Kalmariya İttifaqı
  ['156', '410'], // Min - Coson
  ['156', '458'], // Min - Malakka
  ['466', '504'], // Mali - Mərinilər
  ['300', '380'], // Bizans - Venesiya
  ['276', '040'], // Müqəddəs Roma - Avstriya
  ['250', '724'], // Fransa - Kastiliya
  ['356', '050'], // Dehli - Benqal
  ['031', '268'], // Şirvanşahlar - Gürcüstan
  ['792', '688'], // Osmanlı - Serbiya
  ['643', '440'], // Moskva - Litva
  ['484', '320'], // Aztek - Mayya
];

// Authentic Year 1400 historical rivalry & war pairs
export const WAR_CANDIDATE_PAIRS: Array<[string, string]> = [
  ['860', '792'], // Teymurilər - Osmanlı (1402 Ankara döyüşü ərəfəsi)
  ['860', '818'], // Teymurilər - Məmlüklər (1400 Şam yürüşü)
  ['826', '250'], // İngiltərə - Fransa (Yüzillik müharibə)
  ['398', '643'], // Qızıl Orda - Moskva
  ['616', '428'], // Polşa-Litva - Tevton Ordeni
  ['792', '300'], // Osmanlı - Bizans (Konstantinopol mühasirəsi)
  ['792', '348'], // Osmanlı - Macarıstan
  ['860', '356'], // Teymurilər - Dehli
  ['860', '368'], // Teymurilər - Cəlairilər / Qara Qoyunlu
  ['156', '496'], // Min - Şimali Yuan
  ['156', '704'], // Min - Dai Vyet
  ['504', '012'], // Mərinilər - Zəyanilər
  ['818', '231'], // Məmlüklər - Efiopiya
  ['380', '792'], // Venesiya - Osmanlı
  ['276', '203'], // Müqəddəs Roma - Bohemiya
  ['724', '620'], // Kastiliya - Portuqaliya
  ['484', '320'], // Aztek - Mayya
  ['604', '218'], // İnka - Kitu
];

export const DIPLOMACY_TEMPLATES: Array<(a: string, b: string) => { headline: string; body: string }> = [
  (a, b) => ({
    headline: `${a} ${b} sarayına rəsmi elçilik göndərdi`,
    body: `${a} və ${b} hökmdarları qarşılıqlı dostluq və karvanların təhlükəsizliyi barədə fərman imzaladı.`,
  }),
  (a, b) => ({
    headline: `${a} və ${b} arasında yeni İpək Yolu sazişi bağlandı`,
    body: `Tacirlərə gömrük güzəşti verildi, duz, ipək və ədviyyat ticarəti genişləndi.`,
  }),
  (a, b) => ({
    headline: `${a} nümayəndələri ${b} paytaxtında divan görüşü keçirdi`,
    body: `Görüş zamanı sərhəd qalaları, ticarət limanları və regional sülh müzakirə olundu.`,
  }),
  (a, b) => ({
    headline: `${a} ${b} ilə andlı tərəfdaşlıq elan etdi`,
    body: `Tərəflər sənətkarlıq, mədrəsə elmləri və müdafiə işlərində birgə hərəkət edəcək.`,
  }),
  (a, b) => ({
    headline: `${a}–${b} qurultayında mühüm fərmanlar qəbul edildi`,
    body: `İki dövlət sərhəd bazarlarını genişləndirərək əmin-amanlıq zəmanəti verdi.`,
  }),
];

export function pickRandomDiplomacyPair(): [string, string] {
  return GLOBAL_DIPLOMACY_PAIRS[Math.floor(Math.random() * GLOBAL_DIPLOMACY_PAIRS.length)];
}

export function pickAutonomousWarPair(
  playerKey: string,
  activeWars: ActiveWar[],
  excludedKeys?: Set<string>
): [string, string] | null {
  const busy = new Set<string>();
  for (const w of activeWars) {
    busy.add(w.attackerKey);
    busy.add(w.defenderKey);
  }
  if (excludedKeys) {
    for (const k of excludedKeys) busy.add(k);
  }
  const available = WAR_CANDIDATE_PAIRS.filter(
    ([a, b]) => a !== playerKey && b !== playerKey && !busy.has(a) && !busy.has(b)
  );
  if (available.length === 0) return null;
  const chosen = available[Math.floor(Math.random() * available.length)];
  return Math.random() < 0.5 ? [chosen[0], chosen[1]] : [chosen[1], chosen[0]];
}

export type WarAttackMethodId = 'infantry' | 'tank' | 'air' | 'missile';

export interface WarAttackDef {
  id: WarAttackMethodId;
  label: string;
  shortDesc: string;
  economyCost: number;
  soldierCost: number;
  frontPush: number;
  requiresNeighbor?: boolean;
}

export const WAR_ATTACK_DEFS: WarAttackDef[] = [
  {
    id: 'infantry',
    label: 'Piyada yürüşü',
    shortDesc: '1 200 piyada · 220 qızıl',
    economyCost: 220,
    soldierCost: 1200,
    frontPush: 1.5,
  },
  {
    id: 'tank',
    label: 'Süvari basqını',
    shortDesc: '700 cəngavər/atlı · 520 qızıl',
    economyCost: 520,
    soldierCost: 700,
    frontPush: 2.5,
  },
  {
    id: 'air',
    label: 'Mancanaq mühasirəsi',
    shortDesc: '200 mühasirəçi · 780 qızıl',
    economyCost: 780,
    soldierCost: 200,
    frontPush: 3.0,
  },
  {
    id: 'missile',
    label: 'Barıt topu atəşi',
    shortDesc: 'Sərfiyyat: 1.1K qızıl',
    economyCost: 1100,
    soldierCost: 0,
    frontPush: 4.0,
  },
];

export interface TradeRoute {
  id: string;
  partnerKey: string;
  establishedAt: number;
  rawBoost: number;
  incomePerTick: number;
  currencyBoost: number;
}

const KNOWN_BASE_CURRENCY_GOLD: Record<string, number> = {
  '380': 1.0,  // Venesiya dukatı (etalon)
  '031': 0.72, // Şirvan dirhəmi / şahısı
  '860': 0.88, // Teymuri dinarı
  '792': 0.84, // Osmanlı akçəsi / sultanisi
  '818': 0.86, // Məmlük dinarı
  '156': 0.92, // Min gümüş taeli
  '250': 0.85, // Fransa eküsü
  '826': 0.89, // İngiltərə noblu
  '276': 0.82, // Reyn quldeni
  '300': 0.76, // Bizans hiperperonu
  '724': 0.80, // Kastiliya maravedisi
  '620': 0.74, // Portuqal realı
  '616': 0.68, // Polşa qroşu
  '398': 0.64, // Qızıl Orda dirhəmi
  '643': 0.58, // Moskva dənqəsi
  '356': 0.78, // Dehli tankası
  '466': 0.95, // Mali qızıl mitqalı
  '392': 0.70, // Yapon monu
};

export function getBaseCurrencyValue(countryKey: string, welfare: number): number {
  const known = KNOWN_BASE_CURRENCY_GOLD[countryKey];
  if (known !== undefined) return known;
  const ratio = Math.max(0, Math.min(1, welfare / 100));
  return Math.round((0.25 + ratio * 0.62) * 100) / 100;
}

export const SUMMIT_CITIES: string[] = [
  'Səmərqənd',
  'Bursa',
  'Şamaxı',
  'Bakı',
  'Konstantinopol',
  'Krakov',
  'Vyana',
  'Venesiya',
  'Qahirə',
];

export function pickSummitCity(excludeNames: string[] = []): string {
  const pool = SUMMIT_CITIES.filter((c) => !excludeNames.includes(c));
  const list = pool.length > 0 ? pool : SUMMIT_CITIES;
  return list[Math.floor(Math.random() * list.length)];
}

export interface PeaceNegotiationResponse {
  accepted: boolean;
  mood: 'calm' | 'firm' | 'angry' | 'conciliatory';
  message: string;
  counterMoneyM: number;
  counterLandPct: number;
  source: 'ai' | 'simulation';
}
