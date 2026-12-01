// Tiny synthesized sound effects, so there are no audio files to ship yet.

let ac: AudioContext | undefined;

function tone(type: OscillatorType, from: number, to: number, dur: number, vol = 0.12, delay = 0) {
  const t = ac!.currentTime + delay;
  const osc = ac!.createOscillator();
  const gain = ac!.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ac!.destination);
  osc.start(t);
  osc.stop(t + dur);
}

function noise(dur: number, cutoff: number, vol = 0.3) {
  const len = Math.floor(ac!.sampleRate * dur);
  const buffer = ac!.createBuffer(1, len, ac!.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac!.createBufferSource();
  const filter = ac!.createBiquadFilter();
  const gain = ac!.createGain();
  src.buffer = buffer;
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ac!.destination);
  src.start();
}

export type Sfx = 'tap' | 'fling' | 'hop' | 'splat' | 'miss' | 'ko' | 'go' | 'win' | 'lose';

export function sfx(kind: Sfx) {
  // Browsers only allow audio after a tap; the first call always comes from one.
  ac ??= new AudioContext();
  if (ac.state === 'suspended') void ac.resume();
  switch (kind) {
    case 'tap': return tone('sine', 520, 780, 0.07);
    case 'fling': return tone('square', 300, 900, 0.12, 0.05);
    case 'hop': return tone('sine', 400, 620, 0.08, 0.08);
    case 'splat': noise(0.18, 700); return tone('sine', 180, 60, 0.15, 0.2);
    case 'miss': return noise(0.12, 400, 0.15);
    case 'ko': return tone('sawtooth', 700, 90, 0.45, 0.1);
    case 'go': return tone('square', 440, 880, 0.25, 0.08);
    case 'win': return [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.18, 0.08, i * 0.12));
    case 'lose': return [392, 330, 262].forEach((f, i) => tone('triangle', f, f * 0.9, 0.3, 0.12, i * 0.22));
  }
}
