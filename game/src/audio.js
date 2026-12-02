// Every sound is synthesised with the Web Audio API on the fly: no sound files, no network.
// The context is created on the first key or click, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx || typeof AudioContext === 'undefined') return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }

  function tone(type, from, to, duration, volume = 0.5, delay = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + duration);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function noise(duration, volume) {
    if (!ctx || muted) return;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.buffer = buffer;
    src.connect(gain).connect(master);
    src.start();
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      return muted;
    },
    shot: () => tone('square', 880, 520, 0.05, 0.12),
    kill: (chain) => tone('triangle', 300 + Math.min(chain, 24) * 40, 120, 0.16, 0.4),
    hurt: () => {
      tone('sawtooth', 200, 40, 0.5, 0.5);
      noise(0.35, 0.5);
    },
    flare: () => {
      tone('sine', 120, 1200, 0.45, 0.6);
      noise(0.6, 0.35);
    },
    wave: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, f, 0.14, 0.35, i * 0.09)),
    bonus: () => [784, 1046].forEach((f, i) => tone('square', f, f, 0.12, 0.2, i * 0.1)),
    over: () => [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, f * 0.9, 0.25, 0.35, i * 0.18)),
  };
}
