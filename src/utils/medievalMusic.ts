// Procedural soft medieval ambient music engine (D Dorian mode)
// Uses Web Audio API: gentle bowed fifth drone + plucked lute/harp notes + warm convolution reverb.

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let droneGain: GainNode | null = null;
let melodyTimer: number | null = null;
let isStarted = false;
let isMuted = false;
let musicVolume = 0.65; // 0..1 user preference

const MAX_GAIN = 0.22; // Soft ambient ceiling so music never overwhelms

function getEffectiveGain(): number {
  return isMuted ? 0 : Math.max(0, Math.min(1, musicVolume)) * MAX_GAIN;
}

// D Dorian scale frequencies across two gentle registers (Hz)
const LUTE_SCALE = [
  146.83, // D3
  164.81, // E3
  174.61, // F3
  196.0,  // G3
  220.0,  // A3
  246.94, // B3
  261.63, // C4
  293.66, // D4
  329.63, // E4
  349.23, // F4
  392.0,  // G4
  440.0,  // A4
];

const PHRASES: number[][] = [
  [0, 4, 7, 6, 4, 3, 2, 0],
  [4, 7, 9, 8, 7, 4, 3, 4],
  [0, 2, 4, 5, 4, 2, 1, 0],
  [7, 6, 4, 7, 10, 9, 7, 4],
  [4, 3, 2, 0, 2, 4, 6, 7],
  [7, 9, 11, 9, 8, 7, 6, 7],
];

let phraseIdx = 0;
let noteIdx = 0;

function createReverbImpulse(ctx: AudioContext, seconds = 2.6, decay = 2.2): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch += 1) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, decay);
      channelData[i] = (Math.random() * 2 - 1) * env * 0.45;
    }
  }
  return impulse;
}

function playLuteNote(freq: number, volume = 0.22, duration = 2.4) {
  if (!audioCtx || !masterGain || isMuted || musicVolume <= 0.001) return;
  const now = audioCtx.currentTime;

  const osc1 = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();

  osc1.type = 'triangle';
  osc2.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  osc2.frequency.setValueAtTime(freq * 2, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(freq * 5.2, now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.4), now + duration * 0.65);
  filter.Q.value = 1.2;

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.025);
  gain.gain.exponentialRampToValueAtTime(volume * 0.35, now + 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  const osc2Gain = audioCtx.createGain();
  osc2Gain.gain.value = 0.18;

  osc1.connect(filter);
  osc2.connect(osc2Gain);
  osc2Gain.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);

  osc1.start(now);
  osc2.start(now);
  osc1.stop(now + duration + 0.05);
  osc2.stop(now + duration + 0.05);
}

function scheduleNextNote() {
  if (!isStarted) return;
  const phrase = PHRASES[phraseIdx];
  const scaleIndex = phrase[noteIdx];
  const freq = LUTE_SCALE[scaleIndex];

  if (noteIdx === 0 && Math.random() > 0.35) {
    playLuteNote(LUTE_SCALE[0] * 0.5, 0.16, 4.2);
  }
  playLuteNote(freq, 0.16 + Math.random() * 0.06, 2.3 + Math.random() * 0.7);

  noteIdx += 1;
  let nextDelayMs = 1150 + Math.random() * 550;
  if (noteIdx >= phrase.length) {
    noteIdx = 0;
    phraseIdx = (phraseIdx + 1 + Math.floor(Math.random() * 2)) % PHRASES.length;
    nextDelayMs = 2600 + Math.random() * 1400;
  }

  melodyTimer = window.setTimeout(scheduleNextNote, nextDelayMs);
}

export function startMedievalMusic(initiallyMuted = false, initialVolume?: number) {
  isMuted = initiallyMuted;
  if (typeof initialVolume === 'number' && Number.isFinite(initialVolume)) {
    musicVolume = Math.max(0, Math.min(1, initialVolume));
  }
  if (isStarted) {
    if (audioCtx && audioCtx.state === 'suspended') {
      void audioCtx.resume().catch(() => {});
    }
    setMedievalMusicMuted(isMuted);
    return;
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    audioCtx = new AudioCtx();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = getEffectiveGain();

    const masterFilter = audioCtx.createBiquadFilter();
    masterFilter.type = 'lowpass';
    masterFilter.frequency.value = 1850;

    const convolver = audioCtx.createConvolver();
    convolver.buffer = createReverbImpulse(audioCtx, 2.8, 2.3);
    const reverbWet = audioCtx.createGain();
    reverbWet.gain.value = 0.42;

    masterGain.connect(masterFilter);
    masterFilter.connect(audioCtx.destination);
    masterFilter.connect(convolver);
    convolver.connect(reverbWet);
    reverbWet.connect(audioCtx.destination);

    droneGain = audioCtx.createGain();
    droneGain.gain.value = 0.0001;
    const droneFilter = audioCtx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 320;
    droneFilter.Q.value = 1.4;

    const drone1 = audioCtx.createOscillator();
    const drone2 = audioCtx.createOscillator();
    const drone3 = audioCtx.createOscillator();
    drone1.type = 'sawtooth';
    drone2.type = 'sawtooth';
    drone3.type = 'triangle';
    drone1.frequency.value = 73.42;
    drone2.frequency.value = 110.0;
    drone3.frequency.value = 146.83;

    const d2Gain = audioCtx.createGain();
    d2Gain.gain.value = 0.55;
    const d3Gain = audioCtx.createGain();
    d3Gain.gain.value = 0.28;

    const lfo = audioCtx.createOscillator();
    const lfoGain = audioCtx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 65;
    lfo.connect(lfoGain);
    lfoGain.connect(droneFilter.frequency);

    drone1.connect(droneFilter);
    drone2.connect(d2Gain);
    d2Gain.connect(droneFilter);
    drone3.connect(d3Gain);
    d3Gain.connect(droneFilter);
    droneFilter.connect(droneGain);
    droneGain.connect(masterGain);

    drone1.start();
    drone2.start();
    drone3.start();
    lfo.start();

    const now = audioCtx.currentTime;
    droneGain.gain.linearRampToValueAtTime(0.11, now + 3.5);

    isStarted = true;
    melodyTimer = window.setTimeout(scheduleNextNote, 800);
  } catch {
    // Web Audio not permitted or unsupported
  }
}

export function setMedievalMusicMuted(muted: boolean) {
  isMuted = muted;
  if (!audioCtx || !masterGain) return;
  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.linearRampToValueAtTime(getEffectiveGain(), now + 0.22);
  if (!muted && audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
}

export function setMedievalMusicVolume(volume: number) {
  musicVolume = Math.max(0, Math.min(1, volume));
  if (!audioCtx || !masterGain) return;
  const now = audioCtx.currentTime;
  masterGain.gain.cancelScheduledValues(now);
  masterGain.gain.linearRampToValueAtTime(getEffectiveGain(), now + 0.12);
}

export function stopMedievalMusic() {
  isStarted = false;
  if (melodyTimer !== null) {
    window.clearTimeout(melodyTimer);
    melodyTimer = null;
  }
  if (audioCtx) {
    void audioCtx.close().catch(() => {});
    audioCtx = null;
    masterGain = null;
    droneGain = null;
  }
}
