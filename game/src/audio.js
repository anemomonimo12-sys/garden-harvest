// Tiny synthesised sounds for Sunnypatch Garden: no audio files, every sound is
// an oscillator or filtered noise built with the Web Audio API at play time.
let context = null;
let muted = false;
let musicTimer = null;
const MELODY = [523, 659, 784, 659, 587, 659, 784, 1047];

/** Create (or resume) the audio context; call from a user gesture. */
export function ensureAudio() {
  if (typeof window === 'undefined') return null;
  if (!context) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

export function isMuted() {
  return muted;
}

/** Toggle sound and music; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  if (muted) stopMusic();
  else startMusic();
  return muted;
}

function tone(freq, start, duration, type, volume) {
  if (muted || !context) return;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, context.currentTime + start);
  gain.gain.setValueAtTime(0.0001, context.currentTime + start);
  gain.gain.exponentialRampToValueAtTime(volume, context.currentTime + start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + start + duration);
  osc.connect(gain).connect(context.destination);
  osc.start(context.currentTime + start);
  osc.stop(context.currentTime + start + duration + 0.05);
}

function noiseBurst(start, duration, volume) {
  if (muted || !context) return;
  const length = Math.max(1, Math.floor(context.sampleRate * duration));
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(context.destination);
  source.start(context.currentTime + start);
}

/** A soft thock for planting a seed. */
export function playPlant() {
  ensureAudio();
  tone(220, 0, 0.12, 'triangle', 0.25);
  tone(330, 0.05, 0.1, 'sine', 0.15);
}

/** A splash for pouring water. */
export function playWater() {
  ensureAudio();
  noiseBurst(0, 0.35, 0.3);
  tone(520, 0.05, 0.18, 'sine', 0.08);
}

/** A bright chime for a harvest. */
export function playHarvest() {
  ensureAudio();
  tone(784, 0, 0.15, 'sine', 0.22);
  tone(988, 0.08, 0.15, 'sine', 0.22);
  tone(1175, 0.16, 0.25, 'sine', 0.2);
}

/** A coin ding for a sale. */
export function playCoin() {
  ensureAudio();
  tone(1319, 0, 0.12, 'square', 0.08);
  tone(1760, 0.07, 0.2, 'square', 0.06);
}

/** A dull tap for a click that did nothing. */
export function playError() {
  ensureAudio();
  tone(160, 0, 0.12, 'sawtooth', 0.1);
}

/** A short rising phrase for a new day. */
export function playDayEnd() {
  ensureAudio();
  tone(392, 0, 0.14, 'triangle', 0.18);
  tone(523, 0.12, 0.14, 'triangle', 0.18);
  tone(659, 0.24, 0.22, 'triangle', 0.18);
}

/** A gentle plucked melody that loops quietly while the garden is open. */
export function startMusic() {
  if (muted || musicTimer !== null) return;
  ensureAudio();
  let step = 0;
  musicTimer = window.setInterval(() => {
    if (muted || !context) return;
    tone(MELODY[step % MELODY.length], 0, 0.5, 'sine', 0.05);
    step += 1;
  }, 620);
}

/** Stop the background melody. */
export function stopMusic() {
  if (musicTimer !== null) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
