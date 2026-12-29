// Synthesised rink audio: granite rumble, stone clacks, brush swishes and a
// small crowd. No audio files, everything is oscillators and filtered noise.
let ctx = null, master = null, rumbleGain = null, muted = false;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 240;
    rumbleGain = ctx.createGain(); rumbleGain.gain.value = 0;
    src.connect(filt).connect(rumbleGain).connect(master); src.start();
  } catch { ctx = null; }
}
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export function setRumble(level) {
  if (rumbleGain) rumbleGain.gain.setTargetAtTime(Math.min(0.22, level), ctx.currentTime, 0.08);
}
function blip(freq, dur, gain, type = 'sine', slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur);
}
export function clack(power) { blip(1900 + Math.min(900, power * 3), 0.09, Math.min(0.4, 0.08 + power / 600), 'triangle', -900); }
export function releaseSound() { blip(320, 0.18, 0.12, 'sine', 160); }
export function sweepSound() { blip(700 + Math.random() * 300, 0.07, 0.035, 'sawtooth', -250); }
export function scoreSound(good) {
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((n, i) => setTimeout(() => blip(n, 0.32, 0.14, 'triangle'), i * 130));
}
