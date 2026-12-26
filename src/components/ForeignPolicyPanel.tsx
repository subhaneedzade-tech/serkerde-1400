import { useState } from 'react';
import {
  Crosshair,
  Flame,
  Handshake,
  Package,
  Route,
  Swords,
  Users,
  X,
} from 'lucide-react';
import { formatEconomy, getCountryMeta } from '../data/countriesAz';
import {
  RELATION_AGREEMENT_MAP,
  WAR_ATTACK_DEFS,
  type ActiveWar,
  type RelationAgreementId,
  type TradeRoute,
  type WarAttackMethodId,
} from '../data/worldEvents';
import { MedievalBanner } from './MedievalBanner';
import { formatDurationAz } from '../data/investments';
import type { MapCaravan } from './WorldMap';

interface ForeignPolicyPanelProps {
  countryKey: string;
  countryName: string;
  liveEconomy: number;
  playerSoldiers: number;
  rawMaterials: number;
  activeWars: ActiveWar[];
  relations: Record<string, number>;
  diplomaticPacts: Record<string, RelationAgreementId[]>;
  diplomaticPactLevels: Record<string, Partial<Record<RelationAgreementId, number>>>;
  tradeRoutes: TradeRoute[];
  allyAidCooldownUntil: number;
  nowMs: number;
  initialTab?: 'war' | 'trade' | 'relations';
  relationMode?: boolean;
  caravans?: MapCaravan[];
  onToggleRelationMode?: () => void;
  onWarAttack: (warId: string, methodId: WarAttackMethodId) => void;
  onRequestAllyAid: (warId: string) => void;
  onCallAllyToWar: (warId: string, allyKey: string) => void;
  onOpenPeaceSummit: (warId: string) => void;
  onProposeTradeRoute: (partnerKey: string) => void;
  onInspectCountryKey: (key: string) => void;
  onFocusCountryKey: (key: string) => void;
  onClose: () => void;
}

type ForeignTab = 'war' | 'trade' | 'relations';

function getAttackIcon(id: WarAttackMethodId) {
  if (id === 'infantry') return Users;
  if (id === 'tank') return Swords;
  if (id === 'air') return Flame;
  return Crosshair;
}

