// Sound effects synthesized with WebAudio — no audio files, no network.
// Every effect is a tiny oscillator/noise burst built on first user gesture
// (browsers block audio before interaction; the mute toggle is in the HUD).
let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(vol || 0.18, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, vol, lowpass) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  const t = c.currentTime;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol || 0.25, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(c.destination);
  src.start(t);
}

export const sfx = {
  kick() { tone(180, 0.09, 'triangle', 0.22, 90); noiseBurst(0.05, 0.12, 900); },
  pass() { tone(320, 0.07, 'sine', 0.14, 240); },
  whistle(long) {
    tone(2350, long ? 0.55 : 0.16, 'square', 0.07);
    if (long) setTimeout(() => tone(2350, 0.5, 'square', 0.07), 120);
  },
  goal() {
    // Rising cheer: crowd noise swell + a little three-note horn.
    noiseBurst(1.4, 0.35, 900);
    tone(523, 0.18, 'sawtooth', 0.1);
    setTimeout(() => tone(659, 0.18, 'sawtooth', 0.1), 140);
    setTimeout(() => tone(784, 0.4, 'sawtooth', 0.12), 280);
  },
  save() { tone(500, 0.12, 'sine', 0.16, 180); },
  bounce() { tone(140, 0.05, 'triangle', 0.1, 80); },
  toggleMute() { muted = !muted; return muted; },
  isMuted() { return muted; },
};
