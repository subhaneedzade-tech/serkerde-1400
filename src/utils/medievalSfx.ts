// Zero-dependency procedural medieval sound effects engine (Web Audio API)
// Respects independent SFX mute and volume settings.

let ctx: AudioContext | null = null;
let sfxMuted = false;
let sfxVolume = 0.78; // 0..1

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined' || sfxMuted || sfxVolume <= 0.001) return null;
  if (!ctx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) ctx = new Ctor();
  }
  if (ctx && ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return ctx;
}

export function setSfxSettings(muted: boolean, volume: number) {
  sfxMuted = muted;
  sfxVolume = Math.max(0, Math.min(1, volume));
}

function createNoiseBuffer(audio: AudioContext, durationSec: number): AudioBuffer {
  const len = Math.floor(audio.sampleRate * durationSec);
  const buf = audio.createBuffer(1, len, audio.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  return buf;
}

/** Crisp steel sword unsheathe + metallic shimmer ring (played on war declaration) */
export function playSwordDraw() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.48;

  // 1. Sliding steel scrape via swept bandpass noise
  const noise = audio.createBufferSource();
  noise.buffer = createNoiseBuffer(audio, 0.55);
  const bp = audio.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.setValueAtTime(1400, now);
  bp.frequency.exponentialRampToValueAtTime(5200, now + 0.34);
  bp.Q.value = 5.5;
  const nGain = audio.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(vol * 0.85, now + 0.06);
  nGain.gain.exponentialRampToValueAtTime(vol * 0.25, now + 0.28);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
  noise.connect(bp);
  bp.connect(nGain);
  nGain.connect(audio.destination);
  noise.start(now);
  noise.stop(now + 0.55);

  // 2. Resonant metallic blade ring (inharmonic partials)
  const partials = [
    { f: 1720, g: 0.26, d: 0.65 },
    { f: 2890, g: 0.2, d: 0.58 },
    { f: 4160, g: 0.14, d: 0.42 },
  ];
  for (const p of partials) {
    const osc = audio.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.f * 0.96, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(p.f, now + 0.26);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, now + 0.14);
    g.gain.linearRampToValueAtTime(vol * p.g, now + 0.19);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14 + p.d);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(now + 0.14);
    osc.stop(now + 0.18 + p.d);
  }

  // 3. Subtle low war drum thump beneath the blade draw
  const thump = audio.createOscillator();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(118, now + 0.08);
  thump.frequency.exponentialRampToValueAtTime(48, now + 0.42);
  const tGain = audio.createGain();
  tGain.gain.setValueAtTime(0.0001, now + 0.08);
  tGain.gain.linearRampToValueAtTime(vol * 0.65, now + 0.11);
  tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
  thump.connect(tGain);
  tGain.connect(audio.destination);
  thump.start(now + 0.08);
  thump.stop(now + 0.48);
}

/** Medieval brass fanfare + drum accent (played on winning a war / favorable peace) */
export function playVictoryFanfare() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.34;

  // Noble D major triad rising horn call: D4 -> A4 -> D5 -> F#5
  const notes = [
    { f: 293.66, t: 0.0, d: 0.24, g: 0.65 },
    { f: 440.0, t: 0.18, d: 0.24, g: 0.72 },
    { f: 587.33, t: 0.36, d: 0.42, g: 0.85 },
    { f: 739.99, t: 0.62, d: 0.88, g: 0.78 },
    // Fifth harmony beneath final triumphant note
    { f: 440.0, t: 0.62, d: 0.88, g: 0.48 },
    { f: 293.66, t: 0.62, d: 0.92, g: 0.42 },
  ];

  for (const n of notes) {
    const osc = audio.createOscillator();
    const osc2 = audio.createOscillator();
    const lp = audio.createBiquadFilter();
    const g = audio.createGain();
    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    osc2.frequency.setValueAtTime(n.f * 1.003, now + n.t);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(n.f * 3.8, now + n.t);
    lp.frequency.exponentialRampToValueAtTime(n.f * 1.8, now + n.t + n.d);

    g.gain.setValueAtTime(0.0001, now + n.t);
    g.gain.linearRampToValueAtTime(vol * n.g * 0.55, now + n.t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);

    osc.connect(lp);
    osc2.connect(lp);
    lp.connect(g);
    g.connect(audio.destination);
    osc.start(now + n.t);
    osc2.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.04);
    osc2.stop(now + n.t + n.d + 0.04);
  }

  // Celebratory timpani hits
  [0, 0.36, 0.62].forEach((t, idx) => {
    const drum = audio.createOscillator();
    drum.type = 'sine';
    drum.frequency.setValueAtTime(idx === 2 ? 120 : 98, now + t);
    drum.frequency.exponentialRampToValueAtTime(52, now + t + 0.32);
    const dg = audio.createGain();
    dg.gain.setValueAtTime(0.0001, now + t);
    dg.gain.linearRampToValueAtTime(vol * 0.72, now + t + 0.015);
    dg.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.36);
    drum.connect(dg);
    dg.connect(audio.destination);
    drum.start(now + t);
    drum.stop(now + t + 0.38);
  });
}

