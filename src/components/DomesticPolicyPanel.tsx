import { useState } from 'react';
import {
  Anchor,
  BookOpen,
  Building2,
  Droplets,
  Factory,
  HeartPulse,
  Minus,
  Pickaxe,
  Plus,
  Route,
  Ship,
  Sparkles,
  Trash2,
  Wheat,
  X,
} from 'lucide-react';
import { formatEconomy } from '../data/countriesAz';
import {
  FACILITY_DEFS,
  FACILITY_MAP,
  getFacilityCost,
  getFacilityIncomeBoost,
  type FacilityTypeId,
  type IndustryState,
} from '../data/industry';
import {
  INVESTMENT_DEFS,
  formatDurationAz,
  getExplorationDurationMs,
  getInvestmentCost,
  getInvestmentIncomeBoost,
  getTotalInvestmentLevels,
  type InvestmentId,
  type InvestmentState,
} from '../data/investments';
import type { TaxConfig, TaxImpact } from '../data/taxes';

interface DomesticPolicyPanelProps {
  countryName: string;
  baseEconomy: number;
  liveEconomy: number;
  incomePerTick: number;
  taxConfig: TaxConfig;
  impact: TaxImpact;
  industry: IndustryState;
  investments: InvestmentState;
  hasSeaAccess: boolean;
  nowMs: number;
  onUpdateUtilityRate: (id: string, rate: number) => void;
  onUpdateCustomTaxRate: (id: string, rate: number) => void;
  onAddCustomTax: (name: string, rate: number) => void;
  onRemoveCustomTax: (id: string) => void;
  onBuildFacility: (typeId: FacilityTypeId) => void;
  onInvest: (id: InvestmentId) => void;
  onClose: () => void;
}

type DomesticTab = 'taxes' | 'investments' | 'industry';

function clampRate(val: number): number {
  return Math.max(0, Math.min(40, Math.round(val)));
}

