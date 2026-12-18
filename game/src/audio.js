// Starforge Duels — synthesized WebAudio: no audio files, no network.
// Short oscillator envelopes for card play, strikes, spells and fanfares,
// over a very quiet forge-room pad that starts on the first interaction.

let ctx = null;
let muted = false;
let padStarted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slide = 0) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

function noise(dur, gain = 0.08, when = 0, freq = 900) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t);
}

export const sfx = {
  unlock() { ensure(); this.pad(); },
  toggleMute() { muted = !muted; return muted; },
  get muted() { return muted; },
  pad() {
    if (padStarted || muted) return;
    const ac = ensure();
    if (!ac) return;
    padStarted = true;
    // Two detuned triangles a fifth apart, breathing very slowly.
    for (const [freq, gain] of [[110, 0.018], [164.8, 0.012], [220, 0.008]]) {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.value = gain;
      lfo.frequency.value = 0.07;
      lfoGain.gain.value = gain * 0.6;
      lfo.connect(lfoGain).connect(g.gain);
      osc.connect(g).connect(ac.destination);
      osc.start();
      lfo.start();
    }
  },
  select() { tone(660, 0.07, 'triangle', 0.05); },
  play() { noise(0.12, 0.06, 0, 1400); tone(392, 0.16, 'triangle', 0.09, 0.02); tone(587, 0.2, 'triangle', 0.07, 0.08); },
  spell() { tone(880, 0.35, 'sine', 0.09, 0, 660); tone(1320, 0.3, 'sine', 0.05, 0.1, 440); },
  attack() { noise(0.1, 0.05, 0, 700); },
  hit() { tone(140, 0.16, 'square', 0.07, 0, -60); noise(0.14, 0.09, 0, 500); },
  heroHit() { tone(98, 0.3, 'sawtooth', 0.1, 0, -40); noise(0.22, 0.1, 0, 350); },
  death() { tone(320, 0.4, 'triangle', 0.09, 0, -240); noise(0.3, 0.06, 0.02, 600); },
  heal() { tone(523, 0.25, 'sine', 0.07); tone(784, 0.35, 'sine', 0.06, 0.1); },
  draw() { noise(0.08, 0.04, 0, 2000); },
  ward() { tone(1046, 0.2, 'sine', 0.08); tone(1568, 0.25, 'sine', 0.05, 0.05); },
  endTurn() { tone(440, 0.14, 'triangle', 0.08); tone(330, 0.18, 'triangle', 0.08, 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, i * 0.14)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'triangle', 0.09, i * 0.16)); },
};