export function ForeignPolicyPanel({
  countryKey,
  countryName,
  liveEconomy,
  playerSoldiers,
  rawMaterials,
  activeWars,
  relations,
  diplomaticPacts,
  diplomaticPactLevels,
  tradeRoutes,
  allyAidCooldownUntil,
  nowMs,
  initialTab = 'war',
  relationMode = false,
  caravans = [],
  onToggleRelationMode,
  onWarAttack,
  onRequestAllyAid,
  onCallAllyToWar,
  onOpenPeaceSummit,
  onProposeTradeRoute,
  onInspectCountryKey,
  onFocusCountryKey,
  onClose,
}: ForeignPolicyPanelProps) {
  const [activeTab, setActiveTab] = useState<ForeignTab>(initialTab);

  const playerWars = activeWars.filter(
    (w) => w.attackerKey === countryKey || w.defenderKey === countryKey
  );

  const relationEntries = Object.entries(relations)
    .filter(([, value]) => value > 0)
    .sort((a, b) => b[1] - a[1]);

  const activeRoutePartners = new Set(tradeRoutes.map((r) => r.partnerKey));
  const warOpponentKeys = new Set(
    playerWars.map((w) => (w.attackerKey === countryKey ? w.defenderKey : w.attackerKey))
  );

  // Closest/highest-relation candidate countries for proposing new trade routes
  const tradeCandidates = Object.entries(relations)
    .filter(
      ([k, pct]) =>
        pct > 0 && k !== countryKey && !activeRoutePartners.has(k) && !warOpponentKeys.has(k)
    )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  const cooldownSec = Math.max(0, Math.ceil((allyAidCooldownUntil - nowMs) / 1000));
  const hasAnyAllies = relationEntries.some(([k, v]) => v > 0 && !warOpponentKeys.has(k));

  return (
    <aside
      role="dialog"
      aria-label="Xarici siyasət"
      className="panel-enter fixed inset-x-3 bottom-3 z-30 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-amber-300/25 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-auto md:left-[203px] md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[374px] md:rounded-l-none md:border-l-amber-300/15"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-300/18 bg-gradient-to-r from-[#2c2116] to-[#1c1610] px-4 py-3">
        <div className="min-w-0">
          <h2
            className="truncate text-base font-semibold text-amber-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Xarici siyasət
          </h2>
          <p className="truncate text-xs text-amber-200/70">
            {countryName} ·{' '}
            {activeTab === 'war'
              ? 'Səfər və savaş'
              : activeTab === 'trade'
                ? 'Karvan yolları'
                : 'Elçilik və əlaqələr'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bağla"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-amber-100/80 transition-colors hover:bg-amber-900/50 hover:text-white cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid shrink-0 grid-cols-3 border-b border-slate-300/12 bg-[#081726]/45 p-1 text-xs">
        <button
          type="button"
          onClick={() => setActiveTab('war')}
          className={`flex h-9 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'war'
              ? playerWars.length > 0
                ? 'bg-rose-700/85 text-white'
                : 'bg-emerald-700/85 text-white'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <Swords className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Müharibə{playerWars.length > 0 ? ` (${playerWars.length})` : ''}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('trade')}
          className={`flex h-9 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'trade'
              ? 'bg-teal-700/85 text-white'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <Route className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Karvan</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('relations')}
          className={`flex h-9 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors cursor-pointer ${
            activeTab === 'relations'
              ? 'bg-sky-700/85 text-white'
              : 'text-slate-300 hover:bg-slate-800/70'
          }`}
        >
          <Handshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Əlaqələr</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="panel-scroll flex-1 overflow-y-auto p-3.5 space-y-3">
        {activeTab === 'war' && (
          <>
            {playerWars.length === 0 ? (
              <div className="rounded-lg border border-slate-300/14 bg-[#081726]/50 p-4 text-center">
                <Swords className="mx-auto h-7 w-7 text-slate-500" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-slate-200">
                  Hazırda aktiv müharibə yoxdur
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                  Xəritədə istənilən ölkənin üzərinə klikləyib{' '}
                  <strong className="text-rose-300">Müharibə elan et</strong> düyməsinə basaraq
                  hücumu buradan idarə edə bilərsən.
                </p>
              </div>
            ) : (
              playerWars.map((war) => {
                const isAttacker = war.attackerKey === countryKey;
                const oppKey = isAttacker ? war.defenderKey : war.attackerKey;
                const oppMeta = getCountryMeta(oppKey, oppKey);
                const myProgress =
                  Math.round((isAttacker ? war.frontProgress : -war.frontProgress) * 10) / 10;
                const barWidth = Math.min(100, Math.max(4, ((myProgress + 65) / 130) * 100));
                const myAllies = isAttacker ? war.attackerAllies : war.defenderAllies;
                const enemyAllies = isAttacker ? war.defenderAllies : war.attackerAllies;
                const joinedSet = new Set([...myAllies, ...enemyAllies, countryKey, oppKey]);
                const callableAllies = Object.entries(relations)
                  .filter(([k, pct]) => pct >= 5 && !joinedSet.has(k))
                  .sort((a, b) => b[1] - a[1])
                  .slice(0, 4);

                return (
                  <div
                    key={war.id}
                    className="rounded-xl border border-rose-400/40 bg-gradient-to-b from-[#2b121c]/90 to-[#1f0e16]/90 p-3 space-y-3 shadow-lg"
                  >
                    {/* Opponent Header */}
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onInspectCountryKey(oppKey);
                          onFocusCountryKey(oppKey);
                        }}
                        className="flex min-w-0 items-center gap-2 text-left cursor-pointer hover:opacity-90"
                      >
                        <MedievalBanner countryKey={oppKey} className="h-5 w-7" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-slate-50">
                            {oppMeta.nameAz}
                          </div>
                          <div className="text-[10px] text-rose-200/90">
                            {war.isNeighbor ? 'Sərhəd süvari və piyada döyüşü' : 'Mancanaq və dəniz səfəri'}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenPeaceSummit(war.id)}
                        className="shrink-0 rounded-md border border-emerald-400/50 bg-emerald-900/70 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-100 transition-colors hover:bg-emerald-700/85 cursor-pointer whitespace-nowrap"
                      >
                        Sülh divanı
                      </button>
                    </div>

                    {/* Coalitions Summary */}
                    {(myAllies.length > 0 || enemyAllies.length > 0) && (
                      <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-300/12 bg-[#0b1824]/70 p-2 text-[10px]">
                        <div>
                          <div className="font-semibold text-emerald-300">Sənin müttəfiqlərin</div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {myAllies.length === 0 ? (
                              <span className="text-slate-500">Yoxdur</span>
                            ) : (
                              myAllies.map((ak) => {
                                const am = getCountryMeta(ak, ak);
                                return (
                                  <span
                                    key={ak}
                                    className="inline-flex items-center gap-1 rounded bg-emerald-950/70 px-1.5 py-0.5 text-emerald-100"
                                  >
                                    <MedievalBanner countryKey={ak} className="h-2.5 w-4" />
                                    <span className="truncate max-w-[68px]">{am.nameAz}</span>
                                  </span>
                                );
                              })
                            )}
                          </div>
                        </div>
                        <div>
                          <div className="font-semibold text-rose-300">Düşmən müttəfiqləri</div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {enemyAllies.length === 0 ? (
                              <span className="text-slate-500">Yoxdur</span>
                            ) : (
                              enemyAllies.map((ak) => {
                                const am = getCountryMeta(ak, ak);
                                return (
                                  <span
                                    key={ak}
                                    className="inline-flex items-center gap-1 rounded bg-rose-950/70 px-1.5 py-0.5 text-rose-100"
                                  >
                                    <MedievalBanner countryKey={ak} className="h-2.5 w-4" />
                                    <span className="truncate max-w-[68px]">{am.nameAz}</span>
                                  </span>
                                );
                              })
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Frontline Bar */}
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[11px]">
                        <span className="text-slate-300">Cəbhə vəziyyəti</span>
                        <span
                          className={`font-semibold tabular-nums ${
                            myProgress > 0
                              ? 'text-emerald-300'
                              : myProgress < 0
                                ? 'text-rose-300'
                                : 'text-amber-200'
                          }`}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {myProgress > 0 ? `+${myProgress}%` : `${myProgress}%`}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            myProgress >= 0 ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>

                    {/* Attack Method Selector */}
                    <div>
                      <div className="mb-1.5 text-[11px] font-semibold text-amber-200">
                        Hücum növü seç
                      </div>
                      <div className="grid grid-cols-1 gap-1.5">
                        {WAR_ATTACK_DEFS.map((method) => {
                          const canAfford =
                            liveEconomy >= method.economyCost &&
                            playerSoldiers >= method.soldierCost;
                          const Icon = getAttackIcon(method.id);
                          return (
                            <button
                              key={method.id}
                              type="button"
                              disabled={!canAfford}
                              onClick={() => onWarAttack(war.id, method.id)}
                              className={`flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                                canAfford
                                  ? 'border-amber-300/30 bg-[#0b1f33]/90 text-slate-100 hover:border-amber-300/70 hover:bg-[#13324f] cursor-pointer'
                                  : 'border-slate-500/20 bg-slate-900/50 text-slate-500 cursor-not-allowed'
                              }`}
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <Icon
                                  className={`h-3.5 w-3.5 shrink-0 ${
                                    canAfford ? 'text-amber-200' : 'text-slate-500'
                                  }`}
                                  aria-hidden="true"
                                />
                                <span className="min-w-0">
                                  <span className="block truncate text-[11px] font-semibold">
                                    {method.label}
                                  </span>
                                  <span className="block truncate text-[10px] text-slate-400">
                                    {method.shortDesc}
                                  </span>
                                </span>
                              </span>
                              <span
                                className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                                  canAfford ? 'text-emerald-300' : 'text-slate-500'
                                }`}
                                style={{ fontFamily: 'var(--font-mono)' }}
                              >
                                +{method.frontPush}%
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Request Ally Aid */}
                    <button
                      type="button"
                      disabled={!hasAnyAllies || cooldownSec > 0}
                      onClick={() => onRequestAllyAid(war.id)}
                      className={`flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border px-3 text-xs font-semibold transition-colors ${
                        hasAnyAllies && cooldownSec === 0
                          ? 'border-sky-400/50 bg-sky-950/70 text-sky-100 hover:bg-sky-900/80 cursor-pointer'
                          : 'border-slate-500/25 bg-slate-900/55 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      <Handshake className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {!hasAnyAllies
                          ? 'Əvvəlcə müttəfiq / əlaqə qur'
                          : cooldownSec > 0
                            ? `Müttəfiqlərdən yardım istə (${cooldownSec}s)`
                            : 'Müttəfiqlərdən yardım istə'}
                      </span>
                    </button>

                    {/* Call Allies INTO the War */}
                    {callableAllies.length > 0 && (
                      <div className="border-t border-rose-300/15 pt-2.5 space-y-1.5">
                        <div className="text-[11px] font-semibold text-emerald-300">
                          Müttəfiqi savaşa çağır
                        </div>
                        {callableAllies.map(([ak, relPct]) => {
                          const am = getCountryMeta(ak, ak);
                          const joinChance = Math.min(92, Math.max(20, Math.round(relPct * 0.9 + 12)));
                          return (
                            <div
                              key={ak}
                              className="flex items-center justify-between gap-2 rounded-lg border border-emerald-400/22 bg-[#0a1d2c]/80 px-2.5 py-1.5"
                            >
                              <span className="flex min-w-0 items-center gap-2">
                                <MedievalBanner countryKey={ak} className="h-3.5 w-5" />
                                <span className="min-w-0">
                                  <span className="block truncate text-[11px] font-medium text-slate-100">
                                    {am.nameAz}
                                  </span>
                                  <span
                                    className="block text-[10px] text-slate-400 tabular-nums"
                                    style={{ fontFamily: 'var(--font-mono)' }}
                                  >
                                    Yaxınlıq {relPct}% · Şans {joinChance}%
                                  </span>
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() => onCallAllyToWar(war.id, ak)}
                                className="shrink-0 rounded-md bg-emerald-700 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-600 cursor-pointer whitespace-nowrap"
                              >
                                Çağır
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </>
        )}

        {activeTab === 'trade' && (
          <>
            {/* Raw Materials Summary */}
            <div className="grid grid-cols-2 divide-x divide-slate-300/12 rounded-lg border border-teal-400/25 bg-[#081b28]/70 p-2.5 text-center">
              <div>
                <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  <Package className="h-3 w-3 text-teal-300" aria-hidden="true" />
                  <span>Xammal</span>
                </div>
                <div
                  className="mt-0.5 text-sm font-semibold text-teal-300 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {Math.round(rawMaterials).toLocaleString('en-US')}
                </div>
              </div>
              <div>
                <div className="flex items-center justify-center gap-1 text-[10px] text-slate-400">
                  <Route className="h-3 w-3 text-amber-200" aria-hidden="true" />
                  <span>Aktiv yol</span>
                </div>
                <div
                  className="mt-0.5 text-sm font-semibold text-amber-200 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {tradeRoutes.length}
                </div>
              </div>
            </div>

            {/* Active Trade Routes */}
            {tradeRoutes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-teal-300">
                  Aktiv ticarət yolların
                </div>
                {tradeRoutes.map((route) => {
                  const pMeta = getCountryMeta(route.partnerKey, route.partnerKey);
                  return (
                    <button
                      key={route.id}
                      type="button"
                      onClick={() => {
                        onInspectCountryKey(route.partnerKey);
                        onFocusCountryKey(route.partnerKey);
                      }}
                      className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-lg border border-teal-400/30 bg-teal-950/35 px-2.5 py-1.5 text-left transition-colors hover:border-teal-300/60 cursor-pointer"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <MedievalBanner countryKey={route.partnerKey} className="h-4 w-6" />
                        <span className="truncate text-xs font-medium text-slate-100">
                          {pMeta.nameAz}
                        </span>
                      </span>
                      <span
                        className="shrink-0 text-[10px] font-semibold text-teal-300 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        +{route.rawBoost} xam. · +{formatEconomy(route.incomePerTick)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Propose Trade Route to Closest Allies */}
            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-semibold text-amber-200">
                Yaxın dövlətlərə təklif göndər
              </div>
              {tradeCandidates.length === 0 ? (
                <p className="rounded-lg border border-slate-300/12 bg-[#081726]/45 p-3 text-xs leading-relaxed text-slate-400">
                  Yeni ticarət yolu qurmaq üçün xəritədə ölkələrlə{' '}
                  <strong className="text-sky-300">Qurulmuş əlaqələr</strong> bölməsindən
                  yaxınlıq artır.
                </p>
              ) : (
                tradeCandidates.map(([k, relPct]) => {
                  const pMeta = getCountryMeta(k, k);
                  const chance = Math.min(95, Math.max(25, Math.round(relPct * 0.88 + 20)));
                  return (
                    <div
                      key={k}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-300/16 bg-[#0b2338]/75 px-2.5 py-2"
                    >
                      <button
                        type="button"
                        onClick={() => onInspectCountryKey(k)}
                        className="flex min-w-0 items-center gap-2 text-left cursor-pointer hover:opacity-90"
                      >
                        <MedievalBanner countryKey={k} className="h-4 w-6" />
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-medium text-slate-100">
                            {pMeta.nameAz}
                          </span>
                          <span
                            className="block text-[10px] text-sky-300 tabular-nums"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            Yaxınlıq {relPct}% · Şans {chance}%
                          </span>
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onProposeTradeRoute(k)}
                        className="shrink-0 rounded-md bg-teal-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-teal-500 cursor-pointer whitespace-nowrap"
                      >
                        Təklif et
                      </button>
                    </div>
                  );
                })
              )}
              <p className="pt-1 text-[10px] leading-snug text-slate-400">
                Qəbul edilən karvan yolları xəritədə firuzəyi xətt kimi görünür, xammalı və qızıl dəyərini artırır.
              </p>
            </div>
          </>
        )}

        {activeTab === 'relations' && (
          <>
            {onToggleRelationMode && (
              <button
                type="button"
                onClick={onToggleRelationMode}
                className={`mb-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  relationMode
                    ? 'border border-amber-300/60 bg-amber-600/35 text-amber-100 hover:bg-amber-600/45'
                    : 'bg-sky-600 text-white hover:bg-sky-500'
                }`}
              >
                <Handshake className="h-4 w-4" aria-hidden="true" />
                <span>
                  {relationMode ? 'Qonşu seçimi aktivdir (Ləğv et)' : 'Yeni əlaqələr yarat'}
                </span>
              </button>
            )}

            {caravans.length > 0 && (
              <div className="mb-2 space-y-1.5 rounded-lg border border-amber-300/20 bg-[#1a140d]/90 p-2.5">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-amber-200">
                  Elçilik karvanları ({caravans.length})
                </div>
                {caravans.map((c) => {
                  const isOut = nowMs < c.arriveAt;
                  const targetName = getCountryMeta(c.toKey, c.toKey).nameAz;
                  const leftMs = Math.max(0, (isOut ? c.arriveAt : c.returnAt) - nowMs);
                  return (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span className="truncate text-amber-100">
                        {targetName} ·{' '}
                        <span className={isOut ? 'text-sky-300' : 'text-emerald-300'}>
                          {isOut ? 'gedir' : 'qayıdır'}
                        </span>
                      </span>
                      <span
                        className="shrink-0 font-semibold text-amber-200 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatDurationAz(leftMs)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {relationEntries.length === 0 ? (
              <p className="py-4 text-xs leading-relaxed text-slate-300/90">
                Yuxarıdakı <strong className="text-sky-300">Yeni əlaqələr yarat</strong> düyməsini sıxın — qonşu dövlətlərin üzərində karvan göndərmək üçün düymələr açılacaq (10 dəq gediş + 10 dəq qayıdış).
              </p>
            ) : (
              relationEntries.map(([rKey, pct]) => {
                const rMeta = getCountryMeta(rKey, rKey);
                const levels = diplomaticPactLevels[rKey] ?? {};
                const totalLv = Object.values(levels).reduce((s, v) => s + (v ?? 0), 0);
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
                        {pct}%{totalLv > 0 ? ` · Sv.${totalLv}` : ''}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                    {pactLabels.length > 0 && (
                      <div className="mt-1 text-[10px] text-emerald-300/90">
                        {pactLabels.join(' · ')}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </>
        )}
      </div>
    </aside>
  );
}
