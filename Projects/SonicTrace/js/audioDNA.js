// Audio DNA: 12-feature normalized track fingerprint, deterministic generative artwork & comparison.
const SIZE = 1024;
const HOP = 512;
const SILENT_DB = -60;

const FEATURES = [
  { key: 'energy', label: 'Energy', desc: 'Overall RMS loudness' },
  { key: 'brightness', label: 'Brightness', desc: 'Spectral centroid' },
  { key: 'bass', label: 'Bass Weight', desc: '20–150 Hz share' },
  { key: 'warmth', label: 'Warmth', desc: '150–600 Hz share' },
  { key: 'presence', label: 'Presence', desc: '600 Hz–4 kHz share' },
  { key: 'air', label: 'Air', desc: '4–16 kHz sparkle' },
  { key: 'dynamics', label: 'Dynamics', desc: 'Peak-to-floor spread' },
  { key: 'tempo', label: 'Tempo', desc: 'Normalized BPM (60–200)' },
  { key: 'groove', label: 'Groove', desc: 'Onset density' },
  { key: 'punch', label: 'Punch', desc: 'Transient attack sharpness' },
  { key: 'noisiness', label: 'Texture', desc: 'Spectral flatness' },
  { key: 'keyClarity', label: 'Harmony', desc: 'Chroma peak focus' }
];

const PITCH_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
// Krumhansl-Schmuckler key profiles
const MAJOR_PROF = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR_PROF = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];

const CSS = `
.dna{flex:1;min-height:0;overflow:auto;display:grid;gap:14px;grid-template-columns:minmax(260px,1.05fr) minmax(280px,1fr);align-content:start;padding:2px 6px 6px 2px}
.dna-panel{padding:14px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);display:flex;flex-direction:column;gap:10px;min-width:0}
.dna-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.dna-head h3{font-family:Bangers,Impact,fantasy;font-size:22px;font-weight:400;letter-spacing:.04em}
.dna-badge{display:inline-flex;align-items:center;gap:6px;padding:3px 10px;font-size:12px;border:2px solid var(--line);border-radius:999px;background:var(--yellow);color:#17151f}
.dna-art-wrap{position:relative;aspect-ratio:1/1;max-height:360px;width:100%;border:3px solid var(--line);background:var(--surface);overflow:hidden}
.dna-art-wrap canvas{position:absolute;inset:0;width:100%;height:100%}
.dna-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.dna-btn{padding:6px 12px;font-size:13px;white-space:nowrap;background:var(--surface);border:2.5px solid var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--line);transition:transform .1s,box-shadow .1s;cursor:pointer}
.dna-btn:hover:not(:disabled){transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--line)}
.dna-btn:active:not(:disabled){transform:translate(3px,3px);box-shadow:0 0 0 var(--line)}
.dna-btn.primary{background:var(--yellow);color:#17151f}
.dna-btn.compare{background:var(--blue);color:#fff}
.dna-btn:disabled{opacity:.45;cursor:default}
.dna-radar-wrap{position:relative;height:250px;width:100%;border:2px solid var(--line);background:var(--surface)}
.dna-radar-wrap canvas{position:absolute;inset:0;width:100%;height:100%}
.dna-bars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px 12px}
.dna-feat{display:flex;flex-direction:column;gap:3px;font-size:12px}
.dna-feat-top{display:flex;justify-content:space-between;gap:4px}
.dna-feat-top b{font-variant-numeric:tabular-nums}
.dna-track{position:relative;height:10px;border:2px solid var(--line);background:var(--surface);overflow:hidden}
.dna-track i{position:absolute;inset:0 auto 0 0;background:var(--red)}
.dna-track s{position:absolute;top:0;bottom:0;width:3px;background:var(--blue);text-decoration:none}
.dna-compare{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px}
.dna-match{font-family:Bangers,Impact,fantasy;font-size:38px;line-height:1;color:var(--blue);letter-spacing:.04em}
.dna-note{font-size:13px;color:var(--muted)}
.dna-hash{font-family:monospace;font-size:12px;padding:3px 8px;border:2px solid var(--line);background:var(--bg);letter-spacing:.06em;word-break:break-all}
.dna-legend{display:flex;gap:12px;font-size:12px;color:var(--muted);align-items:center}
.dna-dot{display:inline-block;width:11px;height:11px;border:2px solid var(--line);margin-right:4px;vertical-align:middle}
@media (max-width:860px){.dna{grid-template-columns:1fr}.dna-bars{grid-template-columns:1fr}}
@media (prefers-reduced-motion:reduce){.dna-btn{transition:none}}`;

