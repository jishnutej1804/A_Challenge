import engine from './audioEngine.js';
import { createVisualizer } from './visualizer.js';
import { createAudioIntel } from './audioIntel.js';
import { createAudioDNA } from './audioDNA.js';
import { createRhythmDetective } from './rhythmDetective.js';
import { createFreqLab } from './freqLab.js';
import { createKineticStage } from './kineticStage.js';
import { createVisualStudio } from './visualStudio.js';

const $ = id => document.getElementById(id);
const ui = Object.fromEntries([
  'status', 'stage', 'moduleTitle', 'moduleDesc', 'mainCanvas', 'vizModes', 'fileInput', 'micBtn',
  'demoBtn', 'playBtn', 'currentTime', 'scrubber', 'duration', 'volume', 'trackName',
  'intelPanel', 'dnaPanel', 'rhythmPanel', 'freqPanel', 'lyricsPanel', 'studioPanel', 'canvasWrap'
].map(id => [id, $(id)]));

const modules = {
  live: 'Real-time spectrum and waveform',
  intel: 'Loudness, tempo and key insights',
  dna: '12-feature fingerprint, generative art & track compare',
  rhythm: 'Spectral-flux onsets, 16-step beat grid & drops',
  freq: 'Live BiquadFilter studio & stem isolation presets',
  lyrics: 'Beat-reactive kinetic typography, .lrc sync & Whisper AI',
  studio: 'Custom palettes, PNG capture & .webm video export'
};

const tabs = [...document.querySelectorAll('[role="tab"]')];
const viz = createVisualizer(ui.mainCanvas, engine);
const panels = {
  live: { el: ui.canvasWrap, controller: viz },
  intel: { el: ui.intelPanel, controller: createAudioIntel(ui.intelPanel, engine) },
  dna: { el: ui.dnaPanel, controller: createAudioDNA(ui.dnaPanel, engine) },
  rhythm: { el: ui.rhythmPanel, controller: createRhythmDetective(ui.rhythmPanel, engine) },
  freq: { el: ui.freqPanel, controller: createFreqLab(ui.freqPanel, engine) },
  lyrics: { el: ui.lyricsPanel, controller: createKineticStage(ui.lyricsPanel, engine) },
  studio: { el: ui.studioPanel, controller: createVisualStudio(ui.studioPanel, engine) }
};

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
  ui.vizModes.hidden = activeModule !== 'live';

  for (const [key, { el, controller }] of Object.entries(panels)) {
    const active = key === activeModule;
    el.hidden = !active;
    if (active) controller.start(); else controller.stop();
  }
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