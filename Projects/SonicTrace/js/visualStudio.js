// Visual Studio: theme palette customizer, composition controls, PNG capture & .webm audio+video export.
const PALETTES = [
  { name: 'Sonic Comic', bg: '#fff3c9', surface: '#fffdf6', ink: '#17151f', primary: '#e8432e', secondary: '#ffcb2f', tertiary: '#2f6fd0' },
  { name: 'Neon Arcade', bg: '#161128', surface: '#221b3b', ink: '#f8f5ff', primary: '#ff3b9a', secondary: '#00e5ff', tertiary: '#ffe600' },
  { name: 'Sunset Pop', bg: '#ffe3d8', surface: '#fff7f2', ink: '#25172c', primary: '#ff512f', secondary: '#f9a825', tertiary: '#6a1b9a' },
  { name: 'Acid Mint', bg: '#e4fff4', surface: '#f7fffb', ink: '#0d261d', primary: '#00b87c', secondary: '#d8ff3e', tertiary: '#1b6ef3' },
  { name: 'Noir Gold', bg: '#141418', surface: '#1f1f26', ink: '#f5f0e1', primary: '#f4c430', secondary: '#ff6f61', tertiary: '#5eead4' },
  { name: 'Cyber Berry', bg: '#1c1026', surface: '#2b1838', ink: '#fff0fb', primary: '#c026d3', secondary: '#38bdf8', tertiary: '#fb7185' }
];

const ASPECTS = [
  { id: 'fill', label: 'Fill', w: 0, h: 0 },
  { id: '16:9', label: '16:9', w: 1280, h: 720 },
  { id: '1:1', label: '1:1', w: 1080, h: 1080 },
  { id: '9:16', label: '9:16', w: 720, h: 1280 }
];

const VIZ_MODES = [
  { id: 'ring', label: 'Radial Ring' },
  { id: 'scope', label: 'Oscilloscope' },
  { id: 'terrain', label: 'Terrain' },
  { id: 'star', label: 'Starburst' },
  { id: 'ribbon', label: 'Ribbon Wave' }
];

const CSS = `
.vs{flex:1;min-height:0;overflow:auto;display:grid;gap:12px;grid-template-columns:minmax(280px,1.5fr) minmax(240px,1fr);padding:2px 6px 6px 2px}
.vs-preview{position:relative;min-height:280px;display:grid;place-items:center;border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);background:radial-gradient(var(--dots) 1.5px,transparent 2px) 0 0/12px 12px var(--bg);overflow:hidden;padding:12px}
.vs-canvas-box{position:relative;width:100%;height:100%;display:grid;place-items:center}
.vs-preview canvas{max-width:100%;max-height:100%;border:3px solid var(--line);box-shadow:4px 4px 0 var(--line);background:var(--surface)}
.vs-rec-badge{position:absolute;top:14px;left:14px;display:inline-flex;align-items:center;gap:6px;padding:4px 10px;background:#e8432e;color:#fff;border:2.5px solid #17151f;border-radius:999px;font-size:12px;box-shadow:2px 2px 0 #17151f}
.vs-rec-badge i{width:8px;height:8px;border-radius:50%;background:#fff;animation:vsBlink 1s infinite}
@keyframes vsBlink{50%{opacity:.25}}
.vs-controls{display:flex;flex-direction:column;gap:10px;padding:12px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);overflow:auto;min-height:0}
.vs-sec{display:flex;flex-direction:column;gap:6px}
.vs-sec h3{font-family:Bangers,Impact,fantasy;font-size:18px;font-weight:400;letter-spacing:.04em}
.vs-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.vs-btn{padding:6px 11px;font-size:12.5px;white-space:nowrap;background:var(--surface);border:2.5px solid var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--line);transition:transform .1s,box-shadow .1s;cursor:pointer}
.vs-btn:hover:not(:disabled){transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--line)}
.vs-btn:active:not(:disabled){transform:translate(3px,3px);box-shadow:0 0 0 var(--line)}
.vs-btn.active{color:#fff;background:var(--blue)}
.vs-btn.yellow{color:#17151f;background:var(--yellow)}
.vs-btn.red{color:#fff;background:var(--red)}
.vs-btn:disabled{opacity:.45;cursor:default}
.vs-swatch{width:28px;height:28px;padding:0;border:2.5px solid var(--line);border-radius:5px;cursor:pointer;background:none}
.vs-colors{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;text-align:center;font-size:10.5px;color:var(--muted)}
.vs-colors label{display:flex;flex-direction:column;align-items:center;gap:3px}
.vs-pal{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;font-size:11.5px;border:2px solid var(--line);border-radius:999px;background:var(--bg);cursor:pointer;box-shadow:2px 2px 0 var(--line)}
.vs-pal i{display:inline-block;width:9px;height:9px;border-radius:50%;border:1px solid var(--line)}
.vs-slider{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:12.5px}
.vs-slider input[type="range"]{flex:1;max-width:160px}
.vs-text{width:100%;padding:6px 8px;font:700 13px "Comic Neue",cursive;color:var(--text);background:var(--bg);border:2px solid var(--line);border-radius:5px}
.vs-note{font-size:12px;color:var(--muted)}
@media (max-width:860px){.vs{grid-template-columns:1fr}.vs-preview{min-height:260px}}
@media (prefers-reduced-motion:reduce){.vs-btn{transition:none}.vs-rec-badge i{animation:none}}`;

