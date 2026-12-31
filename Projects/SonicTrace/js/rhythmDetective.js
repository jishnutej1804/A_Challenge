// Rhythm Detective: spectral-flux onset tracking, tempo stability, 16-step beat grid & build-up/drop timeline.
const SIZE = 1024;
const HOP = 512;

const CSS = `
.rd{flex:1;min-height:0;overflow:auto;display:grid;gap:12px;align-content:start;padding:2px 6px 6px 2px}
.rd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px}
.rd-stat{padding:10px 12px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:4px 4px 0 var(--line)}
.rd-stat h4{font-size:12px;color:var(--muted)}
.rd-stat b{display:block;font-family:Bangers,Impact,fantasy;font-size:32px;font-weight:400;letter-spacing:.04em;line-height:1.1;margin-top:2px;font-variant-numeric:tabular-nums}
.rd-panel{padding:12px 14px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);display:flex;flex-direction:column;gap:8px}
.rd-head{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px}
.rd-head h3{font-family:Bangers,Impact,fantasy;font-size:21px;font-weight:400;letter-spacing:.04em}
.rd-timeline-wrap{position:relative;height:140px;border:2.5px solid var(--line);background:var(--surface);cursor:pointer;overflow:hidden}
.rd-timeline-wrap canvas{position:absolute;inset:0;width:100%;height:100%}
.rd-markers{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.rd-chip{padding:4px 10px;font-size:12px;border:2px solid var(--line);border-radius:999px;box-shadow:2px 2px 0 var(--line);cursor:pointer;background:var(--surface);color:var(--text);transition:transform .1s}
.rd-chip:hover{transform:translate(-1px,-1px)}
.rd-chip.drop{background:var(--red);color:#fff}
.rd-chip.build{background:var(--yellow);color:#17151f}
.rd-grid{display:grid;grid-template-columns:68px repeat(16,minmax(0,1fr));gap:4px;align-items:center}
.rd-lane-lbl{font-size:12px;color:var(--muted);text-align:right;padding-right:6px}
.rd-step{position:relative;aspect-ratio:1/1;min-height:24px;border:2px solid var(--line);border-radius:3px;background:var(--bg);cursor:pointer;overflow:hidden;padding:0;transition:transform .08s}
.rd-step.beat{border-width:2.5px}
.rd-step i{position:absolute;inset:auto 0 0 0;background:var(--red)}
.rd-step[data-lane="1"] i{background:var(--yellow)}
.rd-step[data-lane="2"] i{background:var(--blue)}
.rd-step.now{outline:3px solid var(--line);outline-offset:1px;transform:scale(1.08);z-index:2}
.rd-step-nums{display:grid;grid-template-columns:68px repeat(16,minmax(0,1fr));gap:4px;text-align:center;font-size:10px;color:var(--muted)}
.rd-note{font-size:13px;color:var(--muted)}
@media (max-width:720px){.rd-grid,.rd-step-nums{gap:2px;grid-template-columns:46px repeat(16,minmax(0,1fr))}.rd-step{min-height:18px}}
@media (prefers-reduced-motion:reduce){.rd-chip,.rd-step{transition:none}}`;

const mean = a => a.reduce((s, x) => s + x, 0) / (a.length || 1);
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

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
        const tr = re[b] * cos - im[b] * sin, ti = re[b] * sin + im[b] * cos;
        re[b] = re[a] - tr; im[b] = im[a] - ti;
        re[a] += tr; im[a] += ti;
      }
    }
  }
}

