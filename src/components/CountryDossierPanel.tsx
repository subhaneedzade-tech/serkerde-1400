import { useState } from 'react';
import {
  Award,
  Banknote,
  Briefcase,
  ChevronDown,
  ChevronUp,
  FlaskConical,
  Fuel,
  Globe,
  Handshake,
  Shield,
  ShieldCheck,
  Swords,
  X,
} from 'lucide-react';
import { formatEconomy, getCountryMeta } from '../data/countriesAz';
import type { CountryDossier } from '../data/countryDossier';
import { formatCount, formatPopulation } from '../data/military';
import {
  RELATION_AGREEMENT_DEFS,
  RELATION_AGREEMENT_MAP,
  WAR_AID_DEFS,
  type RelationAgreementId,
  type WarAidType,
} from '../data/worldEvents';
import { MedievalBanner } from './MedievalBanner';
import type { SelectedCountry } from './WorldMap';

interface CountryDossierPanelProps {
  country: SelectedCountry;
  isPlayer: boolean;
  dossier: CountryDossier;
  economy: number;
  militaryPower: number;
  inflation: number;
  welfare: number;
  relations: Record<string, number>;
  diplomaticPacts?: Record<string, RelationAgreementId[]>;
  diplomaticPactLevels?: Record<string, Partial<Record<RelationAgreementId, number>>>;
  activeWarOpponentKeys: string[];
  isAtWarWithPlayer?: boolean;
  warControlPct?: number; // positive = capturing opponent land, negative = losing own land
  playerEconomy?: number;
  playerSoldiers?: number;
  onSendWarAid?: (targetKey: string, aidType: WarAidType) => void;
  onEstablishRelation?: (targetKey: string, pactId: RelationAgreementId) => void;
  onDeclareWar?: (targetKey: string) => void;
  onOpenWarPanel?: () => void;
  onInspectCountryKey: (key: string) => void;
  onClose: () => void;
}

function getWelfareTextColor(welfare: number): string {
  if (welfare >= 75) return 'text-emerald-300';
  if (welfare >= 50) return 'text-amber-200';
  return 'text-rose-300';
}

function getInflationTextColor(inflation: number): string {
  if (inflation <= 6) return 'text-emerald-300';
  if (inflation <= 12) return 'text-amber-200';
  return 'text-rose-300';
}