export function DomesticPolicyPanel({
  countryName,
  baseEconomy,
  liveEconomy,
  incomePerTick,
  taxConfig,
  impact,
  industry,
  investments,
  hasSeaAccess,
  nowMs,
  onUpdateUtilityRate,
  onUpdateCustomTaxRate,
  onAddCustomTax,
  onRemoveCustomTax,
  onBuildFacility,
  onInvest,
  onClose,
}: DomesticPolicyPanelProps) {
  const [activeTab, setActiveTab] = useState<DomesticTab>('taxes');
  const [addingTax, setAddingTax] = useState(false);
  const [newTaxName, setNewTaxName] = useState('');
  const [newTaxRate, setNewTaxRate] = useState(5);
  const [nameError, setNameError] = useState('');

  const handleSubmitCustomTax = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaxName.trim();
    if (!trimmed) {
      setNameError('Vergi adını daxil et.');
      return;
    }
    onAddCustomTax(trimmed, clampRate(newTaxRate));
    setNewTaxName('');
    setNewTaxRate(5);
    setNameError('');
    setAddingTax(false);
  };

  return (
    <aside
      role="dialog"
      aria-label="Daxili siyasət"
      className="panel-enter fixed inset-x-3 bottom-3 z-30 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-amber-300/25 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-auto md:left-[203px] md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[356px] md:rounded-l-none md:border-l-amber-300/15"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-300/18 bg-gradient-to-r from-[#2c2116] to-[#1c1610] px-4 py-3">
        <div className="min-w-0">
          <h2
            className="truncate text-base font-semibold text-amber-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Daxili siyasət
          </h2>
          <p className="truncate text-xs text-amber-200/70">
            {countryName} ·{' '}
            {activeTab === 'taxes'
              ? 'Vergilər və bac'
              : activeTab === 'investments'
                ? 'İnvestisiyalar və inkişaf'
                : 'İnşaat və sənət'}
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

      {/* Segmented Section Tabs */}
      <div className="flex shrink-0 items-center gap-1 border-b border-amber-300/12 bg-[#14100b]/85 px-2.5 py-2">
        <button
          type="button"
          onClick={() => setActiveTab('taxes')}
          className={`h-8 flex-1 rounded-md px-2 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'taxes'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-amber-100/65 hover:bg-amber-900/35 hover:text-amber-50'
          }`}
        >
          Vergilər
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('investments')}
          className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'investments'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-amber-100/65 hover:bg-amber-900/35 hover:text-amber-50'
          }`}
        >
          <span>İnvestisiya</span>
          {getTotalInvestmentLevels(investments) > 0 && (
            <span
              className="text-[10px] font-semibold text-emerald-300 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              ·{getTotalInvestmentLevels(investments)}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('industry')}
          className={`flex h-8 flex-1 items-center justify-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'industry'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-amber-100/65 hover:bg-amber-900/35 hover:text-amber-50'
          }`}
        >
          <span>İnşaat</span>
          {industry.queue.length > 0 && (
            <span
              className="text-[10px] font-semibold text-emerald-300 tabular-nums"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              ·{industry.queue.length}
            </span>
          )}
        </button>
      </div>

      {/* Live Fiscal / Growth Summary */}
      <div className="grid shrink-0 grid-cols-3 divide-x divide-slate-300/12 border-b border-slate-300/12 bg-[#081726]/45 px-2 py-2.5 text-center">
        <div>
          <div className="text-[11px] text-slate-400">Ümumi vergi</div>
          <div
            className="mt-0.5 text-sm font-medium text-slate-100 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {impact.totalRateSum}%
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Gəlir / artım</div>
          <div
            className="mt-0.5 text-sm font-medium text-emerald-300 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            +{formatEconomy(incomePerTick)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-slate-400">Vergi rifahı</div>
          <div
            className={`mt-0.5 text-sm font-medium tabular-nums ${
              impact.welfareDelta > 0
                ? 'text-emerald-300'
                : impact.welfareDelta < 0
                  ? 'text-rose-300'
                  : 'text-slate-300'
            }`}
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {impact.welfareDelta > 0 ? '+' : ''}
            {impact.welfareDelta}%
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="panel-scroll flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {activeTab === 'taxes' ? (
          <>
            {/* Kommunal xidmətlər */}
            <div>
              <h3 className="mb-2.5 text-xs font-semibold text-amber-200">
                Xərac və rüsumlar
              </h3>
              <div className="space-y-2.5">
                {taxConfig.utilities.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-300/12 bg-slate-900/45 px-3 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-medium text-slate-100">
                        {item.name}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateUtilityRate(item.id, clampRate(item.rate - 1))}
                          aria-label={`${item.name} azalt`}
                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-300/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span
                          className="min-w-[38px] text-center text-xs font-medium text-amber-200 tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {item.rate}%
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateUtilityRate(item.id, clampRate(item.rate + 1))}
                          aria-label={`${item.name} artır`}
                          className="flex h-7 w-7 items-center justify-center rounded border border-slate-300/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={40}
                      value={item.rate}
                      onChange={(e) =>
                        onUpdateUtilityRate(item.id, clampRate(Number(e.target.value)))
                      }
                      aria-label={`${item.name} vergi faizi`}
                      className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-amber-400"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Əlavə vergilər */}
            <div className="border-t border-slate-300/12 pt-3.5">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-amber-200">Əlavə vergilər</h3>
                {!addingTax && (
                  <button
                    type="button"
                    onClick={() => setAddingTax(true)}
                    className="flex h-8 items-center gap-1 rounded-md border border-emerald-400/35 bg-emerald-600/25 px-2.5 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-600/40 whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Vergi əlavə et</span>
                  </button>
                )}
              </div>

              {addingTax && (
                <form
                  onSubmit={handleSubmitCustomTax}
                  className="mb-3 rounded-lg border border-emerald-400/30 bg-[#0d2638]/90 p-3 space-y-2.5"
                >
                  <div>
                    <label
                      htmlFor="new-tax-name"
                      className="mb-1 block text-[11px] font-medium text-slate-300"
                    >
                      Vergi adı
                    </label>
                    <input
                      id="new-tax-name"
                      type="text"
                      value={newTaxName}
                      onChange={(e) => {
                        setNewTaxName(e.target.value);
                        if (nameError) setNameError('');
                      }}
                      placeholder="Məs: Duz bacı, Körpü haqqı"
                      maxLength={32}
                      autoFocus
                      className="h-9 w-full rounded-md border border-slate-300/20 bg-slate-900/70 px-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-amber-300/60 focus:outline-none"
                    />
                    {nameError && (
                      <p className="mt-1 text-[11px] text-rose-300">{nameError}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>Faiz dərəcəsi</span>
                      <span
                        className="font-medium text-amber-200 tabular-nums"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {newTaxRate}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={40}
                      value={newTaxRate}
                      onChange={(e) => setNewTaxRate(clampRate(Number(e.target.value)))}
                      className="mt-1.5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-emerald-400"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingTax(false);
                        setNameError('');
                      }}
                      className="flex h-8 flex-1 items-center justify-center rounded-md border border-slate-300/20 text-xs font-medium text-slate-300 hover:bg-slate-800 cursor-pointer"
                    >
                      Ləğv et
                    </button>
                    <button
                      type="submit"
                      className="flex h-8 flex-1 items-center justify-center rounded-md bg-emerald-600 text-xs font-medium text-white hover:bg-emerald-500 cursor-pointer"
                    >
                      Əlavə et
                    </button>
                  </div>
                </form>
              )}

              {taxConfig.customTaxes.length === 0 ? (
                <p className="text-xs text-slate-400">
                  Hələ əlavə vergi təyin edilməyib.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {taxConfig.customTaxes.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-300/12 bg-slate-900/45 px-3 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-medium text-slate-100">
                          {item.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCustomTaxRate(item.id, clampRate(item.rate - 1))
                            }
                            aria-label={`${item.name} azalt`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-slate-300/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span
                            className="min-w-[38px] text-center text-xs font-medium text-amber-200 tabular-nums"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {item.rate}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateCustomTaxRate(item.id, clampRate(item.rate + 1))
                            }
                            aria-label={`${item.name} artır`}
                            className="flex h-7 w-7 items-center justify-center rounded border border-slate-300/15 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveCustomTax(item.id)}
                            aria-label={`${item.name} sil`}
                            title="Sil"
                            className="ml-0.5 flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-rose-500/20 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={item.rate}
                        onChange={(e) =>
                          onUpdateCustomTaxRate(item.id, clampRate(Number(e.target.value)))
                        }
                        aria-label={`${item.name} vergi faizi`}
                        className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-slate-700 accent-emerald-400"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : activeTab === 'investments' ? (
          /* İnvestisiyalar Tab */
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-emerald-400/22 bg-emerald-950/22 p-2.5 text-center">
              <div>
                <div className="text-[10px] text-emerald-200/75">Yatırımdan rifah</div>
                <div
                  className="mt-0.5 text-sm font-semibold text-emerald-300 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  +{investments.totalWelfareBonus}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-amber-200/75">Əlavə qızıl gəliri</div>
                <div
                  className="mt-0.5 text-sm font-semibold text-amber-200 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  +{formatEconomy(investments.totalIncomeBoost)}
                </div>
              </div>
            </div>

            {INVESTMENT_DEFS.map((def) => {
              const level = investments.levels[def.id] ?? 0;
              const isMax = def.maxLevel !== null && level >= def.maxLevel;
              const cost = getInvestmentCost(baseEconomy, def, level);
              const incomeBoost = getInvestmentIncomeBoost(baseEconomy, def);
              const canAfford = !isMax && liveEconomy >= cost;

              const Icon =
                def.id === 'ships'
                  ? Ship
                  : def.id === 'schools'
                    ? BookOpen
                    : def.id === 'mines'
                      ? Pickaxe
                      : def.id === 'farms'
                        ? Wheat
                        : def.id === 'canals'
                          ? Droplets
                          : def.id === 'silk'
                            ? Sparkles
                            : def.id === 'hospitals'
                              ? HeartPulse
                              : Route;

              return (
                <div
                  key={def.id}
                  className="rounded-lg border border-amber-300/18 bg-[#241b13]/90 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-amber-300/25 bg-[#18120c] text-amber-300">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-amber-50">
                          {def.name}
                        </h4>
                        <p className="text-[11px] leading-snug text-amber-100/65">
                          {def.description}
                        </p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded border border-amber-300/25 bg-[#17110c] px-1.5 py-0.5 text-[10px] font-semibold text-amber-200 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {def.maxLevel === null ? `Səv. ${level} · ∞` : `Səv. ${level}/${def.maxLevel}`}
                    </span>
                  </div>

                  <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px]">
                    <span className="text-emerald-300">Rifah +{def.welfareGain}%</span>
                    <span aria-hidden="true" className="text-amber-200/40">·</span>
                    <span className="text-amber-200">+{formatEconomy(incomeBoost)} / dövr</span>
                    {def.id === 'ships' ? (
                      <>
                        <span aria-hidden="true" className="text-amber-200/40">·</span>
                        <span className="text-sky-300">
                          {level > 0
                            ? `Kəşfiyyat: ${formatDurationAz(getExplorationDurationMs(level))}`
                            : 'Səv. 1: 4 saat'}
                        </span>
                      </>
                    ) : null}
                    {def.rawBonus ? (
                      <>
                        <span aria-hidden="true" className="text-amber-200/40">·</span>
                        <span className="text-teal-300">+{def.rawBonus} xammal</span>
                      </>
                    ) : null}
                    {def.inflationRelief ? (
                      <>
                        <span aria-hidden="true" className="text-amber-200/40">·</span>
                        <span className="text-sky-300">Bahalaşma −{def.inflationRelief}%</span>
                      </>
                    ) : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-300/12 pt-2.5">
                    <div className="text-xs">
                      <span className="text-amber-100/60">Yatırım: </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          isMax
                            ? 'text-emerald-300'
                            : canAfford
                              ? 'text-amber-200'
                              : 'text-rose-300'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {isMax ? 'Maks.' : formatEconomy(cost)}
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onInvest(def.id)}
                      className={`flex h-8 items-center justify-center rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        isMax
                          ? 'bg-emerald-950/60 text-emerald-300 cursor-default'
                          : canAfford
                            ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                            : 'bg-[#1a140e] text-amber-200/40 cursor-not-allowed'
                      }`}
                    >
                      {isMax ? 'Tamamlanıb' : canAfford ? 'Yatırım et' : 'Qızıl çatmır'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Sənaye Tab */
          <>
            {/* Sea Access Summary for Offshore Oil Pipelines */}
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-[11px] ${
                hasSeaAccess
                  ? 'border-teal-400/30 bg-teal-950/35 text-teal-100'
                  : 'border-slate-300/14 bg-slate-900/55 text-slate-400'
              }`}
            >
              <Anchor
                className={`h-3.5 w-3.5 shrink-0 ${hasSeaAccess ? 'text-teal-300' : 'text-slate-500'}`}
                aria-hidden="true"
              />
              <span>
                {hasSeaAccess
                  ? `Dənizə çıxış var — sahildə aktiv tərsanə və liman: ${industry.counts.oil_pipeline}`
                  : 'Dənizə çıxış yoxdur — dəniz tərsanəsi tikmək mümkün deyil'}
              </span>
            </div>

            {/* Active Construction Queue */}
            {industry.queue.length > 0 && (
              <div>
                <h3 className="mb-2 text-xs font-semibold text-emerald-300">
                  Davam edən tikintilər ({industry.queue.length})
                </h3>
                <div className="space-y-2">
                  {industry.queue.map((job) => {
                    const def = FACILITY_MAP[job.typeId];
                    const elapsed = Math.max(0, nowMs - job.startedAt);
                    const pct = Math.min(100, Math.round((elapsed / job.durationMs) * 100));
                    const remainingSec = Math.max(
                      0,
                      Math.ceil((job.durationMs - elapsed) / 1000)
                    );
                    return (
                      <div
                        key={job.id}
                        className="rounded-lg border border-emerald-400/25 bg-emerald-950/20 px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-100">{def.name}</span>
                          <span
                            className="text-emerald-300 tabular-nums"
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {remainingSec} san · {pct}%
                          </span>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Buildable Industrial Centers, Pipelines & Factories */}
            <div className={industry.queue.length > 0 ? 'border-t border-slate-300/12 pt-3.5' : ''}>
              <h3 className="mb-2.5 text-xs font-semibold text-amber-200">
                Karvansara, emalatxana və tərsanələr
              </h3>
              <div className="space-y-2.5">
                {FACILITY_DEFS.map((def) => {
                  const owned = industry.counts[def.id];
                  const pendingOfType = industry.queue.filter((j) => j.typeId === def.id).length;
                  const cost = getFacilityCost(baseEconomy, def, owned + pendingOfType);
                  const boost = getFacilityIncomeBoost(baseEconomy, def);
                  const seaBlocked = Boolean(def.requiresSeaAccess && !hasSeaAccess);
                  const canAfford = liveEconomy >= cost && !seaBlocked;
                  const Icon =
                    def.id === 'oil_pipeline'
                      ? Anchor
                      : def.id === 'industrial_center'
                        ? Building2
                        : Factory;

                  return (
                    <div
                      key={def.id}
                      className={`rounded-lg border p-3 ${
                        def.id === 'oil_pipeline'
                          ? 'border-teal-400/22 bg-teal-950/18'
                          : 'border-slate-300/14 bg-slate-900/48'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <Icon
                            className={`h-4 w-4 shrink-0 ${
                              def.id === 'oil_pipeline' ? 'text-teal-300' : 'text-amber-200'
                            }`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <h4 className="truncate text-sm font-semibold text-slate-50">
                              {def.name}
                            </h4>
                            <p className="text-[11px] text-slate-400">{def.description}</p>
                          </div>
                        </div>
                        <span
                          className="shrink-0 text-xs font-medium text-slate-300 tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          Sayı: {owned}
                        </span>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-slate-300">
                        <span className="text-emerald-300">
                          İşsizlik −{def.unemploymentDrop}%
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-300">Rifah +{def.welfareGain}%</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-200">
                          +{formatEconomy(boost)} gəlir
                        </span>
                        {def.rawBoostPerTick ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-teal-300">
                              +{def.rawBoostPerTick} xammal
                            </span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-400">{def.buildSeconds} san</span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-300/10 pt-2.5">
                        <div className="text-xs">
                          <span className="text-slate-400">Xərc: </span>
                          <span
                            className={`font-semibold tabular-nums ${
                              seaBlocked
                                ? 'text-slate-500'
                                : canAfford
                                  ? 'text-amber-200'
                                  : 'text-rose-300'
                            }`}
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {formatEconomy(cost)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onBuildFacility(def.id)}
                          disabled={!canAfford}
                          className={`flex h-8 items-center justify-center rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            canAfford
                              ? def.id === 'oil_pipeline'
                                ? 'bg-teal-600 text-white hover:bg-teal-500 cursor-pointer'
                                : 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {seaBlocked
                            ? 'Dənizə çıxış yoxdur'
                            : canAfford
                              ? 'Tik'
                              : 'Vəsait çatmır'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