function estimateBpmAndStability(env, rate) {
  const m = mean(env);
  const x = env.map(v => v - m);
  const lo = Math.floor(rate * 60 / 200);
  const hi = Math.ceil(rate * 60 / 60);
  if (x.length < hi * 2) return { bpm: 120, stability: 0 };

  let zeroLag = 0;
  for (let i = 0; i < x.length; i++) zeroLag += x[i] * x[i];
  zeroLag = zeroLag / x.length || 1e-9;

  const ac = lag => {
    let s = 0;
    for (let i = lag; i < x.length; i++) s += x[i] * x[i - lag];
    return s / (x.length - lag);
  };

  let best = 0, bestScore = 0, bestRaw = 0;
  for (let lag = lo; lag <= hi; lag++) {
    const raw = ac(lag);
    const oct = Math.log2(rate * 60 / lag / 120);
    const score = raw * Math.exp(-0.5 * (oct / 0.85) ** 2);
    if (score > bestScore) { bestScore = score; best = lag; bestRaw = raw; }
  }
  if (!best) return { bpm: 120, stability: 0 };
  const a = ac(best - 1), b = ac(best), c = ac(best + 1);
  const shift = Math.max(-0.5, Math.min(0.5, 0.5 * (a - c) / (a - 2 * b + c || 1)));
  const bpm = rate * 60 / (best + shift);
  const stability = Math.max(0, Math.min(100, Math.round((bestRaw / zeroLag) * 145)));
  return { bpm, stability };
}

function detectOnsets(env, rate) {
  const win = Math.round(rate * 0.12), gap = Math.round(rate * 0.08);
  const floor = mean(env) * 0.55;
  const times = [];
  let last = -gap;
  for (let i = 1; i < env.length - 1; i++) {
    if (env[i] <= env[i - 1] || env[i] < env[i + 1] || i - last < gap) continue;
    const around = env.slice(Math.max(0, i - win), i + win + 1);
    if (env[i] > mean(around) * 1.45 + floor) {
      times.push({ idx: i, t: i / rate, strength: env[i] });
      last = i;
    }
  }
  return times;
}

function findSections(energyEnv, duration) {
  const bins = Math.min(160, Math.max(24, Math.floor(energyEnv.length / 4)));
  const bucket = new Float32Array(bins);
  for (let i = 0; i < bins; i++) {
    const a = Math.floor(i * energyEnv.length / bins);
    const b = Math.max(a + 1, Math.floor((i + 1) * energyEnv.length / bins));
    let sum = 0;
    for (let j = a; j < b; j++) sum += energyEnv[j];
    bucket[i] = sum / (b - a);
  }
  const peak = Math.max(...bucket, 1e-6);
  const norm = Array.from(bucket, v => v / peak);
  const markers = [];
  const minGap = Math.max(3, Math.floor(bins * 0.09));
  let lastDrop = -minGap, lastBuild = -minGap;

  for (let i = 3; i < bins - 2; i++) {
    const prev = (norm[i - 3] + norm[i - 2] + norm[i - 1]) / 3;
    const curr = (norm[i] + norm[i + 1]) / 2;
    const jump = curr - prev;

    if (jump > 0.2 && curr > 0.58 && i - lastDrop >= minGap) {
      markers.push({ type: 'drop', time: (i / bins) * duration, pos: i / bins, label: `Drop ${fmtTime((i / bins) * duration)}` });
      lastDrop = i;
    } else if (i >= 5 && i - lastBuild >= minGap) {
      const slope = norm[i] - norm[i - 4];
      const rising = norm[i - 1] >= norm[i - 3] * 0.95 && norm[i] >= norm[i - 1] * 0.92;
      if (slope > 0.17 && rising && norm[i] > 0.35 && norm[i] < 0.85) {
        const startPos = (i - 4) / bins;
        markers.push({ type: 'build', time: startPos * duration, pos: startPos, label: `Build ${fmtTime(startPos * duration)}` });
        lastBuild = i;
      }
    }
  }
  markers.sort((a, b) => a.time - b.time);
  return { norm, markers: markers.slice(0, 10) };
}

