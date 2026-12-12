// Tiny WebAudio synth: every sound is an oscillator blip made in code, so
// the game needs no audio files and stays silent until the player acts.
let context = null;

function ensureContext() {
  if (context) return context;
  try {
    context = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    context = null;
  }
  return context;
}

export function playTone(kind) {
  const ctx = ensureContext();
  if (!ctx) return;
  const notes = {
    play: [440, 0.07, 'triangle'],
    hit: [160, 0.12, 'sawtooth'],
    block: [240, 0.08, 'sine'],
    turn: [320, 0.06, 'triangle'],
    reward: [660, 0.14, 'triangle'],
    click: [520, 0.04, 'sine'],
  };
  const [frequency, duration, type] = notes[kind] || notes.click;
  if (ctx.state === 'suspended') ctx.resume();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.06, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}
