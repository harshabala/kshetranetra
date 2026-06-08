import { isWargameSoundEnabled } from '@/lib/wargame-preferences';

type Cue = 'resolve' | 'escalation' | 'nuclear';

function playTone(frequency: number, durationMs: number, type: OscillatorType = 'sine'): void {
  if (typeof window === 'undefined' || !isWargameSoundEnabled()) return;
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + durationMs / 1000);
    osc.stop(ctx.currentTime + durationMs / 1000);
    window.setTimeout(() => void ctx.close(), durationMs + 80);
  } catch {
    // Audio unavailable — silent fallback
  }
}

export function playWargameCue(cue: Cue): void {
  if (cue === 'resolve') {
    playTone(440, 120);
    window.setTimeout(() => playTone(554, 140), 130);
    return;
  }
  if (cue === 'escalation') {
    playTone(220, 180, 'square');
    window.setTimeout(() => playTone(277, 200, 'square'), 160);
    return;
  }
  playTone(110, 280, 'sawtooth');
  window.setTimeout(() => playTone(87, 320, 'sawtooth'), 220);
}