# SonicTrace — Visual Audio & Rhythm Analyzer

Browser-native audio intelligence, real-time visualization, and multilingual kinetic lyric studio built with pure **HTML5 Canvas**, **CSS3**, **ES6 JavaScript**, **Web Audio API**, and **Transformers.js**.

## Core Modules

1. **01 · Live Visualizer** — 60fps high-DPI oscilloscope waveform, bass-reactive radial spectrum ring, and 3-band frequency terrain.
2. **02 · Audio Intelligence** — Real-time and full-track metrics: BPM, RMS Energy, Spectral Centroid (Hz), Dynamic Range (dB), and Rhythm Density.
3. **03 · Audio DNA** — 12-feature normalized song fingerprint vector, deterministic generative DNA artwork, and side-by-side track comparison.
4. **04 · Rhythm Detective** — Spectral-flux onset tracking, tempo stability, 16-step beat grid, and clickable build-up/drop timeline markers.
5. **05 · Frequency Lab** — Live `BiquadFilterNode` studio (Low-Pass, High-Pass, Band-Pass, Notch) with frequency/Q controls and stem isolation presets.
6. **06 · Visual Studio** — Theme palette customizer, one-click PNG frame capture, and reactive audio+video `.webm` export via `MediaRecorder`.
7. **07 · Kinetic Lyrics** — Client-side multilingual Whisper speech-to-text (`@xenova/transformers`) + `.lrc` sync with 4 beat-reactive kinetic typography modes.

## Project Structure

```text
Projects/SonicTrace/
├── index.html              # Studio workspace, 6-module tabs & transport deck
├── styles.css              # Dark glassmorphic studio UI & responsive grid
├── js/
│   ├── audioEngine.js      # Web Audio graph, AnalyserNode & BiquadFilter routing
│   ├── visualizer.js       # 60fps Canvas rendering modes & visual themes
│   ├── audioIntel.js       # BPM, RMS energy, spectral centroid & dynamic range
│   ├── rhythmDetective.js  # Onset detection, beat grid, build-ups & drop heatmap
│   ├── audioDNA.js         # 12-feature fingerprint, generative art & track compare
│   ├── freqLab.js          # Interactive filter controls & frequency isolation
│   ├── lyricEngine.js      # Multilingual Whisper ASR & .lrc timestamp parser
│   ├── kineticStage.js     # Beat-synced animated lyric renderer
│   ├── visualStudio.js     # Palette switcher, PNG capture & video recorder
│   └── app.js              # Tab routing & state coordination
└── README.md