export function CountryDossierPanel({
  country,
  isPlayer,
  dossier,
  economy,
  militaryPower,
  inflation,
  welfare,
  relations,
  diplomaticPacts = {},
  diplomaticPactLevels = {},
  activeWarOpponentKeys,
  isAtWarWithPlayer = false,
  warControlPct = 0,
  playerEconomy = 0,
  playerSoldiers = 0,
  onSendWarAid,
  onEstablishRelation,
  onDeclareWar,
  onOpenWarPanel,
  onInspectCountryKey,
  onClose,
}: CountryDossierPanelProps) {
  const [relationsExpanded, setRelationsExpanded] = useState(true);
  const [confirmWarKey, setConfirmWarKey] = useState<string | null>(null);
  const relationEntries = Object.entries(relations)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);
  const relationWithPlayer = relations[country.key] ?? 0;
  const pactLevelsForCountry = diplomaticPactLevels[country.key] ?? {};
  const totalPactCountForCountry = Object.values(pactLevelsForCountry).reduce(
    (sum, v) => sum + (v ?? 0),
    0
  );
  const confirmingWarHere = confirmWarKey === country.key;
  return (
    <aside
      role="dialog"
      aria-label={`${country.meta.nameAz} dövlət məlumatları`}
      className="panel-enter fixed inset-x-3 bottom-3 z-30 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-amber-300/28 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-4 md:right-5 md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[324px]"
    >
      {/* Header: Heraldic Crest + Realm Name */}
      <div className="flex shrink-0 items-start justify-between gap-2.5 border-b border-amber-300/18 bg-gradient-to-r from-[#2c2116] to-[#1c1610] px-4 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <MedievalBanner
            countryKey={country.key}
            className="h-8 w-12 rounded-sm border-amber-300/60"
            title={country.meta.nameAz}
          />
          <div className="min-w-0">
            <h2
              className="truncate text-base font-semibold text-amber-50"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {country.meta.nameAz}
            </h2>
            <p className="mt-0.5 truncate text-[11px] text-amber-200/70">
              {isPlayer ? 'Sənin dövlətin' : '1400-cü il'} · {country.meta.region}
              {country.meta.capital ? ` · ${country.meta.capital}` : ''}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bağla"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-slate-300 transition-colors hover:bg-slate-700/70 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="panel-scroll flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {/* President Portrait, Name & Governance Regime */}
        <div className="flex items-center gap-3 border-b border-slate-300/12 pb-3.5">
          <div className="relative h-20 w-[72px] shrink-0 overflow-hidden rounded-lg border border-amber-300/30 bg-[#0d2236] shadow-md">
            <img
              src={dossier.portraitUrl}
              alt={`${dossier.president} portreti`}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <div className="min-w-0">
              <div className="text-[11px] text-amber-200/70">Hökmdar (1400)</div>
              <div className="truncate text-sm font-semibold text-amber-50">
                {dossier.president}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[10px] text-amber-200/70">İdarəetmə</div>
              <div className="text-xs font-medium leading-snug text-amber-300">
                {dossier.regime}
              </div>
            </div>
          </div>
        </div>

        {/* Core Stats Grid (2x2 hairline divided) */}
        <div>
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-300/12 rounded-lg border border-slate-300/12 bg-[#081726]/55">
            <div className="p-2.5">
              <div className="text-[11px] text-slate-400">Nüfuzu</div>
              <div
                className="mt-0.5 text-sm font-semibold text-slate-100 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatPopulation(dossier.populationM)}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-slate-400">Hərbi güc</div>
              <div
                className="mt-0.5 text-sm font-semibold text-amber-200 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {formatCount(militaryPower)}
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-amber-200/70">Bahalaşma</div>
              <div
                className={`mt-0.5 text-sm font-semibold tabular-nums ${getInflationTextColor(
                  inflation
                )}`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {inflation.toFixed(1)}%
              </div>
            </div>
            <div className="p-2.5">
              <div className="text-[11px] text-amber-200/70">Xalq rifahı</div>
              <div
                className={`mt-0.5 text-sm font-semibold tabular-nums ${getWelfareTextColor(
                  welfare
                )}`}
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {welfare}%
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between px-0.5 text-xs">
            <span className="text-amber-200/75">Xəzinə</span>
            <span
              className="font-semibold text-amber-300 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {formatEconomy(economy)}
            </span>
          </div>

          {!isPlayer && relationWithPlayer > 0 && (
            <div className="mt-1.5 flex items-center justify-between px-0.5 text-xs">
              <span className="text-slate-400">Səninlə yaxınlıq</span>
              <span
                className="font-semibold text-sky-300 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {relationWithPlayer}%
              </span>
            </div>
          )}

          {/* Declare War / Open War Command */}
          {!isPlayer && onDeclareWar && (
            <div className="mt-3">
              {isAtWarWithPlayer ? (
                <button
                  type="button"
                  onClick={() => onOpenWarPanel?.()}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-rose-400/55 bg-rose-950/75 px-3 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-900/85 cursor-pointer"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0 text-rose-300" aria-hidden="true" />
                  <span>Müharibə idarəsinə keç →</span>
                </button>
              ) : confirmingWarHere ? (
                <div className="rounded-lg border border-rose-400/60 bg-[#2d1019]/90 p-2.5">
                  <p className="text-center text-[11px] font-medium text-rose-100">
                    {country.meta.nameAz} dövlətinə müharibə elan edilsin?
                  </p>
                  <div className="mt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmWarKey(null)}
                      className="flex h-9 flex-1 items-center justify-center rounded-md border border-slate-300/20 bg-slate-800/80 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                    >
                      Ləğv et
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmWarKey(null);
                        onDeclareWar(country.key);
                      }}
                      className="flex h-9 flex-1 items-center justify-center rounded-md bg-rose-600 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
                    >
                      Bəli, başlat
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmWarKey(country.key)}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-rose-400/45 bg-[#2a111a]/85 px-3 text-xs font-semibold text-rose-200 transition-colors hover:border-rose-300/75 hover:bg-rose-900/75 hover:text-white cursor-pointer"
                >
                  <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Müharibə elan et</span>
                </button>
              )}
            </div>
          )}

          {activeWarOpponentKeys.length > 0 && (
            <div className="mt-2.5 space-y-2.5 rounded-lg border border-rose-400/40 bg-[#2d1019]/75 p-3 text-xs">
              <div>
                <div className="font-semibold text-rose-300">Müharibə vəziyyəti</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {activeWarOpponentKeys.map((oppKey) => {
                    const oppMeta = getCountryMeta(oppKey, oppKey);
                    return (
                      <button
                        key={oppKey}
                        type="button"
                        onClick={() => onInspectCountryKey(oppKey)}
                        className="inline-flex items-center gap-1.5 rounded bg-rose-950/70 px-2 py-1 text-[11px] font-medium text-rose-100 hover:bg-rose-900 cursor-pointer"
                      >
                        <MedievalBanner countryKey={oppKey} className="h-3.5 w-5" />
                        <span>{oppMeta.nameAz}</span>
                      </button>
                    );
                  })}
                </div>
                {warControlPct !== 0 && (
                  <div className="mt-2 text-[11px] text-slate-200">
                    {warControlPct > 0 ? (
                      <span className="text-emerald-300">
                        Cəbhədə irəliləyiş: +{Math.round(warControlPct)}% ərazi ələ keçirilib
                      </span>
                    ) : (
                      <span className="text-rose-300">
                        Cəbhədə geriləmə: {Math.round(Math.abs(warControlPct))}% ərazi itirilib
                      </span>
                    )}
                  </div>
                )}
              </div>

              {!isPlayer && onSendWarAid && !isAtWarWithPlayer && (
                <div className="border-t border-rose-300/18 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-semibold text-amber-200">
                    Müharibə yardımı göndər
                  </div>
                  <div className="space-y-1.5">
                    {WAR_AID_DEFS.map((aid) => {
                      const canAfford =
                        playerEconomy >= aid.economyCost && playerSoldiers >= aid.soldierCost;
                      const AidIcon =
                        aid.id === 'finance'
                          ? Banknote
                          : aid.id === 'army'
                            ? Shield
                            : Fuel;
                      return (
                        <button
                          key={aid.id}
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onSendWarAid(country.key, aid.id)}
                          className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                            canAfford
                              ? 'border-amber-300/30 bg-[#0b1f33]/85 text-slate-100 hover:border-amber-300/65 hover:bg-[#122f4b] cursor-pointer'
                              : 'border-slate-500/20 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <AidIcon
                              className={`h-3.5 w-3.5 shrink-0 ${
                                canAfford ? 'text-amber-200' : 'text-slate-500'
                              }`}
                              aria-hidden="true"
                            />
                            <span className="min-w-0">
                              <span className="block truncate text-[11px] font-semibold">
                                {aid.label}
                              </span>
                              <span className="block truncate text-[10px] text-slate-400">
                                {aid.shortDesc}
                              </span>
                            </span>
                          </span>
                          <span
                            className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                              canAfford ? 'text-sky-300' : 'text-slate-500'
                            }`}
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            +{aid.relationGain}%
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Foreign Country Bilateral Relations Section (locked during war with player) */}
        {!isPlayer && isAtWarWithPlayer && (
          <div className="rounded-lg border border-rose-400/35 bg-[#2a1019]/70 px-3 py-2.5 text-xs text-rose-100/95">
            Müharibə dövründə bu dövlətlə yeni əlaqə qurmaq və yardım göndərmək dayandırılıb.
          </div>
        )}
        {!isPlayer && !isAtWarWithPlayer && onEstablishRelation && (
          <div className="border-t border-slate-300/12 pt-3.5">
            <button
              type="button"
              onClick={() => setRelationsExpanded((prev) => !prev)}
              aria-expanded={relationsExpanded}
              className="mb-2.5 flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg border border-sky-400/30 bg-[#0b2338]/85 px-2.5 py-1.5 text-left transition-colors hover:border-sky-300/60 cursor-pointer"
            >
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-300">
                <Handshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  Qurulmuş əlaqələr
                  {totalPactCountForCountry > 0 ? ` (${totalPactCountForCountry})` : ''}
                </span>
              </span>
              <span className="flex items-center gap-1.5">
                <span
                  className="text-[11px] font-semibold text-sky-200 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {relationWithPlayer}%
                </span>
                {relationsExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                )}
              </span>
            </button>

            {relationsExpanded && (
              <div className="grid grid-cols-1 gap-1.5">
                {RELATION_AGREEMENT_DEFS.map((pact) => {
                  const level = pactLevelsForCountry[pact.id] ?? 0;
                  const canAfford = playerEconomy >= pact.economyCost;
                  const PactIcon =
                    pact.id === 'trade'
                      ? Briefcase
                      : pact.id === 'military'
                        ? Shield
                        : pact.id === 'energy'
                          ? Fuel
                          : pact.id === 'tech'
                            ? FlaskConical
                            : pact.id === 'nonaggression'
                              ? ShieldCheck
                              : Globe;
                  return (
                    <button
                      key={pact.id}
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onEstablishRelation(country.key, pact.id)}
                      className={`flex min-h-[42px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                        !canAfford
                          ? 'border-slate-500/18 bg-slate-900/45 text-slate-500 cursor-not-allowed'
                          : level > 0
                            ? 'border-emerald-400/35 bg-emerald-950/30 text-emerald-50 hover:border-emerald-300/65 hover:bg-emerald-900/35 cursor-pointer'
                            : 'border-slate-300/16 bg-[#0b2338]/75 text-slate-100 hover:border-sky-300/55 hover:bg-[#10304c] cursor-pointer'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <PactIcon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            !canAfford
                              ? 'text-slate-500'
                              : level > 0
                                ? 'text-emerald-300'
                                : 'text-sky-300'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 truncate text-[11px] font-semibold">
                            <span className="truncate">{pact.label}</span>
                            {level > 0 && (
                              <span
                                className="shrink-0 rounded bg-emerald-500/20 px-1 py-0.2 text-[9px] font-bold text-emerald-300 tabular-nums"
                                style={{ fontFamily: 'var(--font-mono)' }}
                              >
                                Sv.{level}
                              </span>
                            )}
                          </span>
                          <span className="block truncate text-[10px] text-amber-200/65">
                            {pact.shortDesc} · {pact.economyCost} qızıl
                          </span>
                        </span>
                      </span>
                      <span
                        className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                          !canAfford
                            ? 'text-slate-500'
                            : level > 0
                              ? 'text-emerald-300'
                              : 'text-sky-300'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        +{pact.relationGain}%
                      </span>
                    </button>
                  );
                })}
                <p className="mt-1 px-0.5 text-[10px] leading-snug text-slate-400">
                  İstədiyin qədər yenidən gücləndirə bilərsən. Uzun müddət əlaqə qurmasan yaxınlıq tədricən azalır.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Player Relations / Affinity Section */}
        {isPlayer && (
          <div className="border-t border-slate-300/12 pt-3.5">
            <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-sky-300">
              <Handshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>Yaxınlıq əlaqələri ({relationEntries.length})</span>
            </div>
            {relationEntries.length === 0 ? (
              <p className="text-xs text-slate-400">
                Digər ölkələrə klikləyib ticarət, hərbi və ya diplomatik əlaqə qurduqda burada görünəcək.
              </p>
            ) : (
              <div className="space-y-2">
                {relationEntries.map(([rKey, pct]) => {
                  const rMeta = getCountryMeta(rKey, rKey);
                  const levels = diplomaticPactLevels[rKey] ?? {};
                  const pactLabels = (diplomaticPacts[rKey] ?? [])
                    .map((pid) => {
                      const label = RELATION_AGREEMENT_MAP.get(pid)?.shortLabel;
                      if (!label) return null;
                      const lv = levels[pid] ?? 1;
                      return lv > 1 ? `${label} Sv.${lv}` : label;
                    })
                    .filter(Boolean);
                  return (
                    <button
                      key={rKey}
                      type="button"
                      onClick={() => onInspectCountryKey(rKey)}
                      className="w-full rounded-lg border border-sky-400/22 bg-[#0b2338]/70 px-2.5 py-2 text-left transition-colors hover:border-sky-300/50 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex min-w-0 items-center gap-2">
                          <MedievalBanner countryKey={rKey} className="h-4 w-6" />
                          <span className="truncate font-medium text-slate-100">
                            {rMeta.nameAz}
                          </span>
                        </span>
                        <span
                          className="shrink-0 font-semibold text-sky-300 tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-sky-400 transition-all duration-300"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                      {pactLabels.length > 0 && (
                        <div className="mt-1.5 text-[10px] leading-snug text-emerald-300/90">
                          {pactLabels.join(' · ')}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Allies Section */}
        <div className="border-t border-slate-300/12 pt-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Handshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Müttəfiqləri ({dossier.allyKeys.length})</span>
          </div>

          {dossier.allyKeys.length === 0 ? (
            <p className="text-xs text-slate-400">Hazırda qeydə alınmış müttəfiq yoxdur.</p>
          ) : (
            <div className="grid grid-cols-1 gap-1.5">
              {dossier.allyKeys.map((allyKey) => {
                const allyMeta = getCountryMeta(allyKey, allyKey);
                return (
                  <button
                    key={allyKey}
                    type="button"
                    onClick={() => onInspectCountryKey(allyKey)}
                    className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border border-slate-300/12 bg-slate-900/48 px-2.5 py-1.5 text-left transition-colors hover:border-amber-300/45 hover:bg-slate-800/70 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <MedievalBanner countryKey={allyKey} className="h-4 w-6" />
                      <span className="truncate text-xs font-medium text-slate-100">
                        {allyMeta.nameAz}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-slate-400">Bax →</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Diplomatic Achievements Section */}
        <div className="border-t border-slate-300/12 pt-3.5">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold text-amber-200">
            <Award className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Müttəfiqlərlə nailiyyətlər</span>
          </div>

          {dossier.achievements.length === 0 ? (
            <p className="text-xs text-slate-400">Qeydə alınmış saziş yoxdur.</p>
          ) : (
            <div className="space-y-2">
              {dossier.achievements.map((ach, idx) => {
                const content = (
                  <>
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-emerald-300 truncate">
                        {ach.partnerName}
                      </span>
                      <span
                        className="shrink-0 text-slate-400 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {ach.year}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-200">
                      {ach.title}
                    </p>
                  </>
                );

                return ach.partnerKey ? (
                  <button
                    key={`${ach.partnerKey}_${idx}`}
                    type="button"
                    onClick={() => onInspectCountryKey(ach.partnerKey!)}
                    className="w-full rounded-lg border border-slate-300/12 bg-slate-900/45 p-2.5 text-left transition-colors hover:border-amber-300/40 hover:bg-slate-800/65 cursor-pointer"
                  >
                    {content}
                  </button>
                ) : (
                  <div
                    key={`ach_${idx}`}
                    className="rounded-lg border border-slate-300/12 bg-slate-900/45 p-2.5"
                  >
                    {content}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
