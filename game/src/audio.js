// Small WebAudio rink sounds: stone rumble, granite clack, sweep swish.
// Everything is synthesized; the game loads no audio files.
let ctx = null;
let rumble = null;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}

function noiseBuffer() {
  const len = ctx.sampleRate;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function startRumble() {
  if (!ctx || rumble) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 220;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start();
  rumble = { src, gain };
}

export function stopRumble() {
  if (!rumble) return;
  rumble.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.25);
  const src = rumble.src;
  setTimeout(() => { try { src.stop(); } catch {} }, 300);
  rumble = null;
}

export function clack(strength) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(Math.min(0.22, 0.04 + strength / 900), t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + 0.1);
}

export function swish() {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer();
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.frequency.value = 2600; filter.Q.value = 0.8;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.035, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(); src.stop(ctx.currentTime + 0.18);
}