/** Somber low medieval horn (played when losing territory or defeated) */
export function playDefeatHorn() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.32;

  const notes = [
    { f: 174.61, t: 0.0, d: 0.45 },
    { f: 146.83, t: 0.42, d: 0.55 },
    { f: 110.0, t: 0.9, d: 0.95 },
  ];
  for (const n of notes) {
    const osc = audio.createOscillator();
    const lp = audio.createBiquadFilter();
    const g = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    lp.type = 'lowpass';
    lp.frequency.value = 460;
    g.gain.setValueAtTime(0.0001, now + n.t);
    g.gain.linearRampToValueAtTime(vol * 0.58, now + n.t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
    osc.connect(lp);
    lp.connect(g);
    g.connect(audio.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.05);
  }
}

/** Serene medieval chime/harp chord (played on neutral peace or royal coronation) */
export function playPeaceChime() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.28;

  [293.66, 369.99, 440.0, 587.33].forEach((freq, idx) => {
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'triangle';
    const t = now + idx * 0.075;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.45, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 1.0);
  });
}

/** Black-powder cannon / bombard boom (played on siege cannon attack) */
export function playCannonBoom() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.45;

  const noise = audio.createBufferSource();
  noise.buffer = createNoiseBuffer(audio, 0.72);
  const lp = audio.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(620, now);
  lp.frequency.exponentialRampToValueAtTime(95, now + 0.62);
  const nGain = audio.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.linearRampToValueAtTime(vol, now + 0.015);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
  noise.connect(lp);
  lp.connect(nGain);
  nGain.connect(audio.destination);
  noise.start(now);
  noise.stop(now + 0.74);

  const sub = audio.createOscillator();
  sub.type = 'sine';
  sub.frequency.setValueAtTime(110, now);
  sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
  const sGain = audio.createGain();
  sGain.gain.setValueAtTime(0.0001, now);
  sGain.gain.linearRampToValueAtTime(vol * 0.9, now + 0.012);
  sGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  sub.connect(sGain);
  sGain.connect(audio.destination);
  sub.start(now);
  sub.stop(now + 0.52);
}

/** Cavalry gallop + brief rallying horn (played on cavalry/infantry charge or calling ally) */
export function playCavalryCharge() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.34;

  // Hoofbeats triplet pattern
  [0, 0.09, 0.17, 0.31, 0.4, 0.48].forEach((t) => {
    const osc = audio.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160 + Math.random() * 40, now + t);
    osc.frequency.exponentialRampToValueAtTime(68, now + t + 0.055);
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, now + t);
    g.gain.linearRampToValueAtTime(vol * 0.48, now + t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + t + 0.065);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(now + t);
    osc.stop(now + t + 0.075);
  });

  // Short brass horn call
  [
    { f: 293.66, t: 0.08, d: 0.22 },
    { f: 440.0, t: 0.26, d: 0.42 },
  ].forEach((n) => {
    const osc = audio.createOscillator();
    const lp = audio.createBiquadFilter();
    const g = audio.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(n.f, now + n.t);
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    g.gain.setValueAtTime(0.0001, now + n.t);
    g.gain.linearRampToValueAtTime(vol * 0.26, now + n.t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
    osc.connect(lp);
    lp.connect(g);
    g.connect(audio.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.04);
  });
}

/** Clinking gold coins cascade (played on trade, karvansara, building, or pact) */
export function playGoldCoins() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const vol = sfxVolume * 0.22;

  [1980, 2480, 2940, 2650].forEach((freq, idx) => {
    const osc = audio.createOscillator();
    const g = audio.createGain();
    osc.type = 'sine';
    const t = now + idx * 0.05;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol * 0.45, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    g.connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  });
}

/** Soft parchment / wooden tap (UI clicks) */
export function playUiTap() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.exponentialRampToValueAtTime(190, now + 0.055);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(sfxVolume * 0.16, now + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.08);
}

export function playResetChime() {
  const audio = getCtx();
  if (!audio) return;
  const now = audio.currentTime;
  const osc = audio.createOscillator();
  const g = audio.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(320, now);
  osc.frequency.exponentialRampToValueAtTime(196, now + 0.14);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(sfxVolume * 0.16, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
  osc.connect(g);
  g.connect(audio.destination);
  osc.start(now);
  osc.stop(now + 0.18);
}
