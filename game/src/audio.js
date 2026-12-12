// Synthesized sound only: short WebAudio oscillator blips, no audio files, no network.
// The context is created on the first user gesture, as browsers require.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function audioCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() { audioCtx(); }

export function playTone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = audioCtx();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.08, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch (e) { /* sound is decoration; never break the game */ }
}

export const sfx = {
  play() { playTone(520, 0.09, 'triangle', 0.09, 760); },
  hit() { playTone(180, 0.12, 'sawtooth', 0.07, 90); },
  hurt() { playTone(140, 0.18, 'square', 0.06, 70); },
  reward() { playTone(660, 0.1, 'sine', 0.09); setTimeout(() => playTone(880, 0.14, 'sine', 0.09), 90); },
  click() { playTone(700, 0.05, 'sine', 0.05); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playTone(f, 0.16, 'triangle', 0.09), i * 110)); },
};
