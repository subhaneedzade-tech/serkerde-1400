import type {
  MapCaravan,
  MapCity,
  MapDiscoveredZone,
  MapExpedition,
  MapInvasion,
  MapRebellion,
  SelectedCountry,
} from '../components/WorldMap';
import type { IndustryState } from '../data/industry';
import type { InvestmentState } from '../data/investments';
import type { MilitaryState, TrainingJob } from '../data/military';
import type { NewsItem } from '../data/news';
import type { TaxConfig } from '../data/taxes';
import type {
  ActiveWar,
  CountryWarWeariness,
  OccupiedTerritory,
  RelationAgreementId,
  TradeRoute,
} from '../data/worldEvents';

export interface SavedGameSnapshot {
  version: 1;
  savedAt: number;
  controlledCountry: SelectedCountry;
  liveEconomy: number;
  taxConfig: TaxConfig;
  industry: IndustryState;
  investments: InvestmentState;
  military: MilitaryState;
  livePopulationM: number;
  rawMaterials: number;
  dayCount: number;
  inflationPressure: number;
  peaceWelfarePenalty: number;
  allyAidCooldownUntil: number;
  expeditions: MapExpedition[];
  discoveredZones: MapDiscoveredZone[];
  rebellions: MapRebellion[];
  trainingQueue: TrainingJob[];
  caravans: MapCaravan[];
  cities: MapCity[];
  invasions: MapInvasion[];
  tradeRoutes: TradeRoute[];
  activeWars: ActiveWar[];
  occupiedTerritories: OccupiedTerritory[];
  relations: Record<string, number>;
  diplomaticPacts: Record<string, RelationAgreementId[]>;
  diplomaticPactLevels: Record<string, Partial<Record<RelationAgreementId, number>>>;
  countryWeariness: Record<string, CountryWarWeariness>;
  newsItems: NewsItem[];
}

export interface RememberedServer {
  code: string;
  serverName: string;
  hostName: string;
  countryKey: string | null;
  countryName: string | null;
  dayCount: number;
  lastPlayedAt: number;
  isOwner: boolean;
}
