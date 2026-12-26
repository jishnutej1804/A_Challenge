import engine from './audioEngine.js';
import { createVisualizer } from './visualizer.js';
import { createAudioIntel } from './audioIntel.js';

const $ = id => document.getElementById(id);
const ui = Object.fromEntries([
  'status', 'stage', 'moduleTitle', 'moduleDesc', 'mainCanvas', 'overlay', 'vizModes', 'fileInput', 'micBtn',
  'demoBtn', 'playBtn', 'currentTime', 'scrubber', 'duration', 'volume', 'trackName', 'intelPanel', 'canvasWrap'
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
const viz = createVisualizer(ui.mainCanvas, engine);
const intel = createAudioIntel(ui.intelPanel, engine);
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
  const live = activeModule === 'live';
  const isIntel = activeModule === 'intel';
  ui.overlay.hidden = live;
  ui.vizModes.hidden = !live;
  ui.intelPanel.hidden = !isIntel;
  ui.canvasWrap.hidden = isIntel;
  if (live) viz.start(); else viz.stop();
  if (isIntel) intel.start(); else intel.stop();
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

ui.vizModes.addEventListener('click', ({ target }) => {
  const picked = target.closest('button');
  if (!picked) return;
  viz.setMode(picked.dataset.mode);
  ui.vizModes.querySelectorAll('button').forEach(button => {
    const active = button === picked;
    button.classList.toggle('play', active);
    button.setAttribute('aria-current', active);
  });
});

function tick() {
  if (!scrubbing) {
    ui.scrubber.value = engine.currentTime;
    ui.currentTime.textContent = formatTime(engine.currentTime);
  }
  requestAnimationFrame(tick);
}

render();
viz.start();
tick();