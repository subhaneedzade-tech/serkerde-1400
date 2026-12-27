import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  Copy,
  Crown,
  Globe,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Server,
  Swords,
  Trash2,
  User,
  Users,
} from 'lucide-react';
import type { MpRoomDirectoryEntry, MpRoomSnapshot } from '../types/multiplayer';
import type { RememberedServer, SavedGameSnapshot } from '../types/persistence';
import type { CloudMpServerEntry } from '../lib/persistence';
import type { RoomRestoreMeta } from '../hooks/useMultiplayer';
import { MedievalBanner } from './MedievalBanner';
import { PWAInstallButton } from './PWAInstallButton';

interface MainMenuProps {
  room: MpRoomSnapshot | null;
  directory: MpRoomDirectoryEntry[];
  rememberedServers: RememberedServer[];
  cloudPublishedServers: CloudMpServerEntry[];
  cloudMyServers: CloudMpServerEntry[];
  savedSingleplayer: SavedGameSnapshot | null;
  cloudUserEmail: string | null;
  cloudUserName: string | null;
  playerId: string;
  error: string | null;
  onClearError: () => void;
  onSignInGoogle: () => void;
  onSignOutGoogle: () => void;
  onRefreshRooms: () => void;
  onContinueSingleplayer: () => void;
  onNewSingleplayer: () => void;
  onCreateRoom: (playerName: string, serverName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string, restoreMeta?: RoomRestoreMeta) => void;
  onForgetRememberedServer: (roomCode: string) => void;
  onLeaveRoom: () => void;
  onStartMultiplayer: () => void;
}

interface UnifiedServerCard {
  code: string;
  serverName: string;
  hostName: string;
  playerCount: number;
  onlineCount: number;
  countryKey: string | null;
  countryName: string | null;
  dayCount: number;
  isLive: boolean;
  isPublished: boolean;
  isMine: boolean;
}

