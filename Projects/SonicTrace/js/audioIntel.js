// Audio Intelligence: full-track analysis of engine.buffer + live metrics from engine.analyser.
const SIZE = 1024, HOP = 512, SILENT_DB = -60;

const METRICS = [
  { key: 'bpm', name: 'Estimated BPM', unit: 'BPM', digits: 0, max: 200 },
  { key: 'rms', name: 'RMS Energy', unit: '%', digits: 1, max: 50 },
  { key: 'centroid', name: 'Spectral Centroid', unit: 'Hz', digits: 0, max: 8000 },
  { key: 'range', name: 'Dynamic Range', unit: 'dB', digits: 1, max: 40 },
  { key: 'density', name: 'Rhythm Density', unit: 'onsets/s', digits: 1, max: 10 }
];

const CSS = `
.intel{flex:1;min-height:0;overflow:auto;display:grid;gap:12px;align-content:start;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.intel-card{position:relative;padding:16px;border:1px solid var(--border);border-radius:14px;background:rgba(0,0,0,.3)}
.intel-card h3{font-size:12px;font-weight:500;color:var(--muted)}
.intel-value{display:block;margin:8px 0;font-size:34px;font-weight:700;font-variant-numeric:tabular-nums}
.intel-value small,.intel-now{font-size:12px;font-weight:400;color:var(--muted)}
.intel-bar{height:6px;margin-bottom:8px;border-radius:9px;background:rgba(255,255,255,.07);overflow:hidden}
.intel-bar i{display:block;height:100%;transform-origin:left;transform:scaleX(0);background:linear-gradient(90deg,var(--violet),var(--cyan))}
.intel-note{grid-column:1/-1;color:var(--muted);font-size:12px}`;

const toDb = x => 20 * Math.log10(x + 1e-12);
const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const percentile = (sorted, p) => sorted[Math.floor(p * (sorted.length - 1))] ?? 0;
const spread = dbs => {
  const s = dbs.filter(d => d > SILENT_DB).sort((a, b) => a - b);
  return s.length > 1 ? percentile(s, 0.95) - percentile(s, 0.1) : null;
};

// In-place radix-2 FFT
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const step = -2 * Math.PI / len;
    for (let k = 0; k < len / 2; k++) {
      const cos = Math.cos(step * k), sin = Math.sin(step * k);
      for (let a = k; a < n; a += len) {
        const b = a + len / 2;
        const tr = re[b] * cos - im[b] * sin, ti = re[b] * sin + im[b] * cos;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

// Peaks that stand out above the local average of the onset envelope
function countOnsets(env, rate) {
  const win = Math.round(rate * 0.1), gap = Math.round(rate * 0.06);
  const floor = mean(env) * 0.5;
  let count = 0, last = -gap;
  for (let i = 1; i < env.length - 1; i++) {
    if (env[i] <= env[i - 1] || env[i] < env[i + 1] || i - last < gap) continue;
    const around = env.slice(Math.max(0, i - win), i + win + 1);
    if (env[i] > mean(around) * 1.5 + floor) { count++; last = i; }
  }
  return count;
}

// Autocorrelation of the onset envelope, gently favouring tempos near 120 BPM
function estimateBpm(env, rate) {
  const m = mean(env), x = env.map(v => v - m);
  const lo = Math.floor(rate * 60 / 200), hi = Math.ceil(rate * 60 / 60);
  if (x.length < hi * 3) return null;
  const corr = lag => {
    let s = 0;
    for (let i = lag; i < x.length; i++) s += x[i] * x[i - lag];
    return s / (x.length - lag);
  };
  let best = 0, bestScore = 0;
  for (let lag = lo; lag <= hi; lag++) {
    const octaves = Math.log2(rate * 60 / lag / 120);
    const score = corr(lag) * Math.exp(-0.5 * (octaves / 0.9) ** 2);
    if (score > bestScore) { bestScore = score; best = lag; }
  }
  if (!best) return null;
  const a = corr(best - 1), b = corr(best), c = corr(best + 1);
  const shift = Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / (a - 2 * b + c || 1)));
  return rate * 60 / (best + shift);
}

async function analyzeBuffer(buffer, isStale) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const frames = Math.max(0, Math.floor((buffer.length - SIZE) / HOP) + 1);
  const hann = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
  const re = new Float32Array(SIZE), im = new Float32Array(SIZE), prev = new Float32Array(SIZE / 2);
  const env = [], dbs = [];
  let weighted = 0, weight = 0;

  for (let f = 0; f < frames; f++) {
    let energy = 0;
    for (let i = 0; i < SIZE; i++) {
      let mix = 0;
      for (const ch of channels) {
        const s = ch[f * HOP + i];
        mix += s; energy += s * s;
      }
      re[i] = mix / channels.length * hann[i];
      im[i] = 0;
    }
    const db = toDb(Math.sqrt(energy / (SIZE * channels.length)));
    dbs.push(db);
    fft(re, im);
    let flux = 0, num = 0, den = 0;
    for (let k = 1; k < SIZE / 2; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const log = Math.log1p(mag);
      flux += Math.max(0, log - prev[k]);
      prev[k] = log;
      num += mag * k * buffer.sampleRate / SIZE;
      den += mag;
    }
    env.push(f ? flux : 0);
    if (db > SILENT_DB) { weighted += num; weight += den; }
    if (f % 400 === 399) {
      await new Promise(done => setTimeout(done)); // keep the UI responsive
      if (isStale()) return null;
    }
  }

  let sum = 0;
  for (const ch of channels) for (const s of ch) sum += s * s;
  const rate = buffer.sampleRate / HOP;
  return {
    bpm: estimateBpm(env, rate),
    rms: Math.sqrt(sum / (buffer.length * channels.length)) * 100,
    centroid: weight ? weighted / weight : null,
    range: spread(dbs),
    density: countOnsets(env, rate) / buffer.duration
  };
}

