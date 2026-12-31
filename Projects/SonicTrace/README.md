# SonicTrace — Visual Audio & Rhythm Analyzer

Browser-native audio analyzer, live visualizer, filter studio, and kinetic lyric stage built with **HTML5 Canvas**, **CSS3**, **ES6 Modules**, and the **Web Audio API** — zero build step required. Styled in a responsive comic-book / pop-art theme with light & dark mode support and reduced-motion respect.

## Features (7 Working Modules)

1. **Live Visualizer** — 60fps high-DPI oscilloscope waveform with motion trails, bass-reactive radial spectrum ring, and 3-band frequency terrain (`Oscilloscope`, `Radial Ring`, `Terrain`), plus comic bass-hit callouts (`BOOM!`, `THUMP!`, `WHAM!`).
2. **Audio Intelligence** — Chunked full-track analysis of `engine.buffer` paired with live analyser metrics: Estimated BPM, RMS Energy (%), Spectral Centroid (Hz), Dynamic Range (dB), and Rhythm Density (onsets/s).
3. **Audio DNA** — 12-feature normalized track fingerprint vector, Krumhansl-Schmuckler musical key detection, deterministic generative DNA helix/mandala artwork (downloadable as PNG), 12-axis radar chart, and side-by-side track comparison (cosine similarity & Euclidean distance via snapshot or second file upload).
4. **Rhythm Detective** — Multi-band spectral-flux onset tracking, estimated BPM & tempo stability score, syncopation %, interactive 16-step beat grid (Kick / Snare / Hat lanes with live playhead highlighting & click-to-seek), and a clickable energy heatmap timeline with detected **Build-Up** and **Drop** markers.
5. **Frequency Lab** — Real-time `BiquadFilterNode` routing (`Low-Pass`, `High-Pass`, `Band-Pass`, `Notch`, `Peaking EQ`, `Low Shelf`, `High Shelf`) with bypass toggle, interactive draggable frequency-response curve over pre/post-filter live FFT spectra, band level meters, and quick isolation presets (`Sub & Bass`, `Vocals / Mids`, `Air & Hats`, `Kill Bass`, `Telephone`, `Warm Radio`, `De-Harsh`).
6. **Kinetic Lyrics** — Four beat-reactive kinetic typography modes (`Pop Burst`, `Wave`, `Split Band`, `Typewriter`), built-in demo lyrics synced to the Synth Demo loop, `.lrc` parser/exporter, plain-text importer with live tap-sync (`Stamp Next`), clickable lyric jump list, and **on-demand** client-side multilingual Whisper transcription (`Xenova/whisper-tiny` via `@xenova/transformers` loaded from CDN when requested).
7. **Visual Studio** — 6 curated comic/studio color palettes plus custom color pickers (with one-click **Apply Palette to App**), 5 studio visual compositions (`Radial Ring`, `Oscilloscope`, `Terrain`, `Starburst`, `Ribbon Wave`), aspect ratios (`Fill`, `16:9`, `1:1`, `9:16`), reactivity/line-weight/halftone controls, optional canvas title stamp, PNG frame capture, and `.webm` audio + video recording via `MediaRecorder`.

## Audio Sources

- **Upload** — Local `.mp3` or `.wav` files decoded in the browser via `AudioContext.decodeAudioData`.
- **Live Mic** — Real-time microphone analysis via `getUserMedia` (requires `https://` or `localhost`; monitored with zero speaker feedback).
- **Synth Demo** — Built-in 120 BPM, 16-beat stereo looping groove rendered offline with `OfflineAudioContext`.

## Project Structure

```text
SonicTrace/
├── index.html              # 7-tab workspace, stage panels & transport deck
├── styles.css              # Comic-book / pop-art theme, light/dark modes & responsive grid
├── fx.css                  # Pop animations & prefers-reduced-motion overrides
├── js/
│   ├── audioEngine.js      # Web Audio graph, pre/post analysers, BiquadFilterNode & capture stream
│   ├── visualizer.js       # 60fps Canvas modes: oscilloscope, radial ring & terrain
│   ├── audioIntel.js       # Full-track + live BPM, RMS, centroid, range & density
│   ├── audioDNA.js         # 12-feature fingerprint, key detection, DNA art & track compare
│   ├── rhythmDetective.js  # Onset tracking, tempo stability, 16-step grid & drop heatmap
│   ├── freqLab.js          # Live BiquadFilter controls, draggable curve & isolation presets
│   ├── lyricEngine.js      # .lrc parser/exporter, demo lyrics & on-demand Whisper ASR
│   ├── kineticStage.js     # Beat-reactive kinetic typography renderer & tap-sync UI
│   ├── visualStudio.js     # Palette customizer, compositions, PNG capture & .webm recorder
│   ├── fx.js               # Theme toggle & reactive bass-hit comic callouts
│   └── app.js              # Tab routing, keyboard nav, transport & module lifecycle
└── README.md
```

## Running Locally

Because SonicTrace uses ES6 modules and the Web Audio API, serve it over HTTP rather than opening `index.html` via `file://`:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

Or with Node.js:

```bash
npx serve .
```

## Notes

- **Offline use:** All 7 modules, visualizers, DSP analysis, `.lrc` sync, tap-sync, PNG capture, and `.webm` export work completely client-side with no backend server.
- **Whisper AI transcription (Kinetic Lyrics):** Clicking **Transcribe (AI)** dynamically imports `@xenova/transformers` from jsDelivr and downloads the `Xenova/whisper-tiny` model from Hugging Face in your browser. It requires an internet connection on first run and uses browser memory/CPU.
- **Fonts:** Google Fonts (`Bangers` and `Comic Neue`) fall back cleanly to system fonts (`Impact`, `Comic Sans MS`, `cursive`) if offline.
- **Browser support:** `.webm` export depends on `MediaRecorder` and `canvas.captureStream` support (Chromium/Firefox). Live microphone requires `localhost` or HTTPS.
