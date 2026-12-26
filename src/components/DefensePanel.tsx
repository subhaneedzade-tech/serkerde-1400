import { useState } from 'react';
import { Anchor, Crosshair, GraduationCap, Shield, Users, X } from 'lucide-react';
import { formatEconomy } from '../data/countriesAz';
import {
  EQUIPMENT_DEFS,
  NAVAL_DEFS,
  TRAINING_BATCH_SIZE,
  formatCount,
  getUniversityCost,
  type EquipmentId,
  type MilitaryState,
  type NavalId,
  type TrainingJob,
} from '../data/military';
import { formatDurationAz } from '../data/investments';

interface DefensePanelProps {
  countryName: string;
  liveEconomy: number;
  military: MilitaryState;
  militaryPower: number;
  trainingQueue: TrainingJob[];
  nowMs: number;
  onStartTraining: (target: 'soldiers' | EquipmentId, label: string, cost: number) => void;
  onBuildUniversity: () => void;
  onBuyNaval: (id: NavalId) => void;
  onClose: () => void;
}

type DefenseTab = 'army' | 'equipment' | 'navy';

export function DefensePanel({
  countryName,
  liveEconomy,
  military,
  militaryPower,
  trainingQueue,
  nowMs,
  onStartTraining,
  onBuildUniversity,
  onBuyNaval,
  onClose,
}: DefensePanelProps) {
  const [activeTab, setActiveTab] = useState<DefenseTab>('army');

  const universityCost = getUniversityCost(military.universities);
  const canBuildUniversity = liveEconomy >= universityCost;
  const universityMultiplier = 1 + military.universities * 0.08;
  const universityBonusPct = military.universities * 8;

  return (
    <aside
      role="dialog"
      aria-label="Milli müdafiə"
      className="panel-enter fixed inset-x-3 bottom-3 z-30 flex max-h-[72dvh] flex-col overflow-hidden rounded-xl border border-amber-300/25 bg-[#1c1610]/97 shadow-2xl md:inset-x-auto md:bottom-auto md:left-[203px] md:top-[76px] md:max-h-[calc(100dvh-100px)] md:w-[368px] md:rounded-l-none md:border-l-amber-300/15"
    >
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-300/18 bg-gradient-to-r from-[#2c2116] to-[#1c1610] px-4 py-3">
        <div className="min-w-0">
          <h2
            className="truncate text-base font-semibold text-amber-50"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Qoşun və Müdafiə
          </h2>
          <p className="truncate text-xs text-amber-200/70">
            {countryName} ·{' '}
            {activeTab === 'army'
              ? 'Piyada və mədrəsə'
              : activeTab === 'equipment'
                ? 'Süvari və mühasirə'
                : 'Donanma'}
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

      {/* Summary Strip */}
      <div className="grid shrink-0 grid-cols-3 divide-x divide-amber-300/15 border-b border-amber-300/15 bg-[#15100c]/75 px-2 py-2.5 text-center">
        <div>
          <div className="text-[11px] text-amber-200/70">Piyada</div>
          <div
            className="mt-0.5 text-sm font-medium text-amber-50 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {formatCount(military.soldiers)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-amber-200/70">Ordu gücü</div>
          <div
            className="mt-0.5 text-sm font-medium text-amber-300 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {formatCount(militaryPower)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-amber-200/70">Mədrəsə</div>
          <div
            className="mt-0.5 text-sm font-medium text-emerald-300 tabular-nums"
            style={{ fontFamily: 'var(--font-mono)' }}
          >
            {military.universities}
          </div>
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="flex shrink-0 items-center gap-1 border-b border-slate-300/12 bg-[#081726]/70 px-3 py-2">
        <button
          type="button"
          onClick={() => setActiveTab('army')}
          className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'army'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Ordu</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('equipment')}
          className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'equipment'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <Crosshair className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Silah</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('navy')}
          className={`flex h-8 flex-1 items-center justify-center gap-1.5 rounded-md px-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'navy'
              ? 'bg-amber-400/20 text-amber-200'
              : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
          }`}
        >
          <Anchor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Donanma</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-4">
        {activeTab === 'army' && (
          <>
            {/* Active 6-minute Training Schools Queue */}
            {trainingQueue.length > 0 && (
              <div className="space-y-2 rounded-lg border border-emerald-400/25 bg-emerald-950/20 p-2.5">
                <div className="text-[11px] font-semibold text-emerald-300">
                  Açıq hərbi məktəblər ({trainingQueue.length})
                </div>
                {trainingQueue.map((job) => {
                  const total = Math.max(1, job.endsAt - job.startedAt);
                  const elapsed = Math.max(0, nowMs - job.startedAt);
                  const pct = Math.min(100, Math.round((elapsed / total) * 100));
                  const leftMs = Math.max(0, job.endsAt - nowMs);
                  return (
                    <div key={job.id} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="truncate font-medium text-amber-50">
                          {job.label} (+{job.amount})
                        </span>
                        <span
                          className="shrink-0 text-emerald-300 tabular-nums"
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {formatDurationAz(leftMs)}
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 100-troop School Recruitment */}
            <div>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-amber-200">
                  Piyada məktəbi
                </h3>
                <span
                  className="text-[11px] text-amber-200/70 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  Xəzinə: {formatEconomy(liveEconomy)}
                </span>
              </div>
              {(() => {
                const infantryCost = 180;
                const canAfford = liveEconomy >= infantryCost;
                const estGain = Math.round((TRAINING_BATCH_SIZE / 90) * universityMultiplier);
                return (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-amber-300/18 bg-[#241b13]/85 px-3 py-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-amber-50">Piyada</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                        <span className="font-medium text-amber-200">
                          {TRAINING_BATCH_SIZE} nəfər
                        </span>
                        <span className="text-amber-200/40" aria-hidden="true">·</span>
                        <span className="text-emerald-300 tabular-nums">+{estGain} güc</span>
                        <span className="text-amber-200/40" aria-hidden="true">·</span>
                        <span className="text-sky-300">6 dəq</span>
                        <span className="text-amber-200/40" aria-hidden="true">·</span>
                        <span
                          className={`font-medium tabular-nums ${
                            canAfford ? 'text-amber-200' : 'text-rose-300'
                          }`}
                          style={{ fontFamily: 'var(--font-mono)' }}
                        >
                          {formatEconomy(infantryCost)}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartTraining('soldiers', 'Piyada', infantryCost)}
                      disabled={!canAfford}
                      className={`flex h-9 shrink-0 items-center justify-center rounded-md px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Məktəblər aç · Cəlb et' : 'Çatmır'}
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Military Universities */}
            <div className="border-t border-slate-300/12 pt-3.5">
              <h3 className="mb-2.5 text-xs font-semibold text-amber-200">
                Hərbi mədrəsə
              </h3>
              <div className="rounded-lg border border-amber-300/16 bg-[#241b13]/75 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <GraduationCap
                      className="h-4 w-4 shrink-0 text-amber-200"
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <h4 className="truncate text-sm font-semibold text-amber-50">
                        Hərbi mədrəsə və akademiya
                      </h4>
                      <p className="text-[11px] text-amber-200/65">
                        Bütün piyada, süvari və donanma gücünü artırır
                      </p>
                    </div>
                  </div>
                  <span
                    className="shrink-0 text-xs font-medium text-emerald-300 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    +{universityBonusPct}%
                  </span>
                </div>

                <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-amber-100/80">
                  <span className="text-emerald-300">Ordu gücü +8% / mədrəsə</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    Mövcud sayı: {military.universities}
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-amber-300/12 pt-2.5">
                  <div className="text-xs">
                    <span className="text-amber-200/70">Xərc: </span>
                    <span
                      className={`font-semibold tabular-nums ${
                        canBuildUniversity ? 'text-amber-200' : 'text-rose-300'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formatEconomy(universityCost)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onBuildUniversity}
                    disabled={!canBuildUniversity}
                    className={`flex h-9 items-center justify-center rounded-md px-3.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      canBuildUniversity
                        ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {canBuildUniversity ? 'Tik' : 'Vəsait çatmır'}
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'equipment' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-amber-200">
                Süvari, mancanaq və qala
              </h3>
              <span
                className="text-[11px] text-amber-200/70 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Xəzinə: {formatEconomy(liveEconomy)}
              </span>
            </div>
            {EQUIPMENT_DEFS.map((def) => {
              const owned = military.equipment[def.id];
              const canAfford = liveEconomy >= def.cost;
              const estGain = Math.round(def.powerGain * universityMultiplier);
              return (
                <div
                  key={def.id}
                  className="rounded-lg border border-slate-300/14 bg-slate-900/48 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Shield className="h-4 w-4 shrink-0 text-amber-200" aria-hidden="true" />
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-slate-50">
                          {def.name}
                        </h4>
                        <p className="text-[11px] text-slate-400">{def.description}</p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 text-xs font-medium text-slate-200 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formatCount(owned)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-300">
                    <span className="font-medium text-amber-200">
                      {TRAINING_BATCH_SIZE} nəfər
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-sky-300">6 dəq</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-300 tabular-nums">+{estGain} güc</span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-300/10 pt-2.5">
                    <div className="text-xs">
                      <span className="text-slate-400">Qiymət: </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          canAfford ? 'text-amber-200' : 'text-rose-300'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatEconomy(def.cost)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onStartTraining(def.id, def.name, def.cost)}
                      disabled={!canAfford}
                      className={`flex h-9 items-center justify-center rounded-md px-3 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Məktəblər aç · Cəlb et' : 'Çatmır'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeTab === 'navy' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-amber-200">Gəmi donanması</h3>
              <span
                className="text-[11px] text-amber-200/70 tabular-nums"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                Xəzinə: {formatEconomy(liveEconomy)}
              </span>
            </div>
            {NAVAL_DEFS.map((def) => {
              const owned = military.naval[def.id];
              const canAfford = liveEconomy >= def.cost;
              const estGain = Math.round(def.powerGain * universityMultiplier);
              return (
                <div
                  key={def.id}
                  className="rounded-lg border border-slate-300/14 bg-slate-900/48 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Anchor className="h-4 w-4 shrink-0 text-sky-300" aria-hidden="true" />
                      <div className="min-w-0">
                        <h4 className="truncate text-sm font-semibold text-slate-50">
                          {def.name}
                        </h4>
                        <p className="text-[11px] text-slate-400">{def.description}</p>
                      </div>
                    </div>
                    <span
                      className="shrink-0 text-xs font-medium text-slate-200 tabular-nums"
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {formatCount(owned)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-300">
                    <span className="text-slate-200">Paket: +{def.batchSize} gəmi</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-emerald-300 tabular-nums">+{estGain} güc</span>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-300/10 pt-2.5">
                    <div className="text-xs">
                      <span className="text-slate-400">Xərc: </span>
                      <span
                        className={`font-semibold tabular-nums ${
                          canAfford ? 'text-amber-200' : 'text-rose-300'
                        }`}
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {formatEconomy(def.cost)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onBuyNaval(def.id)}
                      disabled={!canAfford}
                      className={`flex h-9 items-center justify-center rounded-md px-4 text-xs font-medium transition-colors whitespace-nowrap ${
                        canAfford
                          ? 'bg-emerald-600 text-white hover:bg-emerald-500 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {canAfford ? 'Tik / Al' : 'Çatmır'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
