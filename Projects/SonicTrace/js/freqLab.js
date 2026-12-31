// Frequency Lab: live BiquadFilterNode studio with interactive response curve & stem presets.
const MIN_HZ = 20;
const MAX_HZ = 20000;
const DB_RANGE = 24;
const CURVE_POINTS = 256;

const TYPES = [
  { id: 'lowpass', label: 'Low-Pass', usesGain: false },
  { id: 'highpass', label: 'High-Pass', usesGain: false },
  { id: 'bandpass', label: 'Band-Pass', usesGain: false },
  { id: 'notch', label: 'Notch', usesGain: false },
  { id: 'peaking', label: 'Peaking EQ', usesGain: true },
  { id: 'lowshelf', label: 'Low Shelf', usesGain: true },
  { id: 'highshelf', label: 'High Shelf', usesGain: true }
];

const PRESETS = [
  { name: 'Flat', patch: { enabled: false, type: 'lowpass', frequency: 1200, Q: 1, gain: 0 } },
  { name: 'Sub & Bass', patch: { enabled: true, type: 'lowpass', frequency: 180, Q: 1.4, gain: 0 } },
  { name: 'Vocals / Mids', patch: { enabled: true, type: 'bandpass', frequency: 1100, Q: 1.2, gain: 0 } },
  { name: 'Air & Hats', patch: { enabled: true, type: 'highpass', frequency: 4200, Q: 1.1, gain: 0 } },
  { name: 'Kill Bass', patch: { enabled: true, type: 'highpass', frequency: 240, Q: 0.9, gain: 0 } },
  { name: 'Telephone', patch: { enabled: true, type: 'bandpass', frequency: 1450, Q: 2.8, gain: 0 } },
  { name: 'Warm Radio', patch: { enabled: true, type: 'lowpass', frequency: 2600, Q: 0.8, gain: 0 } },
  { name: 'De-Harsh', patch: { enabled: true, type: 'notch', frequency: 3400, Q: 4.5, gain: 0 } }
];

const CSS = `
.freqlab{flex:1;min-height:0;display:grid;grid-template-rows:auto minmax(220px,1fr) auto;gap:12px;overflow:auto;padding:2px 6px 6px 2px}
.fl-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.fl-bar .fl-label{font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em;margin-right:2px}
.fl-btn{padding:6px 12px;font-size:13px;white-space:nowrap;background:var(--surface);border:2.5px solid var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--line);transition:transform .1s,box-shadow .1s;cursor:pointer}
.fl-btn:hover:not(:disabled){transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--line)}
.fl-btn:active:not(:disabled){transform:translate(3px,3px);box-shadow:0 0 0 var(--line)}
.fl-btn[aria-pressed="true"]{color:#fff;background:var(--red)}
.fl-btn.is-active{color:#fff;background:var(--blue)}
.fl-btn.is-bypass{color:#17151f;background:var(--yellow)}
.fl-canvas-wrap{position:relative;min-height:220px;border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);background:radial-gradient(var(--dots) 1.5px,transparent 2px) 0 0/10px 10px var(--surface);overflow:hidden;touch-action:none;cursor:crosshair}
.fl-canvas-wrap canvas{position:absolute;inset:0;width:100%;height:100%}
.fl-hint{position:absolute;top:8px;right:10px;padding:2px 8px;font-size:11px;background:var(--surface);border:2px solid var(--line);border-radius:4px;pointer-events:none;color:var(--muted)}
.fl-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}
.fl-card{padding:10px 12px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:4px 4px 0 var(--line);display:flex;flex-direction:column;gap:6px}
.fl-card-head{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font-size:13px}
.fl-val{font-family:Bangers,Impact,fantasy;font-size:22px;letter-spacing:.04em;font-weight:400;color:var(--text)}
.fl-card input[type="range"]{width:100%}
.fl-meters{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.fl-meter{display:flex;flex-direction:column;gap:4px;font-size:11px}
.fl-meter-track{height:12px;border:2px solid var(--line);background:var(--surface);overflow:hidden}
.fl-meter-track i{display:block;height:100%;transform-origin:left;transform:scaleX(0)}
.fl-meter:nth-child(1) i{background:var(--red)}
.fl-meter:nth-child(2) i{background:var(--yellow)}
.fl-meter:nth-child(3) i{background:var(--blue)}
.fl-presets{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
@media (prefers-reduced-motion:reduce){.fl-btn{transition:none}}`;

