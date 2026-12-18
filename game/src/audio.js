// Lanternfall Duel — tiny synthesized sound effects, no audio files.
// WebAudio oscillators only, created on the first user gesture; a mute toggle
// on the table silences them. Nothing here is needed to play the game.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, ms, type = 'sine', gain = 0.08, when = 0) {
  if (muted || !ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ctx.currentTime + when);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + ms / 1000);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + ms / 1000 + 0.02);
}

/** Call from the first click/keypress: browsers require a gesture for audio. */
export function unlockAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
}

export function playSound(name) {
  if (muted) return;
  unlockAudio();
  if (!ctx) return;
  if (name === 'play') { tone(520, 90, 'triangle', 0.07); tone(780, 120, 'triangle', 0.06, 0.07); }
  else if (name === 'hit') { tone(160, 140, 'sawtooth', 0.06); tone(110, 160, 'sawtooth', 0.05, 0.05); }
  else if (name === 'heal') { tone(660, 140, 'sine', 0.06); tone(880, 180, 'sine', 0.05, 0.09); }
  else if (name === 'guard') { tone(300, 100, 'square', 0.04); }
  else if (name === 'draw') { tone(440, 60, 'triangle', 0.05); }
  else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, 220, 'triangle', 0.07, i * 0.12)); }
  else if (name === 'loss') { [392, 330, 262, 196].forEach((f, i) => tone(f, 260, 'sine', 0.06, i * 0.14)); }
  else if (name === 'turn') { tone(392, 80, 'triangle', 0.05); }
}
