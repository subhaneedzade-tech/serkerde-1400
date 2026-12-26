export interface TaxItem {
  id: string;
  name: string;
  rate: number; // 0 to 40 (%)
  isCustom?: boolean;
}

export interface TaxConfig {
  utilities: TaxItem[];
  customTaxes: TaxItem[];
}

export const DEFAULT_UTILITIES: TaxItem[] = [
  { id: 'land', name: 'Torpaq vergisi (Xərac)', rate: 10 },
  { id: 'water', name: 'Suvarma və arx haqqı', rate: 6 },
  { id: 'mill', name: 'Dəyirman və duz rüsumu', rate: 7 },
  { id: 'market', name: 'Bazar və sənətkar vergisi', rate: 6 },
  { id: 'caravan', name: 'Karvan və yol bacı', rate: 4 },
];

export function createDefaultTaxConfig(): TaxConfig {
  return {
    utilities: DEFAULT_UTILITIES.map((item) => ({ ...item })),
    customTaxes: [],
  };
}

export function getBaselineUtilityAverage(): number {
  const sum = DEFAULT_UTILITIES.reduce((acc, item) => acc + item.rate, 0);
  return sum / DEFAULT_UTILITIES.length;
}

export interface TaxImpact {
  totalRateSum: number;
  baselineSum: number;
  economyDelta: number;
  welfareDelta: number;
  effectiveEconomy: number;
  effectiveWelfare: number;
}

export function computeTaxImpact(
  baseEconomy: number,
  baseWelfare: number,
  config: TaxConfig
): TaxImpact {
  const baselineSum = DEFAULT_UTILITIES.reduce((acc, item) => acc + item.rate, 0);
  const utilitySum = config.utilities.reduce((acc, item) => acc + item.rate, 0);
  const customSum = config.customTaxes.reduce((acc, item) => acc + item.rate, 0);
  const totalRateSum = utilitySum + customSum;

  const diff = totalRateSum - baselineSum;
  const economyDelta = Math.round(baseEconomy * diff * 0.0045);
  const welfareDelta = -Math.round(diff * 0.38);

  const effectiveEconomy = Math.max(500, baseEconomy + economyDelta);
  const effectiveWelfare = Math.max(5, Math.min(100, baseWelfare + welfareDelta));

  return {
    totalRateSum,
    baselineSum,
    economyDelta,
    welfareDelta,
    effectiveEconomy,
    effectiveWelfare,
  };
}
