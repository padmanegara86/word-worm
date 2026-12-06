// Word Worm — tiny sounds, synthesized in code with WebAudio.
// No sound files: each effect is one or two oscillator notes. The audio
// context is created on the first user gesture, so the page never tries to
// play before the player has interacted with it.

let audioContext = null;
let muted = false;

/** True while sound is silenced (M key). */
export function isMuted() {
  return muted;
}

/** Flip the mute flag and return the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

function ensureContext() {
  if (audioContext) return audioContext;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  audioContext = new AudioCtx();
  return audioContext;
}

/** A delayed call that does nothing where there is no window (headless runs). */
function later(fn, ms) {
  if (typeof window === 'undefined') return;
  window.setTimeout(fn, ms);
}

/** One short note: `freq` in Hz, `ms` long, `type` an oscillator shape. */
export function bleep(freq, ms, type, volume) {
  if (muted) return;
  if (typeof window === 'undefined') return;
  const ctx = ensureContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume();
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type || 'sine';
  oscillator.frequency.value = freq;
  gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + ms / 1000);
}

/** A bright chirp for eating the right letter. */
export function eatSound() {
  bleep(880, 90, 'sine', 0.09);
  later(() => bleep(1320, 70, 'sine', 0.06), 55);
}

/** A low buzz for eating a wrong letter. */
export function wrongSound() {
  bleep(160, 220, 'sawtooth', 0.07);
}

/** A rising three-note arpeggio for finishing a word. */
export function wordSound() {
  const notes = [523, 659, 784];
  notes.forEach((freq, i) => {
    later(() => bleep(freq, 120, 'triangle', 0.09), i * 90);
  });
}

/** A slow falling line for game over. */
export function overSound() {
  const notes = [392, 330, 262, 196];
  notes.forEach((freq, i) => {
    later(() => bleep(freq, 200, 'triangle', 0.08), i * 160);
  });
}