const clamp01 = v => Math.max(0, Math.min(1, Number.isFinite(v) ? v : 0));
const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const toDb = x => 20 * Math.log10(x + 1e-12);
const percentile = (sorted, p) => sorted[Math.floor(p * (sorted.length - 1))] ?? 0;

function injectStyle(id, css) {
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.append(el);
}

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
        const tr = re[b] * cos - im[b] * sin;
        const ti = re[b] * sin + im[b] * cos;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

function corr(a, b) {
  const ma = mean(a), mb = mean(b);
  let num = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) {
    const xa = a[i] - ma, xb = b[i] - mb;
    num += xa * xb; da += xa * xa; db += xb * xb;
  }
  return num / (Math.sqrt(da * db) || 1e-9);
}

function detectKey(chroma) {
  let best = { label: 'C Major', score: -Infinity };
  for (let root = 0; root < 12; root++) {
    const maj = MAJOR_PROF.map((_, i) => MAJOR_PROF[(i - root + 12) % 12]);
    const min = MINOR_PROF.map((_, i) => MINOR_PROF[(i - root + 12) % 12]);
    const sMaj = corr(chroma, maj);
    const sMin = corr(chroma, min);
    if (sMaj > best.score) best = { label: `${PITCH_NAMES[root]} Major`, score: sMaj };
    if (sMin > best.score) best = { label: `${PITCH_NAMES[root]} Minor`, score: sMin };
  }
  return best.label;
}

function estimateBpm(env, rate) {
  const m = mean(env);
  const x = env.map(v => v - m);
  const lo = Math.floor(rate * 60 / 200);
  const hi = Math.ceil(rate * 60 / 60);
  if (x.length < hi * 2) return 120;
  const ac = lag => {
    let s = 0;
    for (let i = lag; i < x.length; i++) s += x[i] * x[i - lag];
    return s / (x.length - lag);
  };
  let best = 0, bestScore = 0;
  for (let lag = lo; lag <= hi; lag++) {
    const oct = Math.log2(rate * 60 / lag / 120);
    const score = ac(lag) * Math.exp(-0.5 * (oct / 0.9) ** 2);
    if (score > bestScore) { bestScore = score; best = lag; }
  }
  return best ? rate * 60 / best : 120;
}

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

function makeHash(vec) {
  const chars = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < vec.length; i++) {
    const idx = Math.min(chars.length - 1, Math.floor(vec[i] * chars.length));
    out += chars[idx];
    if (i === 3 || i === 7) out += '-';
  }
  return `DNA-${out}`;
}

function cosineSimilarity(a, b) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return dot / (Math.sqrt(na * nb) || 1e-9);
}

function euclideanDistance(a, b) {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2;
  return Math.sqrt(s);
}

