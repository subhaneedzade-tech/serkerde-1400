import { useCallback, useMemo, useState } from 'react';
import { Check, Handshake, MapPin, Minus, Plus, X } from 'lucide-react';
import { formatEconomy, getCountryMeta } from '../data/countriesAz';
import { getCountryDossier } from '../data/countryDossier';
import type { PeaceNegotiationResponse } from '../data/worldEvents';
import { getApiUrl } from '../lib/serverUrl';
import { MedievalBanner } from './MedievalBanner';

interface PeaceSummitModalProps {
  summitCity: string;
  warId: string;
  playerKey: string;
  playerName: string;
  playerEconomyM: number;
  playerPower: number;
  enemyKey: string;
  enemyEconomyM: number;
  enemyPower: number;
  frontProgress: number; // positive = player winning, negative = enemy winning
  onSignTreaty: (warId: string, moneyM: number, landPct: number, summitCity: string) => void;
  onCancel: () => void;
}

function evaluateLocalOffer(
  mode: 'opening' | 'counter',
  summitCity: string,
  enemyName: string,
  frontProgress: number,
  playerPower: number,
  enemyPower: number,
  enemyEconomyM: number,
  maxPlayerClaimPct: number,
  maxEnemyClaimPct: number,
  proposedMoneyM: number,
  proposedLandPct: number,
  round: number
): PeaceNegotiationResponse {
  const powerRatio = playerPower / Math.max(1, enemyPower);
  const frontFactor = Math.max(-1, Math.min(1, frontProgress / 50));
  const powerFactor = Math.max(-0.5, Math.min(0.5, (powerRatio - 1) * 0.4));
  const leverage = Math.max(-1, Math.min(1, frontFactor * 0.72 + powerFactor * 0.28));

  const ecoScale = Math.max(300, Math.min(16000, Math.round(enemyEconomyM * 0.075)));
  const fairMoney = Math.round(leverage * ecoScale);
  const fairLand =
    frontProgress > 2
      ? Math.round(Math.min(maxPlayerClaimPct, frontProgress * 0.78))
      : frontProgress < -2
        ? -Math.round(Math.min(maxEnemyClaimPct, Math.abs(frontProgress) * 0.78))
        : 0;

  if (mode === 'opening') {
    const openingMoney = Math.round(fairMoney * (leverage >= 0 ? 0.8 : 1.05));
    const openingLand = fairLand;
    const msg =
      leverage > 0.15
        ? `${summitCity} divanına hazırıq: ${Math.max(0, openingMoney)} qızıl və ${Math.max(0, openingLand)}% torpaq güzəşti ilə sülh bağlayaq.`
        : leverage < -0.15
          ? `Qoşunlarımız üstündür. ${Math.abs(openingMoney)} qızıl xərac və ${Math.abs(openingLand)}% torpaqla sülhə razıyıq.`
          : `${summitCity} görüşündə dərhal bərabər sülh imzalamağa hazırıq.`;
    return {
      accepted: false,
      mood: leverage > 0.15 ? 'conciliatory' : leverage < -0.15 ? 'firm' : 'calm',
      message: msg,
      counterMoneyM: openingMoney,
      counterLandPct: openingLand,
      source: 'simulation',
    };
  }

  const moneyTol = ecoScale * 0.5 + round * 300;
  const landTol = 8 + round * 3;
  const accepted =
    proposedMoneyM - fairMoney <= moneyTol && proposedLandPct - fairLand <= landTol;

  if (accepted) {
    return {
      accepted: true,
      mood: 'conciliatory',
      message: `Şərtləriniz ${summitCity} divanında dərhal qəbul edildi. Sülh fərmanı hazırdır!`,
      counterMoneyM: proposedMoneyM,
      counterLandPct: proposedLandPct,
      source: 'simulation',
    };
  }

  const nextMoney = Math.round(fairMoney + (proposedMoneyM - fairMoney) * 0.45);
  const nextLand = Math.max(
    -maxEnemyClaimPct,
    Math.min(maxPlayerClaimPct, Math.round(fairLand + (proposedLandPct - fairLand) * 0.45))
  );
  return {
    accepted: false,
    mood: proposedLandPct - fairLand > 18 ? 'angry' : 'firm',
    message: `${enemyName} bunu qəbul etmir. Ortaq şərt: ${nextMoney >= 0 ? `${nextMoney} qızıl` : `sizdən ${Math.abs(nextMoney)} qızıl`} və ${nextLand >= 0 ? `${nextLand}% torpaq sizə` : `${Math.abs(nextLand)}% torpaq bizə`}.`,
    counterMoneyM: nextMoney,
    counterLandPct: nextLand,
    source: 'simulation',
  };
}

