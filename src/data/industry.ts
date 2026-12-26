export type FacilityTypeId =
  | 'factory'
  | 'plant'
  | 'complex'
  | 'industrial_center'
  | 'oil_pipeline';

export interface FacilityDef {
  id: FacilityTypeId;
  name: string;
  description: string;
  costRatio: number;
  buildSeconds: number;
  unemploymentDrop: number;
  welfareGain: number;
  incomeBoostRatio: number;
  rawBoostPerTick?: number;
  requiresSeaAccess?: boolean;
}

export interface ConstructionJob {
  id: string;
  typeId: FacilityTypeId;
  startedAt: number;
  durationMs: number;
}

export interface IndustryState {
  counts: Record<FacilityTypeId, number>;
  queue: ConstructionJob[];
  totalWelfareBonus: number;
  totalUnemploymentDrop: number;
  totalIncomeBoost: number;
}

// Keys kept internally for seamless wiring; all titles and flavor are authentic 1400 AD medieval buildings
export const FACILITY_DEFS: FacilityDef[] = [
  {
    id: 'industrial_center',
    name: 'Karvansara',
    description: 'Böyük İpək Yolu ticarət və tacir qonaq evi',
    costRatio: 0.055,
    buildSeconds: 12,
    unemploymentDrop: 1.0,
    welfareGain: 1,
    incomeBoostRatio: 0.00018,
  },
  {
    id: 'oil_pipeline',
    name: 'Tərsanə (Liman)',
    description: 'Dəniz sahilində gəmiqayırma və ticarət limanı',
    costRatio: 0.075,
    buildSeconds: 14,
    unemploymentDrop: 0.7,
    welfareGain: 1,
    incomeBoostRatio: 0.00024,
    rawBoostPerTick: 4,
    requiresSeaAccess: true,
  },
  {
    id: 'factory',
    name: 'Dəmirçixana',
    description: 'Silah, zireh və kənd təsərrüfatı alətləri emalatxanası',
    costRatio: 0.045,
    buildSeconds: 10,
    unemploymentDrop: 0.8,
    welfareGain: 1,
    incomeBoostRatio: 0.00013,
  },
  {
    id: 'plant',
    name: 'Dəyirman və Taxıl anbarı',
    description: 'Su dəyirmanı və ehtiyat ərzaq mərkəzi',
    costRatio: 0.085,
    buildSeconds: 16,
    unemploymentDrop: 1.4,
    welfareGain: 2,
    incomeBoostRatio: 0.00026,
  },
  {
    id: 'complex',
    name: 'Bazar meydanı (Rəstə)',
    description: 'Şəhərin ən iri sənətkarlıq və ticarət kompleksi',
    costRatio: 0.145,
    buildSeconds: 22,
    unemploymentDrop: 2.2,
    welfareGain: 3,
    incomeBoostRatio: 0.00044,
  },
];

export const FACILITY_MAP: Record<FacilityTypeId, FacilityDef> = {
  industrial_center: FACILITY_DEFS[0],
  oil_pipeline: FACILITY_DEFS[1],
  factory: FACILITY_DEFS[2],
  plant: FACILITY_DEFS[3],
  complex: FACILITY_DEFS[4],
};

export function createInitialIndustryState(): IndustryState {
  return {
    counts: {
      industrial_center: 0,
      oil_pipeline: 0,
      factory: 0,
      plant: 0,
      complex: 0,
    },
    queue: [],
    totalWelfareBonus: 0,
    totalUnemploymentDrop: 0,
    totalIncomeBoost: 0,
  };
}

export function getFacilityCost(baseEconomy: number, def: FacilityDef, ownedCount: number): number {
  const scale = 1 + ownedCount * 0.12;
  return Math.max(250, Math.round(baseEconomy * def.costRatio * scale));
}

export function getFacilityIncomeBoost(baseEconomy: number, def: FacilityDef): number {
  return Math.max(5, Math.round(baseEconomy * def.incomeBoostRatio));
}

export function computeBaseUnemployment(baseWelfare: number, key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i += 1) {
    h = (h * 31 + key.charCodeAt(i)) | 0;
  }
  const jitter = (Math.abs(h) % 24) / 10;
  const base = 22 - baseWelfare * 0.2 + jitter;
  return Math.round(Math.max(2.6, Math.min(24.5, base)) * 10) / 10;
}

export function computeBaseInflation(baseWelfare: number, key: string): number {
  let h = 7;
  for (let i = 0; i < key.length; i += 1) {
    h = (h * 37 + key.charCodeAt(i)) | 0;
  }
  const jitter = (Math.abs(h) % 18) / 10;
  const base = 13.5 - baseWelfare * 0.115 + jitter;
  return Math.round(Math.max(1.8, Math.min(14.5, base)) * 10) / 10;
}

export function computeInflationSpike(spentAmount: number, economyBefore: number): number {
  if (spentAmount <= 0 || economyBefore <= 0) return 0;
  const ratio = spentAmount / economyBefore;
  const spike = ratio * 22 + (ratio > 0.15 ? (ratio - 0.15) * 18 : 0);
  return Math.round(Math.max(0.4, Math.min(12, spike)) * 10) / 10;
}

export function computeInflationWelfarePenalty(effectiveInflation: number, baseInflation: number): number {
  const excess = Math.max(0, effectiveInflation - Math.max(baseInflation, 4.5));
  if (excess <= 0.4) return 0;
  return Math.min(45, Math.round(excess * 1.45));
}

export function computeIncomePerTick(
  baseEconomy: number,
  totalTaxSum: number,
  baselineTaxSum: number,
  industryIncomeBoost: number
): number {
  const basePassive = Math.max(2, baseEconomy * 0.00014);
  const taxFactor = 0.4 + (totalTaxSum / Math.max(1, baselineTaxSum)) * 0.6;
  const cappedFactor = Math.min(2.3, Math.max(0.3, taxFactor));
  return Math.max(1, Math.round(basePassive * cappedFactor + industryIncomeBoost));
}