function injectStyle(id, css) {
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.append(el);
}

function pickMimeType() {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm'
  ];
  return candidates.find(m => window.MediaRecorder?.isTypeSupported?.(m)) || '';
}

export function createVisualStudio(root, engine) {
  injectStyle('style-visualstudio', CSS);

  root.innerHTML = `
    <div class="vs">
      <section class="vs-preview">
        <div class="vs-canvas-box" data-role="box">
          <canvas data-role="canvas" aria-label="Visual Studio composition preview"></canvas>
        </div>
        <span class="vs-rec-badge" data-role="recBadge" hidden><i></i><span data-role="recTime">REC 0:00</span></span>
      </section>

      <aside class="vs-controls">
        <div class="vs-sec">
          <h3>Palette Presets</h3>
          <div class="vs-row">
            ${PALETTES.map((p, i) => `
              <button type="button" class="vs-pal" data-pal="${i}">
                <i style="background:${p.primary}"></i><i style="background:${p.secondary}"></i><i style="background:${p.tertiary}"></i>${p.name}
              </button>`).join('')}
          </div>
          <div class="vs-colors">
            <label><input class="vs-swatch" type="color" data-col="primary"><span>Primary</span></label>
            <label><input class="vs-swatch" type="color" data-col="secondary"><span>Second</span></label>
            <label><input class="vs-swatch" type="color" data-col="tertiary"><span>Third</span></label>
            <label><input class="vs-swatch" type="color" data-col="ink"><span>Ink</span></label>
            <label><input class="vs-swatch" type="color" data-col="surface"><span>Canvas</span></label>
          </div>
          <div class="vs-row">
            <button type="button" class="vs-btn" data-act="applyTheme">Apply Palette to App</button>
          </div>
        </div>

        <div class="vs-sec">
          <h3>Composition</h3>
          <div class="vs-row">
            ${VIZ_MODES.map((m, i) => `<button type="button" class="vs-btn ${i === 0 ? 'active' : ''}" data-vmode="${m.id}">${m.label}</button>`).join('')}
          </div>
          <div class="vs-row">
            ${ASPECTS.map((a, i) => `<button type="button" class="vs-btn ${i === 0 ? 'active' : ''}" data-aspect="${a.id}">${a.label}</button>`).join('')}
          </div>
          <label class="vs-slider"><span>Reactivity</span><input type="range" data-opt="gain" min="0.5" max="2.0" step="0.05" value="1.15"></label>
          <label class="vs-slider"><span>Line Weight</span><input type="range" data-opt="weight" min="1" max="8" step="0.5" value="3"></label>
          <label class="vs-slider"><span>Halftone Dots</span><input type="checkbox" data-opt="dots" checked></label>
          <input class="vs-text" type="text" data-opt="stamp" placeholder="Optional canvas title stamp (e.g. SONICTRACE)" maxlength="48" value="SONICTRACE">
        </div>

        <div class="vs-sec">
          <h3>Export</h3>
          <div class="vs-row">
            <button type="button" class="vs-btn yellow" data-act="png">Capture PNG</button>
            <button type="button" class="vs-btn red" data-act="rec">Record .WebM</button>
          </div>
          <p class="vs-note" data-role="status">Pick a palette, frame your composition, then snap a PNG or record reactive video + audio.</p>
        </div>
      </aside>
    </div>`;

  const box = root.querySelector('[data-role="box"]');
  const canvas = root.querySelector('[data-role="canvas"]');
  const ctx = canvas.getContext('2d');
  const recBadge = root.querySelector('[data-role="recBadge"]');
  const recTime = root.querySelector('[data-role="recTime"]');
  const statusEl = root.querySelector('[data-role="status"]');
  const recBtn = root.querySelector('[data-act="rec"]');
  const colInputs = Object.fromEntries([...root.querySelectorAll('[data-col]')].map(el => [el.dataset.col, el]));
  const stampInput = root.querySelector('[data-opt="stamp"]');
  const gainInput = root.querySelector('[data-opt="gain"]');
  const weightInput = root.querySelector('[data-opt="weight"]');
  const dotsInput = root.querySelector('[data-opt="dots"]');

  const state = {
    palette: { ...PALETTES[0] },
    mode: 'ring',
    aspect: 'fill',
    gain: 1.15,
    weight: 3,
    dots: true,
    stamp: 'SONICTRACE'
  };

  let raf = 0, last = 0, bass = 0;
  let recorder = null, recChunks = [], recStart = 0, recTimer = 0;
  const ringBars = new Float32Array(64);
  const ridges = [new Float32Array(56), new Float32Array(56), new Float32Array(56)];

  function syncColorInputs() {
    for (const [k, input] of Object.entries(colInputs)) {
      input.value = state.palette[k] || '#000000';
    }
  }
  syncColorInputs();

  function resizeCanvas() {
    const asp = ASPECTS.find(a => a.id === state.aspect) || ASPECTS[0];
    const br = box.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w, h;
    if (asp.w && asp.h) {
      if (recorder && recorder.state === 'recording') return; // don't resize mid-recording
      const targetRatio = asp.w / asp.h;
      const boxW = Math.max(120, br.width - 8);
      const boxH = Math.max(120, br.height - 8);
      if (boxW / boxH > targetRatio) { h = boxH; w = h * targetRatio; }
      else { w = boxW; h = w / targetRatio; }
      canvas.style.width = `${Math.round(w)}px`;
      canvas.style.height = `${Math.round(h)}px`;
      canvas.width = asp.w;
      canvas.height = asp.h;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else {
      w = Math.max(160, br.width - 8);
      h = Math.max(160, br.height - 8);
      canvas.style.width = `${Math.round(w)}px`;
      canvas.style.height = `${Math.round(h)}px`;
      if (recorder && recorder.state === 'recording') return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }
  new ResizeObserver(resizeCanvas).observe(box);

  root.querySelectorAll('[data-pal]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.palette = { ...PALETTES[Number(btn.dataset.pal)] };
      syncColorInputs();
    });
  });

  for (const [k, input] of Object.entries(colInputs)) {
    input.addEventListener('input', () => { state.palette[k] = input.value; });
  }

  root.querySelector('[data-act="applyTheme"]').addEventListener('click', () => {
    const r = document.documentElement.style;
    const p = state.palette;
    r.setProperty('--bg', p.bg);
    r.setProperty('--surface', p.surface);
    r.setProperty('--line', p.ink);
    r.setProperty('--text', p.ink);
    r.setProperty('--red', p.primary);
    r.setProperty('--yellow', p.secondary);
    r.setProperty('--blue', p.tertiary);
    dispatchEvent(new Event('themechange'));
    statusEl.textContent = 'Applied custom palette across the entire SonicTrace app!';
  });

  root.querySelectorAll('[data-vmode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.mode = btn.dataset.vmode;
      root.querySelectorAll('[data-vmode]').forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  root.querySelectorAll('[data-aspect]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.aspect = btn.dataset.aspect;
      root.querySelectorAll('[data-aspect]').forEach(b => b.classList.toggle('active', b === btn));
      resizeCanvas();
    });
  });

  gainInput.addEventListener('input', () => { state.gain = Number(gainInput.value); });
  weightInput.addEventListener('input', () => { state.weight = Number(weightInput.value); });
  dotsInput.addEventListener('change', () => { state.dots = dotsInput.checked; });
  stampInput.addEventListener('input', () => { state.stamp = stampInput.value; });

  function drawHalftone(w, h, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.09;
    const step = 18;
    for (let y = step / 2; y < h; y += step) {
      for (let x = step / 2; x < w; x += step) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function renderFrame(now, dt) {
    const asp = ASPECTS.find(a => a.id === state.aspect) || ASPECTS[0];
    const dpr = asp.w ? 1 : Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    if (!w || !h) return;

    const p = state.palette;
    const g = state.gain;
    const lw = state.weight;
    const freq = engine.getFreqData();
    const time = engine.getTimeData();
    const active = engine.isPlaying || engine.isMicActive;
    const rawBass = active ? (freq[1] + freq[2] + freq[3] + freq[4]) / 1020 : 0.08 + 0.04 * Math.sin(now * 0.002);
    bass += (Math.min(1.4, rawBass * g) - bass) * Math.min(1, dt * 14);

    ctx.fillStyle = p.surface;
    ctx.fillRect(0, 0, w, h);
    if (state.dots) drawHalftone(w, h, p.ink);

    const cx = w / 2, cy = h / 2, minDim = Math.min(w, h);
    const cols = [p.primary, p.secondary, p.tertiary];

    if (state.mode === 'ring') {
      const r = minDim * 0.2 * (1 + bass * 0.22);
      const reach = minDim * 0.25;
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = lw + 2 + bass * 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r - 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineCap = 'round';
      ctx.lineWidth = Math.max(2, (Math.PI * 2 * r / 128) * 0.55);
      const spin = now * 0.00018 - Math.PI / 2;
      for (let i = 0; i < 64; i++) {
        const bin = Math.min(freq.length - 1, Math.floor(1 + (i / 64) ** 2.2 * (freq.length * 0.65)));
        const target = active ? Math.min(1.2, (freq[bin] / 255) * g) : 0.1 + 0.08 * Math.sin(now * 0.003 + i * 0.3);
        ringBars[i] += (target - ringBars[i]) * Math.min(1, dt * 18);
      }
      for (let i = 0; i < 128; i++) {
        const k = Math.min(i, 127 - i);
        const a = spin + (i / 128) * Math.PI * 2;
        const end = r + 4 + ringBars[k] * reach;
        ctx.strokeStyle = cols[Math.floor((k / 64) * 2.99)];
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.lineTo(cx + Math.cos(a) * end, cy + Math.sin(a) * end);
        ctx.stroke();
      }
    } else if (state.mode === 'scope') {
      const n = time.length >> 1;
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, p.primary);
      grad.addColorStop(0.5, p.secondary);
      grad.addColorStop(1, p.tertiary);
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = (i / (n - 1)) * w;
        const v = active ? ((time[i] - 128) / 128) * g : Math.sin(now * 0.004 + i * 0.04) * 0.12;
        const y = cy - v * h * 0.36;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.strokeStyle = p.ink;
      ctx.lineWidth = lw + 5;
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.strokeStyle = grad;
      ctx.lineWidth = lw + 1;
      ctx.stroke();
    } else if (state.mode === 'terrain') {
      const bases = [0.5, 0.7, 0.9];
      const ranges = [
        [2000, 14000],
        [180, 2000],
        [25, 180]
      ];
      const perBin = engine.sampleRate / 2 / freq.length;
      ridges.forEach((pts, b) => {
        const [lo, hi] = ranges[b];
        for (let j = 0; j < pts.length; j++) {
          const hz = lo * (hi / lo) ** (j / pts.length);
          const idx = Math.min(freq.length - 1, Math.max(1, Math.round(hz / perBin)));
          const target = active ? Math.min(1.15, (freq[idx] / 255) * g) : 0.15 + 0.07 * Math.sin(now * 0.002 + j * 0.25 + b);
          pts[j] += (target - pts[j]) * Math.min(1, dt * 16);
        }
        const by = h * bases[b];
        const amp = h * 0.34;
        const path = new Path2D();
        path.moveTo(0, by - pts[0] * amp);
        for (let j = 1; j < pts.length; j++) {
          path.lineTo((j / (pts.length - 1)) * w, by - pts[j] * amp);
        }
        const fill = new Path2D(path);
        fill.lineTo(w, h); fill.lineTo(0, h); fill.closePath();
        ctx.fillStyle = cols[2 - b];
        ctx.fill(fill);
        ctx.strokeStyle = p.ink;
        ctx.lineWidth = lw;
        ctx.stroke(path);
      });
    } else if (state.mode === 'star') {
      const spikes = 24;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(now * 0.0003);
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const bin = 2 + (i % spikes) * 6;
        const energy = active ? Math.min(1.2, (freq[bin] / 255) * g) : 0.2;
        const rad = i % 2 === 0
          ? minDim * (0.26 + energy * 0.22 + bass * 0.08)
          : minDim * (0.12 + bass * 0.06);
        if (i) ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        else ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath();
      ctx.fillStyle = p.secondary;
      ctx.fill();
      ctx.lineWidth = lw + 2;
      ctx.strokeStyle = p.ink;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, 0, minDim * (0.1 + bass * 0.08), 0, Math.PI * 2);
      ctx.fillStyle = p.primary;
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else {
      // Ribbon Wave (3 layered comic ribbons)
      for (let l = 0; l < 3; l++) {
        ctx.beginPath();
        for (let i = 0; i <= 80; i++) {
          const x = (i / 80) * w;
          const idx = Math.min(freq.length - 1, 2 + i * 2 + l * 8);
          const mag = active ? (freq[idx] / 255) * g : 0.2;
          const y = cy + (l - 1) * minDim * 0.14 + Math.sin(now * 0.003 + i * 0.18 + l * 1.4) * (minDim * 0.06 + mag * minDim * 0.14);
          if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.strokeStyle = p.ink;
        ctx.lineWidth = lw + 10;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.strokeStyle = cols[l];
        ctx.lineWidth = lw + 4;
        ctx.stroke();
      }
    }

    // Optional comic title stamp
    if (state.stamp.trim()) {
      const fs = Math.max(20, minDim * 0.065);
      ctx.save();
      ctx.font = `400 ${fs}px Bangers, Impact, fantasy`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.lineWidth = Math.max(5, fs * 0.18);
      ctx.lineJoin = 'round';
      ctx.strokeStyle = p.ink;
      ctx.strokeText(state.stamp.toUpperCase(), cx, h - 18);
      ctx.fillStyle = p.secondary;
      ctx.fillText(state.stamp.toUpperCase(), cx, h - 18);
      ctx.restore();
    }
  }

  root.querySelector('[data-act="png"]').addEventListener('click', () => {
    const a = document.createElement('a');
    a.download = `sonictrace-${state.mode}-${Date.now()}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
    statusEl.textContent = 'Captured high-resolution PNG frame!';
  });

  function stopRecording() {
    if (recorder && recorder.state !== 'inactive') recorder.stop();
    clearInterval(recTimer);
    recBadge.hidden = true;
    recBtn.textContent = 'Record .WebM';
    recBtn.classList.remove('active');
  }

  recBtn.addEventListener('click', async () => {
    if (recorder && recorder.state === 'recording') {
      stopRecording();
      return;
    }
    if (!window.MediaRecorder || !canvas.captureStream) {
      statusEl.textContent = 'MediaRecorder or canvas capture is not supported in this browser.';
      return;
    }
    try {
      await engine.init();
      const videoStream = canvas.captureStream(30);
      const tracks = [...videoStream.getVideoTracks()];
      const audioStream = engine.getCaptureStream();
      if (audioStream) tracks.push(...audioStream.getAudioTracks());

      const mimeType = pickMimeType();
      const combined = new MediaStream(tracks);
      recChunks = [];
      recorder = new MediaRecorder(combined, mimeType ? { mimeType } : undefined);
      recorder.ondataavailable = e => { if (e.data.size) recChunks.push(e.data); };
      recorder.onstop = () => {
        const blob = new Blob(recChunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.download = `sonictrace-${state.mode}-${Date.now()}.webm`;
        a.href = url;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        statusEl.textContent = `Exported .webm (${(blob.size / 1024).toFixed(0)} KB)!`;
        resizeCanvas();
      };

      recorder.start();
      recStart = performance.now();
      recBadge.hidden = false;
      recBtn.textContent = 'Stop & Save';
      recBtn.classList.add('active');
      statusEl.textContent = audioStream ? 'Recording video + audio…' : 'Recording video…';
      recTimer = setInterval(() => {
        const s = Math.floor((performance.now() - recStart) / 1000);
        recTime.textContent = `REC ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      }, 250);
    } catch (err) {
      statusEl.textContent = `Recording failed: ${err.message || err.name}`;
      stopRecording();
    }
  });

  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000 || 0.016);
    last = now;
    renderFrame(now, dt);
    raf = requestAnimationFrame(frame);
  }

  return {
    start() {
      resizeCanvas();
      last = performance.now();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