async function computeDNA(buffer, isStale) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const sr = buffer.sampleRate;
  const totalFrames = Math.max(0, Math.floor((buffer.length - SIZE) / HOP) + 1);
  // Sample evenly if track is very long so analysis stays fast
  const stride = Math.max(1, Math.floor(totalFrames / 2200));
  const hann = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
  const re = new Float32Array(SIZE), im = new Float32Array(SIZE), prev = new Float32Array(SIZE / 2);
  const chroma = new Float64Array(12);
  const dbs = [], env = [], flatnessList = [];
  let sumSq = 0, sumSamples = 0;
  let centNum = 0, centDen = 0;
  let eBass = 0, eWarm = 0, ePres = 0, eAir = 0;
  let maxFlux = 0;

  for (let f = 0; f < totalFrames; f += stride) {
    let energy = 0;
    for (let i = 0; i < SIZE; i++) {
      let mix = 0;
      for (const ch of channels) {
        const s = ch[f * HOP + i];
        mix += s; energy += s * s;
      }
      re[i] = (mix / channels.length) * hann[i];
      im[i] = 0;
    }
    const rms = Math.sqrt(energy / (SIZE * channels.length));
    const db = toDb(rms);
    dbs.push(db);
    sumSq += energy;
    sumSamples += SIZE * channels.length;

    fft(re, im);

    let flux = 0, num = 0, den = 0;
    let logSum = 0, arithSum = 0, bins = 0;
    for (let k = 1; k < SIZE / 2; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const hz = k * sr / SIZE;
      const logM = Math.log1p(mag);
      flux += Math.max(0, logM - prev[k]);
      prev[k] = logM;
      num += mag * hz;
      den += mag;

      if (hz >= 20 && hz < 150) eBass += mag;
      else if (hz < 600) eWarm += mag;
      else if (hz < 4000) ePres += mag;
      else if (hz <= 16000) eAir += mag;

      if (hz >= 50 && hz <= 12000) {
        logSum += Math.log(mag + 1e-7);
        arithSum += mag + 1e-7;
        bins++;
      }
      if (db > SILENT_DB && hz >= 65 && hz <= 2000) {
        const midi = 69 + 12 * Math.log2(hz / 440);
        const pc = ((Math.round(midi) % 12) + 12) % 12;
        chroma[pc] += mag;
      }
    }

    if (f > 0) {
      env.push(flux);
      if (flux > maxFlux) maxFlux = flux;
    } else {
      env.push(0);
    }

    if (db > SILENT_DB) {
      centNum += num; centDen += den;
      if (bins) flatnessList.push(Math.exp(logSum / bins) / (arithSum / bins));
    }

    if ((f / stride) % 250 === 249) {
      await new Promise(done => setTimeout(done));
      if (isStale()) return null;
    }
  }

  const rate = sr / (HOP * stride);
  const rmsPct = Math.sqrt(sumSq / (sumSamples || 1)) * 100;
  const centroid = centDen ? centNum / centDen : 0;
  const bandTotal = eBass + eWarm + ePres + eAir || 1;
  const sortedDb = dbs.filter(d => d > SILENT_DB).sort((a, b) => a - b);
  const dynRange = sortedDb.length > 2 ? percentile(sortedDb, 0.95) - percentile(sortedDb, 0.1) : 0;
  const bpm = estimateBpm(env, rate);
  const onsetsPerSec = countOnsets(env, rate) / Math.max(0.5, buffer.duration);
  const meanFlux = mean(env) || 1;
  const flatness = mean(flatnessList);
  const chromaSum = chroma.reduce((s, x) => s + x, 0) || 1;
  const chromaNorm = Array.from(chroma, x => x / chromaSum);
  const chromaPeak = Math.max(...chromaNorm);
  const key = detectKey(chromaNorm);

  const values = {
    energy: clamp01(rmsPct / 40),
    brightness: clamp01((centroid - 200) / 5500),
    bass: clamp01((eBass / bandTotal) / 0.55),
    warmth: clamp01((eWarm / bandTotal) / 0.5),
    presence: clamp01((ePres / bandTotal) / 0.65),
    air: clamp01((eAir / bandTotal) / 0.35),
    dynamics: clamp01(dynRange / 32),
    tempo: clamp01((bpm - 60) / 140),
    groove: clamp01(onsetsPerSec / 8),
    punch: clamp01((maxFlux / meanFlux) / 10),
    noisiness: clamp01(flatness / 0.55),
    keyClarity: clamp01((chromaPeak - 0.083) / 0.25)
  };

  const vector = FEATURES.map(f => values[f.key]);
  return {
    vector,
    values,
    bpm: Math.round(bpm),
    key,
    hash: makeHash(vector),
    duration: buffer.duration,
    centroid: Math.round(centroid),
    dynRange: Number(dynRange.toFixed(1))
  };
}

