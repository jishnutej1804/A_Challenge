import engine from './audioEngine.js';

const $ = id => document.getElementById(id);
const ui = Object.fromEntries([
  'status', 'stage', 'moduleTitle', 'moduleDesc', 'mainCanvas', 'overlay', 'fileInput', 'micBtn',
  'demoBtn', 'playBtn', 'currentTime', 'scrubber', 'duration', 'volume', 'trackName'
].map(id => [id, $(id)]));

const modules = {
  live: 'Real-time spectrum and waveform',
  intel: 'Loudness, tempo and key insights',
  dna: 'A unique fingerprint of your track',
  rhythm: 'Beat and onset detection',
  freq: 'Band-by-band frequency inspection',
  studio: 'Custom visual compositions'
};

const tabs = [...document.querySelectorAll('[role="tab"]')];
const ctx = ui.mainCanvas.getContext('2d');
let activeModule = 'live';
let trackLabel = 'No source loaded';
let scrubbing = false;

function selectTab(tab) {
  activeModule = tab.dataset.module;
  tabs.forEach(item => {
    item.setAttribute('aria-selected', item === tab);
    item.tabIndex = item === tab ? 0 : -1;
  });
  ui.stage.setAttribute('aria-labelledby', tab.id);
  ui.moduleTitle.textContent = tab.textContent;
  ui.moduleDesc.textContent = modules[activeModule];
  ui.overlay.hidden = activeModule === 'live';
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length];
    next.focus();
    selectTab(next);
  });
});

const formatTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function setStatus(text, isError = false) {
  ui.status.textContent = text;
  ui.status.classList.toggle('error', isError);
}

function render() {
  const { isPlaying, isMicActive, buffer, duration } = engine;
  ui.playBtn.disabled = !buffer;
  ui.playBtn.textContent = isPlaying ? 'Pause' : 'Play';
  ui.scrubber.disabled = !buffer || isMicActive;
  ui.scrubber.max = duration || 1;
  ui.duration.textContent = formatTime(duration);
  ui.micBtn.setAttribute('aria-pressed', isMicActive);
  ui.trackName.textContent = isMicActive ? 'Live microphone input' : trackLabel;
  setStatus(isMicActive ? 'Mic live' : isPlaying ? 'Playing' : buffer ? 'Ready' : 'Idle');
}

async function attempt(action, failure) {
  try {
    await action();
  } catch (error) {
    console.error(error);
    render();
    setStatus(`${failure}: ${error.message || error.name}`, true);
  }
}

async function load(loader, label) {
  setStatus('Loading…');
  if (!await loader()) return;
  trackLabel = label;
  render();
  await engine.play();
}

ui.fileInput.addEventListener('change', () => {
  const [file] = ui.fileInput.files;
  ui.fileInput.value = '';
  if (file) attempt(() => load(() => engine.loadFile(file), file.name), 'Could not load file');
});

ui.demoBtn.addEventListener('click', () =>
  attempt(() => load(() => engine.loadDemo(), 'Built-in synth loop · 120 BPM'), 'Demo failed'));

ui.micBtn.addEventListener('click', async () => {
  ui.micBtn.disabled = true;
  await attempt(() => engine.toggleMic(), 'Mic unavailable');
  ui.micBtn.disabled = false;
});

ui.playBtn.addEventListener('click', () =>
  attempt(() => engine.isPlaying ? engine.pause() : engine.play(), 'Playback failed'));

ui.scrubber.addEventListener('input', () => {
  scrubbing = true;
  ui.currentTime.textContent = formatTime(Number(ui.scrubber.value));
});

ui.scrubber.addEventListener('change', async () => {
  await attempt(() => engine.seek(Number(ui.scrubber.value)), 'Seek failed');
  scrubbing = false;
});

ui.volume.addEventListener('input', () => engine.setVolume(Number(ui.volume.value)));
engine.addEventListener('statechange', render);

new ResizeObserver(([{ contentRect }]) => {
  const ratio = window.devicePixelRatio || 1;
  ui.mainCanvas.width = Math.round(contentRect.width * ratio);
  ui.mainCanvas.height = Math.round(contentRect.height * ratio);
}).observe(ui.mainCanvas);

function drawLive() {
  const { width, height } = ui.mainCanvas;
  const freq = engine.getFreqData();
  const time = engine.getTimeData();
  const bars = 96;
  const gradient = ctx.createLinearGradient(0, height, 0, 0);
  gradient.addColorStop(0, '#9b7bff');
  gradient.addColorStop(1, '#38e8ff');
  ctx.fillStyle = gradient;

  const minHz = 30;
  const maxHz = Math.min(18000, engine.sampleRate / 2);
  const binHz = engine.sampleRate / 2 / freq.length;
  const binAt = i => Math.floor(minHz * (maxHz / minHz) ** (i / bars) / binHz);

  for (let i = 0; i < bars; i++) {
    const start = binAt(i);
    const level = Math.max(...freq.subarray(start, Math.max(binAt(i + 1), start + 1))) / 255;
    const barHeight = Math.max(2, level * height * 0.6);
    ctx.fillRect(i * width / bars, height - barHeight, width / bars * 0.7, barHeight);
  }

  ctx.beginPath();
  time.forEach((value, i) => {
    const x = i / (time.length - 1) * width;
    const y = height * 0.22 + (value - 128) / 128 * height * 0.18;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  });
  ctx.strokeStyle = '#e8ecf6';
  ctx.lineWidth = window.devicePixelRatio || 1;
  ctx.stroke();
}

function frame() {
  ctx.clearRect(0, 0, ui.mainCanvas.width, ui.mainCanvas.height);
  if (activeModule === 'live') drawLive();
  if (!scrubbing) {
    ui.scrubber.value = engine.currentTime;
    ui.currentTime.textContent = formatTime(engine.currentTime);
  }
  requestAnimationFrame(frame);
}

render();
frame();