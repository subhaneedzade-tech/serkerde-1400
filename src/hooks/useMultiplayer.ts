import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  MpDiscoveredZone,
  MpPeaceOffer,
  MpRoomDirectoryEntry,
  MpRoomSnapshot,
  MpWar,
} from '../types/multiplayer';
import { getApiUrl, getWsUrl } from '../lib/serverUrl';

export function getOrCreatePersistentPlayerId(): string {
  try {
    const key = 'serkerde_mp_pid';
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    // Migrate from legacy sessionStorage if present
    const legacy = window.sessionStorage.getItem(key);
    if (legacy) {
      window.localStorage.setItem(key, legacy);
      return legacy;
    }
    const next = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    window.localStorage.setItem(key, next);
    return next;
  } catch {
    return `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }
}

export interface RoomRestoreMeta {
  serverName?: string;
  hostName?: string;
  countryKey?: string | null;
  countryName?: string | null;
  economy?: number;
  welfare?: number;
  power?: number;
  shipsLevel?: number;
}

export interface MultiplayerCallbacks {
  onRoomJoined?: (room: MpRoomSnapshot) => void;
  onWarDeclared?: (war: MpWar) => void;
  onPeaceSigned?: (offer: MpPeaceOffer) => void;
  onPeaceReceived?: (offer: MpPeaceOffer) => void;
  onExpeditionCompleted?: (zone: MpDiscoveredZone) => void;
  onError?: (message: string) => void;
}

export function useMultiplayer(callbacks: MultiplayerCallbacks = {}) {
  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<MpRoomSnapshot | null>(null);
  const [directory, setDirectory] = useState<MpRoomDirectoryEntry[]>([]);
  const [playerId, setPlayerId] = useState<string>(() =>
    typeof window !== 'undefined' ? getOrCreatePersistentPlayerId() : 'p_init'
  );
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const cbRef = useRef(callbacks);
  const roomCodeRef = useRef<string | null>(null);
  const nameRef = useRef<string>('Hökmdar');
  const reconnectTimerRef = useRef<number | null>(null);
  const pendingSendRef = useRef<Array<Record<string, unknown>>>([]);
  const manualCloseRef = useRef(false);

  cbRef.current = callbacks;

  const fetchDirectoryHttp = useCallback(async () => {
    try {
      const resp = await fetch(getApiUrl(`/api/rooms?playerId=${encodeURIComponent(playerId)}`));
      if (!resp.ok) return;
      const data = (await resp.json()) as { rooms?: MpRoomDirectoryEntry[] };
      if (Array.isArray(data.rooms)) {
        setDirectory(data.rooms);
      }
    } catch {
      // Ignore transient HTTP errors
    }
  }, [playerId]);

  const sendRaw = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    } else {
      pendingSendRef.current.push(payload);
    }
  }, []);

  const ensureSocket = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    manualCloseRef.current = false;
    const ws = new WebSocket(getWsUrl());
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setError(null);
      ws.send(JSON.stringify({ type: 'room:list', playerId }));
      // Re-join room automatically on reconnect
      if (roomCodeRef.current) {
        ws.send(
          JSON.stringify({
            type: 'room:join',
            code: roomCodeRef.current,
            playerId,
            name: nameRef.current,
          })
        );
      }
      // Flush queued messages
      while (pendingSendRef.current.length > 0) {
        const msg = pendingSendRef.current.shift();
        if (msg) ws.send(JSON.stringify(msg));
      }
    };

    ws.onmessage = (ev) => {
      let data: Record<string, unknown>;
      try {
        data = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(data.type || '');
      if (type === 'rooms:directory' && Array.isArray(data.rooms)) {
        setDirectory(data.rooms as MpRoomDirectoryEntry[]);
      } else if (type === 'room:joined') {
        const snap = data.room as MpRoomSnapshot;
        roomCodeRef.current = snap.code;
        if (typeof data.playerId === 'string') setPlayerId(data.playerId);
        setRoom(snap);
        setError(null);
        cbRef.current.onRoomJoined?.(snap);
      } else if (type === 'room:state') {
        const snap = data.room as MpRoomSnapshot;
        roomCodeRef.current = snap.code;
        setRoom(snap);
      } else if (type === 'room:left') {
        roomCodeRef.current = null;
        setRoom(null);
      } else if (type === 'room:error') {
        const msg = String(data.message || 'Bağlantı xətası.');
        setError(msg);
        cbRef.current.onError?.(msg);
      } else if (type === 'war:declared' && data.war) {
        cbRef.current.onWarDeclared?.(data.war as MpWar);
      } else if (type === 'peace:received' && data.offer) {
        cbRef.current.onPeaceReceived?.(data.offer as MpPeaceOffer);
      } else if (type === 'peace:signed' && data.offer) {
        cbRef.current.onPeaceSigned?.(data.offer as MpPeaceOffer);
      } else if (type === 'expedition:completed' && data.zone) {
        cbRef.current.onExpeditionCompleted?.(data.zone as MpDiscoveredZone);
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      if (!manualCloseRef.current && roomCodeRef.current) {
        if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = window.setTimeout(() => {
          ensureSocket();
        }, 1800);
      }
    };

    ws.onerror = () => {
      setConnected(false);
    };
  }, [playerId]);

  useEffect(() => {
    void fetchDirectoryHttp();
    ensureSocket();
    return () => {
      manualCloseRef.current = true;
      if (reconnectTimerRef.current !== null) window.clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refreshRooms = useCallback(() => {
    void fetchDirectoryHttp();
    ensureSocket();
    sendRaw({ type: 'room:list', playerId });
  }, [ensureSocket, fetchDirectoryHttp, playerId, sendRaw]);

  const createRoom = useCallback(
    (name: string, serverName?: string) => {
      setError(null);
      nameRef.current = name.trim() || 'Hökmdar';
      ensureSocket();
      sendRaw({
        type: 'room:create',
        playerId,
        name: nameRef.current,
        serverName: serverName?.trim() || `${nameRef.current} səltənəti`,
      });
    },
    [ensureSocket, playerId, sendRaw]
  );

  const joinRoom = useCallback(
    (code: string, name: string, restoreMeta?: RoomRestoreMeta) => {
      setError(null);
      const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!clean) {
        setError('Server kodunu daxil et.');
        return;
      }
      nameRef.current = name.trim() || 'Hökmdar';
      ensureSocket();
      sendRaw({
        type: 'room:join',
        code: clean,
        playerId,
        name: nameRef.current,
        restoreMeta,
      });
    },
    [ensureSocket, playerId, sendRaw]
  );

  const leaveRoom = useCallback(
    (deleteRoom = false) => {
      if (roomCodeRef.current) {
        sendRaw({ type: 'room:leave', deleteRoom });
      }
      roomCodeRef.current = null;
      setRoom(null);
      setError(null);
    },
    [sendRaw]
  );

  const selectCountry = useCallback(
    (countryKey: string, countryName: string, economy: number, welfare: number, power: number) => {
      sendRaw({
        type: 'room:select_country',
        countryKey,
        countryName,
        economy,
        welfare,
        power,
      });
    },
    [sendRaw]
  );

  const startGame = useCallback(() => {
    sendRaw({ type: 'room:start' });
  }, [sendRaw]);

  const syncStats = useCallback(
    (economy: number, welfare: number, power: number, shipsLevel = 0) => {
      if (!roomCodeRef.current) return;
      sendRaw({ type: 'player:stats', economy, welfare, power, shipsLevel });
    },
    [sendRaw]
  );

  const startExpedition = useCallback(
    (params: {
      startX: number;
      startY: number;
      targetX: number;
      targetY: number;
      shipsLevel: number;
      color: string;
    }) => {
      if (!roomCodeRef.current) return;
      sendRaw({ type: 'expedition:start', ...params });
    },
    [sendRaw]
  );

  const declareWar = useCallback(
    (targetKey: string, isNeighbor: boolean) => {
      sendRaw({ type: 'war:declare', targetKey, isNeighbor });
    },
    [sendRaw]
  );

  const attackWar = useCallback(
    (warId: string, delta: number) => {
      sendRaw({ type: 'war:attack', warId, delta });
    },
    [sendRaw]
  );

  const sendPeaceOffer = useCallback(
    (warId: string, moneyM: number, landPct: number) => {
      sendRaw({ type: 'peace:offer', warId, moneyM, landPct });
    },
    [sendRaw]
  );

  const respondPeaceOffer = useCallback(
    (offerId: string, accept: boolean, winnerColor?: string) => {
      sendRaw({ type: 'peace:respond', offerId, accept, winnerColor });
    },
    [sendRaw]
  );

  const clearError = useCallback(() => setError(null), []);

  return {
    connected,
    room,
    directory,
    playerId,
    error,
    clearError,
    refreshRooms,
    createRoom,
    joinRoom,
    leaveRoom,
    selectCountry,
    startGame,
    syncStats,
    startExpedition,
    declareWar,
    attackWar,
    sendPeaceOffer,
    respondPeaceOffer,
  };
}
