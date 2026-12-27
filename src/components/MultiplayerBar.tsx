import { useState } from 'react';
import { Check, Copy, Crown, LogOut, Shield, Ship, Swords, Users, X } from 'lucide-react';
import { formatEconomy, getCountryMeta } from '../data/countriesAz';
import { formatDurationAz } from '../data/investments';
import { formatCount } from '../data/military';
import type { MpPeaceOffer, MpRoomSnapshot } from '../types/multiplayer';
import { MedievalBanner } from './MedievalBanner';

interface MultiplayerBarProps {
  room: MpRoomSnapshot;
  playerId: string;
  connected: boolean;
  onDeclareWarVsPlayer: (targetCountryKey: string) => void;
  onAttackWar: (warId: string) => void;
  onSendPeace: (warId: string, moneyM: number, landPct: number) => void;
  onRespondPeace: (offer: MpPeaceOffer, accept: boolean) => void;
  onLeaveRoom: () => void;
}

export function MultiplayerBar({
  room,
  playerId,
  connected,
  onDeclareWarVsPlayer,
  onAttackWar,
  onSendPeace,
  onRespondPeace,
  onLeaveRoom,
}: MultiplayerBarProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const me = room.players.find((p) => p.id === playerId) ?? null;
  const incomingOffer = room.peaceOffers.find((o) => o.toPlayerId === playerId) ?? null;
  const myWars = room.wars.filter(
    (w) => w.attackerId === playerId || w.defenderId === playerId
  );

  const handleCopy = () => {
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      {/* Compact Room Badge (top-right below header on both mobile & desktop, clear of nav bars) */}
      <div className="fixed right-2 top-[calc(2.9rem+env(safe-area-inset-top,0px))] z-30 md:right-4 md:top-[76px]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex h-7 items-center gap-1.5 rounded-md border border-emerald-400/40 bg-[#1a221c]/94 px-2 text-[10px] font-semibold text-emerald-100 shadow-lg hover:bg-[#223026] cursor-pointer sm:h-9 sm:gap-2 sm:rounded-lg sm:px-3 sm:text-xs"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full sm:h-2 sm:w-2 ${connected ? 'bg-emerald-400' : 'bg-amber-400'}`}
          />
          <Users className="h-3 w-3 text-emerald-300 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          <span style={{ fontFamily: 'var(--font-mono)' }}>{room.code}</span>
          <span className="text-[10px] text-emerald-200/75 sm:text-[11px]">({room.players.length})</span>
        </button>

        {open && (
          <div className="panel-enter mt-2 w-72 max-w-[calc(100vw-24px)] overflow-hidden rounded-xl border border-amber-300/30 bg-[#1c1610]/97 shadow-2xl">
            <div className="flex items-center justify-between border-b border-amber-300/18 bg-[#281e15] px-3 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-amber-50">
                  Oda: <span style={{ fontFamily: 'var(--font-mono)' }}>{room.code}</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="flex h-6 items-center gap-1 rounded border border-amber-300/30 bg-amber-500/15 px-1.5 text-[10px] text-amber-200 hover:bg-amber-500/25 cursor-pointer"
                >
                  {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                </button>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-amber-200/70 hover:text-white cursor-pointer"
                aria-label="Bağla"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="panel-scroll max-h-80 space-y-2.5 overflow-y-auto p-3">
              {/* Players list with direct VS buttons */}
              <div className="space-y-1.5">
                {room.players.map((p) => {
                  const isMe = p.id === playerId;
                  const existingWar =
                    p.countryKey && me?.countryKey
                      ? room.wars.find(
                          (w) =>
                            (w.attackerId === playerId && w.defenderId === p.id) ||
                            (w.defenderId === playerId && w.attackerId === p.id)
                        )
                      : undefined;
                  return (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/14 bg-[#15100b] px-2.5 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {p.countryKey ? (
                          <MedievalBanner
                            countryKey={p.countryKey}
                            className="h-3.5 w-5 shrink-0 rounded-[2px]"
                          />
                        ) : (
                          <span className="h-3.5 w-5 shrink-0 rounded-[2px] border border-amber-300/20 bg-[#2a2016]" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1 truncate text-xs font-semibold text-amber-50">
                            <span className="truncate">{p.name}</span>
                            {p.id === room.hostId && (
                              <Crown className="h-3 w-3 shrink-0 text-amber-300" />
                            )}
                          </div>
                          <div className="truncate text-[10px] text-amber-200/65">
                            {p.countryName ?? 'Seçim gözlənilir'}
                          </div>
                          {p.countryKey && (
                            <div
                              className="mt-0.5 flex items-center gap-2 text-[9px] text-sky-300/90 tabular-nums"
                              style={{ fontFamily: 'var(--font-mono)' }}
                            >
                              <span className="inline-flex items-center gap-0.5">
                                <Shield className="h-2.5 w-2.5" aria-hidden="true" />
                                {formatCount(p.power)}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-amber-200/80">
                                <Ship className="h-2.5 w-2.5" aria-hidden="true" />
                                Səv. {p.shipsLevel ?? 0}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      {!isMe && me?.countryKey && p.countryKey && !existingWar && (
                        <button
                          type="button"
                          onClick={() => onDeclareWarVsPlayer(p.countryKey!)}
                          className="flex h-6 shrink-0 items-center gap-1 rounded bg-rose-700/80 px-2 text-[10px] font-semibold text-white hover:bg-rose-600 cursor-pointer"
                        >
                          <Swords className="h-3 w-3" />
                          <span>VS</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Active PvP Wars */}
              {myWars.length > 0 && (
                <div className="space-y-1.5 border-t border-amber-300/14 pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-rose-300">
                    Canlı oyunçu müharibələri
                  </div>
                  {myWars.map((w) => {
                    const isAtk = w.attackerId === playerId;
                    const enemyKey = isAtk ? w.defenderKey : w.attackerKey;
                    const enemyName = getCountryMeta(enemyKey, enemyKey).nameAz;
                    const progress = isAtk ? w.frontProgress : -w.frontProgress;
                    return (
                      <div
                        key={w.id}
                        className="rounded-lg border border-rose-400/25 bg-rose-950/30 p-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="truncate font-semibold text-rose-100">{enemyName}</span>
                          <span
                            className={`font-semibold tabular-nums ${
                              progress >= 0 ? 'text-emerald-300' : 'text-rose-300'
                            }`}
                            style={{ fontFamily: 'var(--font-mono)' }}
                          >
                            {progress > 0 ? `+${progress.toFixed(0)}%` : `${progress.toFixed(0)}%`}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAttackWar(w.id)}
                            className="h-7 rounded bg-amber-600/85 text-[10px] font-semibold text-white hover:bg-amber-500 cursor-pointer"
                          >
                            Hücum et
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onSendPeace(
                                w.id,
                                Math.round(progress * 80),
                                Math.round(progress * 0.7)
                              )
                            }
                            className="h-7 rounded bg-emerald-700/85 text-[10px] font-semibold text-white hover:bg-emerald-600 cursor-pointer"
                          >
                            Sülh göndər
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Active Fleet Expeditions */}
              {room.expeditions && room.expeditions.length > 0 && (
                <div className="space-y-1.5 border-t border-amber-300/14 pt-2.5">
                  <div className="text-[10px] font-semibold uppercase tracking-wide text-sky-300">
                    Kəşfiyyat donanmaları ({room.expeditions.length})
                  </div>
                  {room.expeditions.map((ex) => {
                    const leftMs = Math.max(0, ex.endsAt - Date.now());
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-sky-400/20 bg-sky-950/25 px-2.5 py-1.5 text-[10px]"
                      >
                        <span className="inline-flex min-w-0 items-center gap-1.5 truncate text-sky-100">
                          <Ship className="h-3 w-3 shrink-0 text-sky-300" aria-hidden="true" />
                          <span className="truncate">{ex.countryName}</span>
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

              {/* Recent room events */}
              {room.events.length > 0 && (
                <div className="space-y-1 border-t border-amber-300/14 pt-2.5">
                  {room.events
                    .slice(-4)
                    .reverse()
                    .map((ev) => (
                      <div
                        key={ev.id}
                        className="text-[10px] leading-snug text-amber-100/70"
                      >
                        • {ev.text}
                      </div>
                    ))}
                </div>
              )}

              <button
                type="button"
                onClick={onLeaveRoom}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-amber-300/20 bg-[#140f0a] text-[11px] font-medium text-amber-200/80 hover:bg-rose-950/50 hover:text-rose-200 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Otaqdan çıx</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Incoming Real-Time Peace Offer Modal */}
      {incomingOffer && (
        <div
          className="fixed inset-x-3 bottom-16 z-50 mx-auto max-w-sm rounded-xl border border-emerald-400/45 bg-[#1c1610]/98 p-4 shadow-2xl"
          role="dialog"
          aria-label="Sülh təklifi"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <MedievalBanner
              countryKey={incomingOffer.fromCountryKey}
              className="h-4 w-6 rounded-[2px] border border-amber-200/40"
            />
            <span>
              {getCountryMeta(incomingOffer.fromCountryKey, incomingOffer.fromCountryKey).nameAz} sülh təklif edir!
            </span>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-amber-100/85">
            Təzminat:{' '}
            <strong className="text-amber-200">
              {incomingOffer.moneyM >= 0
                ? `-${formatEconomy(incomingOffer.moneyM)} (sən ödəyirsən)`
                : `+${formatEconomy(Math.abs(incomingOffer.moneyM))} (sən alırsan)`}
            </strong>
            <br />
            Ərazi:{' '}
            <strong className="text-amber-200">
              {incomingOffer.landPct > 0
                ? `-${incomingOffer.landPct}% (güzəşt)`
                : incomingOffer.landPct < 0
                  ? `+${Math.abs(incomingOffer.landPct)}% (qazanc)`
                  : 'Dəyişmir'}
            </strong>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onRespondPeace(incomingOffer, false)}
              className="h-9 rounded-lg border border-amber-300/25 bg-[#140f0a] text-xs font-medium text-amber-100 hover:bg-rose-950/60 cursor-pointer"
            >
              Rədd et
            </button>
            <button
              type="button"
              onClick={() => onRespondPeace(incomingOffer, true)}
              className="h-9 rounded-lg bg-emerald-600 text-xs font-semibold text-white hover:bg-emerald-500 cursor-pointer"
            >
              Qəbul et
            </button>
          </div>
        </div>
      )}
    </>
  );
}
