import type { StickerKey } from '../types';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextCtor) return null;
  if (!audioCtx) audioCtx = new AudioContextCtor();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  endFreq: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(duration: number, filterFreq: number, gainPeak: number, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const bufferSize = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(filterFreq, now);
  filter.Q.setValueAtTime(1.8, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(gainPeak, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  source.start(now);
}

export function playCricketSfx(
  event: StickerKey | 'TAP',
  options: { soundEnabled: boolean; hapticsEnabled: boolean; volume?: number }
) {
  const vol = Math.max(0, Math.min(1, options.volume ?? 0.7));

  if (options.hapticsEnabled && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    if (event === 'WICKET' || event === 'HAT_TRICK') navigator.vibrate([40, 30, 60]);
    else if (event === 'SIX' || event === 'CENTURY' || event === 'MATCH_WON') navigator.vibrate([30, 20, 40, 20, 50]);
    else if (event === 'FOUR' || event === 'HALF_CENTURY') navigator.vibrate([25, 20, 30]);
    else navigator.vibrate(14);
  }

  if (!options.soundEnabled || vol <= 0) return;

  switch (event) {
    case 'TAP':
    case 'DOT_BALL':
      playTone(220, 120, 0.08, 'triangle', 0.14 * vol);
      break;
    case 'FOUR':
      // Crisp bat crack + uplifting two-note chime
      playNoiseBurst(0.09, 1400, 0.25 * vol);
      playTone(523, 523, 0.16, 'sine', 0.16 * vol, 0.04);
      playTone(659, 659, 0.22, 'sine', 0.18 * vol, 0.12);
      break;
    case 'SIX':
      // Big bat crack + crowd swell + soaring triad
      playNoiseBurst(0.12, 1100, 0.32 * vol);
      playNoiseBurst(0.55, 700, 0.12 * vol, 0.08);
      playTone(523, 523, 0.2, 'triangle', 0.16 * vol, 0.05);
      playTone(659, 659, 0.22, 'triangle', 0.16 * vol, 0.14);
      playTone(784, 1046, 0.36, 'sine', 0.2 * vol, 0.22);
      break;
    case 'WICKET':
      // Stump rattle + dramatic drop
      playNoiseBurst(0.18, 2200, 0.28 * vol);
      playTone(440, 110, 0.28, 'sawtooth', 0.12 * vol, 0.04);
      playTone(240, 85, 0.32, 'triangle', 0.16 * vol, 0.12);
      break;
    case 'HAT_TRICK':
      playNoiseBurst(0.24, 1900, 0.32 * vol);
      playTone(587, 587, 0.16, 'square', 0.09 * vol, 0.06);
      playTone(784, 784, 0.16, 'square', 0.09 * vol, 0.18);
      playTone(1046, 1175, 0.4, 'triangle', 0.2 * vol, 0.3);
      break;
    case 'HALF_CENTURY':
    case 'CENTURY':
    case 'MATCH_WON':
    case 'PLAYER_OF_MATCH':
    case 'NEW_RECORD':
      playTone(523, 523, 0.16, 'triangle', 0.16 * vol, 0);
      playTone(659, 659, 0.16, 'triangle', 0.16 * vol, 0.11);
      playTone(784, 784, 0.18, 'triangle', 0.16 * vol, 0.22);
      playTone(1046, 1046, 0.42, 'sine', 0.2 * vol, 0.34);
      break;
    case 'FREE_HIT':
    case 'SUPER_OVER':
      playTone(330, 880, 0.25, 'sawtooth', 0.09 * vol, 0);
      playTone(880, 1174, 0.22, 'sine', 0.14 * vol, 0.2);
      break;
    case 'MAIDEN_OVER':
      playTone(440, 440, 0.16, 'sine', 0.14 * vol, 0);
      playTone(660, 660, 0.28, 'sine', 0.16 * vol, 0.14);
      break;
  }
}