export function MainMenu({
  room,
  directory,
  rememberedServers,
  cloudPublishedServers,
  cloudMyServers,
  savedSingleplayer,
  cloudUserEmail,
  cloudUserName,
  playerId,
  error,
  onClearError,
  onSignInGoogle,
  onSignOutGoogle,
  onRefreshRooms,
  onContinueSingleplayer,
  onNewSingleplayer,
  onCreateRoom,
  onJoinRoom,
  onForgetRememberedServer,
  onLeaveRoom,
  onStartMultiplayer,
}: MainMenuProps) {
  const [step, setStep] = useState<'root' | 'multi'>('root');
  const [mpTab, setMpTab] = useState<'mine' | 'find'>('mine');
  const [playerName, setPlayerName] = useState(() => {
    try {
      return window.localStorage.getItem('serkerde_mp_name') || '';
    } catch {
      return '';
    }
  });
  const [serverName, setServerName] = useState('');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [copied, setCopied] = useState(false);

  const saveName = (val: string) => {
    setPlayerName(val);
    try {
      window.localStorage.setItem('serkerde_mp_name', val);
    } catch {
      // Ignore storage failures
    }
  };

  const handleCopyCode = () => {
    if (!room?.code) return;
    navigator.clipboard?.writeText(room.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const isHost = room?.hostId === playerId;
  const effectiveName = playerName.trim() || cloudUserName?.split(' ')[0] || 'Hökmdar';

  // Merge local remembered servers + live server directory + Firestore cloud servers
  const myServers = useMemo<UnifiedServerCard[]>(() => {
    const map = new Map<string, UnifiedServerCard>();
    for (const r of rememberedServers) {
      map.set(r.code, {
        code: r.code,
        serverName: r.serverName,
        hostName: r.hostName,
        playerCount: 1,
        onlineCount: 0,
        countryKey: r.countryKey,
        countryName: r.countryName,
        dayCount: r.dayCount,
        isLive: false,
        isPublished: true,
        isMine: true,
      });
    }
    for (const c of cloudMyServers) {
      const prev = map.get(c.roomCode);
      map.set(c.roomCode, {
        code: c.roomCode,
        serverName: c.serverName || prev?.serverName || `Server ${c.roomCode}`,
        hostName: c.hostName || prev?.hostName || 'Hökmdar',
        playerCount: Math.max(prev?.playerCount ?? 0, c.playerCount),
        onlineCount: Math.max(prev?.onlineCount ?? 0, c.onlineCount),
        countryKey: c.countryKey || prev?.countryKey || null,
        countryName: c.countryName || prev?.countryName || null,
        dayCount: Math.max(prev?.dayCount ?? 1, c.dayCount || 1),
        isLive: prev?.isLive ?? false,
        isPublished: c.isPublished,
        isMine: true,
      });
    }
    for (const d of directory) {
      const inRoom = d.hostId === playerId || d.memberIds.includes(playerId);
      if (!inRoom && !map.has(d.code)) continue;
      const prev = map.get(d.code);
      map.set(d.code, {
        code: d.code,
        serverName: d.serverName,
        hostName: d.hostName,
        playerCount: d.playerCount,
        onlineCount: d.onlineCount,
        countryKey: prev?.countryKey ?? d.countries[0]?.key ?? null,
        countryName: prev?.countryName ?? d.countries[0]?.name ?? null,
        dayCount: prev?.dayCount ?? 1,
        isLive: true,
        isPublished: d.isPublished,
        isMine: true,
      });
    }
    return Array.from(map.values());
  }, [rememberedServers, cloudMyServers, directory, playerId]);

  const findRoomServers = useMemo<UnifiedServerCard[]>(() => {
    const map = new Map<string, UnifiedServerCard>();
    for (const d of directory) {
      if (!d.isPublished) continue;
      map.set(d.code, {
        code: d.code,
        serverName: d.serverName,
        hostName: d.hostName,
        playerCount: d.playerCount,
        onlineCount: d.onlineCount,
        countryKey: d.countries[0]?.key ?? null,
        countryName: d.countries[0]?.name ?? null,
        dayCount: 1,
        isLive: true,
        isPublished: true,
        isMine: d.hostId === playerId || d.memberIds.includes(playerId),
      });
    }
    for (const c of cloudPublishedServers) {
      if (map.has(c.roomCode)) {
        const cur = map.get(c.roomCode)!;
        cur.dayCount = Math.max(cur.dayCount, c.dayCount || 1);
        continue;
      }
      map.set(c.roomCode, {
        code: c.roomCode,
        serverName: c.serverName,
        hostName: c.hostName,
        playerCount: c.playerCount,
        onlineCount: c.onlineCount,
        countryKey: c.countryKey || null,
        countryName: c.countryName || null,
        dayCount: c.dayCount || 1,
        isLive: false,
        isPublished: true,
        isMine: myServers.some((m) => m.code === c.roomCode),
      });
    }
    return Array.from(map.values()).sort((a, b) => Number(b.isLive) - Number(a.isLive));
  }, [directory, cloudPublishedServers, myServers, playerId]);

  const handleEnterServerCard = (srv: UnifiedServerCard) => {
    onJoinRoom(srv.code, effectiveName, {
      serverName: srv.serverName,
      hostName: srv.hostName,
      countryKey: srv.countryKey,
      countryName: srv.countryName,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140f0a]/80 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sərkərdə 1400 ana menyu"
    >
      <div className="panel-enter flex max-h-[94dvh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-amber-300/40 bg-[#1c1610]/98 shadow-2xl">
        {/* Regal Medieval Header */}
        <div className="shrink-0 border-b border-amber-300/20 bg-gradient-to-b from-[#302316] to-[#1c1610] px-4 py-3 text-center sm:px-6 sm:py-5">
          <div className="mx-auto mb-1.5 flex h-8 w-8 items-center justify-center rounded-lg border border-amber-300/45 bg-amber-500/15 text-amber-300 sm:mb-2.5 sm:h-11 sm:w-11 sm:rounded-xl">
            <Swords className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </div>
          <h1
            className="text-xl font-bold tracking-wide text-amber-50 sm:text-3xl"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sərkərdə 1400
          </h1>
          <p className="mt-0.5 text-[11px] text-amber-200/75 sm:mt-1 sm:text-xs">
            Orta əsrlər strategiya xəritəsi · 1400-cü il
          </p>

          {/* Optional Cloud Sync Bar */}
          <div className="mt-3 flex items-center justify-center">
            {cloudUserEmail ? (
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-emerald-950/50 px-3 py-1 text-[11px] text-emerald-200">
                <Cloud className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="max-w-[170px] truncate">{cloudUserEmail}</span>
                <button
                  type="button"
                  onClick={onSignOutGoogle}
                  className="ml-1 inline-flex items-center text-amber-200/70 hover:text-rose-300 cursor-pointer"
                  aria-label="Hesabdan çıx"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-[#140f0a]/80 px-3 py-1 text-[11px] font-medium text-amber-100/90 transition-colors hover:border-amber-300/60 hover:bg-[#2a2016] cursor-pointer"
              >
                <Cloud className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>Bulud yaddaşı üçün Google ilə daxil ol</span>
              </button>
            )}
          </div>
          <div className="mt-2.5 flex justify-center">
            <PWAInstallButton compact />
          </div>
        </div>

        <div className="panel-scroll overflow-y-auto p-3 sm:p-6">
          {room ? (
            /* Live Multiplayer Room Lobby */
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-300/30 bg-[#281e15] px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-amber-100">
                      {room.serverName}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-[11px] text-amber-200/70">
                      <span>Kod:</span>
                      <span
                        className="font-bold tracking-[0.18em] text-amber-200"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {room.code}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-amber-300/35 bg-amber-500/15 px-2.5 text-xs font-medium text-amber-100 hover:bg-amber-500/25 cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" />
                        <span>Kopyalandı</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Kopyala</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-300">
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Find Room bölməsində canlı yayımlanır və yadda saxlanılır</span>
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs text-amber-200/75">
                  <span>Serverdəki oyunçular ({room.players.length}/8)</span>
                  <span className="text-emerald-300">Canlı</span>
                </div>
                <div className="panel-scroll max-h-44 space-y-2 overflow-y-auto">
                  {room.players.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/15 bg-[#15100b] px-3 py-2"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {p.countryKey ? (
                          <MedievalBanner
                            countryKey={p.countryKey}
                            className="h-4 w-6 shrink-0 rounded-[2px] border border-amber-200/35"
                          />
                        ) : (
                          <span className="flex h-4 w-6 shrink-0 items-center justify-center rounded-[2px] border border-amber-300/20 bg-[#2a2016] text-[9px] text-amber-200/60">
                            ?
                          </span>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-amber-50">
                            <span className="truncate">{p.name}</span>
                            {p.id === room.hostId && (
                              <Crown className="h-3 w-3 shrink-0 text-amber-300" aria-label="Qurucu" />
                            )}
                            {p.id === playerId && (
                              <span className="text-[10px] font-normal text-amber-200/70">(sən)</span>
                            )}
                          </div>
                          <div className="truncate text-[10px] text-amber-200/65">
                            {p.countryName ?? 'Dövlət hələ seçilməyib'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          p.online ? 'bg-emerald-400' : 'bg-amber-200/30'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={onStartMultiplayer}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 cursor-pointer"
                >
                  <Swords className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {isHost ? 'Oyuna daxil ol (Davam et)' : 'Xəritəyə keç və dövlətini seç'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onLeaveRoom}
                  className="flex min-h-[38px] w-full items-center justify-center rounded-lg border border-amber-300/20 bg-[#15100b] text-xs font-medium text-amber-200/80 hover:bg-amber-900/30 hover:text-white cursor-pointer"
                >
                  Ana menyuya qayıt (server saxlanılır)
                </button>
              </div>
            </div>
          ) : step === 'root' ? (
            /* Singleplayer vs Multiplayer Choice */
            <div className="space-y-3">
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={savedSingleplayer ? onContinueSingleplayer : onNewSingleplayer}
                  className="group flex w-full items-center gap-2.5 rounded-xl border border-amber-300/35 bg-[#291f16] px-3 py-2.5 text-left transition-colors hover:border-amber-300/70 hover:bg-[#34271b] cursor-pointer sm:gap-3.5 sm:px-4 sm:py-4"
                >
                  {savedSingleplayer ? (
                    <MedievalBanner
                      countryKey={savedSingleplayer.controlledCountry.key}
                      className="h-7 w-9 shrink-0 rounded-md border border-amber-300/45 sm:h-9 sm:w-11"
                    />
                  ) : (
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300/35 bg-amber-500/15 text-amber-300 sm:h-11 sm:w-11">
                      <User className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-amber-50 sm:text-sm">
                      {savedSingleplayer ? 'Davam et (Singleplayer)' : 'Tək nəfərlik (Singleplayer)'}
                    </div>
                    <div className="mt-0.5 truncate text-xs text-amber-200/75">
                      {savedSingleplayer
                        ? `${savedSingleplayer.controlledCountry.meta.nameAz} · Gün ${savedSingleplayer.dayCount} · Avtomatik saxlanıldı`
                        : 'İstədiyin dövləti seç və 1400-cü il dünyasını fəth et'}
                    </div>
                  </div>
                </button>

                {savedSingleplayer && (
                  <button
                    type="button"
                    onClick={onNewSingleplayer}
                    className="flex h-8 w-full items-center justify-center rounded-lg border border-amber-300/18 bg-[#15100b] text-[11px] font-medium text-amber-200/75 hover:bg-amber-900/25 hover:text-amber-100 cursor-pointer"
                  >
                    Yeni tək nəfərlik oyun başlat
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  onClearError();
                  onRefreshRooms();
                  setStep('multi');
                }}
                className="group flex w-full items-center gap-2.5 rounded-xl border border-emerald-400/35 bg-[#1b2922] px-3 py-2.5 text-left transition-colors hover:border-emerald-400/70 hover:bg-[#22362b] cursor-pointer sm:gap-3.5 sm:px-4 sm:py-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-400/35 bg-emerald-500/15 text-emerald-300 sm:h-11 sm:w-11">
                  <Users className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-emerald-50">Çox nəfərlik (Multiplayer)</div>
                  <div className="mt-0.5 text-xs text-emerald-200/75">
                    Server yarat, Find Room-da yayımla və qaldığın yerdən davam et
                  </div>
                </div>
              </button>
            </div>
          ) : (
            /* Create / My Servers / Find Room */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onClearError();
                    setStep('root');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-200/80 hover:text-amber-50 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Geri</span>
                </button>
                <button
                  type="button"
                  onClick={onRefreshRooms}
                  className="inline-flex items-center gap-1 rounded-md border border-amber-300/20 bg-[#140f0a] px-2 py-1 text-[11px] text-amber-200/80 hover:bg-[#261c13] cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Yenilə</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="mp-player-name"
                    className="mb-1 block text-[11px] font-medium text-amber-200/85"
                  >
                    Hökmdar adın
                  </label>
                  <input
                    id="mp-player-name"
                    type="text"
                    maxLength={24}
                    value={playerName}
                    onChange={(e) => saveName(e.target.value)}
                    placeholder="Məs: Sultan Mehmed"
                    className="h-9 w-full rounded-lg border border-amber-300/25 bg-[#140f0a] px-2.5 text-xs text-amber-50 placeholder:text-amber-200/35 focus:border-amber-300/70 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="mp-server-name"
                    className="mb-1 block text-[11px] font-medium text-amber-200/85"
                  >
                    Server adı
                  </label>
                  <input
                    id="mp-server-name"
                    type="text"
                    maxLength={48}
                    value={serverName}
                    onChange={(e) => setServerName(e.target.value)}
                    placeholder="Məs: Osmanlı 1400"
                    className="h-9 w-full rounded-lg border border-amber-300/25 bg-[#140f0a] px-2.5 text-xs text-amber-50 placeholder:text-amber-200/35 focus:border-amber-300/70 focus:outline-none"
                  />
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-400/40 bg-rose-950/50 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="button"
                onClick={() =>
                  onCreateRoom(
                    effectiveName,
                    serverName.trim() || `${effectiveName} səltənəti`
                  )
                }
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-amber-500 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Yeni server yarat və Find Room-da yayımla</span>
              </button>

              {/* Serverlərim vs Find Room Tabs */}
              <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-amber-300/20 bg-[#140f0a] p-1">
                <button
                  type="button"
                  onClick={() => setMpTab('mine')}
                  className={`flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mpTab === 'mine'
                      ? 'bg-amber-700/80 text-amber-50'
                      : 'text-amber-200/70 hover:text-amber-50'
                  }`}
                >
                  <Server className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Serverlərim ({myServers.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onRefreshRooms();
                    setMpTab('find');
                  }}
                  className={`flex h-8 items-center justify-center gap-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    mpTab === 'find'
                      ? 'bg-emerald-700/80 text-emerald-50'
                      : 'text-amber-200/70 hover:text-amber-50'
                  }`}
                >
                  <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Find Room ({findRoomServers.length})</span>
                </button>
              </div>

              <div className="panel-scroll max-h-44 space-y-2 overflow-y-auto">
                {(mpTab === 'mine' ? myServers : findRoomServers).length === 0 ? (
                  <div className="rounded-lg border border-amber-300/15 bg-[#15100b] px-3 py-5 text-center text-xs text-amber-200/60">
                    {mpTab === 'mine'
                      ? 'Hələ saxlanmış serverin yoxdur. Yeni server yaratdıqda burada görünəcək.'
                      : 'Hazırda yayımlanan server yoxdur. Server yaradan kimi burada görünəcək.'}
                  </div>
                ) : (
                  (mpTab === 'mine' ? myServers : findRoomServers).map((srv) => (
                    <div
                      key={srv.code}
                      className="flex items-center justify-between gap-2 rounded-lg border border-amber-300/20 bg-[#15100b] px-3 py-2.5"
                    >
                      <button
                        type="button"
                        onClick={() => handleEnterServerCard(srv)}
                        className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                      >
                        {srv.countryKey ? (
                          <MedievalBanner
                            countryKey={srv.countryKey}
                            className="h-6 w-8 shrink-0 rounded-[3px] border border-amber-200/35"
                          />
                        ) : (
                          <span className="flex h-6 w-8 shrink-0 items-center justify-center rounded-[3px] border border-amber-300/25 bg-[#2a2016] text-amber-300">
                            <Server className="h-3.5 w-3.5" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-semibold text-amber-50">
                              {srv.serverName}
                            </span>
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                srv.isLive && srv.onlineCount > 0
                                  ? 'bg-emerald-400'
                                  : 'bg-amber-300/60'
                              }`}
                            />
                          </div>
                          <div className="truncate text-[10px] text-amber-200/70">
                            <span style={{ fontFamily: 'var(--font-mono)' }}>{srv.code}</span>
                            {' · '}
                            {srv.countryName ? `${srv.countryName} · ` : ''}
                            Gün {srv.dayCount}
                            {' · '}
                            {srv.onlineCount}/{srv.playerCount} aktiv
                          </div>
                        </div>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEnterServerCard(srv)}
                          className="h-7 rounded-md bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-500 cursor-pointer"
                        >
                          {mpTab === 'mine' ? 'Davam et' : 'Qoşul'}
                        </button>
                        {mpTab === 'mine' && (
                          <button
                            type="button"
                            onClick={() => onForgetRememberedServer(srv.code)}
                            className="flex h-7 w-7 items-center justify-center rounded-md border border-amber-300/15 bg-[#1d1610] text-amber-200/60 hover:border-rose-400/40 hover:text-rose-300 cursor-pointer"
                            aria-label="Siyahıdan sil"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  maxLength={8}
                  value={roomCodeInput}
                  onChange={(e) => {
                    onClearError();
                    setRoomCodeInput(e.target.value.toUpperCase());
                  }}
                  placeholder="Kodla qoşul"
                  className="h-9 flex-1 rounded-lg border border-amber-300/25 bg-[#140f0a] px-3 text-xs uppercase tracking-widest text-amber-50 placeholder:text-amber-200/35 placeholder:normal-case placeholder:tracking-normal focus:border-emerald-400/70 focus:outline-none"
                  style={{ fontFamily: 'var(--font-mono)' }}
                />
                <button
                  type="button"
                  onClick={() => onJoinRoom(roomCodeInput, effectiveName)}
                  className="flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-emerald-600 cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Qoşul</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
