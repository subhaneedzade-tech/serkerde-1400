import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarDays,
  Compass,
  Crosshair,
  Globe,
  Landmark,
  Maximize2,
  Minimize2,
  Minus,
  Newspaper,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  Ship,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CountryDossierPanel } from './components/CountryDossierPanel';
import { DefensePanel } from './components/DefensePanel';
import { DomesticPolicyPanel } from './components/DomesticPolicyPanel';
import { ForeignPolicyPanel } from './components/ForeignPolicyPanel';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { MainMenu } from './components/MainMenu';
import { MedievalBanner } from './components/MedievalBanner';
import { MultiplayerBar } from './components/MultiplayerBar';
import { NewsPanel } from './components/NewsPanel';
import { PeaceSummitModal } from './components/PeaceSummitModal';
import { SettingsPanel } from './components/SettingsPanel';
import { useFullscreenGuard } from './hooks/useFullscreenGuard';
import { useMultiplayer } from './hooks/useMultiplayer';
import { auth, signInWithGoogle, signOutAccount } from './lib/firebase';
import {
  clearSingleplayerCloud,
  clearSingleplayerLocal,
  listCloudMyServers,
  listCloudPublishedServers,
  loadMultiplayerPlayerCloud,
  loadMultiplayerPlayerLocal,
  loadRememberedServers,
  loadSingleplayerCloud,
  loadSingleplayerLocal,
  removeRememberedServer,
  saveMultiplayerPlayerCloud,
  saveMultiplayerPlayerLocal,
  saveSingleplayerCloud,
  saveSingleplayerLocal,
  upsertCloudMpServer,
  upsertRememberedServer,
  type CloudMpServerEntry,
} from './lib/persistence';
import type { MpPeaceOffer, MpRoomSnapshot, MpWar } from './types/multiplayer';
import type { RememberedServer, SavedGameSnapshot } from './types/persistence';
import {
  WorldMap,
  type MapCaravan,
  type MapCity,
  type MapDiscoveredZone,
  type MapExpedition,
  type MapInvasion,
  type MapRebellion,
  type MapRegionPreset,
  type SelectedCountry,
  type UnclaimedClickInfo,
} from './components/WorldMap';
import {
  formatEconomy,
  getCountryBaseColor,
  getCountryMeta,
} from './data/countriesAz';
import { getCountryDossier } from './data/countryDossier';
import {
  FACILITY_MAP,
  computeBaseInflation,
  computeBaseUnemployment,
  computeIncomePerTick,
  computeInflationSpike,
  computeInflationWelfarePenalty,
  createInitialIndustryState,
  getFacilityCost,
  getFacilityIncomeBoost,
  type FacilityTypeId,
  type IndustryState,
} from './data/industry';
import {
  INVESTMENT_MAP,
  SHIPS_MAX_LEVEL,
  createInitialInvestmentState,
  formatDurationAz,
  getExplorationDurationMs,
  getInvestmentCost,
  getInvestmentIncomeBoost,
  type InvestmentId,
  type InvestmentState,
} from './data/investments';
import {
  EQUIPMENT_DEFS,
  NAVAL_DEFS,
  TRAINING_BATCH_SIZE,
  TRAINING_DURATION_MS,
  computeMilitaryPower,
  createInitialMilitaryState,
  formatCount,
  formatPopulation,
  getUniversityCost,
  type EquipmentId,
  type MilitaryState,
  type NavalId,
  type TrainingJob,
} from './data/military';
import {
  createAllyAidReceivedNews,
  createAllyJoinedWarNews,
  createAllyRefusedWarNews,
  createAllyStrikeNews,
  createEnemyAllyJoinedNews,
  createEnemyAllyStrikeNews,
  createEnemyCounterStrikeNews,
  createFacilityNews,
  createGlobalDiplomacyNews,
  createInflationNews,
  createMilitaryNews,
  createOverflightNews,
  createPeaceSummitSignedNews,
  createRelationPactNews,
  createTaxChangeNews,
  createTerritoryCaptureNews,
  createTradeRouteNews,
  createWarAidNews,
  createWarAttackNews,
  createWarDeclarationNews,
  createWarPeaceTreatyNews,
  createWelcomeNews,
  type NewsItem,
} from './data/news';
import {
  computeTaxImpact,
  createDefaultTaxConfig,
  type TaxConfig,
} from './data/taxes';
import {
  DIPLOMACY_TEMPLATES,
  RELATION_AGREEMENT_DEFS,
  WAR_AID_DEFS,
  WAR_ATTACK_DEFS,
  getBaseCurrencyValue,
  pickAutonomousWarPair,
  pickRandomDiplomacyPair,
  pickSummitCity,
  type ActiveWar,
  type CountryWarWeariness,
  type OccupiedTerritory,
  type OverflightRequest,
  type RelationAgreementId,
  type TradeRoute,
  type WarAidType,
  type WarAttackMethodId,
} from './data/worldEvents';
import {
  areCountriesNeighbors,
  getNeighborKeys,
  hasCountrySeaAccess,
  isCountryOnFlightCorridor,
} from './data/worldGeo';
import {
  setMedievalMusicMuted,
  setMedievalMusicVolume,
  startMedievalMusic,
} from './utils/medievalMusic';
import {
  playCannonBoom,
  playCavalryCharge,
  playDefeatHorn,
  playGoldCoins,
  playPeaceChime,
  playResetChime,
  playSwordDraw,
  playUiTap,
  playVictoryFanfare,
  setSfxSettings,
} from './utils/medievalSfx';
import { getTranslations, type Language } from './utils/i18n';

type PolicyPanel = 'domestic' | 'foreign' | 'defense' | 'news' | 'settings' | null;

function readSavedBool(key: string, fallback: boolean): boolean {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === '1';
  } catch {
    return fallback;
  }
}

function readSavedNumber(key: string, fallback: number): number {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : fallback;
  } catch {
    return fallback;
  }
}

function readSavedLanguage(): Language {
  try {
    const raw = window.localStorage.getItem('sarkarda_lang');
    if (raw === 'az' || raw === 'tr' || raw === 'en' || raw === 'ru') return raw;
  } catch {
    // ignore
  }
  return 'az';
}

function getWelfareTone(welfare: number): { text: string; bar: string } {
  if (welfare >= 75) {
    return { text: 'text-emerald-300', bar: 'bg-emerald-400' };
  }
  if (welfare >= 50) {
    return { text: 'text-amber-300', bar: 'bg-amber-400' };
  }
  return { text: 'text-rose-300', bar: 'bg-rose-400' };
}