async function analyzeRhythm(buffer, isStale) {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c));
  const sr = buffer.sampleRate;
  const totalFrames = Math.max(0, Math.floor((buffer.length - SIZE) / HOP) + 1);
  const stride = Math.max(1, Math.floor(totalFrames / 2400));
  const hann = Float32Array.from({ length: SIZE }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / SIZE));
  const re = new Float32Array(SIZE), im = new Float32Array(SIZE), prev = new Float32Array(SIZE / 2);

  const envAll = [], envLow = [], envMid = [], envHigh = [], energyEnv = [];
  for (let f = 0; f < totalFrames; f += stride) {
    let e = 0;
    for (let i = 0; i < SIZE; i++) {
      let mix = 0;
      for (const ch of channels) {
        const s = ch[f * HOP + i];
        mix += s; e += s * s;
      }
      re[i] = (mix / channels.length) * hann[i];
      im[i] = 0;
    }
    energyEnv.push(Math.sqrt(e / (SIZE * channels.length)));
    fft(re, im);

    let fAll = 0, fLow = 0, fMid = 0, fHigh = 0;
    for (let k = 1; k < SIZE / 2; k++) {
      const mag = Math.hypot(re[k], im[k]);
      const logM = Math.log1p(mag);
      const diff = Math.max(0, logM - prev[k]);
      prev[k] = logM;
      const hz = k * sr / SIZE;
      fAll += diff;
      if (hz < 180) fLow += diff;
      else if (hz < 2800) fMid += diff;
      else if (hz < 14000) fHigh += diff;
    }
    envAll.push(f ? fAll : 0);
    envLow.push(f ? fLow : 0);
    envMid.push(f ? fMid : 0);
    envHigh.push(f ? fHigh : 0);

    if ((f / stride) % 250 === 249) {
      await new Promise(done => setTimeout(done));
      if (isStale()) return null;
    }
  }

  const rate = sr / (HOP * stride);
  const { bpm, stability } = estimateBpmAndStability(envAll, rate);
  const onsets = detectOnsets(envAll, rate);
  const stepSec = 60 / bpm / 4;

  // Build 16-step beat grid averaged across all bars
  const grid = [new Float32Array(16), new Float32Array(16), new Float32Array(16)];
  const counts = new Float32Array(16);
  for (let i = 0; i < envAll.length; i++) {
    const t = i / rate;
    const step = Math.floor(t / stepSec) % 16;
    grid[0][step] += envLow[i];
    grid[1][step] += envMid[i];
    grid[2][step] += envHigh[i];
    counts[step] += 1;
  }
  const normalizedGrid = grid.map(lane => {
    const avg = Array.from(lane, (v, i) => v / (counts[i] || 1));
    const max = Math.max(...avg, 1e-6);
    return avg.map(v => Math.min(1, v / max));
  });

  // Syncopation metric: energy on offbeat 16ths (odd steps) vs on-beats
  let onBeat = 0, offBeat = 0;
  for (let s = 0; s < 16; s++) {
    const total = normalizedGrid[0][s] + normalizedGrid[1][s] + normalizedGrid[2][s];
    if (s % 2 === 0) onBeat += total; else offBeat += total;
  }
  const syncopation = Math.round((offBeat / (onBeat + offBeat || 1)) * 100);

  const { norm: heatmap, markers } = findSections(energyEnv, buffer.duration);

  return {
    bpm,
    stability,
    onsets,
    density: onsets.length / Math.max(0.5, buffer.duration),
    syncopation,
    stepSec,
    grid: normalizedGrid,
    heatmap,
    markers,
    envAll,
    rate
  };
}