const logToHz = t => MIN_HZ * (MAX_HZ / MIN_HZ) ** Math.max(0, Math.min(1, t));
const hzToLog = hz => Math.log(Math.max(MIN_HZ, Math.min(MAX_HZ, hz)) / MIN_HZ) / Math.log(MAX_HZ / MIN_HZ);
const fmtHz = hz => hz >= 1000 ? `${(hz / 1000).toFixed(hz >= 10000 ? 1 : 2)} kHz` : `${Math.round(hz)} Hz`;
const dbToGain = db => 10 ** (db / 20);
const magToDb = m => 20 * Math.log10(Math.max(m, 1e-4));

function injectStyle(id, css) {
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.append(el);
}

export function createFreqLab(root, engine) {
  injectStyle('style-freqlab', CSS);

  root.innerHTML = `
    <div class="freqlab">
      <div class="fl-bar">
        <button type="button" class="fl-btn is-bypass" data-act="toggle" aria-pressed="false">Bypassed</button>
        <button type="button" class="fl-btn" data-act="reset">Reset</button>
        <span class="fl-label" style="margin-left:6px">Type</span>
        <div class="fl-bar" data-role="types">
          ${TYPES.map(t => `<button type="button" class="fl-btn" data-type="${t.id}">${t.label}</button>`).join('')}
        </div>
      </div>
      <div class="fl-canvas-wrap" data-role="wrap">
        <canvas data-role="canvas" aria-label="Frequency response and live spectrum"></canvas>
        <span class="fl-hint" data-role="hint">Drag handle on curve · Frequency &amp; Q/Gain</span>
      </div>
      <div class="fl-grid">
        <label class="fl-card">
          <div class="fl-card-head"><span>Cutoff / Center</span><span class="fl-val" data-val="freq">1.20 kHz</span></div>
          <input type="range" data-input="freq" min="0" max="1" step="0.001" value="0.593">
        </label>
        <label class="fl-card">
          <div class="fl-card-head"><span>Resonance (Q)</span><span class="fl-val" data-val="q">1.0</span></div>
          <input type="range" data-input="q" min="0" max="1" step="0.001" value="0.435">
        </label>
        <label class="fl-card">
          <div class="fl-card-head"><span>Shelf / Peak Gain</span><span class="fl-val" data-val="gain">0.0 dB</span></div>
          <input type="range" data-input="gain" min="-18" max="18" step="0.5" value="0" disabled>
        </label>
        <div class="fl-card">
          <div class="fl-card-head"><span>Live Bands</span><span class="fl-val" data-val="peak">-- Hz</span></div>
          <div class="fl-meters">
            <div class="fl-meter"><span>Bass</span><div class="fl-meter-track"><i data-band="bass"></i></div></div>
            <div class="fl-meter"><span>Mids</span><div class="fl-meter-track"><i data-band="mids"></i></div></div>
            <div class="fl-meter"><span>Air</span><div class="fl-meter-track"><i data-band="highs"></i></div></div>
          </div>
        </div>
      </div>
      <div class="fl-presets">
        <span class="fl-label" style="font-size:12px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em">Presets</span>
        ${PRESETS.map((p, i) => `<button type="button" class="fl-btn" data-preset="${i}">${p.name}</button>`).join('')}
      </div>
    </div>`;

  const canvas = root.querySelector('[data-role="canvas"]');
  const ctx = canvas.getContext('2d');
  const toggleBtn = root.querySelector('[data-act="toggle"]');
  const resetBtn = root.querySelector('[data-act="reset"]');
  const typeBtns = [...root.querySelectorAll('[data-type]')];
  const presetBtns = [...root.querySelectorAll('[data-preset]')];
  const freqInput = root.querySelector('[data-input="freq"]');
  const qInput = root.querySelector('[data-input="q"]');
  const gainInput = root.querySelector('[data-input="gain"]');
  const freqVal = root.querySelector('[data-val="freq"]');
  const qVal = root.querySelector('[data-val="q"]');
  const gainVal = root.querySelector('[data-val="gain"]');
  const peakVal = root.querySelector('[data-val="peak"]');
  const bandBars = {
    bass: root.querySelector('[data-band="bass"]'),
    mids: root.querySelector('[data-band="mids"]'),
    highs: root.querySelector('[data-band="highs"]')
  };

  const freqs = Float32Array.from({ length: CURVE_POINTS }, (_, i) => logToHz(i / (CURVE_POINTS - 1)));
  const view = { w: 0, h: 0, dpr: 1 };
  let raf = 0, dragging = false;
  let ink = '#17151f', paper = '#fffdf6', red = '#e8432e', yellow = '#ffcb2f', blue = '#2f6fd0', muted = '#55505f';
  const bandSmooth = { bass: 0, mids: 0, highs: 0 };

  const qToSlider = q => Math.log(Math.max(0.1, Math.min(20, q)) / 0.1) / Math.log(20 / 0.1);
  const sliderToQ = t => 0.1 * (20 / 0.1) ** Math.max(0, Math.min(1, t));

  function readTheme() {
    const css = getComputedStyle(document.documentElement);
    ink = css.getPropertyValue('--line').trim() || '#17151f';
    paper = css.getPropertyValue('--surface').trim() || '#fffdf6';
    red = css.getPropertyValue('--red').trim() || '#e8432e';
    yellow = css.getPropertyValue('--yellow').trim() || '#ffcb2f';
    blue = css.getPropertyValue('--blue').trim() || '#2f6fd0';
    muted = css.getPropertyValue('--muted').trim() || '#55505f';
  }
  readTheme();
  window.addEventListener('themechange', readTheme);

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    view.dpr = window.devicePixelRatio || 1;
    view.w = width;
    view.h = height;
    canvas.width = Math.round(width * view.dpr);
    canvas.height = Math.round(height * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);

  function syncUI() {
    const s = engine.filterState;
    const meta = TYPES.find(t => t.id === s.type) || TYPES[0];
    toggleBtn.setAttribute('aria-pressed', s.enabled);
    toggleBtn.textContent = s.enabled ? 'Filter ON' : 'Bypassed';
    toggleBtn.classList.toggle('is-bypass', !s.enabled);

    typeBtns.forEach(btn => btn.classList.toggle('is-active', btn.dataset.type === s.type));
    freqInput.value = hzToLog(s.frequency).toFixed(3);
    qInput.value = qToSlider(s.Q).toFixed(3);
    gainInput.value = String(s.gain);
    gainInput.disabled = !meta.usesGain;
    freqVal.textContent = fmtHz(s.frequency);
    qVal.textContent = s.Q.toFixed(1);
    gainVal.textContent = `${s.gain >= 0 ? '+' : ''}${s.gain.toFixed(1)} dB`;

    presetBtns.forEach((btn, i) => {
      const p = PRESETS[i].patch;
      const match = p.enabled === s.enabled && (!p.enabled || (p.type === s.type && Math.abs(p.frequency - s.frequency) < 15 && Math.abs(p.Q - s.Q) < 0.15));
      btn.classList.toggle('is-active', match);
    });
  }

  engine.addEventListener('filterchange', syncUI);
  syncUI();

  toggleBtn.addEventListener('click', async () => {
    await engine.init();
    engine.setFilter({ enabled: !engine.filterState.enabled });
  });

  resetBtn.addEventListener('click', () => engine.resetFilter());

  typeBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      await engine.init();
      engine.setFilter({ type: btn.dataset.type, enabled: true });
    });
  });

  presetBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      await engine.init();
      engine.setFilter(PRESETS[Number(btn.dataset.preset)].patch);
    });
  });

  freqInput.addEventListener('input', () => {
    engine.setFilter({ frequency: logToHz(Number(freqInput.value)), enabled: true });
  });
  qInput.addEventListener('input', () => {
    engine.setFilter({ Q: sliderToQ(Number(qInput.value)), enabled: true });
  });
  gainInput.addEventListener('input', () => {
    engine.setFilter({ gain: Number(gainInput.value), enabled: true });
  });

  // Canvas drag interaction for cutoff frequency + Q (or gain on shelf/peaking filters)
  function pad() {
    return { l: 42, r: 16, t: 18, b: 28 };
  }

  function applyPointer(e) {
    const rect = canvas.getBoundingClientRect();
    const p = pad();
    const pw = Math.max(1, view.w - p.l - p.r);
    const ph = Math.max(1, view.h - p.t - p.b);
    const tx = Math.max(0, Math.min(1, (e.clientX - rect.left - p.l) / pw));
    const ty = Math.max(0, Math.min(1, (e.clientY - rect.top - p.t) / ph));
    const frequency = logToHz(tx);
    const meta = TYPES.find(t => t.id === engine.filterState.type) || TYPES[0];
    if (meta.usesGain) {
      const gain = (0.5 - ty) * 2 * 18;
      engine.setFilter({ frequency, gain: Math.round(gain * 2) / 2, enabled: true });
    } else {
      const Q = sliderToQ(1 - ty);
      engine.setFilter({ frequency, Q, enabled: true });
    }
  }

  canvas.addEventListener('pointerdown', async e => {
    await engine.init();
    dragging = true;
    canvas.setPointerCapture(e.pointerId);
    applyPointer(e);
  });
  canvas.addEventListener('pointermove', e => {
    if (dragging) applyPointer(e);
  });
  canvas.addEventListener('pointerup', e => {
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointercancel', () => { dragging = false; });

  function bandAvg(freq, lo, hi) {
    const perBin = engine.sampleRate / 2 / freq.length;
    const a = Math.max(1, Math.floor(lo / perBin));
    const b = Math.min(freq.length - 1, Math.ceil(hi / perBin));
    let sum = 0, n = 0;
    for (let i = a; i <= b; i++) { sum += freq[i]; n++; }
    return n ? sum / (n * 255) : 0;
  }

  function draw() {
    const { w, h } = view;
    if (!w || !h) return;
    const p = pad();
    const pw = w - p.l - p.r;
    const ph = h - p.t - p.b;
    const midY = p.t + ph / 2;

    ctx.clearRect(0, 0, w, h);

    // Grid lines (log Hz & dB)
    const ticksHz = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000];
    ctx.strokeStyle = ink;
    ctx.font = '700 11px "Comic Neue", cursive';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (const hz of ticksHz) {
      const x = p.l + hzToLog(hz) * pw;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, p.t);
      ctx.lineTo(x, p.t + ph);
      ctx.stroke();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = muted;
      ctx.fillText(hz >= 1000 ? `${hz / 1000}k` : String(hz), x, p.t + ph + 6);
    }

    const ticksDb = [-24, -12, 0, 12, 24];
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const db of ticksDb) {
      const y = midY - (db / DB_RANGE) * (ph / 2);
      ctx.globalAlpha = db === 0 ? 0.35 : 0.14;
      ctx.lineWidth = db === 0 ? 1.5 : 1;
      ctx.beginPath();
      ctx.moveTo(p.l, y);
      ctx.lineTo(p.l + pw, y);
      ctx.stroke();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = muted;
      ctx.fillText(`${db > 0 ? '+' : ''}${db}`, p.l - 6, y);
    }
    ctx.globalAlpha = 1;

    // Live pre-filter (ghost) and post-filter spectra
    const pre = engine.getPreFreqData();
    const post = engine.getFreqData();
    const perBin = engine.sampleRate / 2 / post.length;
    const active = engine.isPlaying || engine.isMicActive;

    const drawSpec = (arr, fillStyle, strokeStyle, alpha) => {
      const path = new Path2D();
      let started = false;
      for (let i = 0; i < CURVE_POINTS; i++) {
        const idx = Math.min(arr.length - 1, Math.max(1, Math.round(freqs[i] / perBin)));
        const val = active ? arr[idx] / 255 : 0;
        const x = p.l + (i / (CURVE_POINTS - 1)) * pw;
        const y = p.t + ph - val * ph * 0.92;
        if (!started) { path.moveTo(x, y); started = true; } else path.lineTo(x, y);
      }
      if (fillStyle) {
        const fillPath = new Path2D(path);
        fillPath.lineTo(p.l + pw, p.t + ph);
        fillPath.lineTo(p.l, p.t + ph);
        fillPath.closePath();
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = fillStyle;
        ctx.fill(fillPath);
        ctx.restore();
      }
      if (strokeStyle) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, alpha + 0.25);
        ctx.strokeStyle = strokeStyle;
        ctx.lineWidth = 2;
        ctx.stroke(path);
        ctx.restore();
      }
    };

    if (engine.filterState.enabled && active) {
      drawSpec(pre, muted, muted, 0.14);
    }
    drawSpec(post, blue, blue, 0.26);

    // Band meters & dominant frequency
    const bass = bandAvg(post, 20, 150);
    const mids = bandAvg(post, 150, 2000);
    const highs = bandAvg(post, 2000, 16000);
    bandSmooth.bass += ((active ? bass : 0) - bandSmooth.bass) * 0.25;
    bandSmooth.mids += ((active ? mids : 0) - bandSmooth.mids) * 0.25;
    bandSmooth.highs += ((active ? highs : 0) - bandSmooth.highs) * 0.25;
    bandBars.bass.style.transform = `scaleX(${Math.min(1, bandSmooth.bass * 1.25)})`;
    bandBars.mids.style.transform = `scaleX(${Math.min(1, bandSmooth.mids * 1.45)})`;
    bandBars.highs.style.transform = `scaleX(${Math.min(1, bandSmooth.highs * 1.8)})`;

    if (active) {
      let bestBin = 1, bestVal = 0;
      for (let i = 1; i < post.length; i++) {
        if (post[i] > bestVal) { bestVal = post[i]; bestBin = i; }
      }
      peakVal.textContent = bestVal > 20 ? fmtHz(bestBin * perBin) : '-- Hz';
    } else {
      peakVal.textContent = '-- Hz';
    }

    // Filter frequency response curve
    const { mag } = engine.getFilterResponse(freqs);
    const s = engine.filterState;
    const curve = new Path2D();
    for (let i = 0; i < CURVE_POINTS; i++) {
      const db = Math.max(-DB_RANGE, Math.min(DB_RANGE, magToDb(mag[i])));
      const x = p.l + (i / (CURVE_POINTS - 1)) * pw;
      const y = midY - (db / DB_RANGE) * (ph / 2);
      if (i) curve.lineTo(x, y); else curve.moveTo(x, y);
    }

    // Subtle shaded area between 0 dB and filter curve
    if (s.enabled) {
      const shade = new Path2D(curve);
      shade.lineTo(p.l + pw, midY);
      shade.lineTo(p.l, midY);
      shade.closePath();
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = yellow;
      ctx.fill(shade);
      ctx.restore();
    }

    // Ink outline + colored inner stroke
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = ink;
    ctx.lineWidth = s.enabled ? 7 : 4;
    ctx.stroke(curve);
    ctx.strokeStyle = s.enabled ? red : yellow;
    ctx.lineWidth = s.enabled ? 3.5 : 2;
    ctx.stroke(curve);
    ctx.restore();

    // Draggable control node
    const hx = p.l + hzToLog(s.frequency) * pw;
    const meta = TYPES.find(t => t.id === s.type) || TYPES[0];
    const hy = meta.usesGain
      ? midY - (s.gain / DB_RANGE) * (ph / 2)
      : p.t + (1 - qToSlider(s.Q)) * ph;

    // Vertical cutoff guide
    ctx.save();
    ctx.setLineDash([5, 5]);
    ctx.strokeStyle = s.enabled ? red : muted;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(hx, p.t);
    ctx.lineTo(hx, p.t + ph);
    ctx.stroke();
    ctx.restore();

    // Handle dot
    ctx.save();
    ctx.fillStyle = s.enabled ? yellow : paper;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(hx, hy, dragging ? 11 : 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(hx, hy, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame() {
    draw();
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      resize();
      syncUI();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
