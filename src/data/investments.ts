export type InvestmentId =
  | 'schools'
  | 'mines'
  | 'farms'
  | 'canals'
  | 'silk'
  | 'hospitals'
  | 'roads'
  | 'ships';

export interface InvestmentDef {
  id: InvestmentId;
  name: string;
  description: string;
  costRatio: number; // fraction of baseEconomy for level 1
  welfareGain: number; // permanent welfare bonus per level
  incomeBoostRatio: number; // fraction of baseEconomy added per econ tick
  rawBonus?: number; // raw materials gained per tick
  inflationRelief?: number; // reduces inflation pressure per level
  maxLevel: number | null; // null = unlimited upgrades
}

export interface InvestmentState {
  levels: Record<InvestmentId, number>;
  totalWelfareBonus: number;
  totalIncomeBoost: number;
  totalRawBonus: number;
  totalInflationRelief: number;
}

export const SHIPS_MAX_LEVEL = 15;

export const INVESTMENT_DEFS: InvestmentDef[] = [
  {
    id: 'ships',
    name: 'Gəmi və kəşfiyyat',
    description:
      'Kəşf olunmamış torpaqlara donanma göndərir. Səv. 1-də 4 saat, hər səviyyədə 15 dəq sürətlənir',
    costRatio: 0.06,
    welfareGain: 1,
    incomeBoostRatio: 0.00028,
    maxLevel: SHIPS_MAX_LEVEL,
  },
  {
    id: 'schools',
    name: 'Məktəblər və mədrəsələr',
    description: 'Elm, savad və sənətkarlıq ocaqları — xalqın rifahı və gəliri artır',
    costRatio: 0.04,
    welfareGain: 2,
    incomeBoostRatio: 0.00022,
    maxLevel: null,
  },
  {
    id: 'mines',
    name: 'Gümüş və dəmir mədənləri',
    description: 'Xəzinəyə bol qızıl, gümüş və silah üçün dəmir xammalı gətirir',
    costRatio: 0.055,
    welfareGain: 1,
    incomeBoostRatio: 0.00038,
    rawBonus: 5,
    maxLevel: null,
  },
  {
    id: 'farms',
    name: 'Əkin sahələri və bağlar',
    description: 'Bolluq, ucuz ərzaq və yüksək kənd təsərrüfatı gəliri yaradır',
    costRatio: 0.035,
    welfareGain: 2,
    incomeBoostRatio: 0.00024,
    inflationRelief: 0.25,
    maxLevel: null,
  },
  {
    id: 'canals',
    name: 'Su kanalları və kəhrizlər',
    description: 'Quraqlığı azaldır, torpaq məhsuldarlığını və xəzinə gəlirini yüksəldir',
    costRatio: 0.048,
    welfareGain: 2,
    incomeBoostRatio: 0.00026,
    inflationRelief: 0.2,
    maxLevel: null,
  },
  {
    id: 'silk',
    name: 'İpək və toxuculuq emalatxanaları',
    description: 'Karvan ticarəti üçün dəyərli parça və yüksək vergi gəliri yaradır',
    costRatio: 0.06,
    welfareGain: 1,
    incomeBoostRatio: 0.00034,
    rawBonus: 2,
    maxLevel: null,
  },
  {
    id: 'hospitals',
    name: 'Şəfahanalar (Xəstəxanalar)',
    description: 'Əhalinin sağlamlığını və dövlətə inamı gücləndirir',
    costRatio: 0.05,
    welfareGain: 3,
    incomeBoostRatio: 0.00014,
    maxLevel: null,
  },
  {
    id: 'roads',
    name: 'Yollar, körpülər və poçt',
    description: 'Şəhərləri birləşdirir, tacirlərin dövriyyəsini və rüsum gəlirini artırır',
    costRatio: 0.045,
    welfareGain: 1,
    incomeBoostRatio: 0.0003,
    inflationRelief: 0.15,
    maxLevel: null,
  },
];

export const INVESTMENT_MAP: Record<InvestmentId, InvestmentDef> = {
  ships: INVESTMENT_DEFS[0],
  schools: INVESTMENT_DEFS[1],
  mines: INVESTMENT_DEFS[2],
  farms: INVESTMENT_DEFS[3],
  canals: INVESTMENT_DEFS[4],
  silk: INVESTMENT_DEFS[5],
  hospitals: INVESTMENT_DEFS[6],
  roads: INVESTMENT_DEFS[7],
};

export function createInitialInvestmentState(): InvestmentState {
  return {
    levels: {
      ships: 0,
      schools: 0,
      mines: 0,
      farms: 0,
      canals: 0,
      silk: 0,
      hospitals: 0,
      roads: 0,
    },
    totalWelfareBonus: 0,
    totalIncomeBoost: 0,
    totalRawBonus: 0,
    totalInflationRelief: 0,
  };
}

export function getInvestmentCost(baseEconomy: number, def: InvestmentDef, currentLevel: number): number {
  // Smooth gentle scaling so unlimited investments stay rewarding yet balanced
  const scale = 1 + currentLevel * 0.18;
  return Math.max(200, Math.round(baseEconomy * def.costRatio * scale));
}

export function getInvestmentIncomeBoost(baseEconomy: number, def: InvestmentDef): number {
  return Math.max(6, Math.round(baseEconomy * def.incomeBoostRatio));
}

export function getTotalInvestmentLevels(state: InvestmentState): number {
  return Object.values(state.levels).reduce((sum, n) => sum + n, 0);
}

/**
 * Expedition duration in minutes for the given Ships & Exploration level:
 * Level 1 = 240 min (4 hours), each subsequent level reduces duration by 15 min.
 * Level 15 = 30 min.
 */
export function getExplorationDurationMinutes(shipsLevel: number): number {
  if (shipsLevel <= 1) return 240;
  const clamped = Math.min(SHIPS_MAX_LEVEL, shipsLevel);
  return Math.max(30, 240 - (clamped - 1) * 15);
}

export function getExplorationDurationMs(shipsLevel: number): number {
  return getExplorationDurationMinutes(shipsLevel) * 60 * 1000;
}

export function formatDurationAz(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours} saat ${mins} dəq` : `${hours} saat`;
  }
  if (mins > 0) {
    return `${mins} dəq ${String(secs).padStart(2, '0')} san`;
  }
  return `${secs} san`;
}