export function createRhythmDetective(root, engine) {
  injectStyle('style-rhythm', CSS);

  root.innerHTML = `
    <div class="rd">
      <div class="rd-stats">
        <div class="rd-stat"><h4>Detected Tempo</h4><b data-stat="bpm">--</b></div>
        <div class="rd-stat"><h4>Tempo Stability</h4><b data-stat="stability">--%</b></div>
        <div class="rd-stat"><h4>Total Onsets</h4><b data-stat="onsets">--</b></div>
        <div class="rd-stat"><h4>Density</h4><b data-stat="density">--/s</b></div>
        <div class="rd-stat"><h4>Syncopation</h4><b data-stat="sync">--%</b></div>
      </div>

      <section class="rd-panel">
        <div class="rd-head">
          <h3>Build-Up &amp; Drop Heatmap</h3>
          <div class="rd-markers" data-role="markers"><span class="rd-note">Click timeline to seek</span></div>
        </div>
        <div class="rd-timeline-wrap">
          <canvas data-role="timeline" aria-label="Clickable rhythm heatmap and onset timeline"></canvas>
        </div>
      </section>

      <section class="rd-panel">
        <div class="rd-head">
          <h3>16-Step Beat Grid</h3>
          <span class="rd-note">Click any step to jump to that beat slot</span>
        </div>
        <div class="rd-step-nums"><span></span>${Array.from({ length: 16 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>
        <div class="rd-grid" data-role="grid"></div>
        <p class="rd-note" data-role="status">Load a track or start the Synth Demo to detect beats, drops, and groove patterns.</p>
      </section>
    </div>`;

  const statEls = Object.fromEntries([...root.querySelectorAll('[data-stat]')].map(el => [el.dataset.stat, el]));
  const markersEl = root.querySelector('[data-role="markers"]');
  const timeline = root.querySelector('[data-role="timeline"]');
  const ctx = timeline.getContext('2d');
  const gridEl = root.querySelector('[data-role="grid"]');
  const statusEl = root.querySelector('[data-role="status"]');

  const lanes = ['Kick / Low', 'Snare / Mid', 'Hat / High'];
  gridEl.innerHTML = lanes.map((name, lane) => `
    <span class="rd-lane-lbl">${name}</span>
    ${Array.from({ length: 16 }, (_, step) =>
      `<button type="button" class="rd-step ${step % 4 === 0 ? 'beat' : ''}" data-lane="${lane}" data-step="${step}" aria-label="${name} step ${step + 1}"><i style="height:0%"></i></button>`
    ).join('')}`).join('');

  const stepBtns = [...root.querySelectorAll('.rd-step')];
  const stepFills = stepBtns.map(b => b.querySelector('i'));

  let analyzedBuf = null, data = null, busy = false, raf = 0, lastStep = -1;
  let ink = '#17151f', paper = '#fffdf6', red = '#e8432e', yellow = '#ffcb2f', blue = '#2f6fd0', muted = '#55505f';

  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue('--line').trim() || '#17151f';
    paper = css.getPropertyValue('--surface').trim() || '#fffdf6';
    red = css.getPropertyValue('--red').trim() || '#e8432e';
    yellow = css.getPropertyValue('--yellow').trim() || '#ffcb2f';
    blue = css.getPropertyValue('--blue').trim() || '#2f6fd0';
    muted = css.getPropertyValue('--muted').trim() || '#55505f';
    drawTimeline();
  }
  readTheme();
  window.addEventListener('themechange', readTheme);

  function resize() {
    const { width, height } = timeline.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    timeline.width = Math.round(Math.max(1, width) * dpr);
    timeline.height = Math.round(Math.max(1, height) * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(() => { resize(); drawTimeline(); }).observe(timeline);

  function updateUI() {
    if (!data) {
      statEls.bpm.textContent = '--';
      statEls.stability.textContent = '--%';
      statEls.onsets.textContent = '--';
      statEls.density.textContent = '--/s';
      statEls.sync.textContent = '--%';
      markersEl.innerHTML = '<span class="rd-note">Click timeline to seek</span>';
      stepFills.forEach(el => el.style.height = '0%');
      drawTimeline();
      return;
    }

    statEls.bpm.textContent = `${data.bpm.toFixed(1)}`;
    statEls.stability.textContent = `${data.stability}%`;
    statEls.onsets.textContent = String(data.onsets.length);
    statEls.density.textContent = `${data.density.toFixed(1)}/s`;
    statEls.sync.textContent = `${data.syncopation}%`;

    if (data.markers.length) {
      markersEl.innerHTML = data.markers.map(m =>
        `<button type="button" class="rd-chip ${m.type}" data-seek="${m.time}">${m.type === 'drop' ? '⚡ ' : '↗ '}${m.label}</button>`
      ).join('');
    } else {
      markersEl.innerHTML = '<span class="rd-note">Steady groove — no sharp drops detected</span>';
    }

    stepBtns.forEach((btn, idx) => {
      const lane = Number(btn.dataset.lane);
      const step = Number(btn.dataset.step);
      stepFills[idx].style.height = `${Math.round(data.grid[lane][step] * 100)}%`;
    });
    drawTimeline();
  }

  markersEl.addEventListener('click', e => {
    const btn = e.target.closest('[data-seek]');
    if (!btn) return;
    engine.seek(Number(btn.dataset.seek));
  });

  gridEl.addEventListener('click', e => {
    const btn = e.target.closest('.rd-step');
    if (!btn || !data || !engine.duration) return;
    const step = Number(btn.dataset.step);
    const barLen = data.stepSec * 16;
    const currentBar = Math.floor(engine.currentTime / barLen);
    const target = Math.min(engine.duration - 0.05, currentBar * barLen + step * data.stepSec);
    engine.seek(Math.max(0, target));
  });

  timeline.addEventListener('pointerdown', e => {
    if (!engine.duration) return;
    const rect = timeline.getBoundingClientRect();
    const t = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    engine.seek(t * engine.duration);
  });

  function drawTimeline() {
    const rect = timeline.getBoundingClientRect();
    const w = rect.width, h = rect.height;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);

    if (!data) {
      ctx.fillStyle = muted;
      ctx.font = '700 14px "Comic Neue", cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(busy ? 'Analyzing rhythm & onsets…' : 'No track analyzed yet', w / 2, h / 2);
      return;
    }

    const hm = data.heatmap;
    const bw = w / hm.length;

    // Heatmap bars
    for (let i = 0; i < hm.length; i++) {
      const v = hm[i];
      const barH = Math.max(4, v * (h - 26));
      ctx.fillStyle = v > 0.72 ? red : v > 0.45 ? yellow : blue;
      ctx.globalAlpha = 0.25 + v * 0.6;
      ctx.fillRect(i * bw, h - barH, Math.max(1, bw - 1), barH);
    }
    ctx.globalAlpha = 1;

    // Smooth energy outline
    ctx.beginPath();
    for (let i = 0; i < hm.length; i++) {
      const x = (i + 0.5) * bw;
      const y = h - Math.max(4, hm[i] * (h - 26));
      if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Onset tick marks along bottom edge
    ctx.strokeStyle = ink;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    const dur = engine.duration || 1;
    for (let i = 0; i < data.onsets.length; i++) {
      const x = (data.onsets[i].t / dur) * w;
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x, h - 10);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Build-up & drop vertical pins
    for (const m of data.markers) {
      const x = m.pos * w;
      ctx.strokeStyle = m.type === 'drop' ? red : yellow;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();

      ctx.fillStyle = m.type === 'drop' ? red : yellow;
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.fillRect(x - 16, 4, 32, 16);
      ctx.strokeRect(x - 16, 4, 32, 16);
      ctx.fillStyle = m.type === 'drop' ? '#fff' : '#17151f';
      ctx.font = '700 9.5px "Comic Neue", cursive';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(m.type === 'drop' ? 'DROP' : 'BUILD', x, 12);
    }

    // Playhead
    const px = Math.max(0, Math.min(1, engine.currentTime / dur)) * w;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px, 0);
    ctx.lineTo(px, h);
    ctx.stroke();
    ctx.strokeStyle = paper;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  async function maybeAnalyze() {
    const { buffer } = engine;
    if (buffer === analyzedBuf) return;
    analyzedBuf = buffer;
    data = null;
    updateUI();
    if (!buffer) {
      statusEl.textContent = 'Load a track or start the Synth Demo to detect beats, drops, and groove patterns.';
      return;
    }
    busy = true;
    statusEl.textContent = 'Scanning spectral flux, onset peaks & tempo stability…';
    const result = await analyzeRhythm(buffer, () => engine.buffer !== buffer);
    if (engine.buffer !== buffer) return;
    busy = false;
    data = result;
    statusEl.textContent = result
      ? `Found ${result.onsets.length} onsets at ~${result.bpm.toFixed(1)} BPM (${result.stability}% stable).`
      : 'Rhythm analysis cancelled.';
    updateUI();
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    maybeAnalyze();
    if (data) {
      drawTimeline();
      const step = engine.isPlaying ? Math.floor(engine.currentTime / data.stepSec) % 16 : -1;
      if (step !== lastStep) {
        lastStep = step;
        stepBtns.forEach(btn => btn.classList.toggle('now', Number(btn.dataset.step) === step));
      }
    }
  }

  return {
    start() {
      resize();
      if (!raf) raf = requestAnimationFrame(frame);
      drawTimeline();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
