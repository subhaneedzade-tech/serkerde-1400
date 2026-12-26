// server.ts
import "dotenv/config";
import express from "express";
import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { WebSocket, WebSocketServer } from "ws";
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var PORT = Number(process.env.PORT || 3e3);
var isProd = process.env.NODE_ENV === "production";
var ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } }
}) : null;
function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
function computeFallbackNegotiation(p) {
  const powerRatio = p.playerPower / Math.max(1, p.enemyPower);
  const frontFactor = clamp(p.frontProgress / 50, -1, 1);
  const powerFactor = clamp((powerRatio - 1) * 0.45, -0.55, 0.55);
  const leverage = clamp(frontFactor * 0.7 + powerFactor * 0.3, -1, 1);
  const ecoScale = Math.max(300, Math.min(18e3, Math.round(p.enemyEconomyM * 0.08)));
  const fairMoney = Math.round(leverage * ecoScale);
  const fairLand = p.frontProgress > 3 ? Math.round(clamp(p.frontProgress * 0.72, 0, Math.max(0, p.maxPlayerClaimPct))) : p.frontProgress < -3 ? -Math.round(clamp(Math.abs(p.frontProgress) * 0.68, 0, Math.max(0, p.maxEnemyClaimPct))) : 0;
  if (p.mode === "opening") {
    const openingMoney = Math.round(fairMoney * (leverage >= 0 ? 0.65 : 1.15));
    const openingLand = fairLand > 0 ? Math.max(0, Math.round(fairLand * 0.55)) : fairLand < 0 ? Math.min(0, Math.round(fairLand * 1.1)) : 0;
    const openingMsg = leverage > 0.2 ? `${p.summitCity} divan\u0131na s\xFClh niyy\u0259ti il\u0259 g\u0259ldik. C\u0259bh\u0259d\u0259 ir\u0259lil\u0259misiniz, buna g\xF6r\u0259 ${Math.max(0, openingMoney)} q\u0131z\u0131l t\u0259zminat v\u0259 ${openingLand}% torpaq t\u0259klif edirik.` : leverage < -0.2 ? `Qo\u015Funlar\u0131m\u0131z \xFCst\xFCnd\xFCr. D\xF6y\xFC\u015F\xFC dayand\u0131rmaq \xFC\xE7\xFCn sizd\u0259n ${Math.abs(openingMoney)} q\u0131z\u0131l t\u0259zminat v\u0259 ${Math.abs(openingLand)}% torpaq t\u0259l\u0259b edirik.` : `${p.summitCity} g\xF6r\xFC\u015F\xFCnd\u0259 \u0259dal\u0259tli s\xFClh\u0259 haz\u0131r\u0131q. Daha \xE7ox qan t\xF6k\xFClm\u0259m\u0259si \xFC\xE7\xFCn g\u0259lin raz\u0131l\u0131\u011Fa g\u0259l\u0259k.`;
    return {
      accepted: false,
      mood: leverage > 0.2 ? "conciliatory" : leverage < -0.2 ? "firm" : "calm",
      message: openingMsg,
      counterMoneyM: openingMoney,
      counterLandPct: openingLand,
      source: "simulation"
    };
  }
  const moneyTolerance = ecoScale * 0.35 + p.round * ecoScale * 0.08;
  const landTolerance = 6 + p.round * 2.5;
  const moneyGap = p.proposedMoneyM - fairMoney;
  const landGap = p.proposedLandPct - fairLand;
  const tooGreedyMoney = moneyGap > moneyTolerance;
  const tooGreedyLand = landGap > landTolerance;
  if (!tooGreedyMoney && !tooGreedyLand) {
    return {
      accepted: true,
      mood: "conciliatory",
      message: `\u015E\u0259rtl\u0259riniz ${p.summitCity} divan\u0131nda m\u0259qbul say\u0131ld\u0131. ${p.enemyCountry} namin\u0259 s\xFClh f\u0259rman\u0131n\u0131 m\xF6h\xFCrl\u0259m\u0259y\u0259 haz\u0131r\u0131q.`,
      counterMoneyM: Math.round(p.proposedMoneyM),
      counterLandPct: Math.round(p.proposedLandPct),
      source: "simulation"
    };
  }
  const concedeFactor = clamp(0.28 + p.round * 0.14, 0.28, 0.72);
  const nextCounterMoney = Math.round(
    fairMoney + (p.proposedMoneyM - fairMoney) * (tooGreedyMoney ? concedeFactor * 0.5 : 0.7)
  );
  const nextCounterLand = Math.round(
    clamp(
      fairLand + (p.proposedLandPct - fairLand) * (tooGreedyLand ? concedeFactor * 0.45 : 0.75),
      -Math.max(0, p.maxEnemyClaimPct),
      Math.max(0, p.maxPlayerClaimPct)
    )
  );
  const isAngry = moneyGap > ecoScale * 0.85 || landGap > 18;
  const reply = isAngry ? `Bu t\u0259l\u0259bl\u0259r \xE7ox a\u011F\u0131rd\u0131r, ${p.enemyCountry} taxt\u0131 bunu q\u0259bul ed\u0259 bilm\u0259z! Daha \u0259dal\u0259tli t\u0259klif verin: ${Math.abs(nextCounterMoney)} q\u0131z\u0131l ${nextCounterMoney >= 0 ? "x\u0259rac" : "sizd\u0259n t\u0259zminat"} v\u0259 ${Math.abs(nextCounterLand)}% torpaq.` : `T\u0259klifiniz h\u0259l\u0259 a\u011F\u0131r g\xF6r\xFCn\xFCr. G\u0259lin ortaq q\u0259rara g\u0259l\u0259k: ${nextCounterMoney >= 0 ? `biz ${nextCounterMoney} q\u0131z\u0131l ver\u0259k` : `siz ${Math.abs(nextCounterMoney)} q\u0131z\u0131l \xF6d\u0259yin`} v\u0259 ${nextCounterLand >= 0 ? `${nextCounterLand}% torpaq siz\u0259 ke\xE7sin` : `${Math.abs(nextCounterLand)}% torpaq biz\u0259 qals\u0131n`}.`;
  return {
    accepted: false,
    mood: isAngry ? "angry" : "firm",
    message: reply,
    counterMoneyM: nextCounterMoney,
    counterLandPct: nextCounterLand,
    source: "simulation"
  };
}
async function handleNegotiatePeace(req, res) {
  const body = req.body;
  if (!body || !body.enemyCountry || !body.playerCountry || !body.summitCity) {
    res.status(400).json({ error: "Invalid negotiation payload" });
    return;
  }
  const payload = {
    mode: body.mode === "opening" ? "opening" : "counter",
    summitCity: String(body.summitCity).slice(0, 60),
    playerCountry: String(body.playerCountry).slice(0, 80),
    enemyCountry: String(body.enemyCountry).slice(0, 80),
    enemyLeader: String(body.enemyLeader || body.enemyCountry).slice(0, 80),
    frontProgress: Number(body.frontProgress) || 0,
    playerPower: Number(body.playerPower) || 1,
    enemyPower: Number(body.enemyPower) || 1,
    maxPlayerClaimPct: Math.max(0, Math.min(65, Number(body.maxPlayerClaimPct) || 0)),
    maxEnemyClaimPct: Math.max(0, Math.min(65, Number(body.maxEnemyClaimPct) || 0)),
    proposedMoneyM: Number(body.proposedMoneyM) || 0,
    proposedLandPct: clamp(Number(body.proposedLandPct) || 0, -65, 65),
    round: clamp(Number(body.round) || 1, 1, 12),
    enemyEconomyM: Math.max(100, Number(body.enemyEconomyM) || 5e3),
    playerEconomyM: Math.max(100, Number(body.playerEconomyM) || 5e3)
  };
  const baseline = computeFallbackNegotiation(payload);
  if (!ai) {
    res.json(baseline);
    return;
  }
  try {
    const prompt = [
      `S\u0259n 1400-c\xFC il Orta \u018Fsrl\u0259r strategiya oyununda "${payload.enemyCountry}" d\xF6vl\u0259tinin h\xF6kmdar\u0131 (${payload.enemyLeader}) rolundasan.`,
      `"${payload.summitCity}" \u015F\u0259h\u0259rind\u0259 "${payload.playerCountry}" il\u0259 at\u0259\u015Fk\u0259s v\u0259 s\xFClh divan\u0131 gedir.`,
      `C\u0259bh\u0259: ${payload.frontProgress.toFixed(1)}% (m\xFCsb\u0259t = qar\u015F\u0131 t\u0259r\u0259f ir\u0259lid\u0259dir, m\u0259nfi = s\u0259n ir\u0259lid\u0259s\u0259n).`,
      `Qo\u015Fun g\xFCc\xFC: r\u0259qib=${Math.round(payload.playerPower)}, s\u0259n=${Math.round(payload.enemyPower)}.`,
      `M\u0259rh\u0259l\u0259: ${payload.mode === "opening" ? "\u0130lk t\u0259klif" : `Raund ${payload.round}`}.`,
      `T\u0259l\u0259b: t\u0259zminat=${payload.proposedMoneyM} q\u0131z\u0131l, torpaq=${payload.proposedLandPct}%.`,
      `Baza hesab\u0131: accepted=${baseline.accepted}, counterMoneyM=${baseline.counterMoneyM}, counterLandPct=${baseline.counterLandPct}.`,
      `Orta \u018Fsrl\u0259r h\xF6kmdar\u0131 \xFCslubunda \xE7ox q\u0131sa (1 c\xFCml\u0259), s\u0259lis Az\u0259rbaycan dilind\u0259 cavab yaz v\u0259 JSON qaytar.`
    ].join("\n");
    const interactionPromise = ai.interactions.create({
      model: "gemini-helium",
      input: prompt,
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            accepted: { type: "boolean" },
            mood: { type: "string", enum: ["calm", "firm", "angry", "conciliatory"] },
            message: { type: "string" },
            counterMoneyM: { type: "number" },
            counterLandPct: { type: "number" }
          },
          required: ["accepted", "mood", "message", "counterMoneyM", "counterLandPct"]
        }
      }
    });
    let timeoutId;
    const timeoutPromise = new Promise((_, reject) => {
      timeoutId = setTimeout(() => reject(new Error("Negotiate AI timeout")), 1400);
    });
    const interaction = await Promise.race([interactionPromise, timeoutPromise]);
    if (timeoutId) clearTimeout(timeoutId);
    const rawText = interaction.output_text;
    if (!rawText) {
      res.json(baseline);
      return;
    }
    const parsed = JSON.parse(rawText);
    const counterMoney = Number.isFinite(parsed.counterMoneyM) ? Math.round(clamp(Number(parsed.counterMoneyM), -5e4, 5e4)) : baseline.counterMoneyM;
    const counterLand = Number.isFinite(parsed.counterLandPct) ? Math.round(
      clamp(
        Number(parsed.counterLandPct),
        -payload.maxEnemyClaimPct,
        payload.maxPlayerClaimPct
      )
    ) : baseline.counterLandPct;
    const validMood = parsed.mood === "calm" || parsed.mood === "firm" || parsed.mood === "angry" || parsed.mood === "conciliatory" ? parsed.mood : baseline.mood;
    res.json({
      accepted: payload.mode === "opening" ? false : Boolean(parsed.accepted ?? baseline.accepted),
      mood: validMood,
      message: typeof parsed.message === "string" && parsed.message.trim().length > 4 ? parsed.message.trim() : baseline.message,
      counterMoneyM: counterMoney,
      counterLandPct: counterLand,
      source: "ai"
    });
  } catch (err) {
    console.warn("Gemini negotiate fallback:", err instanceof Error ? err.message : err);
    res.json(baseline);
  }
}
var rooms = /* @__PURE__ */ new Map();
var socketMeta = /* @__PURE__ */ new WeakMap();
var activeWss = null;
var ROOMS_DATA_DIR = path.resolve(__dirname, "data");
var ROOMS_DATA_FILE = path.join(ROOMS_DATA_DIR, "mp_rooms.json");
var saveRoomsTimer = null;
function serializeRoomForDisk(room) {
  return {
    code: room.code,
    serverName: room.serverName,
    hostId: room.hostId,
    hostName: room.hostName,
    phase: room.phase,
    isPublished: room.isPublished,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    lastActiveAt: room.lastActiveAt,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      countryKey: p.countryKey,
      countryName: p.countryName,
      economy: p.economy,
      welfare: p.welfare,
      power: p.power,
      shipsLevel: p.shipsLevel
    })),
    wars: room.wars,
    occupiedTerritories: room.occupiedTerritories,
    peaceOffers: room.peaceOffers,
    expeditions: room.expeditions,
    discoveredZones: room.discoveredZones,
    events: room.events
  };
}
function flushRoomsToDisk() {
  try {
    if (!fs.existsSync(ROOMS_DATA_DIR)) {
      fs.mkdirSync(ROOMS_DATA_DIR, { recursive: true });
    }
    const payload = JSON.stringify(
      Array.from(rooms.values()).map(serializeRoomForDisk)
    );
    const tmpFile = `${ROOMS_DATA_FILE}.tmp`;
    fs.writeFileSync(tmpFile, payload, "utf-8");
    fs.renameSync(tmpFile, ROOMS_DATA_FILE);
  } catch (err) {
    console.warn("Failed to persist MP rooms:", err instanceof Error ? err.message : err);
  }
}
function scheduleSaveRooms() {
  if (saveRoomsTimer) return;
  saveRoomsTimer = setTimeout(() => {
    saveRoomsTimer = null;
    flushRoomsToDisk();
  }, 600);
}
function loadRoomsFromDisk() {
  try {
    if (!fs.existsSync(ROOMS_DATA_FILE)) return;
    const raw = fs.readFileSync(ROOMS_DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return;
    for (const item of parsed) {
      if (!item || typeof item.code !== "string") continue;
      const players = /* @__PURE__ */ new Map();
      if (Array.isArray(item.players)) {
        for (const p of item.players) {
          if (!p || typeof p.id !== "string") continue;
          players.set(p.id, {
            id: p.id,
            name: String(p.name || "H\xF6kmdar").slice(0, 24),
            countryKey: p.countryKey ?? null,
            countryName: p.countryName ?? null,
            economy: Number(p.economy) || 0,
            welfare: Number(p.welfare) || 65,
            power: Number(p.power) || 0,
            shipsLevel: Number(p.shipsLevel) || 0,
            online: false,
            ws: null
          });
        }
      }
      rooms.set(item.code, {
        code: item.code,
        serverName: String(item.serverName || `Server ${item.code}`).slice(0, 48),
        hostId: String(item.hostId || ""),
        hostName: String(item.hostName || "H\xF6kmdar").slice(0, 32),
        phase: item.phase === "playing" ? "playing" : "lobby",
        isPublished: Boolean(item.isPublished ?? true),
        players,
        wars: Array.isArray(item.wars) ? item.wars : [],
        occupiedTerritories: Array.isArray(item.occupiedTerritories) ? item.occupiedTerritories : [],
        peaceOffers: Array.isArray(item.peaceOffers) ? item.peaceOffers : [],
        expeditions: Array.isArray(item.expeditions) ? item.expeditions : [],
        discoveredZones: Array.isArray(item.discoveredZones) ? item.discoveredZones : [],
        events: Array.isArray(item.events) ? item.events : [],
        createdAt: Number(item.createdAt) || Date.now(),
        updatedAt: Number(item.updatedAt) || Date.now(),
        lastActiveAt: Number(item.lastActiveAt) || Date.now()
      });
    }
    if (rooms.size > 0) {
      console.log(`Loaded ${rooms.size} persistent multiplayer server(s) from disk.`);
    }
  } catch (err) {
    console.warn("Failed to load MP rooms from disk:", err instanceof Error ? err.message : err);
  }
}
loadRoomsFromDisk();
process.on("SIGINT", () => {
  flushRoomsToDisk();
  process.exit(0);
});
process.on("SIGTERM", () => {
  flushRoomsToDisk();
  process.exit(0);
});
function buildDirectoryEntry(room) {
  const playersArr = Array.from(room.players.values());
  return {
    code: room.code,
    serverName: room.serverName,
    hostId: room.hostId,
    hostName: room.hostName,
    phase: room.phase,
    isPublished: room.isPublished,
    playerCount: playersArr.length,
    onlineCount: playersArr.filter((p) => p.online).length,
    memberIds: playersArr.map((p) => p.id),
    countries: playersArr.filter((p) => p.countryKey && p.countryName).map((p) => ({ key: p.countryKey, name: p.countryName })),
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    lastActiveAt: room.lastActiveAt
  };
}
function getPublishedDirectory(playerId) {
  return Array.from(rooms.values()).filter((r) => r.isPublished || (playerId ? r.players.has(playerId) : false)).sort((a, b) => b.lastActiveAt - a.lastActiveAt).slice(0, 40).map(buildDirectoryEntry);
}
function broadcastDirectory() {
  if (!activeWss) return;
  const entries = getPublishedDirectory(null);
  const payload = JSON.stringify({ type: "rooms:directory", rooms: entries });
  for (const client of activeWss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      try {
        client.send(payload);
      } catch {
      }
    }
  }
}
function generateRoomCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let attempt = 0; attempt < 20; attempt += 1) {
    code = "";
    for (let i = 0; i < 5; i += 1) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `R${Date.now().toString(36).slice(-4).toUpperCase()}`;
}
function addRoomEvent(room, text, kind) {
  room.events.push({
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    text,
    kind,
    at: Date.now()
  });
  if (room.events.length > 14) {
    room.events = room.events.slice(-14);
  }
  room.updatedAt = Date.now();
}
function serializeRoom(room) {
  return {
    code: room.code,
    serverName: room.serverName,
    hostId: room.hostId,
    hostName: room.hostName,
    phase: room.phase,
    isPublished: room.isPublished,
    createdAt: room.createdAt,
    updatedAt: room.updatedAt,
    players: Array.from(room.players.values()).map((p) => ({
      id: p.id,
      name: p.name,
      countryKey: p.countryKey,
      countryName: p.countryName,
      economy: p.economy,
      welfare: p.welfare,
      power: p.power,
      shipsLevel: p.shipsLevel,
      online: p.online
    })),
    wars: room.wars,
    occupiedTerritories: room.occupiedTerritories,
    peaceOffers: room.peaceOffers,
    expeditions: room.expeditions,
    discoveredZones: room.discoveredZones,
    events: room.events
  };
}
function sendJson(ws, payload) {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
  }
}
function broadcastRoom(room, extra) {
  room.updatedAt = Date.now();
  const snapshot = serializeRoom(room);
  for (const player of room.players.values()) {
    if (!player.ws || player.ws.readyState !== WebSocket.OPEN) continue;
    sendJson(player.ws, { type: "room:state", room: snapshot });
    if (extra) sendJson(player.ws, extra);
  }
  scheduleSaveRooms();
  broadcastDirectory();
}
function cleanupPlayerFromRoom(ws) {
  const meta = socketMeta.get(ws);
  if (!meta?.roomCode || !meta.playerId) return;
  const room = rooms.get(meta.roomCode);
  if (!room) return;
  const player = room.players.get(meta.playerId);
  if (!player || player.ws !== ws) return;
  player.online = false;
  player.ws = null;
  room.updatedAt = Date.now();
  if (room.hostId === player.id) {
    const nextOnline = Array.from(room.players.values()).find((p) => p.online);
    if (nextOnline) room.hostId = nextOnline.id;
  }
  broadcastRoom(room);
}
setInterval(() => {
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.expeditions.length === 0) continue;
    const done = room.expeditions.filter((ex) => now >= ex.endsAt);
    if (done.length === 0) continue;
    room.expeditions = room.expeditions.filter((ex) => now < ex.endsAt);
    for (const ex of done) {
      const zone = {
        id: `dz_${ex.id}`,
        ownerPlayerId: ex.playerId,
        ownerCountryKey: ex.countryKey,
        ownerCountryName: ex.countryName,
        color: ex.color,
        x: ex.targetX,
        y: ex.targetY,
        discoveredAt: now
      };
      room.discoveredZones.push(zone);
      addRoomEvent(room, `${ex.countryName} yeni torpaq k\u0259\u015Ff etdi!`, "explore");
      broadcastRoom(room, { type: "expedition:completed", zone });
    }
  }
}, 5e3);
function setupMultiplayerWs(server) {
  const wss = new WebSocketServer({ server, path: "/ws" });
  activeWss = wss;
  wss.on("connection", (ws) => {
    socketMeta.set(ws, { roomCode: null, playerId: null });
    ws.on("message", (raw) => {
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }
      const type = String(msg.type || "");
      if (type === "room:list") {
        const pid = typeof msg.playerId === "string" ? msg.playerId : null;
        sendJson(ws, { type: "rooms:directory", rooms: getPublishedDirectory(pid) });
        return;
      }
      if (type === "room:create") {
        const playerId = String(msg.playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`).slice(0, 64);
        const name = String(msg.name || "H\xF6kmdar").trim().slice(0, 24) || "H\xF6kmdar";
        const serverName = String(msg.serverName || `${name} s\u0259lt\u0259n\u0259ti`).trim().slice(0, 48) || `${name} s\u0259lt\u0259n\u0259ti`;
        const code = generateRoomCode();
        const now = Date.now();
        const player2 = {
          id: playerId,
          name,
          countryKey: null,
          countryName: null,
          economy: 0,
          welfare: 65,
          power: 0,
          shipsLevel: 0,
          online: true,
          ws
        };
        const room2 = {
          code,
          serverName,
          hostId: playerId,
          hostName: name,
          phase: "lobby",
          isPublished: true,
          // Published immediately in Find Room upon entry!
          players: /* @__PURE__ */ new Map([[playerId, player2]]),
          wars: [],
          occupiedTerritories: [],
          peaceOffers: [],
          expeditions: [],
          discoveredZones: [],
          events: [],
          createdAt: now,
          updatedAt: now,
          lastActiveAt: now
        };
        addRoomEvent(room2, `${name} serveri yaratd\u0131 v\u0259 Find Room-da yay\u0131mlad\u0131 (${code})`, "info");
        rooms.set(code, room2);
        socketMeta.set(ws, { roomCode: code, playerId });
        scheduleSaveRooms();
        broadcastDirectory();
        sendJson(ws, { type: "room:joined", roomCode: code, playerId, room: serializeRoom(room2) });
        return;
      }
      if (type === "room:join") {
        const code = String(msg.code || "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8);
        const playerId = String(msg.playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`).slice(0, 64);
        const name = String(msg.name || "H\xF6kmdar").trim().slice(0, 24) || "H\xF6kmdar";
        const restoreMeta = msg.restoreMeta && typeof msg.restoreMeta === "object" ? msg.restoreMeta : null;
        let room2 = rooms.get(code);
        const now = Date.now();
        if (!room2) {
          if (restoreMeta && code.length >= 4) {
            const restoredName = String(restoreMeta.serverName || `${name} s\u0259lt\u0259n\u0259ti`).trim().slice(0, 48) || `Server ${code}`;
            const restoredHost = String(restoreMeta.hostName || name).trim().slice(0, 32) || name;
            room2 = {
              code,
              serverName: restoredName,
              hostId: playerId,
              hostName: restoredHost,
              phase: "playing",
              isPublished: true,
              players: /* @__PURE__ */ new Map(),
              wars: [],
              occupiedTerritories: [],
              peaceOffers: [],
              expeditions: [],
              discoveredZones: [],
              events: [],
              createdAt: now,
              updatedAt: now,
              lastActiveAt: now
            };
            addRoomEvent(room2, `${name} serveri b\u0259rpa etdi v\u0259 Find Room-da yay\u0131mlad\u0131`, "info");
            rooms.set(code, room2);
          } else {
            sendJson(ws, { type: "room:error", message: `"${code}" kodlu server tap\u0131lmad\u0131.` });
            return;
          }
        }
        const existing = room2.players.get(playerId);
        if (existing) {
          existing.online = true;
          existing.ws = ws;
          if (name) existing.name = name;
          if (restoreMeta && !existing.countryKey && typeof restoreMeta.countryKey === "string") {
            existing.countryKey = restoreMeta.countryKey.slice(0, 40);
            existing.countryName = String(restoreMeta.countryName || existing.countryKey).slice(0, 80);
          }
        } else {
          if (room2.players.size >= 8) {
            sendJson(ws, { type: "room:error", message: "Otaq doludur (maksimum 8 oyun\xE7u)." });
            return;
          }
          room2.players.set(playerId, {
            id: playerId,
            name,
            countryKey: restoreMeta && typeof restoreMeta.countryKey === "string" ? restoreMeta.countryKey.slice(0, 40) : null,
            countryName: restoreMeta && typeof restoreMeta.countryName === "string" ? restoreMeta.countryName.slice(0, 80) : null,
            economy: Math.max(0, Number(restoreMeta?.economy) || 0),
            welfare: clamp(Number(restoreMeta?.welfare) || 65, 0, 100),
            power: Math.max(0, Number(restoreMeta?.power) || 0),
            shipsLevel: Math.round(clamp(Number(restoreMeta?.shipsLevel) || 0, 0, 15)),
            online: true,
            ws
          });
          addRoomEvent(room2, `${name} server\u0259 qo\u015Fuldu`, "info");
        }
        room2.isPublished = true;
        room2.lastActiveAt = now;
        socketMeta.set(ws, { roomCode: code, playerId });
        sendJson(ws, { type: "room:joined", roomCode: code, playerId, room: serializeRoom(room2) });
        broadcastRoom(room2);
        return;
      }
      const meta = socketMeta.get(ws);
      if (!meta?.roomCode || !meta.playerId) return;
      const room = rooms.get(meta.roomCode);
      if (!room) return;
      const player = room.players.get(meta.playerId);
      if (!player) return;
      if (type === "room:leave") {
        const deleteIfEmpty = Boolean(msg.deleteRoom);
        if (deleteIfEmpty && room.hostId === player.id) {
          socketMeta.set(ws, { roomCode: null, playerId: null });
          rooms.delete(room.code);
          scheduleSaveRooms();
          broadcastDirectory();
          sendJson(ws, { type: "room:left" });
          return;
        }
        player.online = false;
        player.ws = null;
        room.lastActiveAt = Date.now();
        socketMeta.set(ws, { roomCode: null, playerId: null });
        addRoomEvent(room, `${player.name} oyundan ayr\u0131ld\u0131 (ir\u0259lil\u0259yi\u015F saxlan\u0131ld\u0131)`, "info");
        broadcastRoom(room);
        sendJson(ws, { type: "room:left" });
        return;
      }
      if (type === "room:select_country") {
        const countryKey = String(msg.countryKey || "").slice(0, 40);
        const countryName = String(msg.countryName || countryKey).slice(0, 80);
        const economy = Math.max(0, Number(msg.economy) || 0);
        const welfare = clamp(Number(msg.welfare) || 60, 0, 100);
        const power = Math.max(0, Number(msg.power) || 0);
        if (!countryKey) return;
        const takenBy = Array.from(room.players.values()).find(
          (p) => p.id !== player.id && p.countryKey === countryKey
        );
        if (takenBy) {
          sendJson(ws, {
            type: "room:error",
            message: `Bu d\xF6vl\u0259ti art\u0131q ${takenBy.name} se\xE7ib.`
          });
          return;
        }
        player.countryKey = countryKey;
        player.countryName = countryName;
        player.economy = economy;
        player.welfare = welfare;
        player.power = power;
        addRoomEvent(room, `${player.name} \u2014 ${countryName} d\xF6vl\u0259tini se\xE7di`, "info");
        broadcastRoom(room);
        return;
      }
      if (type === "room:start") {
        room.phase = "playing";
        room.isPublished = true;
        room.lastActiveAt = Date.now();
        addRoomEvent(room, "Server aktivdir v\u0259 Find Room-da yay\u0131mlan\u0131r!", "info");
        broadcastRoom(room);
        return;
      }
      if (type === "player:stats") {
        player.economy = Math.max(0, Number(msg.economy) || player.economy);
        player.welfare = clamp(Number(msg.welfare) || player.welfare, 0, 100);
        player.power = Math.max(0, Number(msg.power) || player.power);
        if (typeof msg.shipsLevel === "number") {
          player.shipsLevel = Math.round(clamp(msg.shipsLevel, 0, 15));
        }
        room.updatedAt = Date.now();
        broadcastRoom(room);
        return;
      }
      if (type === "expedition:start") {
        if (!player.countryKey || !player.countryName) return;
        const shipsLevel = Math.round(
          clamp(Number(msg.shipsLevel) || player.shipsLevel || 0, 0, 15)
        );
        if (shipsLevel < 1) {
          sendJson(ws, {
            type: "room:error",
            message: "Donanma g\xF6nd\u0259rm\u0259k \xFC\xE7\xFCn G\u0259mi v\u0259 k\u0259\u015Ffiyyat yat\u0131r\u0131m\u0131 \u0259n az\u0131 S\u0259v. 1 olmal\u0131d\u0131r."
          });
          return;
        }
        player.shipsLevel = shipsLevel;
        const startX = clamp(Number(msg.startX) || 720, 0, 1440);
        const startY = clamp(Number(msg.startY) || 395, 0, 790);
        const targetX = clamp(Number(msg.targetX) || 720, 0, 1440);
        const targetY = clamp(Number(msg.targetY) || 395, 0, 790);
        const color = String(msg.color || "#c28b38").slice(0, 24);
        const dup = room.expeditions.some(
          (ex) => ex.playerId === player.id && Math.hypot(ex.targetX - targetX, ex.targetY - targetY) < 18
        );
        if (dup) return;
        const durationMin = Math.max(30, 240 - (shipsLevel - 1) * 15);
        const startedAt = Date.now();
        const expedition = {
          id: `exp_${startedAt}_${Math.random().toString(36).slice(2, 6)}`,
          playerId: player.id,
          countryKey: player.countryKey,
          countryName: player.countryName,
          color,
          startX,
          startY,
          targetX,
          targetY,
          shipsLevel,
          startedAt,
          endsAt: startedAt + durationMin * 60 * 1e3
        };
        room.expeditions.push(expedition);
        addRoomEvent(
          room,
          `${player.countryName} k\u0259\u015Ffiyyat donanmas\u0131 g\xF6nd\u0259rdi (${durationMin >= 60 ? `${Math.floor(durationMin / 60)} saat ${durationMin % 60 > 0 ? `${durationMin % 60} d\u0259q` : ""}`.trim() : `${durationMin} d\u0259q`}).`,
          "explore"
        );
        broadcastRoom(room, { type: "expedition:started", expedition });
        return;
      }
      if (type === "war:declare") {
        if (!player.countryKey) return;
        const targetKey = String(msg.targetKey || "").slice(0, 40);
        const isNeighbor = Boolean(msg.isNeighbor);
        if (!targetKey || targetKey === player.countryKey) return;
        const targetPlayer = Array.from(room.players.values()).find((p) => p.countryKey === targetKey);
        if (!targetPlayer) return;
        const already = room.wars.find(
          (w) => w.attackerKey === player.countryKey && w.defenderKey === targetKey || w.attackerKey === targetKey && w.defenderKey === player.countryKey
        );
        if (already) return;
        const war = {
          id: `mpwar_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          attackerKey: player.countryKey,
          defenderKey: targetKey,
          attackerId: player.id,
          defenderId: targetPlayer.id,
          isNeighbor,
          frontProgress: 0,
          startedAt: Date.now()
        };
        room.wars.push(war);
        addRoomEvent(
          room,
          `${player.countryName ?? player.name} \u2192 ${targetPlayer.countryName ?? targetPlayer.name} d\xF6vl\u0259tin\u0259 m\xFCharib\u0259 elan etdi!`,
          "war"
        );
        broadcastRoom(room, { type: "war:declared", war });
        return;
      }
      if (type === "war:attack") {
        const warId = String(msg.warId || "");
        const powerBoost = clamp(Number(msg.delta) || 3, 1, 10);
        const war = room.wars.find((w) => w.id === warId);
        if (!war) return;
        if (war.attackerId !== player.id && war.defenderId !== player.id) return;
        const isAtk = war.attackerId === player.id;
        const enemy = room.players.get(isAtk ? war.defenderId : war.attackerId);
        const ratio = clamp((player.power || 100) / Math.max(100, enemy?.power || 100), 0.55, 2);
        const swing = Math.round(powerBoost * ratio * 10) / 10;
        war.frontProgress = clamp(
          Math.round((war.frontProgress + (isAtk ? swing : -swing)) * 10) / 10,
          -65,
          65
        );
        addRoomEvent(
          room,
          `${player.countryName ?? player.name} h\xFCcum etdi (+${swing.toFixed(1)}% c\u0259bh\u0259).`,
          "attack"
        );
        broadcastRoom(room, { type: "war:attacked", warId: war.id, byId: player.id, swing });
        return;
      }
      if (type === "peace:offer") {
        const warId = String(msg.warId || "");
        const war = room.wars.find((w) => w.id === warId);
        if (!war || !player.countryKey) return;
        if (war.attackerId !== player.id && war.defenderId !== player.id) return;
        const toPlayerId = war.attackerId === player.id ? war.defenderId : war.attackerId;
        const toPlayer = room.players.get(toPlayerId);
        if (!toPlayer || !toPlayer.countryKey) return;
        room.peaceOffers = room.peaceOffers.filter(
          (o) => !(o.warId === warId && o.fromPlayerId === player.id)
        );
        const offer = {
          id: `po_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          warId,
          fromPlayerId: player.id,
          fromCountryKey: player.countryKey,
          toPlayerId: toPlayer.id,
          toCountryKey: toPlayer.countryKey,
          moneyM: Math.round(clamp(Number(msg.moneyM) || 0, -5e4, 5e4)),
          landPct: Math.round(clamp(Number(msg.landPct) || 0, -65, 65)),
          createdAt: Date.now()
        };
        room.peaceOffers.push(offer);
        addRoomEvent(
          room,
          `${player.countryName ?? player.name} \u2192 ${toPlayer.countryName ?? toPlayer.name} s\xFClh t\u0259klifi g\xF6nd\u0259rdi.`,
          "peace"
        );
        broadcastRoom(room, { type: "peace:received", offer });
        return;
      }
      if (type === "peace:respond") {
        const offerId = String(msg.offerId || "");
        const accept = Boolean(msg.accept);
        const offerIdx = room.peaceOffers.findIndex((o) => o.id === offerId);
        if (offerIdx === -1) return;
        const offer = room.peaceOffers[offerIdx];
        if (offer.toPlayerId !== player.id) return;
        room.peaceOffers.splice(offerIdx, 1);
        const fromPlayer = room.players.get(offer.fromPlayerId);
        if (!accept) {
          addRoomEvent(
            room,
            `${player.countryName ?? player.name} s\xFClh t\u0259klifini r\u0259dd etdi.`,
            "info"
          );
          broadcastRoom(room);
          return;
        }
        room.wars = room.wars.filter((w) => w.id !== offer.warId);
        room.peaceOffers = room.peaceOffers.filter((o) => o.warId !== offer.warId);
        if (offer.landPct !== 0 && fromPlayer?.countryKey && player.countryKey) {
          const winnerKey = offer.landPct > 0 ? fromPlayer.countryKey : player.countryKey;
          const loserKey = offer.landPct > 0 ? player.countryKey : fromPlayer.countryKey;
          const winnerColor = String(msg.winnerColor || "#c28b38");
          room.occupiedTerritories.push({
            loserKey,
            winnerKey,
            winnerColor,
            since: Date.now(),
            capturePct: Math.min(65, Math.abs(offer.landPct))
          });
        }
        addRoomEvent(
          room,
          `${fromPlayer?.countryName ?? "T\u0259r\u0259f"} v\u0259 ${player.countryName ?? "t\u0259r\u0259f"} aras\u0131nda s\xFClh imzaland\u0131!`,
          "peace"
        );
        broadcastRoom(room, { type: "peace:signed", offer });
        return;
      }
    });
    ws.on("close", () => cleanupPlayerFromRoom(ws));
    ws.on("error", () => cleanupPlayerFromRoom(ws));
  });
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));
  app.use("/api", (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
    } else {
      res.setHeader("Access-Control-Allow-Origin", "*");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    next();
  });
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, aiReady: Boolean(ai), mpRooms: rooms.size });
  });
  app.get("/api/rooms", (req, res) => {
    const pid = typeof req.query.playerId === "string" ? req.query.playerId : null;
    res.json({ rooms: getPublishedDirectory(pid) });
  });
  app.post("/api/negotiate-peace", handleNegotiatePeace);
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(path.join(distDir, "index.html"));
      });
    }
  }
  const server = http.createServer(app);
  setupMultiplayerWs(server);
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`S\u0259rk\u0259rd\u0259 1400 server (HTTP + WS /ws) running on http://localhost:${PORT}`);
  });
}
startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
