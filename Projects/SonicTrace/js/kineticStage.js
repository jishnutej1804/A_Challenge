// Kinetic Stage: beat-reactive kinetic typography renderer with 4 modes, .lrc sync, tap-sync & Whisper ASR.
import {
  DEMO_LYRICS,
  WHISPER_LANGUAGES,
  parseLRC,
  formatLRC,
  importPlainText,
  getActiveLyricState,
  transcribeWithWhisper
} from './lyricEngine.js';

const MODES = [
  { id: 'pop', label: 'Pop Burst' },
  { id: 'wave', label: 'Wave' },
  { id: 'split', label: 'Split Band' },
  { id: 'type', label: 'Typewriter' }
];

const CSS = `
.ks{flex:1;min-height:0;overflow:auto;display:grid;gap:12px;grid-template-columns:minmax(280px,1.55fr) minmax(240px,1fr);grid-template-rows:auto minmax(240px,1fr);padding:2px 6px 6px 2px}
.ks-bar{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.ks-btn{padding:6px 12px;font-size:13px;white-space:nowrap;background:var(--surface);border:2.5px solid var(--line);border-radius:6px;box-shadow:3px 3px 0 var(--line);transition:transform .1s,box-shadow .1s;cursor:pointer}
.ks-btn:hover:not(:disabled){transform:translate(-1px,-1px);box-shadow:4px 4px 0 var(--line)}
.ks-btn:active:not(:disabled){transform:translate(3px,3px);box-shadow:0 0 0 var(--line)}
.ks-btn.active{color:#fff;background:var(--blue)}
.ks-btn.accent{color:#17151f;background:var(--yellow)}
.ks-btn.danger{color:#fff;background:var(--red)}
.ks-btn:disabled{opacity:.45;cursor:default}
.ks-select{padding:5px 8px;font:inherit;font-size:13px;color:var(--text);background:var(--surface);border:2.5px solid var(--line);border-radius:6px}
.ks-stage-wrap{position:relative;min-height:240px;border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);background:var(--surface);overflow:hidden}
.ks-stage-wrap canvas{position:absolute;inset:0;width:100%;height:100%}
.ks-side{display:flex;flex-direction:column;gap:8px;padding:10px 12px;background:var(--surface);border:3px solid var(--line);border-radius:4px;box-shadow:5px 5px 0 var(--line);min-height:0;overflow:hidden}
.ks-side-head{display:flex;justify-content:space-between;align-items:center;gap:8px}
.ks-side-head h3{font-family:Bangers,Impact,fantasy;font-size:20px;font-weight:400;letter-spacing:.04em}
.ks-list{flex:1;min-height:120px;overflow:auto;display:flex;flex-direction:column;gap:5px;padding-right:4px}
.ks-row{display:flex;gap:8px;align-items:baseline;text-align:left;padding:6px 8px;border:2px solid var(--line);border-radius:4px;background:var(--bg);font-size:13px;cursor:pointer}
.ks-row.active{background:var(--yellow);color:#17151f;box-shadow:3px 3px 0 var(--line)}
.ks-row time{font-family:monospace;font-size:11px;opacity:.75;flex-shrink:0}
.ks-editor{display:flex;flex-direction:column;gap:6px;flex:1;min-height:120px}
.ks-editor textarea{flex:1;min-height:100px;resize:none;padding:8px;font:700 13px/1.4 "Comic Neue",cursive;color:var(--text);background:var(--bg);border:2px solid var(--line);border-radius:4px}
.ks-size{display:flex;align-items:center;gap:6px;font-size:12px;color:var(--muted);margin-left:auto}
.ks-size input{width:80px}
.ks-status{font-size:12px;color:var(--muted)}
@media (max-width:860px){.ks{grid-template-columns:1fr;grid-template-rows:auto minmax(240px,1fr) minmax(200px,auto)}.ks-size{margin-left:0}}
@media (prefers-reduced-motion:reduce){.ks-btn{transition:none}}`;