export function createAudioIntel(root, engine) {
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  root.innerHTML = METRICS.map(m => `
    <article class="intel-card" data-key="${m.key}">
      <h3>${m.name}</h3>
      <span class="intel-value"><b>--</b> <small>${m.unit}</small></span>
      <div class="intel-bar"><i></i></div>
      <p class="intel-now"></p>
    </article>`).join('') + '<p class="intel-note" role="status"></p>';

  const cards = METRICS.map(m => {
    const el = root.querySelector(`[data-key="${m.key}"]`);
    return { ...m, value: el.querySelector('b'), bar: el.querySelector('i'), now: el.querySelector('.intel-now'), shown: 0, level: 0 };
  });
  const note = root.querySelector('.intel-note');

  const RATE = 50; // live envelope samples per second
  let track = null, analyzed = null, busy = false, raf = 0, lastSample = 0, lastPaint = 0;
  let history = [], prevDb = -100, live = {};
  let time, freq, wasMic = false;

  async function analyze() {
    const { buffer } = engine;
    if (buffer === analyzed) return;
    analyzed = buffer;
    track = null;
    if (!buffer) return;
    busy = true;
    const result = await analyzeBuffer(buffer, () => engine.buffer !== buffer);
    if (engine.buffer === buffer) { track = result; busy = false; }
  }

  function sample(now) {
    const { analyser } = engine;
    if (engine.isMicActive !== wasMic) { // don't mix track and mic history
      wasMic = engine.isMicActive;
      history = []; live = {}; prevDb = -100;
    }
    if (!analyser || !(engine.isPlaying || engine.isMicActive)) {
      history = []; live = {}; prevDb = -100;
      return;
    }
    time ??= new Float32Array(analyser.fftSize);
    freq ??= new Uint8Array(analyser.frequencyBinCount);
    analyser.getFloatTimeDomainData(time);
    analyser.getByteFrequencyData(freq);

    let sum = 0;
    for (const s of time) sum += s * s;
    const rms = Math.sqrt(sum / time.length), db = toDb(rms);
    let num = 0, den = 0;
    const span = analyser.maxDecibels - analyser.minDecibels;
    for (let k = 1; k < freq.length; k++) {
      if (!freq[k]) continue;
      const mag = 10 ** ((analyser.minDecibels + freq[k] / 255 * span) / 20);
      num += mag * k * engine.sampleRate / analyser.fftSize;
      den += mag;
    }
    history.push({ now, db, flux: Math.max(0, Math.max(db, SILENT_DB) - Math.max(prevDb, SILENT_DB)) });
    prevDb = db;
    while (history.length && now - history[0].now > 8000) history.shift();
    live = { ...live, rms: rms * 100, centroid: den && db > SILENT_DB ? num / den : null };
  }

  function slowStats() {
    if (history.length < RATE) return;
    const env = history.map(h => h.flux);
    const seconds = (history.at(-1).now - history[0].now) / 1000;
    const rate = (history.length - 1) / seconds;
    live.bpm = estimateBpm(env, rate);
    live.range = spread(history.map(h => h.db));
    live.density = countOnsets(env, rate) / seconds;
  }

  const format = (v, digits) => v == null ? '--' : v.toFixed(digits);

  function frame(now) {
    raf = requestAnimationFrame(frame);
    analyze();
    if (now - lastSample >= 1000 / RATE - 2) { sample(now); lastSample = now; }
    if (now - lastPaint > 500) { slowStats(); lastPaint = now; }

    const mic = engine.isMicActive;
    for (const card of cards) {
      const liveValue = live[card.key];
      const main = mic ? liveValue : track?.[card.key];
      // count-up tween for the headline number
      card.shown = main == null ? 0 : card.shown + (main - card.shown) * 0.15;
      card.value.textContent = main == null ? '--' : format(card.shown, card.digits);
      card.level += (Math.min(1, (liveValue ?? main ?? 0) / card.max) - card.level) * 0.2;
      card.bar.style.transform = `scaleX(${card.level})`;
      card.now.textContent = mic ? 'Live microphone' : `Now: ${format(liveValue, card.digits)}`;
    }
    note.textContent = mic ? 'Big numbers are live. BPM, range and density use the last 8 seconds.'
      : busy ? 'Analyzing track…'
      : track ? 'Big numbers cover the whole track. Bars follow what is playing now.'
      : 'Upload a file, start the synth demo, or turn on the mic.';
  }

  return {
    start() { if (!raf) raf = requestAnimationFrame(frame); },
    stop() { cancelAnimationFrame(raf); raf = 0; history = []; live = {}; }
  };
}