export default function App() {
  const [pendingCountry, setPendingCountry] = useState<SelectedCountry | null>(null);
  const [controlledCountry, setControlledCountry] = useState<SelectedCountry | null>(null);
  const [inspectedCountry, setInspectedCountry] = useState<SelectedCountry | null>(null);
  const [liveEconomy, setLiveEconomy] = useState<number>(0);
  const [taxConfig, setTaxConfig] = useState<TaxConfig>(() => createDefaultTaxConfig());
  const [showMainMenu, setShowMainMenu] = useState(true);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [savedSingleplayer, setSavedSingleplayer] = useState<SavedGameSnapshot | null>(() =>
    typeof window !== 'undefined' ? loadSingleplayerLocal() : null
  );
  const [rememberedServers, setRememberedServers] = useState<RememberedServer[]>(() =>
    typeof window !== 'undefined' ? loadRememberedServers() : []
  );
  const [cloudPublishedServers, setCloudPublishedServers] = useState<CloudMpServerEntry[]>([]);
  const [cloudMyServers, setCloudMyServers] = useState<CloudMpServerEntry[]>([]);
  const [industry, setIndustry] = useState<IndustryState>(() => createInitialIndustryState());
  const [investments, setInvestments] = useState<InvestmentState>(() =>
    createInitialInvestmentState()
  );
  const [expeditions, setExpeditions] = useState<MapExpedition[]>([]);
  const [discoveredZones, setDiscoveredZones] = useState<MapDiscoveredZone[]>([]);
  const [pendingUnclaimed, setPendingUnclaimed] = useState<UnclaimedClickInfo | null>(null);
  const [rebellions, setRebellions] = useState<MapRebellion[]>([]);
  const rebellionsRef = useRef<MapRebellion[]>(rebellions);
  rebellionsRef.current = rebellions;
  const effectiveWelfareRef = useRef<number>(70);
  const [trainingQueue, setTrainingQueue] = useState<TrainingJob[]>([]);
  const trainingQueueRef = useRef<TrainingJob[]>(trainingQueue);
  trainingQueueRef.current = trainingQueue;
  const [caravans, setCaravans] = useState<MapCaravan[]>([]);
  const caravansRef = useRef<MapCaravan[]>(caravans);
  caravansRef.current = caravans;
  const [relationMode, setRelationMode] = useState(false);
  const [cities, setCities] = useState<MapCity[]>([]);
  const citiesRef = useRef<MapCity[]>(cities);
  citiesRef.current = cities;
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [cityDeployInput, setCityDeployInput] = useState<string>('500');
  const [invasions, setInvasions] = useState<MapInvasion[]>([]);
  const invasionsRef = useRef<MapInvasion[]>(invasions);
  invasionsRef.current = invasions;
  const [selectedInvasionId, setSelectedInvasionId] = useState<string | null>(null);
  const [invasionSendInput, setInvasionSendInput] = useState<string>('1000');
  const [peaceWelfarePenalty, setPeaceWelfarePenalty] = useState<number>(0);
  const [military, setMilitary] = useState<MilitaryState>(() =>
    createInitialMilitaryState(50000, 'default')
  );
  const [inflationPressure, setInflationPressure] = useState<number>(0);
  const [livePopulationM, setLivePopulationM] = useState<number>(0);
  const [rawMaterials, setRawMaterials] = useState<number>(120);
  const [tradeRoutes, setTradeRoutes] = useState<TradeRoute[]>([]);
  const [allyAidCooldownUntil, setAllyAidCooldownUntil] = useState<number>(0);
  const [foreignInitialTab, setForeignInitialTab] = useState<'war' | 'trade' | 'relations'>('war');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [dayCount, setDayCount] = useState<number>(1);
  const [newsItems, setNewsItems] = useState<NewsItem[]>([]);
  const [unreadNews, setUnreadNews] = useState(0);
  const [toastNews, setToastNews] = useState<NewsItem | null>(null);
  const [activeWars, setActiveWars] = useState<ActiveWar[]>([]);
  const [occupiedTerritories, setOccupiedTerritories] = useState<OccupiedTerritory[]>([]);
  const [summitState, setSummitState] = useState<{ warId: string; summitCity: string } | null>(null);
  const [pendingOverflight, setPendingOverflight] = useState<OverflightRequest | null>(null);
  const [relations, setRelations] = useState<Record<string, number>>({});
  const [diplomaticPacts, setDiplomaticPacts] = useState<Record<string, RelationAgreementId[]>>({});
  const [diplomaticPactLevels, setDiplomaticPactLevels] = useState<
    Record<string, Partial<Record<RelationAgreementId, number>>>
  >({});
  const [countryWeariness, setCountryWeariness] = useState<Record<string, CountryWarWeariness>>({});
  const [activePolicy, setActivePolicy] = useState<PolicyPanel>(null);
  const [railExpanded, setRailExpanded] = useState(false);
  const policyPinnedRef = useRef(false);
  const hoverCloseTimerRef = useRef<number | null>(null);
  const lastNewsTimeRef = useRef<number>(0);
  const lastInflationNewsAtRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const activePolicyRef = useRef<PolicyPanel>(null);
  activePolicyRef.current = activePolicy;
  const relationsRef = useRef<Record<string, number>>(relations);
  relationsRef.current = relations;
  const diplomaticPactsRef = useRef<Record<string, RelationAgreementId[]>>(diplomaticPacts);
  diplomaticPactsRef.current = diplomaticPacts;
  const diplomaticPactLevelsRef = useRef<
    Record<string, Partial<Record<RelationAgreementId, number>>>
  >(diplomaticPactLevels);
  diplomaticPactLevelsRef.current = diplomaticPactLevels;
  const countryWearinessRef = useRef<Record<string, CountryWarWeariness>>(countryWeariness);
  countryWearinessRef.current = countryWeariness;
  const lastRelationInteractionAtRef = useRef<Record<string, number>>({});
  const tradeRoutesRef = useRef<TradeRoute[]>(tradeRoutes);
  tradeRoutesRef.current = tradeRoutes;
  const rawMaterialsRef = useRef<number>(rawMaterials);
  rawMaterialsRef.current = rawMaterials;
  const livePopulationMRef = useRef<number>(livePopulationM);
  livePopulationMRef.current = livePopulationM;
  const taxConfigRef = useRef<TaxConfig>(taxConfig);
  taxConfigRef.current = taxConfig;
  const industryRef = useRef<IndustryState>(industry);
  industryRef.current = industry;
  const investmentsRef = useRef<InvestmentState>(investments);
  investmentsRef.current = investments;
  const militaryRef = useRef<MilitaryState>(military);
  militaryRef.current = military;
  const liveEconomyRef = useRef<number>(liveEconomy);
  liveEconomyRef.current = liveEconomy;
  const inflationPressureRef = useRef<number>(inflationPressure);
  inflationPressureRef.current = inflationPressure;
  const activeWarsRef = useRef<ActiveWar[]>(activeWars);
  activeWarsRef.current = activeWars;
  const occupiedRef = useRef<OccupiedTerritory[]>(occupiedTerritories);
  occupiedRef.current = occupiedTerritories;
  const pendingOverflightRef = useRef<OverflightRequest | null>(pendingOverflight);
  pendingOverflightRef.current = pendingOverflight;
  const askedWarIdsRef = useRef<Set<string>>(new Set());
  const completedJobIdsRef = useRef<Set<string>>(new Set());
  const [activePreset, setActivePreset] = useState<MapRegionPreset>('world');
  const [focusRequest, setFocusRequest] = useState<{
    preset?: MapRegionPreset;
    countryKey?: string;
    nonce: number;
  } | null>(null);
  const [zoomRequest, setZoomRequest] = useState<{ delta: number; nonce: number } | null>(null);
  const [currentZoom, setCurrentZoom] = useState(1);
  const [language, setLanguage] = useState<Language>(() => readSavedLanguage());
  const [musicEnabled, setMusicEnabled] = useState<boolean>(() => readSavedBool('sarkarda_music_on', true));
  const [musicVolume, setMusicVolume] = useState<number>(() => readSavedNumber('sarkarda_music_vol', 0.65));
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(() => readSavedBool('sarkarda_sfx_on', true));
  const [sfxVolume, setSfxVolume] = useState<number>(() => readSavedNumber('sarkarda_sfx_vol', 0.78));
  const [soundBanner, setSoundBanner] = useState<{
    kind: 'war' | 'victory' | 'defeat' | 'peace';
    text: string;
  } | null>(null);
  const soundBannerTimerRef = useRef<number | null>(null);
  const muted = !musicEnabled && !sfxEnabled;
  const t = getTranslations(language);
  const regionPresets: Array<{ id: MapRegionPreset; label: string }> = [
    { id: 'world', label: t.presetWorld },
    { id: 'europe', label: t.presetEurope },
    { id: 'caucasus', label: t.presetCaucasus },
  ];

  const triggerSoundBanner = useCallback(
    (kind: 'war' | 'victory' | 'defeat' | 'peace', text: string) => {
      setSoundBanner({ kind, text });
      if (soundBannerTimerRef.current !== null) {
        window.clearTimeout(soundBannerTimerRef.current);
      }
      soundBannerTimerRef.current = window.setTimeout(() => {
        setSoundBanner(null);
      }, 3600);
    },
    []
  );

  const toggleAllAudio = useCallback(() => {
    if (musicEnabled || sfxEnabled) {
      setMusicEnabled(false);
      setSfxEnabled(false);
    } else {
      setMusicEnabled(true);
      setSfxEnabled(true);
      startMedievalMusic(false, musicVolume);
    }
  }, [musicEnabled, sfxEnabled, musicVolume]);

  const gameStarted = controlledCountry !== null;

  const handleMobileBackPress = useCallback(() => {
    if (selectedCityId) {
      setSelectedCityId(null);
      return;
    }
    if (selectedInvasionId) {
      setSelectedInvasionId(null);
      return;
    }
    if (pendingUnclaimed) {
      setPendingUnclaimed(null);
      return;
    }
    if (pendingCountry) {
      setPendingCountry(null);
      return;
    }
    if (summitState) {
      setSummitState(null);
      return;
    }
    if (inspectedCountry) {
      setInspectedCountry(null);
      return;
    }
    if (activePolicy) {
      setActivePolicy(null);
      return;
    }
    // Never silently drop the player out of an active game on an accidental edge swipe
  }, [
    selectedCityId,
    selectedInvasionId,
    pendingUnclaimed,
    pendingCountry,
    summitState,
    inspectedCountry,
    activePolicy,
  ]);

  const { isFullscreen, enterFullscreen, toggleFullscreen } = useFullscreenGuard(
    !showMainMenu,
    handleMobileBackPress
  );

  const handleMapCountryClick = useCallback(
    (country: SelectedCountry) => {
      if (!gameStarted) {
        // Before game starts, ask for confirmation before granting control
        setPendingCountry(country);
        return;
      }
      // After game starts, clicking any country NEVER transfers control — opens its side dossier
      if (typeof window !== 'undefined' && window.innerWidth < 768) {
        setActivePolicy(null);
      }
      setInspectedCountry(country);
    },
    [gameStarted]
  );

  const handleInspectCountryKey = useCallback((key: string) => {
    const meta = getCountryMeta(key, key);
    const color = getCountryBaseColor(key, meta.region);
    const target: SelectedCountry = { key, englishName: meta.nameAz, meta, color };
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setActivePolicy(null);
    }
    setInspectedCountry(target);
  }, []);

  const pushNews = useCallback((item: NewsItem) => {
    setNewsItems((prev) => [item, ...prev].slice(0, 40));
    if (activePolicyRef.current !== 'news') {
      setUnreadNews((prev) => prev + 1);
      setToastNews(item);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToastNews(null);
      }, 4200);
    }
  }, []);

  const buildCurrentSnapshotRef = useRef<(() => SavedGameSnapshot | null) | null>(null);
  const applyLoadedSnapshotRef = useRef<((snap: SavedGameSnapshot) => void) | null>(null);

  const mpRoomRef = useRef<MpRoomSnapshot | null>(null);
  const pendingRoomRestoreRef = useRef<string | null>(null);

  const mp = useMultiplayer({
    onRoomJoined: useCallback((joinedRoom: MpRoomSnapshot) => {
      pendingRoomRestoreRef.current = joinedRoom.code;
      const localSave = loadMultiplayerPlayerLocal(joinedRoom.code);
      if (localSave && applyLoadedSnapshotRef.current) {
        applyLoadedSnapshotRef.current(localSave);
      }
      setRememberedServers(
        upsertRememberedServer({
          code: joinedRoom.code,
          serverName: joinedRoom.serverName,
          hostName: joinedRoom.hostName,
          countryKey: localSave?.controlledCountry.key ?? null,
          countryName: localSave?.controlledCountry.meta.nameAz ?? null,
          dayCount: localSave?.dayCount ?? 1,
          lastPlayedAt: Date.now(),
          isOwner: true,
        })
      );
      if (auth.currentUser?.emailVerified) {
        void upsertCloudMpServer({
          roomCode: joinedRoom.code,
          serverName: joinedRoom.serverName,
          hostName: joinedRoom.hostName,
          phase: joinedRoom.phase,
          isPublished: true,
          playerCount: joinedRoom.players.length,
          onlineCount: joinedRoom.players.filter((p) => p.online).length,
          countryKey: localSave?.controlledCountry.key ?? '',
          countryName: localSave?.controlledCountry.meta.nameAz ?? '',
          dayCount: localSave?.dayCount ?? 1,
        }).catch(() => {});
        void loadMultiplayerPlayerCloud(joinedRoom.code)
          .then((cloudSnap) => {
            if (
              cloudSnap &&
              (!localSave || cloudSnap.savedAt > localSave.savedAt) &&
              applyLoadedSnapshotRef.current
            ) {
              applyLoadedSnapshotRef.current(cloudSnap);
            }
          })
          .catch(() => {});
      }
    }, []),
    onWarDeclared: useCallback(
      (war: MpWar) => {
        playSwordDraw();
        const atkName = getCountryMeta(war.attackerKey, war.attackerKey).nameAz;
        const defName = getCountryMeta(war.defenderKey, war.defenderKey).nameAz;
        pushNews(createWarDeclarationNews(atkName, defName, war.defenderKey, war.isNeighbor));
        triggerSoundBanner('war', `${atkName} ↔ ${defName}`);
      },
      [pushNews, triggerSoundBanner]
    ),
    onPeaceReceived: useCallback(
      (offer: MpPeaceOffer) => {
        const fromName = getCountryMeta(offer.fromCountryKey, offer.fromCountryKey).nameAz;
        triggerSoundBanner('peace', `${fromName} sülh təklifi göndərdi`);
        playPeaceChime();
      },
      [triggerSoundBanner]
    ),
    onPeaceSigned: useCallback(
      (offer: MpPeaceOffer) => {
        const fromName = getCountryMeta(offer.fromCountryKey, offer.fromCountryKey).nameAz;
        const toName = getCountryMeta(offer.toCountryKey, offer.toCountryKey).nameAz;
        // Apply agreed gold tribute immediately to whichever player signed it
        const myPid =
          window.localStorage.getItem('serkerde_mp_pid') ||
          window.sessionStorage.getItem('serkerde_mp_pid') ||
          '';
        if (offer.moneyM !== 0 && myPid) {
          if (offer.fromPlayerId === myPid) {
            const nextEco = Math.max(0, liveEconomyRef.current + offer.moneyM);
            liveEconomyRef.current = nextEco;
            setLiveEconomy(nextEco);
          } else if (offer.toPlayerId === myPid) {
            const nextEco = Math.max(0, liveEconomyRef.current - offer.moneyM);
            liveEconomyRef.current = nextEco;
            setLiveEconomy(nextEco);
          }
        }
        pushNews(
          createPeaceSummitSignedNews(
            'Sülh Məclisi',
            fromName,
            toName,
            offer.moneyM,
            offer.landPct
          )
        );
        playPeaceChime();
        triggerSoundBanner('peace', `${fromName} ↔ ${toName} sülh imzalandı`);
      },
      [pushNews, triggerSoundBanner]
    ),
    onExpeditionCompleted: useCallback(
      (zone) => {
        playPeaceChime();
        triggerSoundBanner('peace', `${zone.ownerCountryName} yeni torpaq kəşf etdi!`);
        const myPid =
          window.localStorage.getItem('serkerde_mp_pid') ||
          window.sessionStorage.getItem('serkerde_mp_pid') ||
          '';
        if (zone.ownerPlayerId === myPid) {
          const nextEco = liveEconomyRef.current + 1500;
          liveEconomyRef.current = nextEco;
          setLiveEconomy(nextEco);
          const nextRaw = rawMaterialsRef.current + 20;
          rawMaterialsRef.current = nextRaw;
          setRawMaterials(nextRaw);
        }
        pushNews(
          createFacilityNews(
            zone.ownerCountryName,
            undefined,
            'Yeni kəşf olunmuş torpaq',
            'completed'
          )
        );
      },
      [pushNews, triggerSoundBanner]
    ),
    onError: useCallback(
      (message: string) => {
        triggerSoundBanner('war', message);
      },
      [triggerSoundBanner]
    ),
  });
  mpRoomRef.current = mp.room;

  const refreshCloudDirectory = useCallback(() => {
    if (!auth.currentUser) return;
    void listCloudPublishedServers()
      .then((list) => setCloudPublishedServers(list))
      .catch(() => {});
    void listCloudMyServers()
      .then((list) => setCloudMyServers(list))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setCloudUser(user);
      if (user) {
        refreshCloudDirectory();
        void loadSingleplayerCloud()
          .then((cloudSnap) => {
            if (!cloudSnap) return;
            const localSnap = loadSingleplayerLocal();
            if (!localSnap || cloudSnap.savedAt > localSnap.savedAt) {
              setSavedSingleplayer(cloudSnap);
              saveSingleplayerLocal(cloudSnap);
            }
          })
          .catch(() => {});
      } else {
        setCloudPublishedServers([]);
        setCloudMyServers([]);
      }
    });
    return unsub;
  }, [refreshCloudDirectory]);

  const controlledCountryRef = useRef<SelectedCountry | null>(controlledCountry);
  controlledCountryRef.current = controlledCountry;
  const dayCountRef = useRef<number>(dayCount);
  dayCountRef.current = dayCount;
  const peaceWelfarePenaltyRef = useRef<number>(peaceWelfarePenalty);
  peaceWelfarePenaltyRef.current = peaceWelfarePenalty;
  const allyAidCooldownUntilRef = useRef<number>(allyAidCooldownUntil);
  allyAidCooldownUntilRef.current = allyAidCooldownUntil;
  const expeditionsRef = useRef<MapExpedition[]>(expeditions);
  expeditionsRef.current = expeditions;
  const discoveredZonesRef = useRef<MapDiscoveredZone[]>(discoveredZones);
  discoveredZonesRef.current = discoveredZones;
  const newsItemsRef = useRef<NewsItem[]>(newsItems);
  newsItemsRef.current = newsItems;

  const buildCurrentSnapshot = useCallback((): SavedGameSnapshot | null => {
    const cc = controlledCountryRef.current;
    if (!cc) return null;
    return {
      version: 1,
      savedAt: Date.now(),
      controlledCountry: cc,
      liveEconomy: liveEconomyRef.current,
      taxConfig: taxConfigRef.current,
      industry: industryRef.current,
      investments: investmentsRef.current,
      military: militaryRef.current,
      livePopulationM: livePopulationMRef.current,
      rawMaterials: rawMaterialsRef.current,
      dayCount: dayCountRef.current,
      inflationPressure: inflationPressureRef.current,
      peaceWelfarePenalty: peaceWelfarePenaltyRef.current,
      allyAidCooldownUntil: allyAidCooldownUntilRef.current,
      expeditions: expeditionsRef.current,
      discoveredZones: discoveredZonesRef.current,
      rebellions: rebellionsRef.current,
      trainingQueue: trainingQueueRef.current,
      caravans: caravansRef.current,
      cities: citiesRef.current,
      invasions: invasionsRef.current,
      tradeRoutes: tradeRoutesRef.current,
      activeWars: activeWarsRef.current,
      occupiedTerritories: occupiedRef.current,
      relations: relationsRef.current,
      diplomaticPacts: diplomaticPactsRef.current,
      diplomaticPactLevels: diplomaticPactLevelsRef.current,
      countryWeariness: countryWearinessRef.current,
      newsItems: newsItemsRef.current,
    };
  }, []);
  buildCurrentSnapshotRef.current = buildCurrentSnapshot;

  const applyLoadedSnapshot = useCallback((snap: SavedGameSnapshot) => {
    setControlledCountry(snap.controlledCountry);
    controlledCountryRef.current = snap.controlledCountry;
    setLiveEconomy(snap.liveEconomy);
    liveEconomyRef.current = snap.liveEconomy;
    if (snap.taxConfig) {
      setTaxConfig(snap.taxConfig);
      taxConfigRef.current = snap.taxConfig;
    }
    if (snap.industry) {
      setIndustry(snap.industry);
      industryRef.current = snap.industry;
    }
    if (snap.investments) {
      setInvestments(snap.investments);
      investmentsRef.current = snap.investments;
    }
    if (snap.military) {
      setMilitary(snap.military);
      militaryRef.current = snap.military;
    }
    setLivePopulationM(snap.livePopulationM);
    livePopulationMRef.current = snap.livePopulationM;
    setRawMaterials(snap.rawMaterials);
    rawMaterialsRef.current = snap.rawMaterials;
    setDayCount(Math.max(1, snap.dayCount || 1));
    dayCountRef.current = Math.max(1, snap.dayCount || 1);
    setInflationPressure(snap.inflationPressure || 0);
    inflationPressureRef.current = snap.inflationPressure || 0;
    setPeaceWelfarePenalty(snap.peaceWelfarePenalty || 0);
    peaceWelfarePenaltyRef.current = snap.peaceWelfarePenalty || 0;
    setAllyAidCooldownUntil(snap.allyAidCooldownUntil || 0);
    allyAidCooldownUntilRef.current = snap.allyAidCooldownUntil || 0;
    setExpeditions(snap.expeditions || []);
    expeditionsRef.current = snap.expeditions || [];
    setDiscoveredZones(snap.discoveredZones || []);
    discoveredZonesRef.current = snap.discoveredZones || [];
    setRebellions(snap.rebellions || []);
    rebellionsRef.current = snap.rebellions || [];
    setTrainingQueue(snap.trainingQueue || []);
    trainingQueueRef.current = snap.trainingQueue || [];
    setCaravans(snap.caravans || []);
    caravansRef.current = snap.caravans || [];
    const defaultCities: MapCity[] = [
      { id: 'c_center', name: 'Mərkəz şəhər', isBorder: false, offsetX: 0, offsetY: 0, garrison: 0, borderClosed: false },
      { id: 'c_north', name: 'Şimal qalası', isBorder: true, offsetX: 0, offsetY: -12, garrison: 0, borderClosed: false },
      { id: 'c_south', name: 'Cənub qalası', isBorder: true, offsetX: 0, offsetY: 12, garrison: 0, borderClosed: false },
      { id: 'c_west', name: 'Qərb qapısı', isBorder: true, offsetX: -14, offsetY: 0, garrison: 0, borderClosed: false },
      { id: 'c_east', name: 'Şərq qapısı', isBorder: true, offsetX: 14, offsetY: 0, garrison: 0, borderClosed: false },
    ];
    const nextCities = snap.cities && snap.cities.length > 0 ? snap.cities : defaultCities;
    setCities(nextCities);
    citiesRef.current = nextCities;
    setInvasions(snap.invasions || []);
    invasionsRef.current = snap.invasions || [];
    setTradeRoutes(snap.tradeRoutes || []);
    tradeRoutesRef.current = snap.tradeRoutes || [];
    setActiveWars(snap.activeWars || []);
    activeWarsRef.current = snap.activeWars || [];
    setOccupiedTerritories(snap.occupiedTerritories || []);
    occupiedRef.current = snap.occupiedTerritories || [];
    setRelations(snap.relations || {});
    relationsRef.current = snap.relations || {};
    setDiplomaticPacts(snap.diplomaticPacts || {});
    diplomaticPactsRef.current = snap.diplomaticPacts || {};
    setDiplomaticPactLevels(snap.diplomaticPactLevels || {});
    diplomaticPactLevelsRef.current = snap.diplomaticPactLevels || {};
    setCountryWeariness(snap.countryWeariness || {});
    countryWearinessRef.current = snap.countryWeariness || {};
    setNewsItems(snap.newsItems || []);
    newsItemsRef.current = snap.newsItems || [];
    setPendingCountry(null);
    setInspectedCountry(null);
    setFocusRequest((prev) => ({
      countryKey: snap.controlledCountry.key,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);
  applyLoadedSnapshotRef.current = applyLoadedSnapshot;

  const persistProgressNow = useCallback((syncCloud = false) => {
    const snap = buildCurrentSnapshotRef.current?.();
    if (!snap) return;
    const room = mpRoomRef.current;
    if (room) {
      saveMultiplayerPlayerLocal(room.code, snap);
      setRememberedServers(
        upsertRememberedServer({
          code: room.code,
          serverName: room.serverName,
          hostName: room.hostName,
          countryKey: snap.controlledCountry.key,
          countryName: snap.controlledCountry.meta.nameAz,
          dayCount: snap.dayCount,
          lastPlayedAt: Date.now(),
          isOwner: room.hostId === mp.playerId,
        })
      );
      if (syncCloud && auth.currentUser?.emailVerified) {
        void saveMultiplayerPlayerCloud(
          room.code,
          room.serverName,
          room.hostName,
          snap
        ).catch(() => {});
        void upsertCloudMpServer({
          roomCode: room.code,
          serverName: room.serverName,
          hostName: room.hostName,
          phase: room.phase,
          isPublished: true,
          playerCount: room.players.length,
          onlineCount: room.players.filter((p) => p.online).length,
          countryKey: snap.controlledCountry.key,
          countryName: snap.controlledCountry.meta.nameAz,
          dayCount: snap.dayCount,
        }).catch(() => {});
      }
    } else {
      saveSingleplayerLocal(snap);
      setSavedSingleplayer(snap);
      if (syncCloud && auth.currentUser?.emailVerified) {
        void saveSingleplayerCloud(snap).catch(() => {});
      }
    }
  }, [mp.playerId]);

  // Auto-save locally every 4s and sync to Firestore cloud every 45s (Quota Efficient)
  useEffect(() => {
    if (!controlledCountry) return;
    const localTimer = window.setInterval(() => {
      persistProgressNow(false);
    }, 4000);
    const cloudTimer = window.setInterval(() => {
      persistProgressNow(true);
    }, 45000);
    const flushOnExit = () => {
      persistProgressNow(true);
    };
    const flushOnHide = () => {
      if (document.visibilityState === 'hidden') persistProgressNow(true);
    };
    window.addEventListener('beforeunload', flushOnExit);
    document.addEventListener('visibilitychange', flushOnHide);
    return () => {
      window.clearInterval(localTimer);
      window.clearInterval(cloudTimer);
      window.removeEventListener('beforeunload', flushOnExit);
      document.removeEventListener('visibilitychange', flushOnHide);
    };
  }, [controlledCountry, persistProgressNow]);

  // Sync restored country snapshot back to multiplayer room once connected
  useEffect(() => {
    if (!mp.room || !controlledCountry) return;
    if (pendingRoomRestoreRef.current === mp.room.code) {
      pendingRoomRestoreRef.current = null;
      mp.selectCountry(
        controlledCountry.key,
        controlledCountry.meta.nameAz,
        liveEconomyRef.current,
        effectiveWelfareRef.current,
        computeMilitaryPower(militaryRef.current)
      );
      mp.syncStats(
        liveEconomyRef.current,
        effectiveWelfareRef.current,
        computeMilitaryPower(militaryRef.current),
        investmentsRef.current.levels.ships ?? 0
      );
    }
  }, [mp.room, controlledCountry]); // eslint-disable-line react-hooks/exhaustive-deps

  const mpTakenByOther = useCallback(
    (countryKey: string) => {
      if (!mp.room) return null;
      return (
        mp.room.players.find((p) => p.id !== mp.playerId && p.countryKey === countryKey) ?? null
      );
    },
    [mp.room, mp.playerId]
  );

  useEffect(() => {
    setMedievalMusicMuted(!musicEnabled);
    setMedievalMusicVolume(musicVolume);
    try {
      window.localStorage.setItem('sarkarda_music_on', musicEnabled ? '1' : '0');
      window.localStorage.setItem('sarkarda_music_vol', String(musicVolume));
    } catch {
      // ignore
    }
  }, [musicEnabled, musicVolume]);

  useEffect(() => {
    setSfxSettings(!sfxEnabled, sfxVolume);
    try {
      window.localStorage.setItem('sarkarda_sfx_on', sfxEnabled ? '1' : '0');
      window.localStorage.setItem('sarkarda_sfx_vol', String(sfxVolume));
    } catch {
      // ignore
    }
  }, [sfxEnabled, sfxVolume]);

  useEffect(() => {
    try {
      window.localStorage.setItem('sarkarda_lang', language);
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    const kickMusic = () => {
      startMedievalMusic(!musicEnabled, musicVolume);
    };
    window.addEventListener('pointerdown', kickMusic, { once: true });
    return () => {
      window.removeEventListener('pointerdown', kickMusic);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (soundBannerTimerRef.current !== null) {
        window.clearTimeout(soundBannerTimerRef.current);
      }
    };
  }, []);

  const handleConfirmCountry = useCallback(() => {
    if (!pendingCountry) return;
    if (mpTakenByOther(pendingCountry.key)) return;
    setControlledCountry(pendingCountry);
    setLiveEconomy(pendingCountry.meta.economy);
    liveEconomyRef.current = pendingCountry.meta.economy;
    setTaxConfig(createDefaultTaxConfig());
    setIndustry(createInitialIndustryState());
    const initInv = createInitialInvestmentState();
    setInvestments(initInv);
    investmentsRef.current = initInv;
    setExpeditions([]);
    setDiscoveredZones([]);
    setPendingUnclaimed(null);
    setRebellions([]);
    rebellionsRef.current = [];
    setTrainingQueue([]);
    trainingQueueRef.current = [];
    setCaravans([]);
    caravansRef.current = [];
    setRelationMode(false);
    setInvasions([]);
    invasionsRef.current = [];
    setSelectedCityId(null);
    setSelectedInvasionId(null);
    setPeaceWelfarePenalty(0);
    const defaultCities: MapCity[] = [
      { id: 'c_center', name: 'Mərkəz şəhər', isBorder: false, offsetX: 0, offsetY: 0, garrison: 0, borderClosed: false },
      { id: 'c_north', name: 'Şimal qalası', isBorder: true, offsetX: 0, offsetY: -12, garrison: 0, borderClosed: false },
      { id: 'c_south', name: 'Cənub qalası', isBorder: true, offsetX: 0, offsetY: 12, garrison: 0, borderClosed: false },
      { id: 'c_west', name: 'Qərb qapısı', isBorder: true, offsetX: -14, offsetY: 0, garrison: 0, borderClosed: false },
      { id: 'c_east', name: 'Şərq qapısı', isBorder: true, offsetX: 14, offsetY: 0, garrison: 0, borderClosed: false },
    ];
    setCities(defaultCities);
    citiesRef.current = defaultCities;
    const initMilitary = createInitialMilitaryState(
      pendingCountry.meta.economy,
      pendingCountry.key
    );
    setMilitary(initMilitary);
    militaryRef.current = initMilitary;
    const initDossier = getCountryDossier(
      pendingCountry.key,
      pendingCountry.meta.nameAz,
      pendingCountry.meta.region,
      pendingCountry.meta.economy,
      (k) => getCountryMeta(k, k).nameAz
    );
    setLivePopulationM(initDossier.populationM);
    livePopulationMRef.current = initDossier.populationM;
    setRawMaterials(120);
    rawMaterialsRef.current = 120;
    setDayCount(1);
    setTradeRoutes([]);
    tradeRoutesRef.current = [];
    setAllyAidCooldownUntil(0);
    setForeignInitialTab('war');
    setInflationPressure(0);
    inflationPressureRef.current = 0;
    lastInflationNewsAtRef.current = 0;
    completedJobIdsRef.current.clear();
    setNowMs(Date.now());
    setNewsItems([
      createWelcomeNews(pendingCountry.meta.nameAz, pendingCountry.meta.capital),
    ]);
    setUnreadNews(1);
    setToastNews(null);
    setActiveWars([]);
    activeWarsRef.current = [];
    setOccupiedTerritories([]);
    occupiedRef.current = [];
    setPendingOverflight(null);
    pendingOverflightRef.current = null;
    setSummitState(null);
    setRelations({});
    relationsRef.current = {};
    setDiplomaticPacts({});
    diplomaticPactsRef.current = {};
    setDiplomaticPactLevels({});
    diplomaticPactLevelsRef.current = {};
    setCountryWeariness({});
    countryWearinessRef.current = {};
    lastRelationInteractionAtRef.current = {};
    setRailExpanded(false);
    policyPinnedRef.current = false;
    askedWarIdsRef.current.clear();
    setPendingCountry(null);
    setInspectedCountry(null);
    setFocusRequest((prev) => ({
      countryKey: pendingCountry.key,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    if (mp.room) {
      mp.selectCountry(
        pendingCountry.key,
        pendingCountry.meta.nameAz,
        pendingCountry.meta.economy,
        pendingCountry.meta.welfare,
        computeMilitaryPower(initMilitary)
      );
    }
    startMedievalMusic(!musicEnabled, musicVolume);
    playPeaceChime();
  }, [pendingCountry, musicEnabled, musicVolume, mp, mpTakenByOther]);

  const handleCancelPending = useCallback(() => {
    setPendingCountry(null);
  }, []);

  const handleReset = useCallback(() => {
    setControlledCountry(null);
    setLiveEconomy(0);
    liveEconomyRef.current = 0;
    setPendingCountry(null);
    setInspectedCountry(null);
    setActivePolicy(null);
    setTaxConfig(createDefaultTaxConfig());
    setIndustry(createInitialIndustryState());
    const blankInv = createInitialInvestmentState();
    setInvestments(blankInv);
    investmentsRef.current = blankInv;
    setExpeditions([]);
    setDiscoveredZones([]);
    setPendingUnclaimed(null);
    setRebellions([]);
    rebellionsRef.current = [];
    setTrainingQueue([]);
    trainingQueueRef.current = [];
    setCaravans([]);
    caravansRef.current = [];
    setRelationMode(false);
    setCities([]);
    citiesRef.current = [];
    setInvasions([]);
    invasionsRef.current = [];
    setSelectedCityId(null);
    setSelectedInvasionId(null);
    setPeaceWelfarePenalty(0);
    const blankMilitary = createInitialMilitaryState(50000, 'default');
    setMilitary(blankMilitary);
    militaryRef.current = blankMilitary;
    setLivePopulationM(0);
    livePopulationMRef.current = 0;
    setRawMaterials(120);
    rawMaterialsRef.current = 120;
    setDayCount(1);
    setTradeRoutes([]);
    tradeRoutesRef.current = [];
    setAllyAidCooldownUntil(0);
    setForeignInitialTab('war');
    setInflationPressure(0);
    inflationPressureRef.current = 0;
    lastInflationNewsAtRef.current = 0;
    completedJobIdsRef.current.clear();
    setActiveWars([]);
    activeWarsRef.current = [];
    setOccupiedTerritories([]);
    occupiedRef.current = [];
    setPendingOverflight(null);
    pendingOverflightRef.current = null;
    setSummitState(null);
    setRelations({});
    relationsRef.current = {};
    setDiplomaticPacts({});
    diplomaticPactsRef.current = {};
    setDiplomaticPactLevels({});
    diplomaticPactLevelsRef.current = {};
    setCountryWeariness({});
    countryWearinessRef.current = {};
    lastRelationInteractionAtRef.current = {};
    setRailExpanded(false);
    policyPinnedRef.current = false;
    askedWarIdsRef.current.clear();
    setNewsItems([]);
    setUnreadNews(0);
    setToastNews(null);
    if (!mp.room) {
      setShowMainMenu(true);
    }
    playResetChime();
  }, [mp.room]);

  const handleFocusCountryKey = useCallback((countryKey: string) => {
    setFocusRequest((prev) => ({
      countryKey,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setActivePolicy(null);
    }
  }, []);

  const handleRespondOverflight = useCallback(
    (granted: boolean) => {
      const req = pendingOverflightRef.current;
      if (!req || !controlledCountry) return;

      const reqName = getCountryMeta(req.requesterKey, req.requesterKey).nameAz;
      const targetName = getCountryMeta(req.targetKey, req.targetKey).nameAz;

      if (granted) {
        lastRelationInteractionAtRef.current[req.requesterKey] = Date.now();
        setRelations((prev) => ({
          ...prev,
          [req.requesterKey]: Math.min(100, (prev[req.requesterKey] ?? 0) + 1),
        }));
        setActiveWars((prev) =>
          prev.map((w) =>
            w.id === req.warId
              ? {
                  ...w,
                  overflightGrantedToKey: req.requesterKey,
                  overflightTransitKey: controlledCountry.key,
                }
              : w
          )
        );
        playUiTap();
      }

      pushNews(createOverflightNews(reqName, targetName, granted));
      setPendingOverflight(null);
      pendingOverflightRef.current = null;
    },
    [controlledCountry, pushNews]
  );

  const handleSendWarAid = useCallback(
    (targetKey: string, aidType: WarAidType) => {
      if (!controlledCountry) return;
      // Block sending aid to a country currently at war with the player
      const atWarWithPlayer = activeWarsRef.current.some(
        (w) =>
          (w.attackerKey === controlledCountry.key && w.defenderKey === targetKey) ||
          (w.attackerKey === targetKey && w.defenderKey === controlledCountry.key)
      );
      if (atWarWithPlayer) return;
      const aid = WAR_AID_DEFS.find((d) => d.id === aidType);
      if (!aid) return;
      if (liveEconomyRef.current < aid.economyCost) return;
      if (militaryRef.current.soldiers < aid.soldierCost) return;

      const activeWar = activeWarsRef.current.find(
        (w) => w.attackerKey === targetKey || w.defenderKey === targetKey
      );
      if (!activeWar) return;

      if (aid.economyCost > 0) {
        const nextEco = Math.max(0, liveEconomyRef.current - aid.economyCost);
        liveEconomyRef.current = nextEco;
        setLiveEconomy(nextEco);

        const spike = computeInflationSpike(aid.economyCost, controlledCountry.meta.economy);
        if (spike > 0) {
          const nextPressure =
            Math.round(Math.min(35, inflationPressureRef.current + spike) * 10) / 10;
          inflationPressureRef.current = nextPressure;
          setInflationPressure(nextPressure);
        }
      }

      if (aid.soldierCost > 0) {
        const nextMilitary: MilitaryState = {
          ...militaryRef.current,
          soldiers: Math.max(0, militaryRef.current.soldiers - aid.soldierCost),
        };
        militaryRef.current = nextMilitary;
        setMilitary(nextMilitary);
      }

      lastRelationInteractionAtRef.current[targetKey] = Date.now();
      setRelations((prev) => ({
        ...prev,
        [targetKey]: Math.min(100, (prev[targetKey] ?? 0) + aid.relationGain),
      }));

      setActiveWars((prev) =>
        prev.map((w) => {
          if (w.id !== activeWar.id) return w;
          if (w.attackerKey === targetKey) {
            return { ...w, attackerAidBonus: w.attackerAidBonus + aid.warPowerBoost };
          }
          return { ...w, defenderAidBonus: w.defenderAidBonus + aid.warPowerBoost };
        })
      );

      const targetName = getCountryMeta(targetKey, targetKey).nameAz;
      pushNews(
        createWarAidNews(
          controlledCountry.meta.nameAz,
          targetName,
          aid.label,
          aid.relationGain
        )
      );
      playGoldCoins();
    },
    [controlledCountry, pushNews]
  );

  const handleEstablishRelation = useCallback(
    (targetKey: string, pactId: RelationAgreementId) => {
      if (!controlledCountry || targetKey === controlledCountry.key) return;
      // Block establishing relations with a country currently at war with the player
      const atWarWithPlayer = activeWarsRef.current.some(
        (w) =>
          (w.attackerKey === controlledCountry.key && w.defenderKey === targetKey) ||
          (w.attackerKey === targetKey && w.defenderKey === controlledCountry.key)
      );
      if (atWarWithPlayer) return;
      const pact = RELATION_AGREEMENT_DEFS.find((d) => d.id === pactId);
      if (!pact) return;
      if (liveEconomyRef.current < pact.economyCost) return;

      if (pact.economyCost > 0) {
        const nextEco = Math.max(0, liveEconomyRef.current - pact.economyCost);
        liveEconomyRef.current = nextEco;
        setLiveEconomy(nextEco);
      }

      lastRelationInteractionAtRef.current[targetKey] = Date.now();

      setDiplomaticPacts((prev) => {
        const list = prev[targetKey] ?? [];
        if (list.includes(pactId)) return prev;
        return { ...prev, [targetKey]: [...list, pactId] };
      });

      setDiplomaticPactLevels((prev) => {
        const currentForCountry = prev[targetKey] ?? {};
        const nextLevel = (currentForCountry[pactId] ?? 0) + 1;
        return {
          ...prev,
          [targetKey]: {
            ...currentForCountry,
            [pactId]: nextLevel,
          },
        };
      });

      setRelations((prev) => ({
        ...prev,
        [targetKey]: Math.min(100, (prev[targetKey] ?? 0) + pact.relationGain),
      }));

      const targetName = getCountryMeta(targetKey, targetKey).nameAz;
      pushNews(
        createRelationPactNews(
          controlledCountry.meta.nameAz,
          targetName,
          pact.label,
          pact.relationGain
        )
      );
      playGoldCoins();
    },
    [controlledCountry, pushNews]
  );

  const handleOpenWarPanel = useCallback(() => {
    setForeignInitialTab('war');
    policyPinnedRef.current = true;
    setActivePolicy('foreign');
    setRailExpanded(true);
    setInspectedCountry(null);
  }, []);

  const handleDeclareWar = useCallback(
    (targetKey: string) => {
      if (!controlledCountry || targetKey === controlledCountry.key) return;
      const alreadyAtWar = activeWarsRef.current.some(
        (w) =>
          (w.attackerKey === controlledCountry.key && w.defenderKey === targetKey) ||
          (w.attackerKey === targetKey && w.defenderKey === controlledCountry.key)
      );
      if (alreadyAtWar) {
        handleOpenWarPanel();
        return;
      }

      const isNeighbor = areCountriesNeighbors(controlledCountry.key, targetKey);
      // In multiplayer, if target realm is controlled by another live player, delegate to server-authoritative WebSocket room
      const enemyHuman = mp.room?.players.find(
        (p) => p.id !== mp.playerId && p.countryKey === targetKey
      );
      if (enemyHuman) {
        mp.declareWar(targetKey, isNeighbor);
        setTradeRoutes((prev) => prev.filter((r) => r.partnerKey !== targetKey));
        setInspectedCountry(null);
        setFocusRequest((prev) => ({ countryKey: targetKey, nonce: (prev?.nonce ?? 0) + 1 }));
        playSwordDraw();
        triggerSoundBanner('war', `${t.warStartedBanner} — ${enemyHuman.countryName ?? enemyHuman.name}`);
        return;
      }
      const warId = `war_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newWar: ActiveWar = {
        id: warId,
        attackerKey: controlledCountry.key,
        defenderKey: targetKey,
        startedAt: Date.now(),
        durationMs: 600000,
        isNeighbor,
        frontProgress: 0,
        attackerAidBonus: 0,
        defenderAidBonus: 0,
        attackerAllies: [],
        defenderAllies: [],
        reportedMilestone: 0,
      };
      setActiveWars((prev) => [...prev, newWar]);
      // Break any active trade route with the new enemy
      setTradeRoutes((prev) => prev.filter((r) => r.partnerKey !== targetKey));
      // Slight relation drop with target
      setRelations((prev) => {
        if (!prev[targetKey]) return prev;
        return { ...prev, [targetKey]: Math.max(0, prev[targetKey] - 25) };
      });

      const targetName = getCountryMeta(targetKey, targetKey).nameAz;
      pushNews(
        createWarDeclarationNews(
          controlledCountry.meta.nameAz,
          targetName,
          targetKey,
          isNeighbor
        )
      );
      handleOpenWarPanel();
      setFocusRequest((prev) => ({ countryKey: targetKey, nonce: (prev?.nonce ?? 0) + 1 }));
      playSwordDraw();
      triggerSoundBanner('war', `${t.warStartedBanner} — ${targetName}`);
    },
    [controlledCountry, handleOpenWarPanel, pushNews, t.warStartedBanner, triggerSoundBanner, mp]
  );

  const handleWarAttack = useCallback(
    (warId: string, methodId: WarAttackMethodId) => {
      if (!controlledCountry) return;
      const method = WAR_ATTACK_DEFS.find((d) => d.id === methodId);
      if (!method) return;
      if (liveEconomyRef.current < method.economyCost) return;
      if (militaryRef.current.soldiers < method.soldierCost) return;

      const war = activeWarsRef.current.find((w) => w.id === warId);
      if (!war) return;
      const isAttacker = war.attackerKey === controlledCountry.key;
      const oppKey = isAttacker ? war.defenderKey : war.attackerKey;

      const nextEco = Math.max(0, liveEconomyRef.current - method.economyCost);
      liveEconomyRef.current = nextEco;
      setLiveEconomy(nextEco);

      if (method.soldierCost > 0) {
        const nextMil: MilitaryState = {
          ...militaryRef.current,
          soldiers: Math.max(0, militaryRef.current.soldiers - method.soldierCost),
        };
        militaryRef.current = nextMil;
        setMilitary(nextMil);
      }

      const spike = computeInflationSpike(method.economyCost, controlledCountry.meta.economy) * 0.7;
      if (spike > 0) {
        const nextPressure =
          Math.round(Math.min(40, inflationPressureRef.current + spike) * 10) / 10;
        inflationPressureRef.current = nextPressure;
        setInflationPressure(nextPressure);
      }

      // Immediately apply real war attrition to the enemy country
      const powerHit =
        methodId === 'missile' ? 3.8 : methodId === 'air' ? 3.0 : methodId === 'tank' ? 2.4 : 1.7;
      const ecoHit =
        methodId === 'missile' ? 2.4 : methodId === 'air' ? 1.9 : methodId === 'tank' ? 1.3 : 0.8;
      const infHit = methodId === 'missile' ? 0.9 : methodId === 'air' ? 0.7 : 0.45;
      const popHit = methodId === 'missile' ? 0.45 : methodId === 'air' ? 0.35 : 0.25;
      setCountryWeariness((prev) => {
        const cur = prev[oppKey] ?? { ecoLostPct: 0, powerLostPct: 0, inflationAdded: 0, popLostPct: 0 };
        const next: Record<string, CountryWarWeariness> = {
          ...prev,
          [oppKey]: {
            ecoLostPct: Math.min(65, Math.round((cur.ecoLostPct + ecoHit) * 100) / 100),
            powerLostPct: Math.min(70, Math.round((cur.powerLostPct + powerHit) * 100) / 100),
            inflationAdded: Math.min(28, Math.round((cur.inflationAdded + infHit) * 100) / 100),
            popLostPct: Math.min(18, Math.round((cur.popLostPct + popHit) * 100) / 100),
          },
        };
        countryWearinessRef.current = next;
        return next;
      });

      setActiveWars((prev) =>
        prev.map((w) => {
          if (w.id !== warId) return w;
          const delta = isAttacker ? method.frontPush : -method.frontPush;
          return {
            ...w,
            frontProgress: Math.max(-65, Math.min(65, Math.round((w.frontProgress + delta) * 10) / 10)),
          };
        })
      );

      const targetName = getCountryMeta(oppKey, oppKey).nameAz;
      pushNews(
        createWarAttackNews(
          controlledCountry.meta.nameAz,
          targetName,
          method.label,
          method.frontPush
        )
      );
      if (methodId === 'missile' || methodId === 'air') {
        playCannonBoom();
      } else {
        playCavalryCharge();
      }
    },
    [controlledCountry, pushNews]
  );

  const handleRequestAllyAid = useCallback(
    (warId: string) => {
      if (!controlledCountry) return;
      const now = Date.now();
      if (now < allyAidCooldownUntil) return;
      const war = activeWarsRef.current.find((w) => w.id === warId);
      if (!war) return;
      const isAttacker = war.attackerKey === controlledCountry.key;
      const oppKey = isAttacker ? war.defenderKey : war.attackerKey;

      const allies = Object.entries(relationsRef.current)
        .filter(([k, pct]) => pct > 0 && k !== controlledCountry.key && k !== oppKey)
        .sort((a, b) => b[1] - a[1]);
      if (allies.length === 0) return;

      let totalSoldiers = 0;
      let totalEcoM = 0;
      let totalPush = 0;
      for (const [allyKey, pct] of allies) {
        const levels = diplomaticPactLevelsRef.current[allyKey] ?? {};
        const pactLvSum = Object.values(levels).reduce((s, v) => s + (v ?? 0), 0);
        // Stronger affinity and more pact levels produce significantly larger aid
        const weight = pct / 10 + pactLvSum * 0.65;
        totalSoldiers += Math.round(weight * 420);
        totalEcoM += Math.round(weight * 120);
        totalPush += weight * 0.48;
      }
      totalPush = Math.min(5, Math.max(1, Math.round(totalPush * 0.35)));

      const nextMil: MilitaryState = {
        ...militaryRef.current,
        soldiers: militaryRef.current.soldiers + totalSoldiers,
      };
      militaryRef.current = nextMil;
      setMilitary(nextMil);

      const nextEco = liveEconomyRef.current + totalEcoM;
      liveEconomyRef.current = nextEco;
      setLiveEconomy(nextEco);

      setActiveWars((prev) =>
        prev.map((w) => {
          if (w.id !== warId) return w;
          const delta = isAttacker ? totalPush : -totalPush;
          return {
            ...w,
            frontProgress: Math.max(-65, Math.min(65, w.frontProgress + delta)),
            attackerAidBonus: isAttacker ? w.attackerAidBonus + Math.round(totalSoldiers * 0.3) : w.attackerAidBonus,
            defenderAidBonus: !isAttacker ? w.defenderAidBonus + Math.round(totalSoldiers * 0.3) : w.defenderAidBonus,
          };
        })
      );

      setAllyAidCooldownUntil(now + 18000);
      setNowMs(now);

      const topAllyName = getCountryMeta(allies[0][0], allies[0][0]).nameAz;
      pushNews(createAllyAidReceivedNews(allies.length, topAllyName, totalSoldiers, totalEcoM));
      playCavalryCharge();
    },
    [allyAidCooldownUntil, controlledCountry, pushNews]
  );

  const handleCallAllyToWar = useCallback(
    (warId: string, allyKey: string) => {
      if (!controlledCountry) return;
      const war = activeWarsRef.current.find((w) => w.id === warId);
      if (!war) return;
      const isAttacker = war.attackerKey === controlledCountry.key;
      const oppKey = isAttacker ? war.defenderKey : war.attackerKey;
      if (war.attackerAllies.includes(allyKey) || war.defenderAllies.includes(allyKey)) return;

      const relPct = relationsRef.current[allyKey] ?? 0;
      const levels = diplomaticPactLevelsRef.current[allyKey] ?? {};
      const pactLvSum = Object.values(levels).reduce((s, v) => s + (v ?? 0), 0);
      const joinChance = Math.min(94, Math.max(20, Math.round(relPct * 0.9 + 12 + pactLvSum * 2)));
      const accepted = Math.random() * 100 <= joinChance;

      const allyName = getCountryMeta(allyKey, allyKey).nameAz;
      const enemyName = getCountryMeta(oppKey, oppKey).nameAz;

      if (accepted) {
        const now = Date.now();
        setActiveWars((prev) =>
          prev.map((w) => {
            if (w.id !== warId) return w;
            const delta = isAttacker ? 1 : -1;
            const nextFront = Math.max(-65, Math.min(65, Math.round((w.frontProgress + delta) * 10) / 10));
            if (isAttacker) {
              return {
                ...w,
                frontProgress: nextFront,
                attackerAllies: [...w.attackerAllies, allyKey],
                lastAllyStrikeKey: allyKey,
                lastAllyStrikeAt: now,
              };
            }
            return {
              ...w,
              frontProgress: nextFront,
              defenderAllies: [...w.defenderAllies, allyKey],
              lastAllyStrikeKey: allyKey,
              lastAllyStrikeAt: now,
            };
          })
        );
        // Immediate opening attrition hit on enemy from joining ally
        setCountryWeariness((prev) => {
          const cur = prev[oppKey] ?? { ecoLostPct: 0, powerLostPct: 0, inflationAdded: 0, popLostPct: 0 };
          const next: Record<string, CountryWarWeariness> = {
            ...prev,
            [oppKey]: {
              ecoLostPct: Math.min(65, Math.round((cur.ecoLostPct + 1.2) * 100) / 100),
              powerLostPct: Math.min(70, Math.round((cur.powerLostPct + 1.8) * 100) / 100),
              inflationAdded: Math.min(28, Math.round((cur.inflationAdded + 0.5) * 100) / 100),
              popLostPct: Math.min(18, Math.round((cur.popLostPct + 0.25) * 100) / 100),
            },
          };
          countryWearinessRef.current = next;
          return next;
        });
        pushNews(createAllyJoinedWarNews(allyName, enemyName, allyKey));
        playCavalryCharge();
      } else {
        pushNews(createAllyRefusedWarNews(allyName));
      }
    },
    [controlledCountry, pushNews]
  );

  const handleOpenPeaceSummit = useCallback(
    (warId: string) => {
      const war = activeWarsRef.current.find((w) => w.id === warId);
      if (!war) return;
      const summitCity = pickSummitCity();
      setSummitState({ warId, summitCity });
    },
    []
  );

  const handleSignPeaceTreaty = useCallback(
    (warId: string, moneyM: number, landPct: number, summitCity: string) => {
      if (!controlledCountry) return;
      const war = activeWarsRef.current.find((w) => w.id === warId);
      if (!war) {
        setSummitState(null);
        return;
      }
      const isAttacker = war.attackerKey === controlledCountry.key;
      const oppKey = isAttacker ? war.defenderKey : war.attackerKey;
      const oppMeta = getCountryMeta(oppKey, oppKey);
      const oppColor = getCountryBaseColor(oppKey, oppMeta.region);

      // Apply indemnity transfer & heavy welfare penalty when player pays large war ransom
      if (moneyM !== 0) {
        const nextEco = Math.max(0, liveEconomyRef.current + moneyM);
        liveEconomyRef.current = nextEco;
        setLiveEconomy(nextEco);
        if (moneyM < 0) {
          const drop = Math.min(20, Math.max(2, Math.round(Math.abs(moneyM) / Math.max(100, controlledCountry.meta.economy * 0.03))));
          setPeaceWelfarePenalty((prev) => Math.min(40, prev + drop));
        }
      }

      // Officially annex agreed territory permanently on the map!
      if (landPct > 0) {
        setOccupiedTerritories((prev) => [
          ...prev.filter((o) => !(o.loserKey === oppKey && o.winnerKey === controlledCountry.key)),
          {
            loserKey: oppKey,
            winnerKey: controlledCountry.key,
            winnerColor: controlledCountry.color,
            since: Date.now(),
            capturePct: Math.min(100, Math.round(landPct)),
          },
        ]);
      } else if (landPct < 0) {
        setOccupiedTerritories((prev) => [
          ...prev.filter((o) => !(o.loserKey === controlledCountry.key && o.winnerKey === oppKey)),
          {
            loserKey: controlledCountry.key,
            winnerKey: oppKey,
            winnerColor: oppColor,
            since: Date.now(),
            capturePct: Math.min(100, Math.round(Math.abs(landPct))),
          },
        ]);
      }

      setActiveWars((prev) => prev.filter((w) => w.id !== warId));
      setSummitState(null);
      pushNews(
        createPeaceSummitSignedNews(
          summitCity,
          controlledCountry.meta.nameAz,
          oppMeta.nameAz,
          moneyM,
          landPct
        )
      );
      if (landPct > 0 || moneyM > 0) {
        playVictoryFanfare();
        triggerSoundBanner('victory', `${t.victoryBanner} — ${oppMeta.nameAz}`);
      } else if (landPct < 0) {
        playDefeatHorn();
        triggerSoundBanner('defeat', `${t.defeatBanner} — ${oppMeta.nameAz}`);
      } else {
        playPeaceChime();
        triggerSoundBanner('peace', `${t.peaceBanner} — ${oppMeta.nameAz}`);
      }
    },
    [controlledCountry, pushNews, t.defeatBanner, t.peaceBanner, t.victoryBanner, triggerSoundBanner]
  );

  const handleProposeTradeRoute = useCallback(
    (partnerKey: string) => {
      if (!controlledCountry || partnerKey === controlledCountry.key) return;
      if (tradeRoutesRef.current.some((r) => r.partnerKey === partnerKey)) return;
      const atWarWithPlayer = activeWarsRef.current.some(
        (w) =>
          (w.attackerKey === controlledCountry.key && w.defenderKey === partnerKey) ||
          (w.attackerKey === partnerKey && w.defenderKey === controlledCountry.key)
      );
      if (atWarWithPlayer) return;
      const relPct = relationsRef.current[partnerKey] ?? 0;
      const chancePct = Math.min(95, Math.max(25, Math.round(relPct * 0.88 + 20)));
      const accepted = Math.random() * 100 <= chancePct;
      const partnerName = getCountryMeta(partnerKey, partnerKey).nameAz;
      lastRelationInteractionAtRef.current[partnerKey] = Date.now();

      if (accepted) {
        const rawBoost = Math.max(8, Math.round(10 + relPct * 0.25));
        const incomeBoost = Math.max(
          80,
          Math.round(controlledCountry.meta.economy * 0.002 + relPct * 2.5)
        );
        const route: TradeRoute = {
          id: `tr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          partnerKey,
          establishedAt: Date.now(),
          rawBoost,
          incomePerTick: incomeBoost,
          currencyBoost: 0.02 + relPct * 0.0005,
        };
        setTradeRoutes((prev) => [...prev, route]);
        setRawMaterials((prev) => {
          const next = prev + rawBoost * 2;
          rawMaterialsRef.current = next;
          return next;
        });
        setRelations((prev) => ({
          ...prev,
          [partnerKey]: Math.min(100, (prev[partnerKey] ?? 0) + 3),
        }));
        pushNews(createTradeRouteNews(partnerName, true, rawBoost));
        playGoldCoins();
      } else {
        pushNews(createTradeRouteNews(partnerName, false, 0));
      }
    },
    [controlledCountry, pushNews]
  );

  // Cleanup hover close timer on unmount
  useEffect(() => {
    return () => {
      if (hoverCloseTimerRef.current !== null) {
        window.clearTimeout(hoverCloseTimerRef.current);
      }
    };
  }, []);

  const cancelHoverClose = useCallback(() => {
    if (hoverCloseTimerRef.current !== null) {
      window.clearTimeout(hoverCloseTimerRef.current);
      hoverCloseTimerRef.current = null;
    }
  }, []);

  const handleRailMouseEnter = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    cancelHoverClose();
    setRailExpanded(true);
  }, [cancelHoverClose]);

  const handleRailItemHover = useCallback(
    (panel: Exclude<PolicyPanel, null>) => {
      if (typeof window !== 'undefined' && window.innerWidth < 768) return;
      cancelHoverClose();
      setRailExpanded(true);
      setActivePolicy((prev) => {
        if (panel === 'news' && prev !== 'news') {
          setUnreadNews(0);
          setToastNews(null);
        }
        return panel;
      });
    },
    [cancelHoverClose]
  );

  const handleRailMouseLeave = useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    cancelHoverClose();
    hoverCloseTimerRef.current = window.setTimeout(() => {
      if (!policyPinnedRef.current) {
        setActivePolicy(null);
        setRailExpanded(false);
      }
    }, 220);
  }, [cancelHoverClose]);

  const closePolicyPanel = useCallback(() => {
    policyPinnedRef.current = false;
    setActivePolicy(null);
    setRailExpanded(false);
  }, []);

  // Autonomous world diplomacy news, slow rare AI wars, neighbor tanks vs distant air strikes & peace treaties
  useEffect(() => {
    if (!controlledCountry) return;
    const playerKey = controlledCountry.key;
    let diplomacyCount = 0;

    const emitDiplomacy = () => {
      const pair =
        diplomacyCount === 0 ? (['031', '860'] as [string, string]) : pickRandomDiplomacyPair();
      diplomacyCount += 1;
      const nameA = getCountryMeta(pair[0], pair[0]).nameAz;
      const nameB = getCountryMeta(pair[1], pair[1]).nameAz;
      const tpl =
        diplomacyCount === 1
          ? DIPLOMACY_TEMPLATES[0]
          : DIPLOMACY_TEMPLATES[Math.floor(Math.random() * DIPLOMACY_TEMPLATES.length)];
      const { headline, body } = tpl(nameA, nameB);
      pushNews(createGlobalDiplomacyNews(headline, body, pair[0]));
    };

    const tryStartWar = (probability: number) => {
      if (activeWarsRef.current.length >= 2) return;
      if (Math.random() > probability) return;
      const occupiedLosers = new Set(occupiedRef.current.map((o) => o.loserKey));
      const pair = pickAutonomousWarPair(playerKey, activeWarsRef.current, occupiedLosers);
      if (!pair) return;
      const [attackerKey, defenderKey] = pair;
      const isNeighbor = areCountriesNeighbors(attackerKey, defenderKey);
      const warId = `war_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      // Slow, drawn-out conflicts lasting ~4.5–6 minutes before peace treaty
      const durationMs = 260000 + Math.floor(Math.random() * 100000);
      const newWar: ActiveWar = {
        id: warId,
        attackerKey,
        defenderKey,
        startedAt: Date.now(),
        durationMs,
        isNeighbor,
        frontProgress: 0,
        attackerAidBonus: 0,
        defenderAidBonus: 0,
        attackerAllies: [],
        defenderAllies: [],
        reportedMilestone: 0,
      };
      setActiveWars((prev) => [...prev, newWar]);
      const atkName = getCountryMeta(attackerKey, attackerKey).nameAz;
      const defName = getCountryMeta(defenderKey, defenderKey).nameAz;
      pushNews(createWarDeclarationNews(atkName, defName, attackerKey, isNeighbor));
    };

    // Calm global diplomacy news
    const firstDiploTimer = window.setTimeout(emitDiplomacy, 25000);
    const diploInterval = window.setInterval(emitDiplomacy, 55000);

    // Rare, slow autonomous wars
    const firstWarTimer = window.setTimeout(() => tryStartWar(0.55), 80000);
    const warInterval = window.setInterval(() => tryStartWar(0.22), 140000);

    // Check flight-corridor overflight (non-neighbors only), slow frontline movement & peace treaties
    const checkTimer = window.setInterval(() => {
      const now = Date.now();
      const wars = activeWarsRef.current;

      // Only non-neighboring distant nations request overflight when player lies on their corridor
      if (!pendingOverflightRef.current) {
        const candidate = wars.find(
          (w) => !w.isNeighbor && !askedWarIdsRef.current.has(w.id) && now - w.startedAt >= 12000
        );
        if (candidate) {
          askedWarIdsRef.current.add(candidate.id);
          const atkNeedsCorridor = isCountryOnFlightCorridor(
            candidate.attackerKey,
            candidate.defenderKey,
            playerKey
          );
          const defNeedsCorridor = isCountryOnFlightCorridor(
            candidate.defenderKey,
            candidate.attackerKey,
            playerKey
          );
          if (atkNeedsCorridor || defNeedsCorridor) {
            const atkAsks =
              atkNeedsCorridor && (!defNeedsCorridor || Math.random() < 0.65);
            const requesterKey = atkAsks ? candidate.attackerKey : candidate.defenderKey;
            const targetKey = atkAsks ? candidate.defenderKey : candidate.attackerKey;
            setPendingOverflight({
              id: `ovf_${now}`,
              warId: candidate.id,
              requesterKey,
              targetKey,
            });
          }
        }
      }

      if (wars.length === 0) return;

      const updatedWars: ActiveWar[] = [];
      const pendingNews: NewsItem[] = [];
      const fightingKeys = new Set<string>();
      const wearUpdates: Record<string, CountryWarWeariness> = { ...countryWearinessRef.current };

      const addWear = (k: string, dEco: number, dPow: number, dInf: number, dPop: number) => {
        if (k === playerKey) return;
        const cur = wearUpdates[k] ?? { ecoLostPct: 0, powerLostPct: 0, inflationAdded: 0, popLostPct: 0 };
        wearUpdates[k] = {
          ecoLostPct: Math.min(65, Math.round((cur.ecoLostPct + dEco) * 100) / 100),
          powerLostPct: Math.min(70, Math.round((cur.powerLostPct + dPow) * 100) / 100),
          inflationAdded: Math.min(28, Math.round((cur.inflationAdded + dInf) * 100) / 100),
          popLostPct: Math.min(18, Math.round((cur.popLostPct + dPop) * 100) / 100),
        };
      };

      const getAiEffectivePower = (k: string) => {
        const m = getCountryMeta(k, k);
        const base = computeMilitaryPower(createInitialMilitaryState(m.economy, k));
        const lostPct = wearUpdates[k]?.powerLostPct ?? 0;
        return Math.max(base * 0.25, base * (1 - lostPct / 100));
      };

      for (const w of wars) {
        const atkMeta = getCountryMeta(w.attackerKey, w.attackerKey);
        const defMeta = getCountryMeta(w.defenderKey, w.defenderKey);
        const playerIsAtk = w.attackerKey === playerKey;
        const playerIsDef = w.defenderKey === playerKey;
        const isPlayerWar = playerIsAtk || playerIsDef;

        fightingKeys.add(w.attackerKey);
        fightingKeys.add(w.defenderKey);
        for (const ak of w.attackerAllies) fightingKeys.add(ak);
        for (const dk of w.defenderAllies) fightingKeys.add(dk);

        const sumAllyPower = (keys: string[]) =>
          keys.reduce((sum, ak) => sum + getAiEffectivePower(ak) * 0.5, 0);

        const atkBasePower = playerIsAtk
          ? computeMilitaryPower(militaryRef.current)
          : getAiEffectivePower(w.attackerKey);
        const defBasePower = playerIsDef
          ? computeMilitaryPower(militaryRef.current)
          : getAiEffectivePower(w.defenderKey);

        const atkPower = atkBasePower + sumAllyPower(w.attackerAllies) + w.attackerAidBonus;
        const defPower = defBasePower + sumAllyPower(w.defenderAllies) + w.defenderAidBonus;

        // Player war: realistic slow frontline movement, live enemy attrition, active player & enemy allies!
        if (isPlayerWar) {
          const enemyKey = playerIsAtk ? w.defenderKey : w.attackerKey;
          const enemyMeta = playerIsAtk ? defMeta : atkMeta;
          const playerPowerNow = playerIsAtk ? atkPower : defPower;
          const enemyPowerNow = playerIsAtk ? defPower : atkPower;
          const playerAlliesNow = playerIsAtk ? w.attackerAllies : w.defenderAllies;
          const enemyAlliesNow = playerIsAtk ? w.defenderAllies : w.attackerAllies;
          const nextEnemyAllies = [...enemyAlliesNow];

          let nextProgress = w.frontProgress;
          let lastEnemyStrikeType = w.lastEnemyStrikeType;
          let lastEnemyStrikeAt = w.lastEnemyStrikeAt;
          let lastAllyStrikeKey = w.lastAllyStrikeKey;
          let lastAllyStrikeAt = w.lastAllyStrikeAt;
          let lastEnemyAllyStrikeKey = w.lastEnemyAllyStrikeKey;
          let lastEnemyAllyStrikeAt = w.lastEnemyAllyStrikeAt;

          // Ongoing realistic war attrition on the enemy (economy, power, inflation, population)
          addWear(enemyKey, 1.35, 1.45, 0.55, 0.25);
          for (const ak of playerAlliesNow) addWear(ak, 0.45, 0.5, 0.2, 0.08);
          for (const ek of nextEnemyAllies) addWear(ek, 0.5, 0.55, 0.22, 0.08);

          // Enemy calls one of its own allies against you (calm chance, up to 2 allies)
          if (nextEnemyAllies.length < 2 && now - w.startedAt > 18000 && Math.random() < 0.14) {
            const enemyDossier = getCountryDossier(
              enemyKey,
              enemyMeta.nameAz,
              enemyMeta.region,
              enemyMeta.economy,
              (k) => getCountryMeta(k, k).nameAz
            );
            const busyKeys = new Set([playerKey, enemyKey, ...w.attackerAllies, ...w.defenderAllies]);
            const candidateAlly = enemyDossier.allyKeys.find((k) => !busyKeys.has(k));
            if (candidateAlly) {
              nextEnemyAllies.push(candidateAlly);
              lastEnemyAllyStrikeKey = candidateAlly;
              lastEnemyAllyStrikeAt = now;
              const allyName = getCountryMeta(candidateAlly, candidateAlly).nameAz;
              pendingNews.push(createEnemyAllyJoinedNews(enemyMeta.nameAz, allyName, candidateAlly));
            }
          }

          // Active player allies fire rockets & advance on the enemy!
          if (playerAlliesNow.length > 0) {
            const activeAlly =
              playerAlliesNow[Math.floor(Math.random() * playerAlliesNow.length)];
            const allyRatio = getAiEffectivePower(activeAlly) / Math.max(1, getAiEffectivePower(enemyKey));
            const allyPush = Math.round(Math.min(1.4, Math.max(0.5, 0.45 + allyRatio * 0.4)) * 10) / 10;
            const delta = playerIsAtk ? allyPush : -allyPush;
            nextProgress = Math.max(-65, Math.min(65, Math.round((nextProgress + delta) * 10) / 10));
            lastAllyStrikeKey = activeAlly;
            lastAllyStrikeAt = now;
            addWear(enemyKey, 0.7, 0.9, 0.25, 0.12);
            if (Math.random() < 0.42) {
              const allyName = getCountryMeta(activeAlly, activeAlly).nameAz;
              pendingNews.push(
                createAllyStrikeNews(allyName, enemyMeta.nameAz, allyPush, activeAlly)
              );
            }
          }

          // Active enemy allies fire rockets & push against the player!
          if (nextEnemyAllies.length > 0) {
            const activeEnemyAlly =
              nextEnemyAllies[Math.floor(Math.random() * nextEnemyAllies.length)];
            const eAllyRatio = getAiEffectivePower(activeEnemyAlly) / Math.max(1, playerPowerNow);
            const eAllyPush = Math.round(Math.min(1.1, Math.max(0.4, 0.35 + eAllyRatio * 0.45)) * 10) / 10;
            const delta = playerIsAtk ? -eAllyPush : eAllyPush;
            nextProgress = Math.max(-65, Math.min(65, Math.round((nextProgress + delta) * 10) / 10));
            lastEnemyAllyStrikeKey = activeEnemyAlly;
            lastEnemyAllyStrikeAt = now;
            const hitSoldiers = Math.min(militaryRef.current.soldiers, Math.round(eAllyPush * 160));
            if (hitSoldiers > 0) {
              const nextMil: MilitaryState = {
                ...militaryRef.current,
                soldiers: militaryRef.current.soldiers - hitSoldiers,
              };
              militaryRef.current = nextMil;
              setMilitary(nextMil);
            }
            if (Math.random() < 0.42) {
              const eAllyName = getCountryMeta(activeEnemyAlly, activeEnemyAlly).nameAz;
              pendingNews.push(
                createEnemyAllyStrikeNews(eAllyName, eAllyPush, activeEnemyAlly)
              );
            }
          }

          // Realistic enemy counter-offensive: if enemy is STRONGER, they genuinely push deep into your lands!
          const powerRatio = enemyPowerNow / Math.max(1, playerPowerNow);
          const enemyPushMag =
            powerRatio >= 2.2
              ? Math.round(Math.min(7.0, Math.max(4.5, powerRatio * 2.1)) * 10) / 10
              : powerRatio >= 1.4
                ? Math.round(Math.min(4.2, Math.max(2.6, powerRatio * 1.9)) * 10) / 10
                : powerRatio >= 1.0
                  ? Math.round((1.3 + Math.random() * 0.9) * 10) / 10
                  : Math.random() < 0.6
                    ? Math.round((0.4 + Math.random() * 0.5) * 10) / 10
                    : 0;

          if (enemyPushMag > 0) {
            const delta = playerIsAtk ? -enemyPushMag : enemyPushMag;
            nextProgress = Math.max(-65, Math.min(65, Math.round((nextProgress + delta) * 10) / 10));

            const strikePool: Array<'ground' | 'air' | 'missile' | 'naval'> = w.isNeighbor
              ? ['ground', 'missile', 'air', 'naval']
              : ['missile', 'air', 'naval'];
            const strikeType = strikePool[Math.floor(Math.random() * strikePool.length)];
            lastEnemyStrikeType = strikeType;
            lastEnemyStrikeAt = now;

            // Realistic soldier losses on enemy counter-strikes
            const soldierHit = Math.min(
              militaryRef.current.soldiers,
              Math.round(enemyPushMag * 220)
            );
            if (soldierHit > 0) {
              const nextMil: MilitaryState = {
                ...militaryRef.current,
                soldiers: militaryRef.current.soldiers - soldierHit,
              };
              militaryRef.current = nextMil;
              setMilitary(nextMil);
            }

            if (enemyPushMag >= 1.4 || Math.random() < 0.32) {
              pendingNews.push(
                createEnemyCounterStrikeNews(enemyMeta.nameAz, strikeType, enemyPushMag, enemyKey)
              );
            }
          }

          updatedWars.push({
            ...w,
            frontProgress: nextProgress,
            attackerAllies: playerIsAtk ? w.attackerAllies : nextEnemyAllies,
            defenderAllies: playerIsAtk ? nextEnemyAllies : w.defenderAllies,
            lastEnemyStrikeType,
            lastEnemyStrikeAt,
            lastAllyStrikeKey,
            lastAllyStrikeAt,
            lastEnemyAllyStrikeKey,
            lastEnemyAllyStrikeAt,
          });
          continue;
        }

        // Autonomous AI-vs-AI wars: realistic slow attrition & frontline shifts
        addWear(w.attackerKey, 0.85, 0.9, 0.35, 0.14);
        addWear(w.defenderKey, 0.85, 0.9, 0.35, 0.14);

        const ratio = (atkPower - defPower) / Math.max(atkPower, defPower, 1);
        const rawStep = ratio * 0.72;
        const step =
          ratio >= 0
            ? Math.max(0.15, Math.min(0.65, rawStep))
            : Math.min(-0.15, Math.max(-0.65, rawStep));
        const nextProgress = Math.max(-65, Math.min(65, Math.round((w.frontProgress + step) * 10) / 10));
        const absProg = Math.abs(nextProgress);

        // Peace treaty resolution — wars end with official partial border annexation
        if (now - w.startedAt >= w.durationMs) {
          const attackerLeads = nextProgress >= 0;
          const winnerKey = attackerLeads ? w.attackerKey : w.defenderKey;
          const loserKey = attackerLeads ? w.defenderKey : w.attackerKey;
          const winnerMeta = attackerLeads ? atkMeta : defMeta;
          const loserMeta = attackerLeads ? defMeta : atkMeta;
          if (Math.round(absProg) >= 8) {
            setOccupiedTerritories((prev) => [
              ...prev,
              {
                loserKey,
                winnerKey,
                winnerColor: getCountryBaseColor(winnerKey, winnerMeta.region),
                since: Date.now(),
                capturePct: Math.min(65, Math.round(absProg)),
              },
            ]);
          }
          pendingNews.push(
            createWarPeaceTreatyNews(
              winnerMeta.nameAz,
              loserMeta.nameAz,
              winnerKey,
              Math.round(absProg)
            )
          );
          continue;
        }

        // Gentle border-skirmish milestone news at 15%, 30%, 50%
        let reportedMilestone = w.reportedMilestone;
        const nextMilestone = absProg >= 50 ? 50 : absProg >= 30 ? 30 : absProg >= 15 ? 15 : 0;
        if (nextMilestone > reportedMilestone) {
          reportedMilestone = nextMilestone;
          const leadingAttacker = nextProgress >= 0;
          pendingNews.push(
            createTerritoryCaptureNews(
              leadingAttacker ? atkMeta.nameAz : defMeta.nameAz,
              leadingAttacker ? defMeta.nameAz : atkMeta.nameAz,
              nextMilestone,
              leadingAttacker ? w.attackerKey : w.defenderKey
            )
          );
        }

        updatedWars.push({
          ...w,
          frontProgress: nextProgress,
          reportedMilestone,
        });
      }

      // Gentle peacetime recovery for non-warring AI countries
      for (const k of Object.keys(wearUpdates)) {
        if (fightingKeys.has(k)) continue;
        const c = wearUpdates[k];
        const nextEco = Math.max(0, Math.round((c.ecoLostPct - 0.35) * 100) / 100);
        const nextPow = Math.max(0, Math.round((c.powerLostPct - 0.3) * 100) / 100);
        const nextInf = Math.max(0, Math.round((c.inflationAdded - 0.18) * 100) / 100);
        const nextPop = Math.max(0, Math.round((c.popLostPct - 0.04) * 100) / 100);
        if (nextEco === 0 && nextPow === 0 && nextInf === 0 && nextPop === 0) {
          delete wearUpdates[k];
        } else {
          wearUpdates[k] = {
            ecoLostPct: nextEco,
            powerLostPct: nextPow,
            inflationAdded: nextInf,
            popLostPct: nextPop,
          };
        }
      }

      countryWearinessRef.current = wearUpdates;
      setCountryWeariness(wearUpdates);
      setActiveWars(updatedWars);
      for (const item of pendingNews) {
        pushNews(item);
      }
    }, 16000);

    return () => {
      window.clearTimeout(firstDiploTimer);
      window.clearTimeout(firstWarTimer);
      window.clearInterval(diploInterval);
      window.clearInterval(warInterval);
      window.clearInterval(checkTimer);
    };
  }, [controlledCountry, pushNews]);

  // Periodic relation decay: countries neglected for > 25s gradually lose -1% affinity
  useEffect(() => {
    if (!controlledCountry) return;
    const decayTimer = window.setInterval(() => {
      const now = Date.now();
      setRelations((prev) => {
        let changed = false;
        const next: Record<string, number> = { ...prev };
        for (const [k, pct] of Object.entries(prev)) {
          if (pct <= 0) continue;
          const lastAt = lastRelationInteractionAtRef.current[k] ?? 0;
          if (now - lastAt >= 25000) {
            next[k] = Math.max(0, pct - 1);
            lastRelationInteractionAtRef.current[k] = now;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 22000);
    return () => window.clearInterval(decayTimer);
  }, [controlledCountry]);

  // Countdown tick ONLY when ally aid cooldown is active
  useEffect(() => {
    if (allyAidCooldownUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= allyAidCooldownUntil) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [allyAidCooldownUntil]);

  // Live gentle economy tick (every 3s) + trade route gains + active war drain + inflation drift
  useEffect(() => {
    if (!controlledCountry) return;
    const playerKey = controlledCountry.key;
    const baseEco = controlledCountry.meta.economy;
    const baseInf = computeBaseInflation(controlledCountry.meta.welfare, playerKey);

    const econInterval = window.setInterval(() => {
      const taxImpactNow = computeTaxImpact(
        baseEco,
        controlledCountry.meta.welfare,
        taxConfigRef.current
      );
      const baseIncome = computeIncomePerTick(
        baseEco,
        taxImpactNow.totalRateSum,
        taxImpactNow.baselineSum,
        industryRef.current.totalIncomeBoost + investmentsRef.current.totalIncomeBoost
      );

      // Trade route gains (extra income + raw materials)
      const routes = tradeRoutesRef.current;
      let routeIncome = 0;
      let routeRaw = 0;
      for (const r of routes) {
        routeIncome += r.incomePerTick;
        routeRaw += r.rawBoost;
      }
      const oilRaw = industryRef.current.counts.oil_pipeline * 4;
      const totalRawGain = routeRaw + oilRaw + investmentsRef.current.totalRawBonus;
      if (totalRawGain > 0) {
        const nextRaw = rawMaterialsRef.current + totalRawGain;
        rawMaterialsRef.current = nextRaw;
        setRawMaterials(nextRaw);
      }

      // Active player wars drain budget, population, soldiers, and push inflation up
      const playerWarCount = activeWarsRef.current.filter(
        (w) => w.attackerKey === playerKey || w.defenderKey === playerKey
      ).length;

      const warEcoDrain =
        playerWarCount > 0
          ? Math.round((baseEco * 0.008 + 260) * playerWarCount)
          : 0;
      const nextEco = Math.max(0, liveEconomyRef.current + baseIncome + routeIncome - warEcoDrain);
      liveEconomyRef.current = nextEco;
      setLiveEconomy(nextEco);

      if (playerWarCount > 0) {
        // Gradual soldier attrition during war
        const soldierLoss = Math.min(militaryRef.current.soldiers, 320 * playerWarCount);
        if (soldierLoss > 0) {
          const nextMil: MilitaryState = {
            ...militaryRef.current,
            soldiers: militaryRef.current.soldiers - soldierLoss,
          };
          militaryRef.current = nextMil;
          setMilitary(nextMil);
        }
        // Gradual population drain during war
        const popDrain = Math.max(0.01, livePopulationMRef.current * 0.0018 * playerWarCount);
        const nextPop = Math.max(0.5, Math.round((livePopulationMRef.current - popDrain) * 100) / 100);
        livePopulationMRef.current = nextPop;
        setLivePopulationM(nextPop);
      } else {
        // Gentle peacetime population growth
        const nextPop = Math.round((livePopulationMRef.current + 0.01) * 100) / 100;
        if (nextPop !== livePopulationMRef.current) {
          livePopulationMRef.current = nextPop;
          setLivePopulationM(nextPop);
        }
      }

      // Inflation climbs during war or low treasury, cools down with healthy treasury & trade routes
      const ratio = nextEco / Math.max(1, baseEco);
      const tradeCooling = Math.min(0.25, routes.length * 0.05);
      if (playerWarCount > 0) {
        const warSpike = Math.max(0.18, 0.35 * playerWarCount - tradeCooling * 0.5);
        const nextPressure =
          Math.round(Math.min(40, inflationPressureRef.current + warSpike) * 10) / 10;
        inflationPressureRef.current = nextPressure;
        setInflationPressure(nextPressure);
      } else if (ratio < 0.72) {
        const creep = Math.max(0.04, (ratio < 0.45 ? 0.35 : 0.15) - tradeCooling * 0.4);
        const nextPressure = Math.round(Math.min(40, inflationPressureRef.current + creep) * 10) / 10;
        const nextTotalInf = Math.round((baseInf + nextPressure) * 10) / 10;
        inflationPressureRef.current = nextPressure;
        setInflationPressure(nextPressure);
        if (nextTotalInf >= 9 && Date.now() - lastInflationNewsAtRef.current > 16000) {
          lastInflationNewsAtRef.current = Date.now();
          pushNews(
            createInflationNews(
              controlledCountry.meta.nameAz,
              controlledCountry.meta.capital,
              nextTotalInf,
              'low-treasury'
            )
          );
        }
      } else if (
        (ratio >= 0.9 || routes.length > 0 || investmentsRef.current.totalInflationRelief > 0) &&
        inflationPressureRef.current > 0
      ) {
        const cool =
          0.1 + tradeCooling + Math.min(0.45, investmentsRef.current.totalInflationRelief * 0.08);
        const nextPressure = Math.round(Math.max(0, inflationPressureRef.current - cool) * 10) / 10;
        inflationPressureRef.current = nextPressure;
        setInflationPressure(nextPressure);
      }
    }, 8000);

    return () => window.clearInterval(econInterval);
  }, [controlledCountry, pushNews]);

  // Day progression: 1 game day passes every 5 real minutes (300,000 ms)
  useEffect(() => {
    if (!controlledCountry) return;
    const dayTimer = window.setInterval(() => {
      setDayCount((prev) => prev + 1);
    }, 300000);
    return () => window.clearInterval(dayTimer);
  }, [controlledCountry]);

  // Construction queue completion & progress update loop (only runs when building)
  useEffect(() => {
    if (!controlledCountry || industry.queue.length === 0) return;

    const timer = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);

      const completed = industryRef.current.queue.filter(
        (job) =>
          currentNow - job.startedAt >= job.durationMs &&
          !completedJobIdsRef.current.has(job.id)
      );
      if (completed.length > 0) {
        const doneIds = new Set(completed.map((j) => j.id));
        for (const id of doneIds) {
          completedJobIdsRef.current.add(id);
        }
        setIndustry((prev) => {
          const remaining = prev.queue.filter((job) => !doneIds.has(job.id));
          const counts = { ...prev.counts };
          let welfareBonus = prev.totalWelfareBonus;
          let unempDrop = prev.totalUnemploymentDrop;
          let incomeBoost = prev.totalIncomeBoost;

          for (const job of completed) {
            const def = FACILITY_MAP[job.typeId];
            counts[job.typeId] += 1;
            welfareBonus += def.welfareGain;
            unempDrop += def.unemploymentDrop;
            incomeBoost += getFacilityIncomeBoost(controlledCountry.meta.economy, def);
          }

          return {
            counts,
            queue: remaining,
            totalWelfareBonus: welfareBonus,
            totalUnemploymentDrop: Math.round(unempDrop * 10) / 10,
            totalIncomeBoost: incomeBoost,
          };
        });

        for (const job of completed) {
          const def = FACILITY_MAP[job.typeId];
          pushNews(
            createFacilityNews(
              controlledCountry.meta.nameAz,
              controlledCountry.meta.capital,
              def.name,
              'completed',
              def.unemploymentDrop,
              def.welfareGain
            )
          );
        }
        playGoldCoins();
      }
    }, 450);

    return () => window.clearInterval(timer);
  }, [controlledCountry, industry.queue.length, pushNews]);

  const handleBuildFacility = useCallback(
    (typeId: FacilityTypeId) => {
      if (!controlledCountry) return;
      const def = FACILITY_MAP[typeId];
      const pendingOfType = industryRef.current.queue.filter((j) => j.typeId === typeId).length;
      const cost = getFacilityCost(
        controlledCountry.meta.economy,
        def,
        industryRef.current.counts[typeId] + pendingOfType
      );
      if (liveEconomy < cost) return;

      const econBefore = liveEconomy;
      setLiveEconomy((prev) => Math.max(0, prev - cost));

      // Sharp drop in money drives up inflation and worries the public
      const spike = computeInflationSpike(cost, econBefore);
      const baseInf = computeBaseInflation(controlledCountry.meta.welfare, controlledCountry.key);
      const nextPressure = Math.round(Math.min(35, inflationPressureRef.current + spike) * 10) / 10;
      const nextTotalInf = Math.round((baseInf + nextPressure) * 10) / 10;
      setInflationPressure(nextPressure);
      inflationPressureRef.current = nextPressure;

      const startedAt = Date.now();
      setNowMs(startedAt);
      setIndustry((prev) => ({
        ...prev,
        queue: [
          ...prev.queue,
          {
            id: `job_${startedAt}_${Math.random().toString(36).slice(2, 6)}`,
            typeId,
            startedAt,
            durationMs: def.buildSeconds * 1000,
          },
        ],
      }));
      pushNews(
        createFacilityNews(
          controlledCountry.meta.nameAz,
          controlledCountry.meta.capital,
          def.name,
          'started'
        )
      );
      if (spike >= 1.1 || nextTotalInf >= 10) {
        lastInflationNewsAtRef.current = startedAt;
        pushNews(
          createInflationNews(
            controlledCountry.meta.nameAz,
            controlledCountry.meta.capital,
            nextTotalInf,
            'spending'
          )
        );
      }
    },
    [controlledCountry, liveEconomy, pushNews]
  );

  const handleInvest = useCallback(
    (id: InvestmentId) => {
      if (!controlledCountry) return;
      const def = INVESTMENT_MAP[id];
      const currentLevel = investmentsRef.current.levels[id] ?? 0;
      if (def.maxLevel !== null && currentLevel >= def.maxLevel) return;
      const cost = getInvestmentCost(controlledCountry.meta.economy, def, currentLevel);
      if (liveEconomyRef.current < cost) return;

      const nextEco = Math.max(0, liveEconomyRef.current - cost);
      liveEconomyRef.current = nextEco;
      setLiveEconomy(nextEco);

      const nextLevel = currentLevel + 1;
      const incomeGain = getInvestmentIncomeBoost(controlledCountry.meta.economy, def);
      setInvestments((prev) => {
        const next: InvestmentState = {
          levels: { ...prev.levels, [id]: nextLevel },
          totalWelfareBonus: prev.totalWelfareBonus + def.welfareGain,
          totalIncomeBoost: prev.totalIncomeBoost + incomeGain,
          totalRawBonus: prev.totalRawBonus + (def.rawBonus ?? 0),
          totalInflationRelief: prev.totalInflationRelief + (def.inflationRelief ?? 0),
        };
        investmentsRef.current = next;
        return next;
      });
      if (id === 'ships' && mp.room) {
        mp.syncStats(
          nextEco,
          controlledCountry.meta.welfare,
          computeMilitaryPower(militaryRef.current),
          nextLevel
        );
      }
      setNowMs(Date.now());
      pushNews(
        createFacilityNews(
          controlledCountry.meta.nameAz,
          controlledCountry.meta.capital,
          `${def.name} (Səv. ${nextLevel})`,
          'completed'
        )
      );
      playGoldCoins();
    },
    [controlledCountry, pushNews, mp]
  );

  // Local singleplayer expedition completion check
  useEffect(() => {
    if (!controlledCountry || expeditions.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      setExpeditions((prev) => {
        const done = prev.filter((ex) => now >= ex.endsAt);
        if (done.length === 0) return prev;
        setDiscoveredZones((zones) => [
          ...zones,
          ...done.map((ex) => ({
            id: `dz_${ex.id}`,
            ownerCountryKey: ex.countryKey,
            ownerCountryName: ex.countryName,
            color: ex.color,
            x: ex.targetX,
            y: ex.targetY,
            discoveredAt: now,
          })),
        ]);
        const rewardGold = done.length * 1500;
        const rewardRaw = done.length * 20;
        const nextEco = liveEconomyRef.current + rewardGold;
        liveEconomyRef.current = nextEco;
        setLiveEconomy(nextEco);
        const nextRaw = rawMaterialsRef.current + rewardRaw;
        rawMaterialsRef.current = nextRaw;
        setRawMaterials(nextRaw);
        playPeaceChime();
        triggerSoundBanner('peace', 'Yeni torpaq kəşf edildi!');
        pushNews(
          createFacilityNews(
            controlledCountry.meta.nameAz,
            controlledCountry.meta.capital,
            `Yeni kəşf olunmuş torpaq (+${rewardGold} qızıl)`,
            'completed'
          )
        );
        return prev.filter((ex) => now < ex.endsAt);
      });
    }, 3000);
    return () => window.clearInterval(timer);
  }, [controlledCountry, expeditions.length, pushNews, triggerSoundBanner]);

  const handleSendFleet = useCallback(() => {
    if (!controlledCountry || !pendingUnclaimed) return;
    const shipsLevel = investmentsRef.current.levels.ships ?? 0;
    if (shipsLevel < 1) return;

    const color = getCountryBaseColor(controlledCountry.key, controlledCountry.meta.region);
    if (mp.room) {
      mp.startExpedition({
        startX: pendingUnclaimed.startX,
        startY: pendingUnclaimed.startY,
        targetX: pendingUnclaimed.targetX,
        targetY: pendingUnclaimed.targetY,
        shipsLevel,
        color,
      });
    } else {
      const startedAt = Date.now();
      const durationMs = getExplorationDurationMs(shipsLevel);
      const nextExp: MapExpedition = {
        id: `exp_${startedAt}_${Math.random().toString(36).slice(2, 6)}`,
        countryKey: controlledCountry.key,
        countryName: controlledCountry.meta.nameAz,
        color,
        startX: pendingUnclaimed.startX,
        startY: pendingUnclaimed.startY,
        targetX: pendingUnclaimed.targetX,
        targetY: pendingUnclaimed.targetY,
        shipsLevel,
        startedAt,
        endsAt: startedAt + durationMs,
      };
      setExpeditions((prev) => [...prev, nextExp]);
      setNowMs(startedAt);
      pushNews(
        createFacilityNews(
          controlledCountry.meta.nameAz,
          controlledCountry.meta.capital,
          `Kəşfiyyat donanması (${formatDurationAz(durationMs)})`,
          'started'
        )
      );
    }
    playPeaceChime();
    triggerSoundBanner('peace', 'Kəşfiyyat donanması yola çıxdı!');
    setPendingUnclaimed(null);
  }, [controlledCountry, pendingUnclaimed, mp, pushNews, triggerSoundBanner]);

  const handleSuppressRebellion = useCallback(
    (rebellionId: string) => {
      if (!controlledCountry) return;
      const now = Date.now();
      const target = rebellionsRef.current.find((r) => r.id === rebellionId);
      if (!target || target.suppressEndsAt !== null) return;
      setRebellions((prev) => {
        const next = prev.map((r) =>
          r.id === rebellionId
            ? { ...r, suppressStartedAt: now, suppressEndsAt: now + 5 * 60 * 1000 }
            : r
        );
        rebellionsRef.current = next;
        return next;
      });
      setNowMs(now);
      playSwordDraw();
      triggerSoundBanner('war', `Üsyan yatırılır (${target.label}) — 5 dəq`);
    },
    [controlledCountry, triggerSoundBanner]
  );

  // Spawn a regional rebellion every 1 minute (60s) whenever welfare < 60%
  useEffect(() => {
    if (!controlledCountry) return;
    const regionNames = [
      'Şimal əyaləti',
      'Cənub vilayəti',
      'Qərb sancağı',
      'Şərq bəyliyi',
      'Dağlıq bölgə',
      'Sahil məntəqəsi',
      'Mərkəzi vilayət',
    ];
    const offsets: Array<[number, number]> = [
      [-14, -10],
      [14, -8],
      [-12, 12],
      [12, 12],
      [0, -15],
      [0, 15],
      [-20, 2],
      [20, -2],
    ];
    const spawnTimer = window.setInterval(() => {
      if (effectiveWelfareRef.current >= 60) return;
      if (rebellionsRef.current.length >= 6) return;
      const idx = rebellionsRef.current.length % regionNames.length;
      const off = offsets[(rebellionsRef.current.length + Math.floor(Math.random() * 2)) % offsets.length];
      const now = Date.now();
      const nextReb: MapRebellion = {
        id: `reb_${now}_${Math.random().toString(36).slice(2, 6)}`,
        countryKey: controlledCountry.key,
        label: regionNames[idx],
        offsetX: off[0] + (Math.random() * 6 - 3),
        offsetY: off[1] + (Math.random() * 6 - 3),
        startedAt: now,
        suppressStartedAt: null,
        suppressEndsAt: null,
      };
      setRebellions((prev) => {
        const next = [...prev, nextReb];
        rebellionsRef.current = next;
        return next;
      });
      setNowMs(now);
      playSwordDraw();
      triggerSoundBanner('war', `Üsyan qalxdı! — ${nextReb.label}`);
      pushNews({
        id: `news_reb_${now}_${Math.random().toString(36).slice(2, 5)}`,
        headline: `${controlledCountry.meta.nameAz}: ${nextReb.label} bölgəsində üsyan!`,
        body: `Rifah 60%-dən aşağı düşdüyü üçün xalq ayağa qalxdı. Xəritədən "Üsyanı yatır" düyməsini sıxın (5 dəq).`,
        severity: 'critical',
        category: 'unrest',
        timeLabel: 'İndi',
        focusCountryKey: controlledCountry.key,
      });
    }, 60000);
    return () => window.clearInterval(spawnTimer);
  }, [controlledCountry, pushNews, triggerSoundBanner]);

  // Every 1 second while suppressing rebellions: -70 soldiers and gold drain per active suppression
  useEffect(() => {
    if (!controlledCountry || rebellions.length === 0) return;
    const baseEco = controlledCountry.meta.economy;
    const drainTimer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const activeSuppress = rebellionsRef.current.filter(
        (r) => r.suppressEndsAt !== null && now < r.suppressEndsAt
      );
      const finished = rebellionsRef.current.filter(
        (r) => r.suppressEndsAt !== null && now >= r.suppressEndsAt
      );

      if (activeSuppress.length > 0) {
        const soldierLoss = 70 * activeSuppress.length;
        const goldLoss = Math.max(20, Math.round(baseEco * 0.0004)) * activeSuppress.length;

        const nextSoldiers = Math.max(0, militaryRef.current.soldiers - soldierLoss);
        if (nextSoldiers !== militaryRef.current.soldiers) {
          const nextMil: MilitaryState = { ...militaryRef.current, soldiers: nextSoldiers };
          militaryRef.current = nextMil;
          setMilitary(nextMil);
        }

        const nextEco = Math.max(0, liveEconomyRef.current - goldLoss);
        liveEconomyRef.current = nextEco;
        setLiveEconomy(nextEco);
      }

      if (finished.length > 0) {
        setRebellions((prev) => {
          const next = prev.filter((r) => !(r.suppressEndsAt !== null && now >= r.suppressEndsAt));
          rebellionsRef.current = next;
          return next;
        });
        for (const r of finished) {
          triggerSoundBanner('peace', `Üsyan yatırıldı — ${r.label}`);
          pushNews({
            id: `news_reb_done_${now}_${Math.random().toString(36).slice(2, 5)}`,
            headline: `${r.label} bölgəsində üsyan yatırıldı`,
            body: `5 dəqiqəlik əməliyyat başa çatdı və ${controlledCountry.meta.nameAz} asayişi bərpa etdi.`,
            severity: 'positive',
            category: 'global',
            timeLabel: 'İndi',
            focusCountryKey: controlledCountry.key,
          });
        }
        playPeaceChime();
        if (mp.room) {
          mp.syncStats(
            liveEconomyRef.current,
            effectiveWelfareRef.current,
            computeMilitaryPower(militaryRef.current),
            investmentsRef.current.levels.ships ?? 0
          );
        }
      }
    }, 1000);
    return () => window.clearInterval(drainTimer);
  }, [controlledCountry, rebellions.length, mp, pushNews, triggerSoundBanner]);

  const applyMilitarySpend = useCallback(
    (cost: number, actionTitle: string, nextMilitary: MilitaryState) => {
      if (!controlledCountry) return;
      const econBefore = liveEconomyRef.current;
      if (econBefore < cost) return;

      const prevPower = computeMilitaryPower(militaryRef.current);
      const nextPower = computeMilitaryPower(nextMilitary);
      const powerGain = Math.max(0, nextPower - prevPower);

      const nextEco = Math.max(0, econBefore - cost);
      setLiveEconomy(nextEco);
      liveEconomyRef.current = nextEco;

      setMilitary(nextMilitary);
      militaryRef.current = nextMilitary;

      const spike = computeInflationSpike(cost, econBefore);
      const baseInf = computeBaseInflation(controlledCountry.meta.welfare, controlledCountry.key);
      const nextPressure =
        Math.round(Math.min(35, inflationPressureRef.current + spike) * 10) / 10;
      const nextTotalInf = Math.round((baseInf + nextPressure) * 10) / 10;
      setInflationPressure(nextPressure);
      inflationPressureRef.current = nextPressure;

      pushNews(
        createMilitaryNews(
          controlledCountry.meta.nameAz,
          controlledCountry.meta.capital,
          actionTitle,
          `Hərbi güc +${formatCount(powerGain)}`
        )
      );

      if (spike >= 1.2 || nextTotalInf >= 11) {
        const now = Date.now();
        if (now - lastInflationNewsAtRef.current > 4000) {
          lastInflationNewsAtRef.current = now;
          pushNews(
            createInflationNews(
              controlledCountry.meta.nameAz,
              controlledCountry.meta.capital,
              nextTotalInf,
              'spending'
            )
          );
        }
      }
    },
    [controlledCountry, pushNews]
  );

  const handleStartTraining = useCallback(
    (target: 'soldiers' | EquipmentId, label: string, cost: number) => {
      if (!controlledCountry) return;
      if (liveEconomyRef.current < cost) return;
      const nextEco = Math.max(0, liveEconomyRef.current - cost);
      liveEconomyRef.current = nextEco;
      setLiveEconomy(nextEco);
      const now = Date.now();
      const job: TrainingJob = {
        id: `trn_${now}_${Math.random().toString(36).slice(2, 6)}`,
        target,
        label,
        amount: TRAINING_BATCH_SIZE,
        startedAt: now,
        endsAt: now + TRAINING_DURATION_MS,
      };
      setTrainingQueue((prev) => {
        const next = [...prev, job];
        trainingQueueRef.current = next;
        return next;
      });
      setNowMs(now);
      playGoldCoins();
      triggerSoundBanner('peace', `${label} məktəbi açıldı — 6 dəq`);
    },
    [controlledCountry, triggerSoundBanner]
  );

  // Complete 6-minute military training schools automatically
  useEffect(() => {
    if (!controlledCountry || trainingQueue.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const done = trainingQueueRef.current.filter((j) => now >= j.endsAt);
      if (done.length === 0) return;
      setTrainingQueue((prev) => {
        const next = prev.filter((j) => now < j.endsAt);
        trainingQueueRef.current = next;
        return next;
      });
      let nextMil: MilitaryState = {
        ...militaryRef.current,
        equipment: { ...militaryRef.current.equipment },
      };
      for (const job of done) {
        if (job.target === 'soldiers') {
          nextMil = { ...nextMil, soldiers: nextMil.soldiers + job.amount };
        } else {
          nextMil = {
            ...nextMil,
            equipment: {
              ...nextMil.equipment,
              [job.target]: nextMil.equipment[job.target] + job.amount,
            },
          };
        }
        pushNews({
          id: `news_trn_${now}_${Math.random().toString(36).slice(2, 5)}`,
          headline: `${job.label} təlimi başa çatdı (+${job.amount})`,
          body: `Hərbi məktəbdən məzun olan ${job.amount} nəfər ordunuza qoşuldu.`,
          severity: 'positive',
          category: 'war',
          timeLabel: 'İndi',
          focusCountryKey: controlledCountry.key,
        });
      }
      militaryRef.current = nextMil;
      setMilitary(nextMil);
      playPeaceChime();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [controlledCountry, trainingQueue.length, pushNews]);

  // Send a diplomatic relation caravan (10 min out + 10 min return) to a neighbor
  const handleSendRelationCaravan = useCallback(
    (neighborKey: string) => {
      if (!controlledCountry) return;
      const hasClosedBorder = citiesRef.current.some((c) => c.isBorder && c.borderClosed);
      if (hasClosedBorder) {
        triggerSoundBanner('war', 'Sərhədlər bağlıdır — karvan çıxa bilməz!');
        return;
      }
      const alreadyActive = caravansRef.current.some((c) => c.toKey === neighborKey);
      if (alreadyActive) {
        triggerSoundBanner('peace', 'Bu ölkəyə artıq karvan yoldadır');
        return;
      }
      const now = Date.now();
      const tenMin = 10 * 60 * 1000;
      const caravan: MapCaravan = {
        id: `crv_${now}_${Math.random().toString(36).slice(2, 6)}`,
        fromKey: controlledCountry.key,
        toKey: neighborKey,
        startedAt: now,
        arriveAt: now + tenMin,
        returnAt: now + tenMin * 2,
      };
      setCaravans((prev) => {
        const next = [...prev, caravan];
        caravansRef.current = next;
        return next;
      });
      setRelationMode(false);
      setNowMs(now);
      const nName = getCountryMeta(neighborKey, neighborKey).nameAz;
      playPeaceChime();
      triggerSoundBanner('peace', `Karvan yola çıxdı → ${nName} (10+10 dəq)`);
    },
    [controlledCountry, triggerSoundBanner]
  );

  // Return diplomatic caravans after 20 min total (10m out + 10m back) & build relation
  useEffect(() => {
    if (!controlledCountry || caravans.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      const returned = caravansRef.current.filter((c) => now >= c.returnAt);
      if (returned.length === 0) return;
      setCaravans((prev) => {
        const next = prev.filter((c) => now < c.returnAt);
        caravansRef.current = next;
        return next;
      });
      for (const c of returned) {
        setRelations((prev) => ({
          ...prev,
          [c.toKey]: Math.min(100, (prev[c.toKey] ?? 0) + 25),
        }));
        const nName = getCountryMeta(c.toKey, c.toKey).nameAz;
        playPeaceChime();
        triggerSoundBanner('peace', `${nName} ilə əlaqə yaradıldı (+25%)`);
        pushNews({
          id: `news_crv_${now}_${Math.random().toString(36).slice(2, 5)}`,
          headline: `${nName} ilə yeni əlaqə quruldu!`,
          body: `Elçilik karvanı geri döndü və yaxınlıq 25% artdı.`,
          severity: 'positive',
          category: 'politics',
          timeLabel: 'İndi',
          focusCountryKey: c.toKey,
        });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [controlledCountry, caravans.length, pushNews, triggerSoundBanner]);

  // Ask a connected ally to help suppress a rebellion (cuts time in half!)
  const handleRequestRebellionHelp = useCallback(
    (rebellionId: string) => {
      if (!controlledCountry) return;
      const connected = Object.entries(relationsRef.current)
        .filter(([, v]) => v >= 20)
        .sort((a, b) => b[1] - a[1]);
      if (connected.length === 0) {
        triggerSoundBanner('war', 'Kömək üçün əlaqə qurulmuş müttəfiq lazımdır');
        return;
      }
      const [allyKey] = connected[0];
      const allyName = getCountryMeta(allyKey, allyKey).nameAz;
      const now = Date.now();
      setRebellions((prev) => {
        const next = prev.map((r) =>
          r.id === rebellionId
            ? {
                ...r,
                allyHelpActive: true,
                suppressStartedAt: now,
                suppressEndsAt: now + 2.5 * 60 * 1000,
              }
            : r
        );
        rebellionsRef.current = next;
        return next;
      });
      setNowMs(now);
      playPeaceChime();
      triggerSoundBanner('peace', `${allyName} üsyanı yatırmağa kömək edir!`);
    },
    [controlledCountry, triggerSoundBanner]
  );

  // Deploy troops to a city garrison or toggle border closure (border cities only)
  const handleDeployToCity = useCallback(
    (cityId: string, amount: number) => {
      const clean = Math.max(0, Math.floor(amount));
      if (clean <= 0 || militaryRef.current.soldiers < clean) {
        triggerSoundBanner('war', 'Əsas orduda kifayət qədər əsgər yoxdur');
        return;
      }
      const nextMil: MilitaryState = {
        ...militaryRef.current,
        soldiers: militaryRef.current.soldiers - clean,
      };
      militaryRef.current = nextMil;
      setMilitary(nextMil);
      setCities((prev) => {
        const next = prev.map((c) =>
          c.id === cityId ? { ...c, garrison: c.garrison + clean } : c
        );
        citiesRef.current = next;
        return next;
      });
      playGoldCoins();
      triggerSoundBanner('peace', `${formatCount(clean)} əsgər şəhərə yerləşdirildi`);
    },
    [triggerSoundBanner]
  );

  const handleToggleCityBorder = useCallback(
    (cityId: string) => {
      setCities((prev) => {
        const next = prev.map((c) =>
          c.id === cityId && c.isBorder ? { ...c, borderClosed: !c.borderClosed } : c
        );
        citiesRef.current = next;
        const target = next.find((c) => c.id === cityId);
        if (target) {
          triggerSoundBanner(
            target.borderClosed ? 'war' : 'peace',
            target.borderClosed
              ? `${target.name}: sərhədlər bağlandı!`
              : `${target.name}: sərhədlər açıldı`
          );
        }
        return next;
      });
    },
    [triggerSoundBanner]
  );

  // Weakness-based random neighbor border invasion checker (every 75s)
  useEffect(() => {
    if (!controlledCountry) return;
    const neighborList = getNeighborKeys(controlledCountry.key);
    if (neighborList.length === 0) return;

    const timer = window.setInterval(() => {
      if (invasionsRef.current.length >= 2) return;
      const ecoRatio = liveEconomyRef.current / Math.max(1, controlledCountry.meta.economy);
      const isWeak =
        effectiveWelfareRef.current < 65 || ecoRatio < 0.7 || militaryRef.current.soldiers < 12000;
      const chance = isWeak ? 0.35 : 0.12;
      if (Math.random() > chance) return;

      const available = neighborList.filter(
        (nk) =>
          (relationsRef.current[nk] ?? 0) < 40 &&
          !invasionsRef.current.some((inv) => inv.enemyKey === nk)
      );
      if (available.length === 0) return;
      const enemyKey = available[Math.floor(Math.random() * available.length)];
      const enemyName = getCountryMeta(enemyKey, enemyKey).nameAz;
      const enemyTroops = Math.round(1800 + Math.random() * 4200);
      const offsets: Array<[number, number]> = [
        [-12, -8],
        [12, -8],
        [-12, 8],
        [12, 8],
      ];
      const off = offsets[Math.floor(Math.random() * offsets.length)];
      const now = Date.now();
      const inv: MapInvasion = {
        id: `inv_${now}_${Math.random().toString(36).slice(2, 6)}`,
        enemyKey,
        enemyName,
        countryKey: controlledCountry.key,
        offsetX: off[0],
        offsetY: off[1],
        enemyTroops,
        playerTroopsSent: 0,
        frontProgress: -5,
        startedAt: now,
      };
      setInvasions((prev) => {
        const next = [...prev, inv];
        invasionsRef.current = next;
        return next;
      });
      setNowMs(now);
      playSwordDraw();
      triggerSoundBanner('war', `${enemyName} sərhədə ${enemyTroops} qoşun yönləndirdi!`);
      pushNews({
        id: `news_inv_${now}`,
        headline: `${enemyName} sərhəd hücumuna başladı!`,
        body: `Zəiflədiyimizi görən ${enemyName} ${enemyTroops} nəfərlik qoşunla irəliləyir. Xəritədən qoşun göndərin və ya müttəfiqlərdən kömək istəyin.`,
        severity: 'critical',
        category: 'war',
        timeLabel: 'İndi',
        focusCountryKey: enemyKey,
      });
    }, 75000);
    return () => window.clearInterval(timer);
  }, [controlledCountry, pushNews, triggerSoundBanner]);

  // Active border invasion resolution & 30-second ally relief arrival
  useEffect(() => {
    if (!controlledCountry || invasions.length === 0) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      let changed = false;
      const nextList: MapInvasion[] = [];
      for (const inv of invasionsRef.current) {
        let cur = { ...inv };
        // Ally 30-second relief force arrives!
        if (cur.allyAidEndsAt && now >= cur.allyAidEndsAt) {
          cur.playerTroopsSent += 3500;
          cur.allyAidEndsAt = null;
          cur.allyAidStartedAt = null;
          cur.allyAidKey = null;
          playPeaceChime();
          triggerSoundBanner('peace', 'Müttəfiq ordusu döyüş bölgəsinə çatdı (+3 500)!', );
          changed = true;
        }
        // Enemy periodically escalates if player hasn't decisively overwhelmed them
        if (cur.playerTroopsSent < cur.enemyTroops && Math.random() < 0.03) {
          cur.enemyTroops += Math.round(350 + Math.random() * 450);
          cur.frontProgress = Math.max(-60, cur.frontProgress - 2);
          changed = true;
        } else if (cur.playerTroopsSent >= cur.enemyTroops) {
          cur.frontProgress += 3;
          changed = true;
        }
        if (cur.frontProgress >= 20) {
          // Player repelled the invasion!
          playPeaceChime();
          triggerSoundBanner('peace', `${cur.enemyName} hücumu dəf edildi!`);
          pushNews({
            id: `news_inv_win_${now}_${cur.id}`,
            headline: `${cur.enemyName} hücumu geri püskürdüldü!`,
            body: `Qoşunlarımız sərhədi qorudu və düşməni geri çəkilməyə məcbur etdi.`,
            severity: 'positive',
            category: 'war',
            timeLabel: 'İndi',
            focusCountryKey: cur.enemyKey,
          });
          changed = true;
          continue;
        }
        nextList.push(cur);
      }
      if (changed) {
        invasionsRef.current = nextList;
        setInvasions(nextList);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [controlledCountry, invasions.length, pushNews, triggerSoundBanner]);

  const handleSendTroopsToInvasion = useCallback(
    (invasionId: string, amount: number) => {
      const clean = Math.max(0, Math.floor(amount));
      if (clean <= 0 || militaryRef.current.soldiers < clean) {
        triggerSoundBanner('war', 'Kifayət qədər əsgər yoxdur');
        return;
      }
      const nextMil: MilitaryState = {
        ...militaryRef.current,
        soldiers: militaryRef.current.soldiers - clean,
      };
      militaryRef.current = nextMil;
      setMilitary(nextMil);
      setInvasions((prev) => {
        const next = prev.map((inv) =>
          inv.id === invasionId
            ? { ...inv, playerTroopsSent: inv.playerTroopsSent + clean }
            : inv
        );
        invasionsRef.current = next;
        return next;
      });
      playSwordDraw();
      triggerSoundBanner('peace', `${formatCount(clean)} qoşun cəbhəyə göndərildi`);
    },
    [triggerSoundBanner]
  );

  const handleRequestInvasionAllyAid = useCallback(
    (invasionId: string) => {
      const inv = invasionsRef.current.find((i) => i.id === invasionId);
      if (!inv || inv.allyAidKey) return;
      const allies = Object.entries(relationsRef.current)
        .filter(([k, v]) => v >= 20 && k !== inv.enemyKey)
        .sort((a, b) => b[1] - a[1]);
      if (allies.length === 0) {
        triggerSoundBanner('war', 'Əlaqə qurulmuş müttəfiq yoxdur');
        return;
      }
      const [allyKey] = allies[0];
      const allyName = getCountryMeta(allyKey, allyKey).nameAz;
      const now = Date.now();
      setInvasions((prev) => {
        const next = prev.map((item) =>
          item.id === invasionId
            ? {
                ...item,
                allyAidKey: allyKey,
                allyAidStartedAt: now,
                allyAidEndsAt: now + 30 * 1000, // 30 seconds relief march!
              }
            : item
        );
        invasionsRef.current = next;
        return next;
      });
      setNowMs(now);
      playPeaceChime();
      triggerSoundBanner('peace', `${allyName} qoşun göndərdi — 30 san!`);
    },
    [triggerSoundBanner]
  );

  const handleBuildUniversity = useCallback(() => {
    const prev = militaryRef.current;
    const cost = getUniversityCost(prev.universities);
    const next: MilitaryState = {
      ...prev,
      universities: prev.universities + 1,
    };
    applyMilitarySpend(cost, 'Yeni hərbi universitet açıldı', next);
  }, [applyMilitarySpend]);

  const handleBuyNaval = useCallback(
    (id: NavalId) => {
      const def = NAVAL_DEFS.find((d) => d.id === id);
      if (!def) return;
      const prev = militaryRef.current;
      const next: MilitaryState = {
        ...prev,
        naval: {
          ...prev.naval,
          [id]: prev.naval[id] + def.batchSize,
        },
      };
      applyMilitarySpend(def.cost, `${def.name} (+${def.batchSize}) donanmaya qoşuldu`, next);
    },
    [applyMilitarySpend]
  );

  const emitTaxNews = useCallback(
    (
      nextConfig: TaxConfig,
      taxName: string,
      newRate: number,
      direction: 'up' | 'down' | 'added' | 'removed',
      force = false
    ) => {
      if (!controlledCountry) return;
      const now = Date.now();
      const impact = computeTaxImpact(
        controlledCountry.meta.economy,
        controlledCountry.meta.welfare,
        nextConfig
      );
      const baseInf = computeBaseInflation(controlledCountry.meta.welfare, controlledCountry.key);
      const currentInf = Math.round((baseInf + inflationPressureRef.current) * 10) / 10;
      const infPenalty = computeInflationWelfarePenalty(currentInf, baseInf);
      const actualWelfare = Math.max(
        5,
        Math.min(
          100,
          impact.effectiveWelfare +
            industryRef.current.totalWelfareBonus +
            investmentsRef.current.totalWelfareBonus -
            infPenalty
        )
      );
      const isCriticalBreakthrough = actualWelfare <= 45 || impact.totalRateSum >= 62;
      if (!force && !isCriticalBreakthrough && now - lastNewsTimeRef.current < 900) {
        return;
      }
      if (!force && now - lastNewsTimeRef.current < 550) {
        return;
      }
      lastNewsTimeRef.current = now;
      const item = createTaxChangeNews(
        {
          countryName: controlledCountry.meta.nameAz,
          capital: controlledCountry.meta.capital ?? controlledCountry.meta.nameAz,
          taxName,
          newRate,
          welfare: actualWelfare,
          totalTaxSum: impact.totalRateSum,
        },
        direction
      );
      pushNews(item);
    },
    [controlledCountry, pushNews]
  );

  const handleUpdateUtilityRate = useCallback(
    (id: string, rate: number) => {
      setTaxConfig((prev) => {
        const target = prev.utilities.find((item) => item.id === id);
        if (!target || target.rate === rate) return prev;
        const direction = rate > target.rate ? 'up' : 'down';
        const next: TaxConfig = {
          ...prev,
          utilities: prev.utilities.map((item) =>
            item.id === id ? { ...item, rate } : item
          ),
        };
        window.setTimeout(() => {
          emitTaxNews(next, target.name, rate, direction, false);
        }, 0);
        return next;
      });
    },
    [emitTaxNews]
  );

  const handleUpdateCustomTaxRate = useCallback(
    (id: string, rate: number) => {
      setTaxConfig((prev) => {
        const target = prev.customTaxes.find((item) => item.id === id);
        if (!target || target.rate === rate) return prev;
        const direction = rate > target.rate ? 'up' : 'down';
        const next: TaxConfig = {
          ...prev,
          customTaxes: prev.customTaxes.map((item) =>
            item.id === id ? { ...item, rate } : item
          ),
        };
        window.setTimeout(() => {
          emitTaxNews(next, target.name, rate, direction, false);
        }, 0);
        return next;
      });
    },
    [emitTaxNews]
  );

  const handleAddCustomTax = useCallback(
    (name: string, rate: number) => {
      setTaxConfig((prev) => {
        const next: TaxConfig = {
          ...prev,
          customTaxes: [
            ...prev.customTaxes,
            {
              id: `tax_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              name,
              rate,
              isCustom: true,
            },
          ],
        };
        window.setTimeout(() => {
          emitTaxNews(next, name, rate, 'added', true);
        }, 0);
        return next;
      });
    },
    [emitTaxNews]
  );

  const handleRemoveCustomTax = useCallback(
    (id: string) => {
      setTaxConfig((prev) => {
        const target = prev.customTaxes.find((item) => item.id === id);
        if (!target) return prev;
        const next: TaxConfig = {
          ...prev,
          customTaxes: prev.customTaxes.filter((item) => item.id !== id),
        };
        window.setTimeout(() => {
          emitTaxNews(next, target.name, 0, 'removed', true);
        }, 0);
        return next;
      });
    },
    [emitTaxNews]
  );

  const handlePreset = useCallback((preset: MapRegionPreset) => {
    setActivePreset(preset);
    setFocusRequest((prev) => ({ preset, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const handleFocusControlled = useCallback(() => {
    if (!controlledCountry) return;
    setFocusRequest((prev) => ({
      countryKey: controlledCountry.key,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, [controlledCountry]);

  const handleZoom = useCallback((delta: number) => {
    setZoomRequest((prev) => ({ delta, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const togglePolicy = useCallback((panel: Exclude<PolicyPanel, null>) => {
    setActivePolicy((prev) => {
      const next = prev === panel ? null : panel;
      if (next === 'news') {
        setUnreadNews(0);
        setToastNews(null);
      }
      return next;
    });
    setInspectedCountry(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingCountry) {
          setPendingCountry(null);
        } else if (activePolicy) {
          setActivePolicy(null);
        } else if (inspectedCountry) {
          setInspectedCountry(null);
        }
      } else if (e.key === '+' || e.key === '=') {
        handleZoom(1.3);
      } else if (e.key === '-') {
        handleZoom(1 / 1.3);
      } else if (e.key === '0') {
        handlePreset('world');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingCountry, activePolicy, inspectedCountry, handleZoom, handlePreset]);

  const taxImpact = controlledCountry
    ? computeTaxImpact(
        controlledCountry.meta.economy,
        controlledCountry.meta.welfare,
        taxConfig
      )
    : null;

  const baseInflation = controlledCountry
    ? computeBaseInflation(controlledCountry.meta.welfare, controlledCountry.key)
    : 0;

  const effectiveInflation = controlledCountry
    ? Math.round((baseInflation + inflationPressure) * 10) / 10
    : 0;

  const inflationWelfarePenalty = controlledCountry
    ? computeInflationWelfarePenalty(effectiveInflation, baseInflation)
    : 0;

  const effectiveWelfare =
    controlledCountry && taxImpact
      ? Math.max(
          5,
          Math.min(
            100,
            taxImpact.effectiveWelfare +
              industry.totalWelfareBonus +
              investments.totalWelfareBonus -
              inflationWelfarePenalty -
              peaceWelfarePenalty
          )
        )
      : 0;
  effectiveWelfareRef.current = effectiveWelfare;

  const baseUnemployment = controlledCountry
    ? computeBaseUnemployment(controlledCountry.meta.welfare, controlledCountry.key)
    : 0;

  const effectiveUnemployment = controlledCountry
    ? Math.round(Math.max(1.0, baseUnemployment - industry.totalUnemploymentDrop) * 10) / 10
    : 0;

  const incomePerTick =
    controlledCountry && taxImpact
      ? computeIncomePerTick(
          controlledCountry.meta.economy,
          taxImpact.totalRateSum,
          taxImpact.baselineSum,
          industry.totalIncomeBoost + investments.totalIncomeBoost
        )
      : 0;

  const welfareTone = controlledCountry
    ? getWelfareTone(effectiveWelfare)
    : null;

  const playerMilitaryPower = controlledCountry
    ? computeMilitaryPower(military)
    : 0;

  // Periodic stats sync to multiplayer room so server-side PvP war swing & fleet level stay live
  useEffect(() => {
    if (!mp.room || !controlledCountry) return;
    const syncTimer = window.setInterval(() => {
      mp.syncStats(
        liveEconomyRef.current,
        effectiveWelfare,
        computeMilitaryPower(militaryRef.current),
        investmentsRef.current.levels.ships ?? 0
      );
    }, 8000);
    return () => window.clearInterval(syncTimer);
  }, [mp.room?.code, controlledCountry, effectiveWelfare]); // eslint-disable-line react-hooks/exhaustive-deps

  // Merge singleplayer wars, annexed territories, fleets & discoveries with live multiplayer room state
  const mergedActiveWars = useMemo<ActiveWar[]>(() => {
    if (!mp.room || mp.room.wars.length === 0) return activeWars;
    const mapped: ActiveWar[] = mp.room.wars.map((w) => ({
      id: w.id,
      attackerKey: w.attackerKey,
      defenderKey: w.defenderKey,
      startedAt: w.startedAt,
      durationMs: 600000,
      isNeighbor: w.isNeighbor,
      frontProgress: w.frontProgress,
      attackerAidBonus: 0,
      defenderAidBonus: 0,
      attackerAllies: [],
      defenderAllies: [],
      reportedMilestone: 0,
    }));
    return [...activeWars, ...mapped];
  }, [activeWars, mp.room]);

  const mergedOccupied = useMemo<OccupiedTerritory[]>(() => {
    if (!mp.room || mp.room.occupiedTerritories.length === 0) return occupiedTerritories;
    const mapped: OccupiedTerritory[] = mp.room.occupiedTerritories.map((o) => ({
      loserKey: o.loserKey,
      winnerKey: o.winnerKey,
      winnerColor: o.winnerColor,
      since: o.since,
      capturePct: o.capturePct,
    }));
    return [...occupiedTerritories, ...mapped];
  }, [occupiedTerritories, mp.room]);

  const mergedExpeditions = useMemo<MapExpedition[]>(() => {
    if (!mp.room || !mp.room.expeditions || mp.room.expeditions.length === 0) return expeditions;
    const mapped: MapExpedition[] = mp.room.expeditions.map((ex) => ({
      id: ex.id,
      countryKey: ex.countryKey,
      countryName: ex.countryName,
      color: ex.color,
      startX: ex.startX,
      startY: ex.startY,
      targetX: ex.targetX,
      targetY: ex.targetY,
      shipsLevel: ex.shipsLevel,
      startedAt: ex.startedAt,
      endsAt: ex.endsAt,
    }));
    return [...expeditions, ...mapped];
  }, [expeditions, mp.room]);

  const mergedDiscoveredZones = useMemo<MapDiscoveredZone[]>(() => {
    if (!mp.room || !mp.room.discoveredZones || mp.room.discoveredZones.length === 0) {
      return discoveredZones;
    }
    const mapped: MapDiscoveredZone[] = mp.room.discoveredZones.map((z) => ({
      id: z.id,
      ownerCountryKey: z.ownerCountryKey,
      ownerCountryName: z.ownerCountryName,
      color: z.color,
      x: z.x,
      y: z.y,
      discoveredAt: z.discoveredAt,
    }));
    return [...discoveredZones, ...mapped];
  }, [discoveredZones, mp.room]);

  const playerActiveWarCount = controlledCountry
    ? mergedActiveWars.filter(
        (w) =>
          w.attackerKey === controlledCountry.key || w.defenderKey === controlledCountry.key
      ).length
    : 0;

  const baseCurrencyVal = controlledCountry
    ? getBaseCurrencyValue(controlledCountry.key, controlledCountry.meta.welfare)
    : 1;

  const tradeCurrencyBoost = tradeRoutes.reduce((s, r) => s + r.currencyBoost, 0);

  const currencyValue = controlledCountry
    ? Math.max(
        0.0005,
        baseCurrencyVal *
          Math.max(
            0.25,
            1 -
              Math.max(0, effectiveInflation - baseInflation) * 0.018 -
              playerActiveWarCount * 0.04 +
              tradeCurrencyBoost
          )
      )
    : 1;

  const currencyDecimals = baseCurrencyVal < 0.05 ? 4 : baseCurrencyVal < 0.2 ? 3 : 2;

  const inspectedIsPlayer =
    !!controlledCountry &&
    !!inspectedCountry &&
    inspectedCountry.key === controlledCountry.key;

  const inspectedWear =
    inspectedCountry && !inspectedIsPlayer
      ? countryWeariness[inspectedCountry.key]
      : undefined;

  const inspectedEconomy = inspectedCountry
    ? inspectedIsPlayer
      ? liveEconomy
      : Math.max(
          100,
          Math.round(
            inspectedCountry.meta.economy * (1 - (inspectedWear?.ecoLostPct ?? 0) / 100)
          )
        )
    : 0;

  const inspectedDossier = inspectedCountry
    ? (() => {
        const base = getCountryDossier(
          inspectedCountry.key,
          inspectedCountry.meta.nameAz,
          inspectedCountry.meta.region,
          inspectedEconomy,
          (k) => getCountryMeta(k, k).nameAz
        );
        if (!inspectedIsPlayer && inspectedWear && inspectedWear.popLostPct > 0) {
          return {
            ...base,
            populationM: Math.max(
              0.2,
              Math.round(base.populationM * (1 - inspectedWear.popLostPct / 100) * 100) / 100
            ),
          };
        }
        return base;
      })()
    : null;

  const inspectedMilitaryPower = inspectedCountry
    ? inspectedIsPlayer
      ? playerMilitaryPower
      : Math.max(
          100,
          Math.round(
            computeMilitaryPower(
              createInitialMilitaryState(
                inspectedCountry.meta.economy,
                inspectedCountry.key
              )
            ) *
              (1 - (inspectedWear?.powerLostPct ?? 0) / 100)
          )
        )
    : 0;

  const inspectedInflation = inspectedCountry
    ? inspectedIsPlayer
      ? effectiveInflation
      : Math.round(
          (computeBaseInflation(
            inspectedCountry.meta.welfare,
            inspectedCountry.key
          ) +
            (inspectedWear?.inflationAdded ?? 0)) *
            10
        ) / 10
    : 0;

  const inspectedWelfare = inspectedCountry
    ? inspectedIsPlayer
      ? effectiveWelfare
      : Math.max(
          18,
          Math.round(
            inspectedCountry.meta.welfare - (inspectedWear?.inflationAdded ?? 0) * 0.8
          )
        )
    : 0;

  const inspectedWars = inspectedCountry
    ? activeWars.filter(
        (w) => w.attackerKey === inspectedCountry.key || w.defenderKey === inspectedCountry.key
      )
    : [];

  const inspectedActiveWarOpponentKeys = inspectedCountry
    ? inspectedWars.map((w) =>
        w.attackerKey === inspectedCountry.key ? w.defenderKey : w.attackerKey
      )
    : [];

  const inspectedWarControlPct =
    inspectedCountry && inspectedWars.length > 0
      ? inspectedWars[0].attackerKey === inspectedCountry.key
        ? Math.round(inspectedWars[0].frontProgress)
        : -Math.round(inspectedWars[0].frontProgress)
      : 0;

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#181410] text-amber-50">
      {/* Interactive Full-Viewport World Map */}
      <WorldMap
        selectedKey={controlledCountry?.key ?? null}
        pendingKey={pendingCountry?.key ?? null}
        inspectedKey={inspectedCountry?.key ?? null}
        activeWars={mergedActiveWars}
        occupiedTerritories={mergedOccupied}
        tradeRoutes={tradeRoutes}
        oilPipelineCount={industry.counts.oil_pipeline}
        industrialCenterCount={industry.counts.industrial_center}
        expeditions={mergedExpeditions}
        discoveredZones={mergedDiscoveredZones}
        rebellions={rebellions}
        caravans={caravans}
        cities={cities}
        invasions={invasions}
        relationMode={relationMode}
        relationNeighborKeys={
          controlledCountry ? getNeighborKeys(controlledCountry.key) : []
        }
        hasConnectedAllies={Object.values(relations).some((v) => v >= 20)}
        nowMs={nowMs}
        onSelectCountry={handleMapCountryClick}
        onClickUnclaimed={(info) => {
          if (controlledCountry) setPendingUnclaimed(info);
        }}
        onSuppressRebellion={handleSuppressRebellion}
        onRequestRebellionHelp={handleRequestRebellionHelp}
        onSendRelationCaravan={handleSendRelationCaravan}
        onClickCity={(city) => {
          setCityDeployInput('500');
          setSelectedCityId(city.id);
        }}
        onClickInvasion={(inv) => {
          setInvasionSendInput(String(Math.min(military.soldiers, inv.enemyTroops)));
          setSelectedInvasionId(inv.id);
        }}
        focusRequest={focusRequest}
        zoomRequest={zoomRequest}
        onZoomChange={setCurrentZoom}
      />

      {/* Top Bar */}
      {!controlledCountry ? (
        <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex safe-top-bar items-center justify-between gap-2 border-b border-amber-300/20 bg-[#181410]/95 px-2 sm:gap-3 sm:px-6">
          <span
            className="pointer-events-auto text-xs font-bold tracking-tight text-amber-200 whitespace-nowrap shrink-0 sm:text-lg"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.appTitle}
          </span>

          <h1
            className="min-w-0 truncate text-center text-[11px] font-semibold tracking-tight text-amber-50 sm:text-xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {t.selectRealmPrompt}
          </h1>

          <div className="pointer-events-auto flex items-center gap-1 shrink-0 sm:gap-1.5">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
              title={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#2a2016]/85 text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-9 sm:w-9"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={toggleAllAudio}
              aria-label={muted ? t.unmuteAll : t.muteAll}
              title={muted ? t.unmuteAll : t.muteAll}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#2a2016]/85 text-amber-100 transition-colors hover:border-amber-300/50 hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-9 sm:w-9"
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </header>
      ) : (
        <header
          aria-live="polite"
          className="fixed inset-x-0 top-0 z-20 flex safe-top-bar items-center justify-between gap-2 border-b border-amber-300/28 bg-[#181410]/94 px-3 sm:h-15 sm:px-5"
        >
          {/* Far Left: Clickable Heraldic Shield + Realm Name (opens player dossier) */}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                setActivePolicy(null);
              }
              setInspectedCountry((prev) =>
                prev?.key === controlledCountry.key ? null : controlledCountry
              );
            }}
            title="Dövlət haqqında məlumat"
            aria-label={`${controlledCountry.meta.nameAz} məlumatlarını aç`}
            className={`flex min-w-0 items-center gap-2.5 rounded-lg px-1.5 py-1 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 sm:gap-3 ${
              inspectedCountry?.key === controlledCountry.key
                ? 'bg-amber-400/15'
                : 'hover:bg-amber-900/35'
            }`}
          >
            <MedievalBanner
              countryKey={controlledCountry.key}
              className="h-5 w-8 sm:h-6 sm:w-9 rounded-sm border-amber-300/65"
              title={controlledCountry.meta.nameAz}
            />
            <h1
              className="truncate text-sm font-semibold tracking-tight text-amber-50 sm:text-lg"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {controlledCountry.meta.nameAz}
            </h1>
          </button>

          {/* Year 1400 · Day, Gold Treasury, Public Welfare, Unemployment, Inflation, Army Power, Population & Coin Value */}
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-3.5 lg:gap-4">
            <div className="flex shrink-0 items-center gap-1 rounded-md border border-amber-300/30 bg-amber-500/12 px-2 py-0.5 whitespace-nowrap">
              <CalendarDays className="h-3 w-3 text-amber-300 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span
                className="text-xs font-semibold text-amber-200 tabular-nums sm:text-sm"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                1400 · {t.dayLabel} {dayCount}
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-amber-300/18 sm:block" aria-hidden="true" />
            <div className="flex shrink-0 items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
              <span className="hidden text-xs text-amber-200/70 md:inline">{t.treasury}</span>
              <span
                className="text-xs font-medium text-amber-200 tabular-nums sm:text-base"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatEconomy(liveEconomy)}
              </span>
              <span
                className="hidden text-[11px] font-medium text-emerald-300/90 tabular-nums xl:inline"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                +{formatEconomy(incomePerTick)}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-md border border-sky-400/35 bg-sky-500/15 px-2 py-0.5 whitespace-nowrap">
              <Shield className="h-3 w-3 text-sky-300 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
              <span className="hidden text-[11px] text-sky-100/85 md:inline">{t.armyPower}</span>
              <span
                className="text-xs font-semibold text-sky-200 tabular-nums sm:text-sm"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatCount(playerMilitaryPower)}
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-slate-300/20 sm:block" aria-hidden="true" />

            <div className="flex shrink-0 items-center gap-1 whitespace-nowrap sm:gap-2">
              <span className="hidden text-xs text-amber-200/70 lg:inline">{t.welfare}</span>
              <span className="text-[10px] text-amber-200/70 lg:hidden">{t.welfare}</span>
              <div className="hidden h-1.5 w-11 overflow-hidden rounded-full bg-slate-700/80 xl:block">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${welfareTone?.bar ?? 'bg-emerald-400'}`}
                  style={{ width: `${effectiveWelfare}%` }}
                />
              </div>
              <span
                className={`text-xs font-medium tabular-nums sm:text-base ${welfareTone?.text ?? 'text-emerald-300'}`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {effectiveWelfare}%
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-slate-300/20 sm:block" aria-hidden="true" />

            <div className="flex shrink-0 items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
              <span className="hidden text-xs text-slate-400 md:inline">İşsizlik</span>
              <span className="text-[10px] text-slate-400 md:hidden">İşs.</span>
              <span
                className={`text-xs font-medium tabular-nums sm:text-base ${
                  effectiveUnemployment <= 6
                    ? 'text-emerald-300'
                    : effectiveUnemployment <= 12
                      ? 'text-amber-200'
                      : 'text-rose-300'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {effectiveUnemployment.toFixed(1)}%
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-slate-300/20 sm:block" aria-hidden="true" />

            <div className="flex shrink-0 items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
              <span className="hidden text-xs text-amber-200/70 md:inline">{t.inflation}</span>
              <span className="text-[10px] text-amber-200/70 md:hidden">{t.inflation.slice(0, 3)}.</span>
              <span
                className={`text-xs font-medium tabular-nums sm:text-base ${
                  effectiveInflation <= 6
                    ? 'text-emerald-300'
                    : effectiveInflation <= 12
                      ? 'text-amber-200'
                      : 'text-rose-300'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {effectiveInflation.toFixed(1)}%
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-amber-300/18 sm:block" aria-hidden="true" />

            <div className="flex shrink-0 items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
              <span className="hidden text-xs text-amber-200/70 lg:inline">{t.population}</span>
              <span className="text-[10px] text-amber-200/70 lg:hidden">{t.population.slice(0, 3)}.</span>
              <span
                className={`text-xs font-medium tabular-nums sm:text-base ${
                  playerActiveWarCount > 0 ? 'text-rose-300' : 'text-amber-50'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatPopulation(livePopulationM)}
              </span>
            </div>

            <span className="hidden h-5 w-px shrink-0 bg-amber-300/18 sm:block" aria-hidden="true" />

            <div className="flex shrink-0 items-baseline gap-1 whitespace-nowrap sm:gap-1.5">
              <span className="hidden text-xs text-amber-200/70 xl:inline">{t.coinValue}</span>
              <span className="text-[10px] text-amber-200/70 xl:hidden">{t.coinValue}</span>
              <span
                className={`text-xs font-medium tabular-nums sm:text-base ${
                  currencyValue >= baseCurrencyVal * 0.98
                    ? 'text-teal-300'
                    : currencyValue >= baseCurrencyVal * 0.85
                      ? 'text-amber-200'
                      : 'text-rose-300'
                }`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {currencyValue.toFixed(currencyDecimals)}
              </span>
            </div>
          </div>
        </header>
      )}

      {/* Confirmation Modal (before game starts) */}
      {!gameStarted && pendingCountry && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
          onClick={handleCancelPending}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-country-title"
            onClick={(e) => e.stopPropagation()}
            className="panel-enter w-full max-w-xs rounded-xl border border-amber-300/40 bg-[#1c1610]/97 p-5 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <MedievalBanner
                countryKey={pendingCountry.key}
                className="h-7 w-11 rounded-sm border-amber-300/65"
                title={pendingCountry.meta.nameAz}
              />
              <div className="min-w-0">
                <h2
                  id="confirm-country-title"
                  className="truncate text-lg font-semibold text-amber-50"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {pendingCountry.meta.nameAz}
                </h2>
                <p className="text-xs text-amber-200/70">
                  1400 · {pendingCountry.meta.region}
                  {pendingCountry.meta.capital ? ` · ${pendingCountry.meta.capital}` : ''}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-y border-amber-300/15 py-2.5 text-xs">
              <div>
                <span className="text-amber-200/70">{t.treasury}</span>
                <span
                  className="ml-1.5 font-medium text-amber-200 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {formatEconomy(pendingCountry.meta.economy)}
                </span>
              </div>
              <div>
                <span className="text-amber-200/70">{t.welfare}</span>
                <span
                  className="ml-1.5 font-medium text-emerald-300 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {pendingCountry.meta.welfare}%
                </span>
              </div>
            </div>

            {(() => {
              const takenBy = mpTakenByOther(pendingCountry.key);
              return (
                <>
                  {takenBy ? (
                    <p className="mt-4 rounded-lg border border-rose-400/35 bg-rose-950/50 px-3 py-2 text-center text-xs font-medium text-rose-200">
                      Bu dövləti artıq {takenBy.name} seçib. Başqa bir dövlət seçin.
                    </p>
                  ) : (
                    <p className="mt-4 text-center text-sm font-medium text-amber-50">
                      {t.confirmThroneQuestion}
                    </p>
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCancelPending}
                      className="flex h-9 flex-1 items-center justify-center rounded-lg border border-amber-300/20 bg-stone-800/80 text-xs font-medium text-amber-100 transition-colors hover:bg-stone-700 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-10 sm:text-sm"
                    >
                      {t.cancel}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(takenBy)}
                      onClick={handleConfirmCountry}
                      className="flex h-9 flex-1 items-center justify-center rounded-lg bg-amber-700 text-xs font-medium text-amber-50 transition-colors hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 sm:h-10 sm:text-sm"
                    >
                      {t.confirm}
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Slim Hover-Expanding Left Policy Rail + Flush Flyout Panel Container */}
      {controlledCountry && (
        <div
          onMouseEnter={handleRailMouseEnter}
          onMouseLeave={handleRailMouseLeave}
          className="contents"
        >
          <nav
            aria-label="Siyasət menyusu"
            className={`fixed safe-bottom safe-left z-40 flex flex-col gap-0.5 overflow-hidden rounded-lg border border-amber-300/22 bg-[#1c1610]/97 p-1 shadow-xl transition-[width,border-radius] duration-200 ease-out md:bottom-auto md:left-3 md:top-[76px] md:gap-1 md:rounded-xl md:p-1.5 ${
              railExpanded || activePolicy !== null
                ? 'w-[36px] md:w-[192px]'
                : 'w-[36px] hover:w-[192px] md:w-[48px]'
            } ${activePolicy !== null ? 'md:rounded-r-none' : ''}`}
          >
            <button
              type="button"
              onMouseEnter={() => handleRailItemHover('domestic')}
              onClick={() => {
                policyPinnedRef.current = activePolicy !== 'domestic' || !policyPinnedRef.current;
                togglePolicy('domestic');
              }}
              aria-expanded={activePolicy === 'domestic'}
              aria-label="Daxili siyasət"
              title="Daxili siyasət"
              className={`flex h-7 w-full items-center gap-2.5 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 md:h-10 md:gap-3 md:rounded-lg md:px-2 md:text-sm ${
                activePolicy === 'domestic'
                  ? 'bg-amber-700/90 text-white'
                  : 'text-amber-50 hover:bg-amber-900/40'
              }`}
            >
              <Landmark className="h-4 w-4 shrink-0 text-amber-200 md:h-[18px] md:w-[18px]" aria-hidden="true" />
              <span
                className={`transition-opacity duration-150 ${
                  railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {t.railDomestic}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => handleRailItemHover('foreign')}
              onClick={() => {
                policyPinnedRef.current = activePolicy !== 'foreign' || !policyPinnedRef.current;
                togglePolicy('foreign');
              }}
              aria-expanded={activePolicy === 'foreign'}
              aria-label={t.railForeign}
              title={t.railForeign}
              className={`flex h-7 w-full items-center gap-2.5 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 md:h-10 md:gap-3 md:rounded-lg md:px-2 md:text-sm ${
                activePolicy === 'foreign'
                  ? 'bg-amber-700/90 text-white'
                  : 'text-amber-50 hover:bg-amber-900/40'
              }`}
            >
              <Globe className="h-4 w-4 shrink-0 text-amber-200 md:h-[18px] md:w-[18px]" aria-hidden="true" />
              <span
                className={`transition-opacity duration-150 ${
                  railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {t.railForeign}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => handleRailItemHover('defense')}
              onClick={() => {
                policyPinnedRef.current = activePolicy !== 'defense' || !policyPinnedRef.current;
                togglePolicy('defense');
              }}
              aria-expanded={activePolicy === 'defense'}
              aria-label={t.railDefense}
              title={t.railDefense}
              className={`flex h-7 w-full items-center gap-2.5 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 md:h-10 md:gap-3 md:rounded-lg md:px-2 md:text-sm ${
                activePolicy === 'defense'
                  ? 'bg-amber-700/90 text-white'
                  : 'text-amber-50 hover:bg-amber-900/40'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0 text-sky-300 md:h-[18px] md:w-[18px]" aria-hidden="true" />
              <span
                className={`transition-opacity duration-150 ${
                  railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {t.railDefense}
              </span>
            </button>

            <button
              type="button"
              onMouseEnter={() => handleRailItemHover('news')}
              onClick={() => {
                policyPinnedRef.current = activePolicy !== 'news' || !policyPinnedRef.current;
                togglePolicy('news');
              }}
              aria-expanded={activePolicy === 'news'}
              aria-label="Xronika"
              title="Xronika"
              className={`flex h-7 w-full items-center justify-between gap-2 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 md:h-10 md:rounded-lg md:px-2 md:text-sm ${
                activePolicy === 'news'
                  ? 'bg-amber-700/90 text-white'
                  : unreadNews > 0 && newsItems[0]?.severity === 'critical'
                    ? 'bg-[#2a121b]/95 text-rose-100 hover:bg-[#3a1824]'
                    : 'text-amber-50 hover:bg-amber-900/40'
              }`}
            >
              <span className="flex items-center gap-2.5 md:gap-3">
                <span className="relative flex h-4 w-4 shrink-0 items-center justify-center md:h-[18px] md:w-[18px]">
                  <Newspaper
                    className={`h-4 w-4 md:h-[18px] md:w-[18px] ${
                      unreadNews > 0 && newsItems[0]?.severity === 'critical'
                        ? 'text-rose-300'
                        : 'text-amber-200'
                    }`}
                    aria-hidden="true"
                  />
                  {unreadNews > 0 && (
                    <span
                      className={`absolute -right-1 -top-1 h-1.5 w-1.5 rounded-full transition-opacity md:h-2 md:w-2 ${
                        railExpanded || activePolicy !== null ? 'opacity-0' : 'opacity-100'
                      } ${newsItems[0]?.severity === 'critical' ? 'bg-rose-400' : 'bg-amber-300'}`}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span
                  className={`transition-opacity duration-150 ${
                    railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                  }`}
                >
                  {t.railNews}
                </span>
              </span>
              {unreadNews > 0 && (
                <span
                  className={`text-xs font-semibold tabular-nums transition-opacity duration-150 ${
                    railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                  } ${
                    newsItems[0]?.severity === 'critical' ? 'text-rose-300' : 'text-amber-200'
                  }`}
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {unreadNews}
                </span>
              )}
            </button>

            <span className="my-0.5 h-px w-full bg-amber-300/14" aria-hidden="true" />

            <button
              type="button"
              onMouseEnter={() => handleRailItemHover('settings')}
              onClick={() => {
                policyPinnedRef.current = activePolicy !== 'settings' || !policyPinnedRef.current;
                togglePolicy('settings');
                playUiTap();
              }}
              aria-expanded={activePolicy === 'settings'}
              aria-label={t.railSettings}
              title={t.railSettings}
              className={`flex h-7 w-full items-center gap-2.5 overflow-hidden rounded-md px-1.5 text-left text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 md:h-10 md:gap-3 md:rounded-lg md:px-2 md:text-sm ${
                activePolicy === 'settings'
                  ? 'bg-amber-700/90 text-white'
                  : 'text-amber-50 hover:bg-amber-900/40'
              }`}
            >
              <Settings className="h-4 w-4 shrink-0 text-amber-300 md:h-[18px] md:w-[18px]" aria-hidden="true" />
              <span
                className={`transition-opacity duration-150 ${
                  railExpanded || activePolicy !== null ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {t.railSettings}
              </span>
            </button>
          </nav>
        </div>
      )}

      {/* Animated Medieval Sound Event Banner (Sword Draw / Victory Fanfare / Defeat Horn) */}
      {soundBanner && (
        <div
          className={`panel-enter pointer-events-none fixed left-1/2 top-[76px] z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-full border px-4 py-2 text-xs font-semibold shadow-2xl sm:text-sm ${
            soundBanner.kind === 'war'
              ? 'border-rose-400/70 bg-[#2d1014]/96 text-rose-100'
              : soundBanner.kind === 'victory'
                ? 'border-amber-300/80 bg-[#2c210e]/96 text-amber-100'
                : soundBanner.kind === 'defeat'
                  ? 'border-stone-400/50 bg-[#1f1916]/96 text-stone-200'
                  : 'border-emerald-400/60 bg-[#13261b]/96 text-emerald-100'
          }`}
          style={{ fontFamily: 'var(--font-display)' }}
          role="status"
          aria-live="assertive"
        >
          {soundBanner.kind === 'war' ? (
            <Swords className="h-4 w-4 animate-pulse text-rose-300" aria-hidden="true" />
          ) : soundBanner.kind === 'victory' ? (
            <Trophy className="h-4 w-4 animate-bounce text-amber-300" aria-hidden="true" />
          ) : (
            <Shield className="h-4 w-4 text-amber-200" aria-hidden="true" />
          )}
          <span className="whitespace-nowrap">{soundBanner.text}</span>
        </div>
      )}

      {/* Breaking News Toast (clickable, appears when news panel is closed) */}
      {controlledCountry && toastNews && activePolicy !== 'news' && (
        <button
          type="button"
          onClick={() => {
            if (toastNews.category === 'war' && toastNews.focusCountryKey) {
              handleFocusCountryKey(toastNews.focusCountryKey);
              setToastNews(null);
            } else {
              togglePolicy('news');
            }
          }}
          className={`panel-enter fixed right-3 top-16 z-30 w-[calc(100vw-1.5rem)] max-w-sm rounded-lg border p-3 text-left shadow-2xl transition-colors cursor-pointer sm:right-5 sm:top-[76px] ${
            toastNews.category === 'war'
              ? 'border-rose-400/70 bg-[#2d1019]/97 hover:border-rose-300'
              : toastNews.category === 'global'
                ? 'border-sky-400/45 bg-[#0b2338]/96 hover:border-sky-300'
                : toastNews.severity === 'critical'
                  ? 'border-rose-400/55 bg-[#2a121b]/96 hover:border-rose-300'
                  : toastNews.severity === 'warning'
                    ? 'border-amber-400/40 bg-[#1e1d10]/95 hover:border-amber-300'
                    : toastNews.severity === 'positive'
                      ? 'border-emerald-400/40 bg-[#0b261e]/95 hover:border-emerald-300'
                      : 'border-slate-300/25 bg-[#0b1f33]/96 hover:border-slate-300/50'
          }`}
        >
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`font-semibold ${
                toastNews.category === 'war'
                  ? 'text-rose-300'
                  : toastNews.category === 'global'
                    ? toastNews.severity === 'positive'
                      ? 'text-emerald-300'
                      : 'text-sky-300'
                    : toastNews.severity === 'critical'
                      ? 'text-rose-300'
                      : toastNews.severity === 'warning'
                        ? 'text-amber-300'
                        : toastNews.severity === 'positive'
                          ? 'text-emerald-300'
                          : 'text-slate-300'
              }`}
            >
              {toastNews.category === 'war'
                ? 'Təcili xəbər · Müharibə'
                : toastNews.category === 'global'
                  ? 'Qlobal xəbər'
                  : toastNews.severity === 'critical'
                    ? 'Təcili xəbər · Üsyan'
                    : toastNews.severity === 'warning'
                      ? 'Xəbərlər · Gərginlik'
                      : toastNews.severity === 'positive'
                        ? 'Xəbərlər · Müsbət'
                        : 'Xəbərlər'}
            </span>
            <span className="text-slate-300">
              {toastNews.category === 'war' ? 'Xəritədə bax →' : 'Oxu →'}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs font-semibold text-slate-50">
            {toastNews.headline}
          </p>
        </button>
      )}

      {/* Airspace Overflight Permission Card */}
      {controlledCountry && pendingOverflight && (() => {
        const reqMeta = getCountryMeta(pendingOverflight.requesterKey, pendingOverflight.requesterKey);
        const tgtMeta = getCountryMeta(pendingOverflight.targetKey, pendingOverflight.targetKey);
        return (
          <aside
            role="dialog"
            aria-label="Torpaq keçid icazəsi"
            className="panel-enter fixed inset-x-3 bottom-14 z-40 mx-auto max-w-sm rounded-xl border border-amber-300/45 bg-[#1c1610]/97 p-4 shadow-2xl md:bottom-14 md:left-1/2 md:right-auto md:inset-x-auto md:-translate-x-1/2"
          >
            <div className="flex items-start gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-300">
                <Shield className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2
                  className="text-sm font-semibold text-amber-50"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {t.transitTitle}
                </h2>
                <div className="mt-1 flex items-center gap-1.5 text-xs text-amber-100/80">
                  <span className="font-semibold text-amber-50">{reqMeta.nameAz}</span>
                  <span className="text-amber-300/70">→</span>
                  <span className="truncate">{tgtMeta.nameAz}</span>
                </div>
              </div>
            </div>
            <p className="mt-2.5 text-xs leading-relaxed text-amber-100/85">
              <strong className="text-amber-50">{reqMeta.nameAz}</strong> qoşunları{' '}
              <strong className="text-amber-50">{tgtMeta.nameAz}</strong> səfərinə getmək üçün
              torpaqlarımızdan keçid icazəsi istəyir. İcazə versəniz, yaxınlıq{' '}
              <span className="font-semibold text-emerald-300">+1%</span> artacaq.
            </p>
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleRespondOverflight(false)}
                className="flex h-10 flex-1 items-center justify-center rounded-lg border border-amber-300/20 bg-stone-800/80 text-xs font-medium text-amber-100 transition-colors hover:bg-stone-700 cursor-pointer"
              >
                {t.transitDeny}
              </button>
              <button
                type="button"
                onClick={() => handleRespondOverflight(true)}
                className="flex h-10 flex-1 items-center justify-center rounded-lg bg-amber-700 px-2 text-xs font-medium text-white transition-colors hover:bg-amber-600 cursor-pointer whitespace-nowrap"
              >
                {t.transitAllow}
              </button>
            </div>
          </aside>
        );
      })()}

      {/* Policy Panel (anchored flush right at the expanded rail edge) */}
      {controlledCountry && activePolicy && (
        <>
          <div
            className="fixed inset-0 z-20 bg-black/40 md:hidden"
            onClick={closePolicyPanel}
            aria-hidden="true"
          />
          <div
            onMouseEnter={handleRailMouseEnter}
            onMouseLeave={handleRailMouseLeave}
          >
            {activePolicy === 'domestic' && taxImpact ? (
              <DomesticPolicyPanel
                countryName={controlledCountry.meta.nameAz}
                baseEconomy={controlledCountry.meta.economy}
                liveEconomy={liveEconomy}
                incomePerTick={incomePerTick}
                taxConfig={taxConfig}
                impact={taxImpact}
                industry={industry}
                investments={investments}
                hasSeaAccess={hasCountrySeaAccess(controlledCountry.key)}
                nowMs={nowMs}
                onUpdateUtilityRate={handleUpdateUtilityRate}
                onUpdateCustomTaxRate={handleUpdateCustomTaxRate}
                onAddCustomTax={handleAddCustomTax}
                onRemoveCustomTax={handleRemoveCustomTax}
                onBuildFacility={handleBuildFacility}
                onInvest={handleInvest}
                onClose={closePolicyPanel}
              />
            ) : activePolicy === 'defense' ? (
              <DefensePanel
                countryName={controlledCountry.meta.nameAz}
                liveEconomy={liveEconomy}
                military={military}
                militaryPower={playerMilitaryPower}
                trainingQueue={trainingQueue}
                nowMs={nowMs}
                onStartTraining={handleStartTraining}
                onBuildUniversity={handleBuildUniversity}
                onBuyNaval={handleBuyNaval}
                onClose={closePolicyPanel}
              />
            ) : activePolicy === 'news' ? (
              <NewsPanel
                countryName={controlledCountry.meta.nameAz}
                items={newsItems}
                onFocusCountry={handleFocusCountryKey}
                onClear={() => {
                  setNewsItems([]);
                  setUnreadNews(0);
                }}
                onClose={closePolicyPanel}
              />
            ) : activePolicy === 'settings' ? (
              <SettingsPanel
                language={language}
                musicEnabled={musicEnabled}
                musicVolume={musicVolume}
                sfxEnabled={sfxEnabled}
                sfxVolume={sfxVolume}
                onChangeLanguage={setLanguage}
                onToggleMusic={() => setMusicEnabled((p) => !p)}
                onChangeMusicVolume={(v) => {
                  setMusicVolume(v);
                  if (v > 0 && !musicEnabled) setMusicEnabled(true);
                }}
                onToggleSfx={() => setSfxEnabled((p) => !p)}
                onChangeSfxVolume={(v) => {
                  setSfxVolume(v);
                  if (v > 0 && !sfxEnabled) setSfxEnabled(true);
                }}
                onResetGame={handleReset}
                onClose={closePolicyPanel}
              />
            ) : (
              <ForeignPolicyPanel
                countryKey={controlledCountry.key}
                countryName={controlledCountry.meta.nameAz}
                liveEconomy={liveEconomy}
                playerSoldiers={military.soldiers}
                rawMaterials={rawMaterials}
                activeWars={activeWars}
                relations={relations}
                diplomaticPacts={diplomaticPacts}
                diplomaticPactLevels={diplomaticPactLevels}
                tradeRoutes={tradeRoutes}
                allyAidCooldownUntil={allyAidCooldownUntil}
                nowMs={nowMs}
                initialTab={foreignInitialTab}
                relationMode={relationMode}
                caravans={caravans}
                onToggleRelationMode={() => {
                  setRelationMode((v) => !v);
                  if (!relationMode && typeof window !== 'undefined' && window.innerWidth < 768) {
                    closePolicyPanel();
                  }
                }}
                onWarAttack={handleWarAttack}
                onRequestAllyAid={handleRequestAllyAid}
                onCallAllyToWar={handleCallAllyToWar}
                onOpenPeaceSummit={handleOpenPeaceSummit}
                onProposeTradeRoute={handleProposeTradeRoute}
                onInspectCountryKey={handleInspectCountryKey}
                onFocusCountryKey={handleFocusCountryKey}
                onClose={closePolicyPanel}
              />
            )}
          </div>
        </>
      )}

      {/* AI Peace Summit Modal */}
      {controlledCountry && summitState && (() => {
        const war = activeWars.find((w) => w.id === summitState.warId);
        if (!war) return null;
        const isAtk = war.attackerKey === controlledCountry.key;
        const enemyKey = isAtk ? war.defenderKey : war.attackerKey;
        const enemyMeta = getCountryMeta(enemyKey, enemyKey);
        const frontFromPlayer = isAtk ? war.frontProgress : -war.frontProgress;
        const enemyWear = countryWeariness[enemyKey];
        const enemyEcoNow = Math.max(
          100,
          Math.round(enemyMeta.economy * (1 - (enemyWear?.ecoLostPct ?? 0) / 100))
        );
        const enemyBasePower = Math.max(
          100,
          Math.round(
            computeMilitaryPower(createInitialMilitaryState(enemyMeta.economy, enemyKey)) *
              (1 - (enemyWear?.powerLostPct ?? 0) / 100)
          )
        );
        const sumAlly = (keys: string[]) =>
          keys.reduce((s, ak) => {
            const am = getCountryMeta(ak, ak);
            const aw = countryWeariness[ak];
            return (
              s +
              computeMilitaryPower(createInitialMilitaryState(am.economy, ak)) *
                (1 - (aw?.powerLostPct ?? 0) / 100) *
                0.5
            );
          }, 0);
        const myAllies = isAtk ? war.attackerAllies : war.defenderAllies;
        const enemyAllies = isAtk ? war.defenderAllies : war.attackerAllies;

        return (
          <PeaceSummitModal
            summitCity={summitState.summitCity}
            warId={war.id}
            playerKey={controlledCountry.key}
            playerName={controlledCountry.meta.nameAz}
            playerEconomyM={liveEconomy}
            playerPower={playerMilitaryPower + sumAlly(myAllies)}
            enemyKey={enemyKey}
            enemyEconomyM={enemyEcoNow}
            enemyPower={enemyBasePower + sumAlly(enemyAllies)}
            frontProgress={frontFromPlayer}
            onSignTreaty={handleSignPeaceTreaty}
            onCancel={() => setSummitState(null)}
          />
        );
      })()}

      {/* Country Side Dossier Drawer (clicking any country after game starts) */}
      {gameStarted && inspectedCountry && inspectedDossier && (
        <CountryDossierPanel
          country={inspectedCountry}
          isPlayer={inspectedIsPlayer}
          dossier={
            inspectedIsPlayer
              ? { ...inspectedDossier, populationM: livePopulationM }
              : inspectedDossier
          }
          economy={inspectedEconomy}
          militaryPower={inspectedMilitaryPower}
          inflation={inspectedInflation}
          welfare={inspectedWelfare}
          relations={relations}
          diplomaticPacts={diplomaticPacts}
          diplomaticPactLevels={diplomaticPactLevels}
          activeWarOpponentKeys={inspectedActiveWarOpponentKeys}
          isAtWarWithPlayer={
            !inspectedIsPlayer &&
            activeWars.some(
              (w) =>
                (w.attackerKey === controlledCountry.key && w.defenderKey === inspectedCountry.key) ||
                (w.attackerKey === inspectedCountry.key && w.defenderKey === controlledCountry.key)
            )
          }
          warControlPct={inspectedWarControlPct}
          playerEconomy={liveEconomy}
          playerSoldiers={military.soldiers}
          onSendWarAid={handleSendWarAid}
          onEstablishRelation={handleEstablishRelation}
          onDeclareWar={handleDeclareWar}
          onOpenWarPanel={handleOpenWarPanel}
          onInspectCountryKey={handleInspectCountryKey}
          onClose={() => setInspectedCountry(null)}
        />
      )}

      {/* Map Controls */}
      {!controlledCountry ? (
        <div className="fixed safe-bottom safe-right z-20 flex flex-col items-end gap-2 sm:bottom-5 sm:right-5">
          <div
            className="flex items-center gap-1 rounded-lg border border-amber-300/20 bg-[#1c1610]/92 p-1"
            role="group"
            aria-label={t.presetWorld}
          >
            {regionPresets.map((preset) => {
              const isActive = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePreset(preset.id)}
                  className={`h-9 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                    isActive
                      ? 'bg-amber-400/20 text-amber-200'
                      : 'text-amber-100/75 hover:bg-amber-900/40 hover:text-amber-50'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 rounded-lg border border-amber-300/20 bg-[#1c1610]/92 p-1">
            <button
              type="button"
              onClick={() => handleZoom(1 / 1.35)}
              aria-label={t.zoomOut}
              title={t.zoomOut}
              className="flex h-9 w-9 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <span
              className="min-w-[44px] text-center text-xs text-amber-100/80 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {currentZoom.toFixed(1)}×
            </span>
            <button
              type="button"
              onClick={() => handleZoom(1.35)}
              aria-label={t.zoomIn}
              title={t.zoomIn}
              className="flex h-9 w-9 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Mobile compact map controls (bottom-right thumb zone, safely above Android/iOS nav bar) */}
          <div className="fixed safe-bottom safe-right z-20 flex flex-col gap-1 md:hidden">
            <button
              type="button"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? 'Tam ekrandan çıx' : 'Tam ekran'}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/35 bg-[#1c1610]/92 text-amber-200 active:bg-amber-900/60"
            >
              {isFullscreen ? (
                <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1.35)}
              aria-label="Yaxınlaşdır"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#1c1610]/92 text-amber-100 active:bg-amber-900/60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => handleZoom(1 / 1.35)}
              aria-label="Uzaqlaşdır"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#1c1610]/92 text-amber-100 active:bg-amber-900/60"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleFocusControlled}
              aria-label="Ölkəyə yaxınlaş"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#1c1610]/92 text-emerald-300 active:bg-amber-900/60"
            >
              <Crosshair className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Yeni oyun"
              className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/25 bg-[#1c1610]/92 text-amber-100 active:bg-amber-900/60"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Desktop slim hover-expanding bottom dock */}
          <div className="group fixed bottom-0 left-1/2 z-20 hidden -translate-x-1/2 flex-col items-center pb-2.5 md:flex">
            <div className="flex flex-col items-center overflow-hidden rounded-xl border border-amber-300/22 bg-[#1c1610]/95 shadow-xl">
              <div className="grid grid-rows-[0fr] opacity-0 transition-[grid-template-rows,opacity] duration-200 ease-out group-hover:grid-rows-[1fr] group-hover:opacity-100 group-focus-within:grid-rows-[1fr] group-focus-within:opacity-100">
                <div className="overflow-hidden">
                  <div className="flex items-center gap-1 border-b border-amber-300/14 px-1.5 py-1.5">
                    {regionPresets.map((preset) => {
                      const isActive = activePreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handlePreset(preset.id)}
                          className={`h-8 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300 ${
                            isActive
                              ? 'bg-amber-400/20 text-amber-200'
                              : 'text-amber-100/80 hover:bg-amber-900/40 hover:text-amber-50'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}

                    <span className="mx-1 h-5 w-px bg-amber-300/15" aria-hidden="true" />

                    <button
                      type="button"
                      onClick={() => handleZoom(1 / 1.35)}
                      aria-label={t.zoomOut}
                      title={t.zoomOut}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Minus className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span
                      className="min-w-[40px] text-center text-xs text-amber-200/85 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {currentZoom.toFixed(1)}×
                    </span>
                    <button
                      type="button"
                      onClick={() => handleZoom(1.35)}
                      aria-label={t.zoomIn}
                      title={t.zoomIn}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <span className="mx-1 h-5 w-px bg-amber-300/15" aria-hidden="true" />

                    <button
                      type="button"
                      onClick={handleFocusControlled}
                      aria-label={t.focusRealm}
                      title={t.focusRealm}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-emerald-300 transition-colors hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <Crosshair className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={handleReset}
                      aria-label={t.newGame}
                      title={t.newGame}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={toggleAllAudio}
                      aria-label={muted ? t.unmuteAll : t.muteAll}
                      title={muted ? t.unmuteAll : t.muteAll}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-amber-100 transition-colors hover:bg-amber-900/45 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                    >
                      {muted ? (
                        <VolumeX className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Slim resting strip */}
              <div className="flex h-7 items-center gap-2.5 px-3 text-[11px] text-amber-100/80">
                <Compass className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="font-medium text-amber-50 whitespace-nowrap">
                  {regionPresets.find((p) => p.id === activePreset)?.label ?? t.presetWorld}
                </span>
                <span className="h-1 w-8 rounded-full bg-slate-400/45 transition-colors group-hover:bg-amber-300/70" aria-hidden="true" />
                <span
                  className="tabular-nums text-slate-200"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {currentZoom.toFixed(1)}×
                </span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Live Multiplayer Room Bar & Incoming Peace Offer Modal */}
      {mp.room && !showMainMenu && (
        <MultiplayerBar
          room={mp.room}
          playerId={mp.playerId}
          connected={mp.connected}
          onDeclareWarVsPlayer={handleDeclareWar}
          onAttackWar={(warId) => {
            if (!controlledCountry) return;
            const cost = 450;
            if (liveEconomyRef.current < cost) {
              triggerSoundBanner('war', 'Hücum üçün kifayət qədər qızıl yoxdur');
              return;
            }
            const nextEco = Math.max(0, liveEconomyRef.current - cost);
            liveEconomyRef.current = nextEco;
            setLiveEconomy(nextEco);
            mp.attackWar(warId, 5);
            playSwordDraw();
          }}
          onSendPeace={(warId, moneyM, landPct) => {
            mp.sendPeaceOffer(warId, moneyM, landPct);
            triggerSoundBanner('peace', 'Sülh təklifi göndərildi');
          }}
          onRespondPeace={(offer, accept) => {
            const winnerKey =
              offer.landPct > 0 ? offer.fromCountryKey : offer.toCountryKey;
            const winnerMeta = getCountryMeta(winnerKey, winnerKey);
            const winnerColor = getCountryBaseColor(winnerKey, winnerMeta.region);
            mp.respondPeaceOffer(offer.id, accept, winnerColor);
          }}
          onLeaveRoom={() => {
            persistProgressNow(true);
            mp.leaveRoom(false);
            mp.refreshRooms();
            refreshCloudDirectory();
            setShowMainMenu(true);
          }}
        />
      )}

      {/* Unclaimed Territory Exploration Modal ("Donanma göndər") */}
      {controlledCountry && pendingUnclaimed && (() => {
        const shipsLevel = investments.levels.ships ?? 0;
        const canSend = shipsLevel >= 1;
        const durationMs = getExplorationDurationMs(Math.max(1, shipsLevel));
        return (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setPendingUnclaimed(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Kəşf olunmamış ərazi"
              onClick={(e) => e.stopPropagation()}
              className="panel-enter w-full max-w-xs rounded-xl border border-sky-300/40 bg-[#1c1610]/97 p-5 shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sky-400/40 bg-sky-500/15 text-sky-300">
                  <Ship className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    className="truncate text-base font-semibold text-amber-50"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    Kəşf olunmamış ərazi
                  </h2>
                  <p className="text-xs text-amber-200/70">
                    1400-cü ildə sahibsiz torpaq
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2 rounded-lg border border-amber-300/15 bg-[#140f0a] px-3 py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-amber-200/70">Gəmi və kəşfiyyat:</span>
                  <span
                    className="font-semibold text-amber-200 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    Səv. {shipsLevel}/{SHIPS_MAX_LEVEL}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-amber-200/70">Kəşfiyyat müddəti:</span>
                  <span
                    className="font-semibold text-sky-300 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {formatDurationAz(durationMs)}
                  </span>
                </div>
              </div>

              {!canSend && (
                <p className="mt-3 rounded-lg border border-amber-400/30 bg-amber-950/40 px-3 py-2 text-[11px] leading-relaxed text-amber-200">
                  Donanma göndərmək üçün əvvəlcə <strong>Daxili siyasət → İnvestisiya</strong> bölməsindən <strong>Gəmi və kəşfiyyat</strong> yatırımı et (ən azı Səv. 1).
                </p>
              )}

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPendingUnclaimed(null)}
                  className="flex h-10 flex-1 items-center justify-center rounded-lg border border-amber-300/20 bg-stone-800/80 text-xs font-medium text-amber-100 hover:bg-stone-700 cursor-pointer"
                >
                  Bağla
                </button>
                {canSend ? (
                  <button
                    type="button"
                    onClick={handleSendFleet}
                    className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500 cursor-pointer"
                  >
                    <Ship className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Donanma göndər</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingUnclaimed(null);
                      setActivePolicy('domestic');
                      setRailExpanded(true);
                    }}
                    className="flex h-10 flex-1 items-center justify-center rounded-lg bg-amber-700 text-xs font-semibold text-amber-50 hover:bg-amber-600 cursor-pointer"
                  >
                    İnvestisiyaya keç
                  </button>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Compact Active Fleet Countdown Chip */}
      {controlledCountry && !showMainMenu && mergedExpeditions.length > 0 && (() => {
        const myExp = mergedExpeditions.filter((e) => e.countryKey === controlledCountry.key);
        if (myExp.length === 0) return null;
        const soonest = [...myExp].sort((a, b) => a.endsAt - b.endsAt)[0];
        const leftMs = Math.max(0, soonest.endsAt - nowMs);
        return (
          <div className="fixed safe-bottom-lg safe-right z-20 flex items-center gap-2 rounded-lg border border-sky-400/35 bg-[#121a21]/92 px-3 py-1.5 text-[11px] text-sky-100 shadow-lg md:bottom-14">
            <Ship className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>Donanma ({myExp.length}):</span>
            <span
              className="font-semibold text-amber-200 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {formatDurationAz(leftMs)}
            </span>
          </div>
        );
      })()}

      {/* City Garrison & Border Closing Modal (when zoomed in & clicking own city) */}
      {controlledCountry && selectedCityId && (() => {
        const city = cities.find((c) => c.id === selectedCityId);
        if (!city) return null;
        return (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedCityId(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="panel-enter w-full max-w-[280px] rounded-xl border border-amber-300/40 bg-[#1c1610]/97 p-3.5 shadow-2xl space-y-2.5 sm:max-w-xs sm:p-5 sm:space-y-3"
            >
              <div>
                <h2
                  className="text-sm font-semibold text-amber-50 sm:text-base"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {city.name}
                </h2>
                <p className="text-[11px] text-amber-200/70 sm:text-xs">
                  {city.isBorder ? 'Sərhəd şəhəri / qalası' : 'Mərkəzi şəhər'} · Qarnizon: {formatCount(city.garrison)}
                </p>
              </div>

              <div className="space-y-1.5 rounded-lg border border-amber-300/15 bg-[#140f0a] p-2.5 sm:space-y-2 sm:p-3">
                <label className="block text-[10px] text-amber-200/80 sm:text-[11px]">
                  Yerləşdiriləcək qoşun (mövcud: {formatCount(military.soldiers)})
                </label>
                <div className="flex gap-1.5 sm:gap-2">
                  <input
                    type="number"
                    min={1}
                    max={military.soldiers}
                    value={cityDeployInput}
                    onChange={(e) => setCityDeployInput(e.target.value)}
                    className="h-8 flex-1 rounded-md border border-amber-300/25 bg-[#1e1710] px-2 text-xs text-amber-50 focus:outline-none sm:h-9 sm:px-2.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleDeployToCity(city.id, Number(cityDeployInput))}
                    className="h-8 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer sm:h-9 sm:px-3 sm:text-xs"
                  >
                    Yerləşdir
                  </button>
                </div>
              </div>

              {city.isBorder && (
                <button
                  type="button"
                  onClick={() => handleToggleCityBorder(city.id)}
                  className={`flex h-8 w-full items-center justify-center rounded-lg text-[11px] font-semibold transition-colors cursor-pointer sm:h-10 sm:text-xs ${
                    city.borderClosed
                      ? 'bg-emerald-700 text-white hover:bg-emerald-600'
                      : 'bg-rose-700 text-white hover:bg-rose-600'
                  }`}
                >
                  {city.borderClosed ? 'Sərhədi aç' : 'Sərhədi bağla'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedCityId(null)}
                className="flex h-8 w-full items-center justify-center rounded-lg border border-amber-300/20 bg-stone-800/80 text-[11px] text-amber-100 hover:bg-stone-700 cursor-pointer sm:h-9 sm:text-xs"
              >
                Bağla
              </button>
            </div>
          </div>
        );
      })()}

      {/* Neighbor Invasion Defense & Ally Relief Modal */}
      {controlledCountry && selectedInvasionId && (() => {
        const inv = invasions.find((i) => i.id === selectedInvasionId);
        if (!inv) return null;
        const hasAllies = Object.entries(relations).some(
          ([k, v]) => v >= 20 && k !== inv.enemyKey
        );
        return (
          <div
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4"
            onClick={() => setSelectedInvasionId(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              onClick={(e) => e.stopPropagation()}
              className="panel-enter w-full max-w-[280px] rounded-xl border border-rose-400/45 bg-[#1c1610]/97 p-3.5 shadow-2xl space-y-2.5 sm:max-w-xs sm:p-5 sm:space-y-3"
            >
              <div>
                <h2
                  className="text-sm font-semibold text-rose-200 sm:text-base"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {inv.enemyName} hücumu
                </h2>
                <p className="text-[11px] text-amber-200/75 sm:text-xs">
                  Düşmən: {formatCount(inv.enemyTroops)} · Sizin qoşun: {formatCount(inv.playerTroopsSent)}
                </p>
              </div>

              <div className="space-y-1.5 rounded-lg border border-amber-300/15 bg-[#140f0a] p-2.5 sm:space-y-2 sm:p-3">
                <label className="block text-[10px] text-amber-200/80 sm:text-[11px]">
                  Cəbhəyə göndəriləcək qoşun (mövcud: {formatCount(military.soldiers)})
                </label>
                <div className="flex gap-1.5 sm:gap-2">
                  <input
                    type="number"
                    min={1}
                    max={military.soldiers}
                    value={invasionSendInput}
                    onChange={(e) => setInvasionSendInput(e.target.value)}
                    className="h-8 flex-1 rounded-md border border-amber-300/25 bg-[#1e1710] px-2 text-xs text-amber-50 focus:outline-none sm:h-9 sm:px-2.5"
                  />
                  <button
                    type="button"
                    onClick={() => handleSendTroopsToInvasion(inv.id, Number(invasionSendInput))}
                    className="h-8 rounded-md bg-rose-700 px-2.5 text-[11px] font-semibold text-white hover:bg-rose-600 cursor-pointer sm:h-9 sm:px-3 sm:text-xs"
                  >
                    Göndər
                  </button>
                </div>
              </div>

              {hasAllies && !inv.allyAidKey && (
                <button
                  type="button"
                  onClick={() => handleRequestInvasionAllyAid(inv.id)}
                  className="flex h-8 w-full items-center justify-center rounded-lg bg-emerald-700 text-[11px] font-semibold text-white hover:bg-emerald-600 cursor-pointer sm:h-10 sm:text-xs"
                >
                  Müttəfiqdən kömək istə (30 san)
                </button>
              )}

              <button
                type="button"
                onClick={() => setSelectedInvasionId(null)}
                className="flex h-9 w-full items-center justify-center rounded-lg border border-amber-300/20 bg-stone-800/80 text-xs text-amber-100 hover:bg-stone-700 cursor-pointer"
              >
                Bağla
              </button>
            </div>
          </div>
        );
      })()}

      {/* Main Menu: Singleplayer vs Multiplayer Lobby + Persistent Saves & Find Room */}
      {showMainMenu && (
        <MainMenu
          room={mp.room}
          directory={mp.directory}
          rememberedServers={rememberedServers}
          cloudPublishedServers={cloudPublishedServers}
          cloudMyServers={cloudMyServers}
          savedSingleplayer={savedSingleplayer}
          cloudUserEmail={cloudUser?.email ?? null}
          cloudUserName={cloudUser?.displayName ?? null}
          playerId={mp.playerId}
          error={mp.error}
          onClearError={mp.clearError}
          onSignInGoogle={() => {
            void signInWithGoogle()
              .then(() => {
                triggerSoundBanner('peace', 'Bulud yaddaşı aktivləşdirildi');
              })
              .catch(() => {});
          }}
          onSignOutGoogle={() => {
            void signOutAccount().catch(() => {});
          }}
          onRefreshRooms={() => {
            mp.refreshRooms();
            refreshCloudDirectory();
          }}
          onContinueSingleplayer={() => {
            mp.clearError();
            enterFullscreen();
            if (savedSingleplayer) {
              applyLoadedSnapshot(savedSingleplayer);
              startMedievalMusic(!musicEnabled, musicVolume);
            }
            setShowMainMenu(false);
          }}
          onNewSingleplayer={() => {
            mp.clearError();
            enterFullscreen();
            clearSingleplayerLocal();
            setSavedSingleplayer(null);
            if (auth.currentUser?.emailVerified) {
              void clearSingleplayerCloud().catch(() => {});
            }
            handleReset();
            setShowMainMenu(false);
          }}
          onCreateRoom={(name, srvName) => {
            enterFullscreen();
            mp.createRoom(name, srvName);
          }}
          onJoinRoom={(code, name, restoreMeta) => {
            enterFullscreen();
            mp.joinRoom(code, name, restoreMeta);
          }}
          onForgetRememberedServer={(code) => {
            setRememberedServers(removeRememberedServer(code));
          }}
          onLeaveRoom={() => {
            persistProgressNow(true);
            mp.leaveRoom(false);
            mp.refreshRooms();
            refreshCloudDirectory();
          }}
          onStartMultiplayer={() => {
            enterFullscreen();
            if (mp.room) {
              mp.startGame();
              persistProgressNow(true);
            }
            setShowMainMenu(false);
          }}
        />
      )}
    </main>
  );
}