const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}.${String(Math.floor((s % 1) * 10))}`;

function injectStyle(id, css) {
  if (document.getElementById(id)) return;
  const el = document.createElement('style');
  el.id = id;
  el.textContent = css;
  document.head.append(el);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = words[0];
  for (let i = 1; i < words.length; i++) {
    const test = `${current} ${words[i]}`;
    if (ctx.measureText(test).width <= maxWidth) current = test;
    else { lines.push(current); current = words[i]; }
  }
  lines.push(current);
  return lines;
}

export function createKineticStage(root, engine) {
  injectStyle('style-kinetic', CSS);

  root.innerHTML = `
    <div class="ks">
      <div class="ks-bar">
        <div style="display:flex;flex-wrap:wrap;gap:6px" data-role="modes">
          ${MODES.map((m, i) => `<button type="button" class="ks-btn ${i === 0 ? 'active' : ''}" data-mode="${m.id}">${m.label}</button>`).join('')}
        </div>
        <button type="button" class="ks-btn accent" data-act="demo">Demo Lyrics</button>
        <label class="ks-btn" for="ksLrcInput">Load .LRC / .TXT</label>
        <input id="ksLrcInput" type="file" accept=".lrc,.txt,text/plain" class="sr-only">
        <button type="button" class="ks-btn" data-act="edit">Edit / Tap-Sync</button>
        <button type="button" class="ks-btn" data-act="export">Export .LRC</button>
        <select class="ks-select" data-role="lang" aria-label="Whisper language">
          ${WHISPER_LANGUAGES.map(l => `<option value="${l.code}">${l.label}</option>`).join('')}
        </select>
        <button type="button" class="ks-btn danger" data-act="transcribe">Transcribe (AI)</button>
        <label class="ks-size">Size <input type="range" data-input="scale" min="0.7" max="1.45" step="0.05" value="1"></label>
      </div>

      <div class="ks-stage-wrap">
        <canvas data-role="canvas" aria-label="Beat-reactive kinetic lyrics stage"></canvas>
      </div>

      <aside class="ks-side">
        <div class="ks-side-head">
          <h3>Synced Lyrics</h3>
          <button type="button" class="ks-btn accent" data-act="tap" hidden>Stamp Next</button>
        </div>
        <div class="ks-list" data-role="list"></div>
        <div class="ks-editor" data-role="editor" hidden>
          <textarea data-role="textarea" placeholder="Paste .lrc lines or plain lyrics (one line per row)…"></textarea>
          <div style="display:flex;gap:6px;flex-wrap:wrap">
            <button type="button" class="ks-btn accent" data-act="applyText">Apply Lyrics</button>
            <button type="button" class="ks-btn" data-act="cancelEdit">Close</button>
          </div>
        </div>
        <p class="ks-status" data-role="status">Demo lyrics are ready — hit Synth Demo or load your own .lrc file!</p>
      </aside>
    </div>`;

  const canvas = root.querySelector('[data-role="canvas"]');
  const ctx = canvas.getContext('2d');
  const modeBtns = [...root.querySelectorAll('[data-mode]')];
  const lrcInput = root.querySelector('#ksLrcInput');
  const listEl = root.querySelector('[data-role="list"]');
  const editorEl = root.querySelector('[data-role="editor"]');
  const textarea = root.querySelector('[data-role="textarea"]');
  const tapBtn = root.querySelector('[data-act="tap"]');
  const langSelect = root.querySelector('[data-role="lang"]');
  const transcribeBtn = root.querySelector('[data-act="transcribe"]');
  const scaleInput = root.querySelector('[data-input="scale"]');
  const statusEl = root.querySelector('[data-role="status"]');

  let lines = DEMO_LYRICS.map(l => ({ ...l }));
  let meta = { ti: 'Synth Demo' };
  let mode = 'pop';
  let fontScale = 1;
  let raf = 0;
  let activeIdx = -2;
  let tapCursor = 0;
  let beatPulse = 0, prevBass = 0, lineFlash = 0;
  let ink = '#17151f', paper = '#fffdf6', red = '#e8432e', yellow = '#ffcb2f', blue = '#2f6fd0', muted = '#55505f';
  const view = { w: 0, h: 0 };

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
    const dpr = window.devicePixelRatio || 1;
    view.w = Math.max(1, width);
    view.h = Math.max(1, height);
    canvas.width = Math.round(view.w * dpr);
    canvas.height = Math.round(view.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);

  function renderList() {
    if (!lines.length) {
      listEl.innerHTML = '<p class="ks-status">No lyrics loaded yet.</p>';
      return;
    }
    listEl.innerHTML = lines.map((l, i) => `
      <button type="button" class="ks-row ${i === activeIdx ? 'active' : ''}" data-idx="${i}">
        <time>${fmtTime(l.time)}</time>
        <span></span>
      </button>`).join('');
    // Assign lyric text via textContent to prevent HTML injection
    listEl.querySelectorAll('.ks-row span').forEach((el, i) => { el.textContent = lines[i].text; });
  }
  renderList();

  function highlightActive(idx) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    lineFlash = 1;
    listEl.querySelectorAll('.ks-row').forEach((row, i) => {
      const on = i === idx;
      row.classList.toggle('active', on);
      if (on) row.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
  }

  modeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      mode = btn.dataset.mode;
      modeBtns.forEach(b => b.classList.toggle('active', b === btn));
    });
  });

  scaleInput.addEventListener('input', () => { fontScale = Number(scaleInput.value); });

  listEl.addEventListener('click', e => {
    const row = e.target.closest('.ks-row');
    if (!row) return;
    const item = lines[Number(row.dataset.idx)];
    if (item && engine.buffer) engine.seek(item.time);
  });

  root.querySelector('[data-act="demo"]').addEventListener('click', () => {
    lines = DEMO_LYRICS.map(l => ({ ...l }));
    meta = { ti: 'Synth Demo' };
    activeIdx = -2;
    tapCursor = 0;
    renderList();
    statusEl.textContent = 'Loaded built-in demo lyrics (synced to the 8s Synth Demo loop).';
  });

  lrcInput.addEventListener('change', async () => {
    const [file] = lrcInput.files;
    lrcInput.value = '';
    if (!file) return;
    const text = await file.text();
    if (/\.lrc$/i.test(file.name) || /\[\d{1,2}:\d{2}/.test(text)) {
      const parsed = parseLRC(text);
      lines = parsed.lines;
      meta = parsed.meta;
      statusEl.textContent = `Loaded ${lines.length} synced lines from "${file.name}".`;
    } else {
      lines = importPlainText(text, engine.duration || 60);
      meta = { ti: file.name.replace(/\.[^.]+$/, '') };
      statusEl.textContent = `Imported ${lines.length} plain lines evenly spread across ${Math.round(engine.duration || 60)}s.`;
    }
    activeIdx = -2;
    tapCursor = 0;
    renderList();
  });

  root.querySelector('[data-act="edit"]').addEventListener('click', () => {
    const open = editorEl.hidden;
    editorEl.hidden = !open;
    listEl.hidden = open;
    tapBtn.hidden = open;
    if (open) textarea.value = formatLRC(lines);
  });

  root.querySelector('[data-act="cancelEdit"]').addEventListener('click', () => {
    editorEl.hidden = true;
    listEl.hidden = false;
  });

  root.querySelector('[data-act="applyText"]').addEventListener('click', () => {
    const raw = textarea.value;
    if (/\[\d{1,2}:\d{2}/.test(raw)) {
      const parsed = parseLRC(raw);
      lines = parsed.lines;
      meta = { ...meta, ...parsed.meta };
      statusEl.textContent = `Applied ${lines.length} timed lines.`;
    } else {
      lines = importPlainText(raw, engine.duration || 60);
      statusEl.textContent = `Imported ${lines.length} lines. Hit Play & use "Stamp Next" to tap-sync!`;
      tapBtn.hidden = false;
    }
    editorEl.hidden = true;
    listEl.hidden = false;
    activeIdx = -2;
    tapCursor = 0;
    renderList();
  });

  tapBtn.addEventListener('click', () => {
    if (!lines.length) return;
    const nextItem = lines[(tapCursor + 1) % lines.length];
    lines[tapCursor].time = Number(engine.currentTime.toFixed(2));
    lines.sort((a, b) => a.time - b.time);
    tapCursor = Math.max(0, lines.indexOf(nextItem));
    activeIdx = -2;
    renderList();
    statusEl.textContent = `Stamped at ${fmtTime(engine.currentTime)} — next line #${tapCursor + 1}.`;
  });

  root.querySelector('[data-act="export"]').addEventListener('click', () => {
    if (!lines.length) return;
    const blob = new Blob([formatLRC(lines, meta)], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.download = `${(meta.ti || 'sonictrace-lyrics').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.lrc`;
    a.href = url;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  transcribeBtn.addEventListener('click', async () => {
    if (!engine.buffer) {
      statusEl.textContent = 'Load an audio file or Synth Demo before running AI transcription.';
      return;
    }
    transcribeBtn.disabled = true;
    try {
      const result = await transcribeWithWhisper(engine.buffer, {
        language: langSelect.value,
        onStatus: msg => { statusEl.textContent = msg; }
      });
      if (result.length) {
        lines = result;
        meta = { ti: document.getElementById('trackName')?.textContent || 'Transcription' };
        activeIdx = -2;
        renderList();
        statusEl.textContent = `Transcribed ${result.length} lyric segments with Whisper.`;
      } else {
        statusEl.textContent = 'Whisper finished, but detected no spoken words.';
      }
    } catch (err) {
      statusEl.textContent = `Whisper failed: ${err.message || err.name}`;
    } finally {
      transcribeBtn.disabled = false;
    }
  });

  function drawStage(now) {
    const { w, h } = view;
    if (!w || !h) return;
    const activeAudio = engine.isPlaying || engine.isMicActive;
    const freq = engine.getFreqData();
    const bass = activeAudio ? (freq[1] + freq[2] + freq[3] + freq[4]) / 1020 : 0;
    const treble = activeAudio ? (freq[80] + freq[120] + freq[160]) / 765 : 0;
    beatPulse += (bass - beatPulse) * 0.25;
    if (bass > 0.65 && bass - prevBass > 0.05) beatPulse = Math.min(1.2, beatPulse + 0.35);
    prevBass = bass;
    lineFlash = Math.max(0, lineFlash - 0.06);

    const state = getActiveLyricState(lines, engine.currentTime, engine.duration);
    highlightActive(state.index);

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, w, h);

    // Beat-reactive comic starburst backdrop
    const cx = w / 2, cy = h / 2;
    const maxR = Math.hypot(w, h) * 0.62;
    const rays = 16;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(now * 0.00012 + (state.index * 0.25));
    for (let i = 0; i < rays; i++) {
      if (i % 2) continue;
      ctx.fillStyle = i % 4 === 0 ? yellow : red;
      ctx.globalAlpha = 0.06 + beatPulse * 0.08 + lineFlash * 0.06;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, i * Math.PI * 2 / rays, (i + 1) * Math.PI * 2 / rays);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const text = state.line?.text || (lines.length ? '♪ GET READY…' : 'LOAD LYRICS OR HIT DEMO');
    const baseSize = Math.max(26, Math.min(72, Math.min(w * 0.085, h * 0.21))) * fontScale;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (mode === 'pop') {
      const pop = 1 + beatPulse * 0.14 + Math.sin(lineFlash * Math.PI) * 0.16;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.sin((state.index + 1) * 1.7) * 0.045);
      ctx.scale(pop, pop);
      ctx.font = `400 ${baseSize}px Bangers, Impact, fantasy`;
      const wrapped = wrapText(ctx, text.toUpperCase(), w * 0.78);
      const lineH = baseSize * 1.08;
      const startY = -((wrapped.length - 1) * lineH) / 2;
      wrapped.forEach((row, r) => {
        const y = startY + r * lineH;
        // Comic hard offset shadow
        ctx.fillStyle = ink;
        ctx.fillText(row, 6, y + 6);
        ctx.lineWidth = Math.max(6, baseSize * 0.16);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = ink;
        ctx.strokeText(row, 0, y);
        ctx.fillStyle = r % 2 === 0 ? yellow : red;
        ctx.fillText(row, 0, y);
      });
      ctx.restore();
    } else if (mode === 'wave') {
      ctx.font = `400 ${baseSize * 0.92}px Bangers, Impact, fantasy`;
      const wrapped = wrapText(ctx, text.toUpperCase(), w * 0.8);
      const lineH = baseSize * 1.15;
      const startY = cy - ((wrapped.length - 1) * lineH) / 2;
      const colors = [red, yellow, blue];
      wrapped.forEach((row, r) => {
        const chars = [...row];
        const totalW = ctx.measureText(row).width;
        let x = cx - totalW / 2;
        chars.forEach((ch, ci) => {
          const cw = ctx.measureText(ch).width;
          const wave = Math.sin(now * 0.0055 + ci * 0.55 + r) * (8 + beatPulse * 20 + treble * 14);
          const py = startY + r * lineH + wave;
          ctx.lineWidth = Math.max(5, baseSize * 0.14);
          ctx.lineJoin = 'round';
          ctx.strokeStyle = ink;
          ctx.strokeText(ch, x + cw / 2, py);
          ctx.fillStyle = colors[(ci + r) % 3];
          ctx.fillText(ch, x + cw / 2, py);
          x += cw;
        });
      });
    } else if (mode === 'split') {
      ctx.font = `400 ${baseSize * 0.95}px Bangers, Impact, fantasy`;
      const wrapped = wrapText(ctx, text.toUpperCase(), w * 0.78);
      const bandH = baseSize * 1.24;
      const startY = cy - ((wrapped.length - 1) * bandH) / 2;
      const ease = Math.min(1, state.progress * 4.5);
      const slide = (1 - (1 - ease) ** 3);
      wrapped.forEach((row, r) => {
        const dir = r % 2 === 0 ? -1 : 1;
        const offsetX = dir * (1 - slide) * w * 0.35;
        const y = startY + r * bandH;
        const bw = ctx.measureText(row).width + 44;
        ctx.save();
        ctx.translate(cx + offsetX, y);
        ctx.transform(1, 0, -0.14, 1, 0, 0);
        ctx.fillStyle = ink;
        ctx.fillRect(-bw / 2 + 6, -bandH * 0.44 + 6, bw, bandH * 0.88);
        ctx.fillStyle = r % 2 === 0 ? blue : red;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 4;
        ctx.fillRect(-bw / 2, -bandH * 0.44, bw, bandH * 0.88);
        ctx.strokeRect(-bw / 2, -bandH * 0.44, bw, bandH * 0.88);
        ctx.fillStyle = r % 2 === 0 ? yellow : '#fff';
        ctx.fillText(row, 0, 2);
        ctx.restore();
      });
    } else {
      // Typewriter mode
      const revealCount = state.line ? Math.max(1, Math.ceil(text.length * Math.min(1, state.progress * 1.35))) : text.length;
      const shown = text.slice(0, revealCount);
      ctx.font = `700 ${Math.max(22, baseSize * 0.72)}px "Comic Neue", cursive`;
      const wrapped = wrapText(ctx, shown, w * 0.8);
      const lineH = baseSize * 0.96;
      const startY = cy - ((wrapped.length - 1) * lineH) / 2;
      wrapped.forEach((row, r) => {
        const y = startY + r * lineH;
        const display = r === wrapped.length - 1 && Math.floor(now / 320) % 2 === 0 ? `${row} ▌` : row;
        ctx.fillStyle = ink;
        ctx.fillText(display, cx, y);
      });
      // Soundwave underline
      const uw = w * 0.68;
      ctx.strokeStyle = red;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      const time = engine.getTimeData();
      for (let i = 0; i < 64; i++) {
        const x = cx - uw / 2 + (i / 63) * uw;
        const amp = activeAudio ? ((time[i * 8] - 128) / 128) * (16 + beatPulse * 18) : 0;
        const y = startY + wrapped.length * lineH * 0.72 + amp;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
      ctx.stroke();
    }

    // Subtle upcoming line preview & progress strip
    if (state.next) {
      ctx.fillStyle = muted;
      ctx.font = '700 14px "Comic Neue", cursive';
      ctx.fillText(`Next: ${state.next.text}`, cx, h - 28);
    }
    ctx.fillStyle = ink;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(24, h - 14, w - 48, 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = red;
    ctx.fillRect(24, h - 14, (w - 48) * state.progress, 6);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    drawStage(now);
  }

  return {
    start() {
      resize();
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}
