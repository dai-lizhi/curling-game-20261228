// Every sound is synthesized with WebAudio: granite clicks, the rumble of a
// sliding stone, brooms on ice, and a small club-room chime for scoring.
let ctx = null;
let muted = false;
let rumble = null;

export function setMuted(v) { muted = v; if (v) stopRumble(); }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audio(); if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, filterFreq, gain, type = 'bandpass') {
  if (muted) return;
  const ac = audio(); if (!ac) return;
  const len = Math.max(1, (ac.sampleRate * dur) | 0);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq; f.Q.value = 0.9;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  release() { noiseBurst(0.18, 700, 0.10, 'lowpass'); tone(180, 0.16, 'sine', 0.05, 0, 90); },
  hit(power = 0.5) {
    noiseBurst(0.07, 2600 + power * 1600, 0.16 + power * 0.2);
    tone(1150 + power * 500, 0.09, 'triangle', 0.10 + power * 0.12);
    tone(2350, 0.05, 'sine', 0.05);
  },
  sweepTick() { noiseBurst(0.09, 3400, 0.045, 'highpass'); },
  score(points) {
    const base = [523, 659, 784, 1047];
    for (let i = 0; i < Math.min(points + 1, 4); i++) tone(base[i], 0.34, 'triangle', 0.11, i * 0.11);
  },
  blank() { tone(392, 0.3, 'triangle', 0.09); tone(330, 0.42, 'triangle', 0.09, 0.16); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, i * 0.14)); },
  click() { tone(880, 0.06, 'triangle', 0.06); },
};

// A looping low rumble while a stone slides, pitched by its speed.
export function setRumble(speed) {
  if (muted || speed < 12) { stopRumble(); return; }
  const ac = audio(); if (!ac) return;
  if (!rumble) {
    const len = ac.sampleRate;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.04 * w) / 1.04; data[i] = last * 3.2; }
    const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 240;
    const g = ac.createGain(); g.gain.value = 0;
    src.connect(f).connect(g).connect(ac.destination);
    src.start();
    rumble = { src, f, g };
  }
  const t = ac.currentTime;
  rumble.g.gain.setTargetAtTime(Math.min(0.16, speed / 2600), t, 0.08);
  rumble.f.frequency.setTargetAtTime(160 + speed * 0.55, t, 0.08);
}
export function stopRumble() {
  if (!rumble || !ctx) return;
  const r = rumble; rumble = null;
  r.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  setTimeout(() => { try { r.src.stop(); } catch { /* already stopped */ } }, 220);
}
