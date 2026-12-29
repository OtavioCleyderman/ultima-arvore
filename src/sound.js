// Efeitos sonoros gerados na hora com WebAudio: nenhum arquivo de áudio.
let ctx = null;
let out = null;
let muted = false;

export function initSound() {
  try {
    ctx ??= new AudioContext();
    if (!out) {
      out = ctx.createGain();
      out.connect(ctx.destination);
    }
    ctx.resume();
  } catch {
    ctx = null; // sem áudio, o jogo segue mudo
  }
}

export function toggleMute() {
  muted = !muted;
  if (out) out.gain.value = muted ? 0 : 1;
  return muted;
}

function tone(type, from, to, dur, vol, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(out);
  osc.start(t);
  osc.stop(t + dur);
}

function noise(dur, vol, freq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  src.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(out);
  src.start(t);
}

export function chirp() {
  for (let i = 0; i < 4; i++) tone('sine', 2200 + Math.random() * 900, 3200 + Math.random() * 900, 0.09, 0.06, i * 0.16);
}

export function strike(cause) {
  if (cause === 'motosserra') for (let i = 0; i < 9; i++) tone('sawtooth', 90 + (i % 2) * 40, 190, 0.28, 0.2, i * 0.2);
  if (cause === 'obra' || cause === 'garimpo') tone('square', 45, 70, 2.4, 0.18);
  if (cause === 'correntao') {
    tone('square', 40, 75, 3, 0.2);
    for (let i = 0; i < 14; i++) noise(0.07, 0.35, 3500 + Math.random() * 2000, i * 0.2); // elos batendo
  }
  if (cause === 'fogo') for (let i = 0; i < 30; i++) noise(0.12, 0.3, 900 + Math.random() * 3000, i * 0.11);
  if (cause === 'veneno') noise(1.2, 0.2, 700);
  if (cause === 'seca') tone('sine', 180, 900, 1.4, 0.12);
}

// O "tchá": o golpe que encerra o dia.
export function impact() {
  noise(0.5, 0.9, 2500);
  tone('sine', 140, 30, 1.6, 0.8);
}
