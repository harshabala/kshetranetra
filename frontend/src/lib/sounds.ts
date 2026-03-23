let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let _isMuted = false;
let _volume = 50;

export function initAudio() {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    masterGain = audioCtx.createGain();
    masterGain.connect(audioCtx.destination);

    const savedVol = localStorage.getItem('kn_sound_volume');
    const savedMuted = localStorage.getItem('kn_sound_muted');
    
    if (savedVol) _volume = parseFloat(savedVol);
    if (savedMuted === 'true') _isMuted = true;
    
    updateGain();
  }
  // Try to resume if suspended (browsers block audio until user interaction)
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function updateGain() {
  if (!masterGain) return;
  masterGain.gain.value = _isMuted ? 0 : _volume / 100;
}

export function setVolume(level: number) {
  _volume = Math.max(0, Math.min(100, level));
  localStorage.setItem('kn_sound_volume', _volume.toString());
  updateGain();
}

export function isMuted() {
  return _isMuted;
}

export function toggleMute() {
  _isMuted = !_isMuted;
  localStorage.setItem('kn_sound_muted', _isMuted.toString());
  updateGain();
  // Attempt to init on first user interaction if they click unmute
  if (!_isMuted && !audioCtx) {
    initAudio();
  }
  return _isMuted;
}

// Helper to create an oscillator blast
function playTone(freq: number, type: OscillatorType, durationMs: number, customDecay?: (gain: GainNode, now: number) => void) {
  if (!masterGain || !audioCtx) return;
  if (audioCtx.state === 'suspended') return;

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  
  osc.connect(gain);
  gain.connect(masterGain);
  
  const now = audioCtx.currentTime;
  
  if (customDecay) {
    customDecay(gain, now);
  } else {
    // Default crisp envelope
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (durationMs / 1000));
  }
  
  osc.start(now);
  osc.stop(now + (durationMs / 1000) + 0.1);
}

export function playMilitarySound() {
  // Low bass hit (60Hz sine, 200ms)
  playTone(60, 'sine', 200);
}

export function playDiplomaticSound() {
  // Soft chime (800Hz sine, 150ms)
  playTone(800, 'sine', 150);
}

export function playEconomicSound() {
  // Cash register click (1200Hz square, 50ms)
  playTone(1200, 'square', 50);
}

export function playIntelligenceSound() {
  // Radar ping (2000Hz sine, 100ms, echo decay)
  if (!masterGain || !audioCtx) return;
  playTone(2000, 'sine', 100, (gain, now) => {
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.3, now + 0.01);
    // Two quick decays to simulate ping echo
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  });
}

export function playCriticalSound() {
  // Warning klaxon (440Hz saw, 300ms, 2 pulses)
  if (!masterGain || !audioCtx) return;
  playTone(440, 'sawtooth', 300, (gain, now) => {
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.4, now + 0.01);
    gain.gain.linearRampToValueAtTime(0, now + 0.15); // dip
    gain.gain.linearRampToValueAtTime(0.4, now + 0.16); // peak 2
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  });
}