export function PeaceSummitModal({
  summitCity,
  warId,
  playerKey,
  playerName,
  playerEconomyM,
  playerPower,
  enemyKey,
  enemyEconomyM,
  enemyPower,
  frontProgress,
  onSignTreaty,
  onCancel,
}: PeaceSummitModalProps) {
  const enemyMeta = getCountryMeta(enemyKey, enemyKey);
  const enemyDossier = getCountryDossier(
    enemyKey,
    enemyMeta.nameAz,
    enemyMeta.region,
    enemyEconomyM,
    (k) => getCountryMeta(k, k).nameAz
  );

  const maxPlayerClaimPct = frontProgress > 0 ? Math.min(65, Math.round(frontProgress)) : 0;
  const maxEnemyClaimPct = frontProgress < 0 ? Math.min(65, Math.round(Math.abs(frontProgress))) : 0;
  const moneyStep = Math.max(100, Math.round((Math.max(enemyEconomyM, playerEconomyM) * 0.02) / 50) * 50);
  const minMoney = -Math.max(2000, Math.round(playerEconomyM * 0.25));
  const maxMoney = Math.max(2000, Math.round(enemyEconomyM * 0.25));

  // Instant 0ms opening offer — ZERO waiting spinner!
  const openingOffer = useMemo(
    () =>
      evaluateLocalOffer(
        'opening',
        summitCity,
        enemyMeta.nameAz,
        frontProgress,
        playerPower,
        enemyPower,
        enemyEconomyM,
        maxPlayerClaimPct,
        maxEnemyClaimPct,
        0,
        0,
        1
      ),
    [
      summitCity,
      enemyMeta.nameAz,
      frontProgress,
      playerPower,
      enemyPower,
      enemyEconomyM,
      maxPlayerClaimPct,
      maxEnemyClaimPct,
    ]
  );

  const [round, setRound] = useState(1);
  const [enemyOffer, setEnemyOffer] = useState<PeaceNegotiationResponse>(openingOffer);
  const [history, setHistory] = useState<Array<{ who: 'enemy' | 'player'; text: string }>>([
    { who: 'enemy', text: openingOffer.message },
  ]);
  const [demandMoneyM, setDemandMoneyM] = useState<number>(openingOffer.counterMoneyM);
  const [demandLandPct, setDemandLandPct] = useState<number>(openingOffer.counterLandPct);
  const [dealAgreed, setDealAgreed] = useState(false);

  const fetchAiFlavorQuietly = useCallback(
    (proposedMoneyM: number, proposedLandPct: number, nextRound: number) => {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 1400);
      fetch(getApiUrl('/api/negotiate-peace'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: 'counter',
          summitCity,
          playerCountry: playerName,
          enemyCountry: enemyMeta.nameAz,
          enemyLeader: enemyDossier.president,
          frontProgress,
          playerPower,
          enemyPower,
          maxPlayerClaimPct,
          maxEnemyClaimPct,
          proposedMoneyM,
          proposedLandPct,
          round: nextRound,
          enemyEconomyM,
          playerEconomyM,
        }),
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: PeaceNegotiationResponse | null) => {
          window.clearTimeout(timer);
          if (!data || !data.message || data.source !== 'ai') return;
          setHistory((prev) => {
            const copy = [...prev];
            if (copy.length > 0 && copy[copy.length - 1].who === 'enemy') {
              copy[copy.length - 1] = { who: 'enemy', text: data.message };
            }
            return copy;
          });
        })
        .catch(() => {
          window.clearTimeout(timer);
        });
    },
    [
      summitCity,
      playerName,
      enemyMeta.nameAz,
      enemyDossier.president,
      frontProgress,
      playerPower,
      enemyPower,
      maxPlayerClaimPct,
      maxEnemyClaimPct,
      enemyEconomyM,
      playerEconomyM,
    ]
  );

  const handleSendCounter = () => {
    if (dealAgreed) return;
    const nextRound = round + 1;
    setRound(nextRound);
    const pText = `Təklifimiz: ${
      demandMoneyM >= 0 ? `${demandMoneyM} qızıl alaq` : `${Math.abs(demandMoneyM)} qızıl ödəyək`
    }, ${
      demandLandPct > 0
        ? `${demandLandPct}% torpaq bizə.`
        : demandLandPct < 0
          ? `${Math.abs(demandLandPct)}% torpaq güzəşti.`
          : 'sərhəd dəyişməsin.'
    }`;

    const instantReply = evaluateLocalOffer(
      'counter',
      summitCity,
      enemyMeta.nameAz,
      frontProgress,
      playerPower,
      enemyPower,
      enemyEconomyM,
      maxPlayerClaimPct,
      maxEnemyClaimPct,
      demandMoneyM,
      demandLandPct,
      nextRound
    );

    setEnemyOffer(instantReply);
    setHistory((prev) => [
      ...prev,
      { who: 'player', text: pText },
      { who: 'enemy', text: instantReply.message },
    ]);
    if (instantReply.accepted) {
      setDealAgreed(true);
    } else {
      fetchAiFlavorQuietly(demandMoneyM, demandLandPct, nextRound);
    }
  };

  const handleSignImmediately = () => {
    onSignTreaty(warId, enemyOffer.counterMoneyM, enemyOffer.counterLandPct, summitCity);
  };

  const handleFinalizeAgreed = () => {
    onSignTreaty(warId, demandMoneyM, demandLandPct, summitCity);
  };

  const moodLabel =
    enemyOffer.mood === 'angry'
      ? { text: 'Gərgin', cls: 'text-rose-300 border-rose-400/40 bg-rose-950/50' }
      : enemyOffer.mood === 'conciliatory'
        ? { text: 'Razılığa meyilli', cls: 'text-emerald-300 border-emerald-400/40 bg-emerald-950/50' }
        : enemyOffer.mood === 'firm'
          ? { text: 'Sərt mövqe', cls: 'text-amber-200 border-amber-400/40 bg-amber-950/50' }
          : { text: 'Sakit dialoq', cls: 'text-sky-300 border-sky-400/40 bg-sky-950/50' };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${summitCity} sülh iclası`}
    >
      <div className="panel-enter flex max-h-[88dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-amber-300/40 bg-[#1c1610] shadow-2xl">
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-amber-300/18 bg-gradient-to-r from-[#2e2217] to-[#1c1610] px-4 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-300">
              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{summitCity} Sülh Divanı</span>
            </div>
            <h2
              className="mt-0.5 truncate text-base font-semibold text-amber-50 sm:text-lg"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {playerName} — {enemyMeta.nameAz}
            </h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Divanı tərk et"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-amber-100/80 transition-colors hover:bg-amber-900/50 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="panel-scroll flex-1 overflow-y-auto p-4 space-y-3.5">
          {/* Instant 1-click Peace Signing Banner */}
          <button
            type="button"
            onClick={dealAgreed ? handleFinalizeAgreed : handleSignImmediately}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white shadow-md transition-colors hover:bg-emerald-500 cursor-pointer"
          >
            <Check className="h-4 w-4" aria-hidden="true" />
            <span>
              {dealAgreed
                ? 'Razılaşdırılmış Sülhü İmzala'
                : 'Sülhü Dərhal İmzala (Hazırkı Şərtlərlə)'}
            </span>
          </button>

          {/* Opposing Leader + Front Status */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/20 bg-[#271e15]/90 p-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg border border-amber-300/30 bg-[#140f0a]">
                <img
                  src={enemyDossier.portraitUrl}
                  alt={`${enemyDossier.president} portreti`}
                  className="h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <MedievalBanner
                    countryKey={enemyKey}
                    className="h-3.5 w-5 shrink-0 rounded-[2px] border border-amber-200/40"
                  />
                  <span className="truncate text-sm font-semibold text-amber-50">
                    {enemyDossier.president}
                  </span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                  <span className={`rounded border px-1.5 py-0.5 font-semibold ${moodLabel.cls}`}>
                    {moodLabel.text}
                  </span>
                  <span
                    className="rounded border border-amber-300/20 bg-[#18120c] px-1.5 py-0.5 text-amber-100 tabular-nums"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    Cəbhə: {frontProgress > 0 ? `+${Math.round(frontProgress)}%` : `${Math.round(frontProgress)}%`}
                  </span>
                </div>
              </div>
            </div>
            <div className="shrink-0 text-right text-[10px] text-amber-200/70">
              <div>Raund {round}</div>
              <div className="text-amber-300">Ani cavab</div>
            </div>
          </div>

          {/* Dialogue History */}
          <div className="panel-scroll max-h-32 space-y-2 overflow-y-auto rounded-xl border border-amber-300/15 bg-[#15100b] p-2.5">
            {history.map((msg, idx) => (
              <div
                key={`${msg.who}_${idx}`}
                className={`rounded-lg px-3 py-1.5 text-xs leading-relaxed ${
                  msg.who === 'enemy'
                    ? 'border border-amber-300/20 bg-[#2a2016] text-amber-50'
                    : 'ml-6 border border-emerald-400/25 bg-emerald-950/45 text-emerald-50'
                }`}
              >
                <div className="mb-0.5 flex items-center gap-1.5 text-[10px] font-semibold opacity-75">
                  <MedievalBanner
                    countryKey={msg.who === 'enemy' ? enemyKey : playerKey}
                    className="h-2.5 w-3.5 rounded-[1px]"
                  />
                  <span>{msg.who === 'enemy' ? enemyMeta.nameAz : playerName}</span>
                </div>
                {msg.text}
              </div>
            ))}
          </div>

          {/* Bargaining Offer Card */}
          {!dealAgreed && (
            <div className="rounded-xl border border-amber-300/22 bg-[#251c14]/90 p-3 space-y-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-amber-300">Şərtləri dəyiş (bazarlıq)</span>
                <span
                  className="font-semibold text-amber-100 tabular-nums"
                  style={{ fontFamily: 'var(--font-mono)' }}
                >
                  {enemyOffer.counterMoneyM >= 0
                    ? `+${enemyOffer.counterMoneyM} qızıl`
                    : `-${Math.abs(enemyOffer.counterMoneyM)} qızıl`}{' '}
                  ·{' '}
                  {enemyOffer.counterLandPct >= 0
                    ? `+${enemyOffer.counterLandPct}% torpaq`
                    : `${enemyOffer.counterLandPct}% torpaq`}
                </span>
              </div>

              {/* Money Demand Adjuster */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-amber-100/80">
                    {demandMoneyM >= 0 ? 'İstədiyin təzminat' : 'Ödəyəcəyin təzminat'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDemandMoneyM((v) => Math.max(minMoney, v - moneyStep))}
                      className="flex h-7 w-7 items-center justify-center rounded border border-amber-300/25 bg-[#18120c] text-amber-100 hover:bg-amber-900/40 cursor-pointer"
                      aria-label="Məbləği azalt"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span
                      className={`min-w-[84px] text-center text-xs font-semibold tabular-nums ${
                        demandMoneyM >= 0 ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                      style={{ fontFamily: 'var(--font-mono)' }}
                    >
                      {demandMoneyM >= 0
                        ? `+${formatEconomy(demandMoneyM)}`
                        : `-${formatEconomy(Math.abs(demandMoneyM))}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setDemandMoneyM((v) => Math.min(maxMoney, v + moneyStep))}
                      className="flex h-7 w-7 items-center justify-center rounded border border-amber-300/25 bg-[#18120c] text-amber-100 hover:bg-amber-900/40 cursor-pointer"
                      aria-label="Məbləği artır"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <input
                  type="range"
                  min={minMoney}
                  max={maxMoney}
                  step={50}
                  value={demandMoneyM}
                  onChange={(e) => setDemandMoneyM(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-amber-300"
                />
              </div>

              {/* Territory Share Adjuster */}
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="text-amber-100/80">
                    {demandLandPct > 0
                      ? 'Birbaşa birləşəcək ərazi'
                      : demandLandPct < 0
                        ? 'Güzəştə gedilən ərazi'
                        : 'Sərhəd dəyişikliyi'}
                  </span>
                  <span
                    className={`text-xs font-semibold tabular-nums ${
                      demandLandPct > 0
                        ? 'text-emerald-300'
                        : demandLandPct < 0
                          ? 'text-rose-300'
                          : 'text-amber-100'
                    }`}
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {demandLandPct > 0 ? `+${demandLandPct}%` : `${demandLandPct}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={-maxEnemyClaimPct}
                  max={maxPlayerClaimPct}
                  step={1}
                  value={demandLandPct}
                  onChange={(e) => setDemandLandPct(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-emerald-400"
                />
                <div className="mt-1 flex justify-between text-[10px] text-amber-200/60">
                  <span>-{maxEnemyClaimPct}%</span>
                  <span>0%</span>
                  <span>+{maxPlayerClaimPct}%</span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSendCounter}
                className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg border border-amber-300/40 bg-amber-500/20 px-3 text-xs font-semibold text-amber-100 transition-colors hover:bg-amber-500/30 cursor-pointer"
              >
                <Handshake className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Öz təklifimi göndər</span>
              </button>
            </div>
          )}

          {!dealAgreed && (
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[36px] w-full items-center justify-center rounded-lg border border-amber-300/18 bg-[#16110c] text-xs font-medium text-amber-200/80 transition-colors hover:bg-amber-900/30 hover:text-white cursor-pointer"
            >
              Danışıqları tərk et (Müharibə davam etsin)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