export function createAudioDNA(root, engine) {
  injectStyle('style-dna', CSS);

  root.innerHTML = `
    <div class="dna">
      <section class="dna-panel">
        <div class="dna-head">
          <h3>Generative DNA Print</h3>
          <span class="dna-badge" data-role="keyBadge">Key: --</span>
        </div>
        <div class="dna-art-wrap">
          <canvas data-role="art" aria-label="Deterministic generative audio DNA artwork"></canvas>
        </div>
        <div class="dna-hash" data-role="hash">DNA-WAITING-FOR-TRACK</div>
        <div class="dna-actions">
          <button type="button" class="dna-btn primary" data-act="png" disabled>Download DNA PNG</button>
          <button type="button" class="dna-btn" data-act="snap" disabled>Save as Track B</button>
          <label class="dna-btn compare" for="dnaFileB">Compare File</label>
          <input id="dnaFileB" type="file" accept=".mp3,.wav,audio/mpeg,audio/wav" class="sr-only">
          <button type="button" class="dna-btn" data-act="clearB" hidden>Clear Track B</button>
        </div>
        <p class="dna-note" data-role="status">Load a track or start the Synth Demo to generate its 12-feature fingerprint.</p>
      </section>

      <section class="dna-panel">
        <div class="dna-head">
          <h3>12-Feature Vector</h3>
          <div class="dna-legend">
            <span><i class="dna-dot" style="background:var(--red)"></i>Current</span>
            <span data-role="legendB" hidden><i class="dna-dot" style="background:var(--blue)"></i>Track B</span>
          </div>
        </div>
        <div class="dna-radar-wrap">
          <canvas data-role="radar" aria-label="12-feature fingerprint radar chart"></canvas>
        </div>
        <div class="dna-bars" data-role="bars"></div>
      </section>

      <section class="dna-panel dna-compare" data-role="comparePanel" hidden>
        <div>
          <h3 style="font-family:Bangers,Impact,fantasy;font-size:20px;font-weight:400;letter-spacing:.04em">Track Comparison</h3>
          <p class="dna-note" data-role="compareText"></p>
        </div>
        <div style="text-align:right">
          <div class="dna-match" data-role="matchPct">--%</div>
          <div class="dna-note" data-role="distText">Euclidean: --</div>
        </div>
      </section>
    </div>`;

  const artCanvas = root.querySelector('[data-role="art"]');
  const artCtx = artCanvas.getContext('2d');
  const radarCanvas = root.querySelector('[data-role="radar"]');
  const radarCtx = radarCanvas.getContext('2d');
  const barsEl = root.querySelector('[data-role="bars"]');
  const hashEl = root.querySelector('[data-role="hash"]');
  const keyBadge = root.querySelector('[data-role="keyBadge"]');
  const statusEl = root.querySelector('[data-role="status"]');
  const pngBtn = root.querySelector('[data-act="png"]');
  const snapBtn = root.querySelector('[data-act="snap"]');
  const clearBBtn = root.querySelector('[data-act="clearB"]');
  const fileBInput = root.querySelector('#dnaFileB');
  const legendB = root.querySelector('[data-role="legendB"]');
  const comparePanel = root.querySelector('[data-role="comparePanel"]');
  const compareText = root.querySelector('[data-role="compareText"]');
  const matchPct = root.querySelector('[data-role="matchPct"]');
  const distText = root.querySelector('[data-role="distText"]');

  barsEl.innerHTML = FEATURES.map((f, i) => `
    <div class="dna-feat" title="${f.desc}">
      <div class="dna-feat-top"><span>${f.label}</span><b data-fv="${i}">--</b></div>
      <div class="dna-track"><i data-fb="${i}" style="width:0%"></i><s data-fc="${i}" hidden></s></div>
    </div>`).join('');

  const fVals = [...root.querySelectorAll('[data-fv]')];
  const fBars = [...root.querySelectorAll('[data-fb]')];
  const fComp = [...root.querySelectorAll('[data-fc]')];

  let analyzedBuf = null, currentDNA = null, trackB = null, trackBName = '';
  let busy = false, raf = 0, pulse = 0;
  let ink = '#17151f', paper = '#fffdf6', red = '#e8432e', yellow = '#ffcb2f', blue = '#2f6fd0', muted = '#55505f';

  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue('--line').trim() || '#17151f';
    paper = css.getPropertyValue('--surface').trim() || '#fffdf6';
    red = css.getPropertyValue('--red').trim() || '#e8432e';
    yellow = css.getPropertyValue('--yellow').trim() || '#ffcb2f';
    blue = css.getPropertyValue('--blue').trim() || '#2f6fd0';
    muted = css.getPropertyValue('--muted').trim() || '#55505f';
    drawRadar();
  }
  readTheme();
  window.addEventListener('themechange', readTheme);

  function sizeCanvas(c, ctx) {
    const { width, height } = c.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, width), h = Math.max(1, height);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  function renderMetrics() {
    if (!currentDNA) {
      hashEl.textContent = 'DNA-WAITING-FOR-TRACK';
      keyBadge.textContent = 'Key: --';
      pngBtn.disabled = true;
      snapBtn.disabled = true;
      fVals.forEach(el => el.textContent = '--');
      fBars.forEach(el => el.style.width = '0%');
    } else {
      hashEl.textContent = `${currentDNA.hash}  ·  ${currentDNA.bpm} BPM  ·  ${currentDNA.centroid} Hz  ·  ${currentDNA.dynRange} dB`;
      keyBadge.textContent = `Key: ${currentDNA.key}`;
      pngBtn.disabled = false;
      snapBtn.disabled = false;
      currentDNA.vector.forEach((v, i) => {
        fVals[i].textContent = `${Math.round(v * 100)}`;
        fBars[i].style.width = `${(v * 100).toFixed(1)}%`;
      });
    }

    const comparing = Boolean(currentDNA && trackB);
    legendB.hidden = !trackB;
    clearBBtn.hidden = !trackB;
    comparePanel.hidden = !comparing;
    fComp.forEach((el, i) => {
      if (trackB) {
        el.hidden = false;
        el.style.left = `calc(${(trackB.vector[i] * 100).toFixed(1)}% - 1.5px)`;
      } else {
        el.hidden = true;
      }
    });

    if (comparing) {
      const sim = cosineSimilarity(currentDNA.vector, trackB.vector);
      const dist = euclideanDistance(currentDNA.vector, trackB.vector);
      const diffs = FEATURES.map((f, i) => ({ label: f.label, d: currentDNA.vector[i] - trackB.vector[i] }))
        .sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
      const top = diffs[0];
      const closest = diffs[diffs.length - 1];
      matchPct.textContent = `${Math.round(sim * 100)}%`;
      distText.textContent = `Distance: ${dist.toFixed(2)} · Key B: ${trackB.key}`;
      compareText.textContent = `vs "${trackBName}" (${trackB.bpm} BPM) — Biggest diff: ${top.label} (${top.d > 0 ? '+' : ''}${Math.round(top.d * 100)}). Closest: ${closest.label}.`;
    }
    drawRadar();
  }

  function drawRadar() {
    const { w, h } = sizeCanvas(radarCanvas, radarCtx);
    const ctx = radarCtx;
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const r = Math.min(w, h) * 0.34;
    const n = FEATURES.length;

    // Rings
    ctx.strokeStyle = ink;
    for (let ring = 1; ring <= 4; ring++) {
      ctx.globalAlpha = ring === 4 ? 0.45 : 0.14;
      ctx.lineWidth = ring === 4 ? 2 : 1;
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / n;
        const px = cx + Math.cos(a) * r * ring / 4;
        const py = cy + Math.sin(a) * r * ring / 4;
        if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }

    // Spokes + labels
    ctx.font = '700 10.5px "Comic Neue", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * Math.PI * 2 / n;
      ctx.globalAlpha = 0.2;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = ink;
      const lx = cx + Math.cos(a) * (r + 22);
      const ly = cy + Math.sin(a) * (r + 16);
      ctx.fillText(FEATURES[i].label, lx, ly);
    }
    ctx.globalAlpha = 1;

    const plot = (vec, color, alpha, width) => {
      const path = new Path2D();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + i * Math.PI * 2 / n;
        const rv = r * Math.max(0.06, vec[i]);
        const px = cx + Math.cos(a) * rv;
        const py = cy + Math.sin(a) * rv;
        if (i) path.lineTo(px, py); else path.moveTo(px, py);
      }
      path.closePath();
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.fill(path);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = ink;
      ctx.lineWidth = width + 2;
      ctx.stroke(path);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(path);
      ctx.restore();
    };

    if (trackB) plot(trackB.vector, blue, 0.2, 2.5);
    if (currentDNA) plot(currentDNA.vector, red, 0.28, 3);
  }

  function drawArtwork(now, ctx = artCtx, w = 0, h = 0) {
    if (!w || !h) {
      const sized = sizeCanvas(artCanvas, ctx);
      w = sized.w; h = sized.h;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);

    const vec = currentDNA?.vector || [0.3, 0.4, 0.5, 0.4, 0.5, 0.3, 0.4, 0.5, 0.4, 0.4, 0.3, 0.5];
    const cx = w / 2, cy = h / 2;
    const size = Math.min(w, h);
    const active = Boolean(currentDNA);
    const spin = now * (0.00018 + vec[7] * 0.0003) * (active && (engine.isPlaying || engine.isMicActive) ? 1 : 0.2);

    // Sunburst comic rays seeded by harmony & bass
    const rays = 12 + Math.round(vec[11] * 12);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin * 0.4);
    for (let i = 0; i < rays; i++) {
      if (i % 2) continue;
      const a0 = i / rays * Math.PI * 2;
      const a1 = (i + 1) / rays * Math.PI * 2;
      ctx.fillStyle = i % 4 === 0 ? yellow : red;
      ctx.globalAlpha = active ? 0.14 : 0.07;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, size * 0.72, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Outer deterministic mandala petals (12 features)
    const petalCount = 12;
    const baseR = size * (0.21 + pulse * 0.04);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-spin * 0.5);
    const palette = [red, yellow, blue];
    for (let i = 0; i < petalCount; i++) {
      const a = i * Math.PI * 2 / petalCount;
      const len = size * (0.1 + vec[i] * 0.2) * (1 + pulse * 0.12);
      const col = palette[i % 3];
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = col;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2.5;
      ctx.globalAlpha = active ? 0.85 : 0.35;
      ctx.beginPath();
      ctx.moveTo(baseR * 0.65, -7 - vec[(i + 3) % 12] * 6);
      ctx.quadraticCurveTo(baseR + len * 0.6, -12 - vec[(i + 5) % 12] * 10, baseR + len, 0);
      ctx.quadraticCurveTo(baseR + len * 0.6, 12 + vec[(i + 5) % 12] * 10, baseR * 0.65, 7 + vec[(i + 3) % 12] * 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Inner double-helix DNA strand
    const helixH = size * 0.56;
    const helixW = size * (0.11 + vec[6] * 0.06);
    const rungs = 12;
    const phase = now * 0.0012 * (active ? 1 : 0.2);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((vec[1] - 0.5) * 0.65);

    const strandA = [], strandB = [];
    for (let i = 0; i < rungs; i++) {
      const t = i / (rungs - 1);
      const y = -helixH / 2 + t * helixH;
      const ang = phase + t * Math.PI * (2 + vec[8] * 1.6);
      const amp = helixW * (0.65 + vec[i] * 0.65) * (1 + pulse * 0.1);
      const x1 = Math.sin(ang) * amp;
      const x2 = -x1;
      strandA.push([x1, y]);
      strandB.push([x2, y]);

      // Rung bar
      ctx.strokeStyle = ink;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y);
      ctx.lineTo(x2, y);
      ctx.stroke();
      ctx.strokeStyle = i % 2 ? yellow : paper;
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    const drawStrand = (pts, color) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
      ctx.stroke();
      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.stroke();

      pts.forEach(([x, y]) => {
        ctx.fillStyle = color;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(x, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    };
    drawStrand(strandA, red);
    drawStrand(strandB, blue);
    ctx.restore();

    // Watermark hash in corner
    if (currentDNA) {
      ctx.fillStyle = ink;
      ctx.font = '400 16px Bangers, Impact, fantasy';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'bottom';
      ctx.fillText(currentDNA.hash, 12, h - 10);
      ctx.textAlign = 'right';
      ctx.fillText(`${currentDNA.bpm} BPM · ${currentDNA.key}`, w - 12, h - 10);
    }
  }

  async function maybeAnalyze() {
    const { buffer } = engine;
    if (buffer === analyzedBuf) return;
    analyzedBuf = buffer;
    currentDNA = null;
    renderMetrics();
    if (!buffer) {
      statusEl.textContent = 'Load a track or start the Synth Demo to generate its 12-feature fingerprint.';
      return;
    }
    busy = true;
    statusEl.textContent = 'Extracting 12-feature Audio DNA fingerprint…';
    const result = await computeDNA(buffer, () => engine.buffer !== buffer);
    if (engine.buffer !== buffer) return;
    busy = false;
    currentDNA = result;
    statusEl.textContent = result
      ? 'Fingerprint ready! Save it as Track B or load another file to compare.'
      : 'Could not analyze track.';
    renderMetrics();
  }

  pngBtn.addEventListener('click', () => {
    if (!currentDNA) return;
    const out = document.createElement('canvas');
    out.width = 900; out.height = 900;
    drawArtwork(0, out.getContext('2d'), 900, 900);
    const link = document.createElement('a');
    link.download = `${currentDNA.hash.toLowerCase()}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  });

  snapBtn.addEventListener('click', () => {
    if (!currentDNA) return;
    trackB = currentDNA;
    trackBName = document.getElementById('trackName')?.textContent || 'Snapshot A';
    statusEl.textContent = `Saved "${trackBName}" as Track B. Load another track to compare!`;
    renderMetrics();
  });

  clearBBtn.addEventListener('click', () => {
    trackB = null;
    trackBName = '';
    renderMetrics();
  });

  fileBInput.addEventListener('change', async () => {
    const [file] = fileBInput.files;
    fileBInput.value = '';
    if (!file) return;
    try {
      statusEl.textContent = `Decoding "${file.name}" for comparison…`;
      const buf = await engine.decodeFile(file);
      const dna = await computeDNA(buf, () => false);
      if (dna) {
        trackB = dna;
        trackBName = file.name;
        statusEl.textContent = `Loaded "${file.name}" as Track B.`;
        renderMetrics();
      }
    } catch (err) {
      statusEl.textContent = `Compare failed: ${err.message || err.name}`;
    }
  });

  function frame(now) {
    raf = requestAnimationFrame(frame);
    maybeAnalyze();
    if (engine.isPlaying || engine.isMicActive) {
      const f = engine.getFreqData();
      const bass = (f[1] + f[2] + f[3] + f[4]) / 1020;
      pulse += (bass - pulse) * 0.2;
    } else {
      pulse *= 0.9;
    }
    drawArtwork(now);
  }

  return {
    start() {
      if (!raf) raf = requestAnimationFrame(frame);
      drawRadar();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
