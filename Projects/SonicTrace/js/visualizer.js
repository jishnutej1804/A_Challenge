const TAU = Math.PI * 2;
const MIN_HZ = 20;
const MAX_HZ = 16000;
const RING_BARS = 128;
const RIDGE_POINTS = 72;
const TRAILS = 4;
const BANDS = [
  { name: 'Treble', lo: 2000, hi: 16000, hue: 48, base: 0.52, reach: 0.3 },
  { name: 'Mids', lo: 150, hi: 2000, hue: 175, base: 0.72, reach: 0.4 },
  { name: 'Bass', lo: 20, hi: 150, hue: 320, base: 0.92, reach: 0.5 }
];

const follow = (cur, target, dt) =>
  target > cur ? cur + (target - cur) * Math.min(1, dt * 30) : Math.max(target, cur - dt * 1.5);
const hzLabel = hz => (hz >= 1000 ? `${hz / 1000}k` : hz);

export function createVisualizer(canvas, engine) {
  const ctx = canvas.getContext('2d');
  const view = { w: 0, h: 0, dpr: 1 };
  const half = RING_BARS / 2;
  const edges = Array.from({ length: half + 1 }, (_, k) => MIN_HZ * (MAX_HZ / MIN_HZ) ** (k / half));
  const ringBars = new Float32Array(half);
  const ridges = BANDS.map(() => new Float32Array(RIDGE_POINTS));
  const trails = [];
  let mode = 'scope';
  let raf = 0;
  let last = 0;
  let bass = 0;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    view.dpr = window.devicePixelRatio || 1;
    view.w = width;
    view.h = height;
    canvas.width = Math.round(width * view.dpr);
    canvas.height = Math.round(height * view.dpr);
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  }

  function level(freq, lo, hi) {
    const per = engine.sampleRate / 2 / freq.length;
    const a = lo / per;
    const b = hi / per;
    const top = freq.length - 1;
    if (b - a < 1) {
      const x = Math.max(1, (a + b) / 2);
      const i = Math.min(Math.floor(x), top);
      return (freq[i] * (1 - (x - i)) + freq[Math.min(i + 1, top)] * (x - i)) / 255;
    }
    let peak = 0;
    for (let i = Math.max(1, Math.floor(a)); i <= Math.min(Math.ceil(b), top); i++) peak = Math.max(peak, freq[i]);
    return peak / 255;
  }

  function scope() {
    const { w, h } = view;
    const data = engine.getTimeData();
    const n = data.length >> 1;
    let start = 0;
    while (start < n && !(data[start] < 128 && data[start + 1] >= 128)) start++;
    if (start === n) start = 0;

    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 1; i < 8; i++) { ctx.moveTo(w * i / 8, 0); ctx.lineTo(w * i / 8, h); }
    for (let i = 1; i < 4; i++) { ctx.moveTo(0, h * i / 4); ctx.lineTo(w, h * i / 4); }
    ctx.stroke();

    const trace = new Path2D();
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1) * w;
      const y = h / 2 - (data[start + i] - 128) / 128 * h * 0.45;
      if (i) trace.lineTo(x, y); else trace.moveTo(x, y);
    }
    trails.unshift(trace);
    trails.length = Math.min(trails.length, TRAILS);

    const gradient = ctx.createLinearGradient(0, 0, w, 0);
    gradient.addColorStop(0, '#38e8ff');
    gradient.addColorStop(0.5, '#9b7bff');
    gradient.addColorStop(1, '#ff4fd8');
    ctx.lineJoin = 'bevel';
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1.5;
    for (let i = trails.length - 1; i > 0; i--) {
      ctx.globalAlpha = 0.28 * (1 - i / TRAILS);
      ctx.stroke(trails[i]);
    }
    for (const [width, alpha] of [[10, 0.1], [5, 0.22], [2.5, 1]]) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = width;
      ctx.stroke(trace);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1;
    ctx.stroke(trace);
  }

  function ring(now, dt) {
    const { w, h, dpr } = view;
    const freq = engine.getFreqData();
    const cx = w / 2;
    const cy = h / 2;
    const size = Math.min(w, h);
    ctx.clearRect(0, 0, w, h);

    bass = follow(bass, level(freq, 20, 150), dt);
    for (let k = 0; k < half; k++) ringBars[k] = follow(ringBars[k], level(freq, edges[k], edges[k + 1]), dt);

    const r = size * 0.2 * (1 + bass * 0.25);
    const reach = size * 0.27;
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, r * 2.2);
    glow.addColorStop(0, `hsla(320, 100%, 60%, ${bass * 0.45})`);
    glow.addColorStop(1, 'hsla(320, 100%, 60%, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    ctx.shadowColor = '#ff4fd8';
    ctx.shadowBlur = (8 + bass * 30) * dpr;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.35 + bass * 0.65})`;
    ctx.lineWidth = 2 + bass * 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 6, 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;

    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2, TAU * r / RING_BARS * 0.5);
    const spin = now * 0.00008 - Math.PI / 2;
    for (let i = 0; i < RING_BARS; i++) {
      const k = Math.min(i, RING_BARS - 1 - i);
      const v = ringBars[k];
      const a = spin + i / RING_BARS * TAU;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      const end = r + 3 + v * reach;
      ctx.strokeStyle = `hsl(${180 + k / half * 140}, 100%, ${45 + v * 25}%)`;
      ctx.beginPath();
      ctx.moveTo(cx + cos * r, cy + sin * r);
      ctx.lineTo(cx + cos * end, cy + sin * end);
      ctx.stroke();
    }
  }

  function terrain(now, dt) {
    const { w, h, dpr } = view;
    const freq = engine.getFreqData();
    const peaks = [];
    ctx.clearRect(0, 0, w, h);

    BANDS.forEach(({ lo, hi, hue, base, reach }, b) => {
      const pts = ridges[b];
      const ratio = hi / lo;
      for (let j = 0; j < RIDGE_POINTS; j++) {
        const target = level(freq, lo * ratio ** (j / RIDGE_POINTS), lo * ratio ** ((j + 1) / RIDGE_POINTS));
        pts[j] = follow(pts[j], target, dt);
      }
      peaks[b] = Math.max(...pts);

      const baseY = h * base;
      const amp = h * reach;
      const x = j => j / (RIDGE_POINTS - 1) * w;
      const y = j => baseY - pts[j] * amp;
      const ridge = new Path2D();
      ridge.moveTo(0, y(0));
      for (let j = 1; j < RIDGE_POINTS; j++) {
        ridge.quadraticCurveTo(x(j - 1), y(j - 1), (x(j - 1) + x(j)) / 2, (y(j - 1) + y(j)) / 2);
      }
      ridge.lineTo(w, y(RIDGE_POINTS - 1));

      const body = new Path2D(ridge);
      body.lineTo(w, h);
      body.lineTo(0, h);
      body.closePath();
      const fill = ctx.createLinearGradient(0, baseY - amp, 0, h);
      fill.addColorStop(0, `hsla(${hue}, 100%, 55%, 0.6)`);
      fill.addColorStop(1, `hsla(${hue}, 100%, 55%, 0.04)`);
      ctx.fillStyle = '#080a12';
      ctx.fill(body);
      ctx.fillStyle = fill;
      ctx.fill(body);

      ctx.save();
      ctx.shadowColor = `hsl(${hue}, 100%, 60%)`;
      ctx.shadowBlur = 12 * dpr;
      ctx.strokeStyle = `hsl(${hue}, 100%, 68%)`;
      ctx.lineWidth = 2;
      ctx.lineJoin = 'round';
      ctx.stroke(ridge);
      ctx.restore();
    });

    ctx.font = '600 12px Inter, system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    [...BANDS.keys()].reverse().forEach((b, row) => {
      const { name, lo, hi, hue } = BANDS[b];
      const y = 20 + row * 20;
      ctx.fillStyle = `hsl(${hue}, 100%, 62%)`;
      ctx.beginPath();
      ctx.arc(20, y, 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#e8ecf6';
      ctx.fillText(`${name}  ${hzLabel(lo)}–${hzLabel(hi)} Hz  ${Math.round(peaks[b] * 100)}%`, 32, y);
    });
  }

  const modes = { scope, ring, terrain };

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    ctx.save();
    modes[mode](now, dt);
    ctx.restore();
    raf = requestAnimationFrame(frame);
  }

  new ResizeObserver(resize).observe(canvas);
  window.addEventListener('resize', resize);

  return {
    modes: Object.keys(modes),
    get mode() { return mode; },
    setMode(next) {
      if (!(next in modes)) return;
      mode = next;
      trails.length = 0;
      ctx.clearRect(0, 0, view.w, view.h);
    },
    start() {
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      ctx.clearRect(0, 0, view.w, view.h);
    }
  };
}