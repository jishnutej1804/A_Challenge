// Lyric Engine: .lrc parser/exporter, demo lyrics, tap-sync helpers, and on-demand multilingual Whisper ASR.
const TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
const META_RE = /^\[(ti|ar|al|by|offset):([^\]]*)\]$/i;

export const WHISPER_LANGUAGES = [
  { code: 'auto', label: 'Auto-detect' },
  { code: 'english', label: 'English' },
  { code: 'spanish', label: 'Spanish' },
  { code: 'french', label: 'French' },
  { code: 'german', label: 'German' },
  { code: 'hindi', label: 'Hindi' },
  { code: 'japanese', label: 'Japanese' },
  { code: 'korean', label: 'Korean' },
  { code: 'portuguese', label: 'Portuguese' },
  { code: 'italian', label: 'Italian' },
  { code: 'arabic', label: 'Arabic' },
  { code: 'chinese', label: 'Chinese' }
];

// Synced for the built-in 8-second (120 BPM, 16-beat) looping synth demo
export const DEMO_LYRICS = [
  { time: 0.0, text: 'DROP THE NEEDLE, HEAR THE BASS!' },
  { time: 2.0, text: 'VISUAL SOUND IN SONIC TRACE!' },
  { time: 4.0, text: 'RIDE THE WAVE, CATCH THE BEAT!' },
  { time: 6.0, text: 'SPIN IT BACK AND HIT REPEAT!' }
];

export function parseLRC(raw) {
  const lines = [];
  const meta = {};
  let offsetSec = 0;

  for (const row of String(raw || '').split(/\r?\n/)) {
    const trimmed = row.trim();
    if (!trimmed) continue;

    const metaMatch = trimmed.match(META_RE);
    if (metaMatch) {
      const key = metaMatch[1].toLowerCase();
      const val = metaMatch[2].trim();
      meta[key] = val;
      if (key === 'offset') offsetSec = (Number(val) || 0) / 1000;
      continue;
    }

    const matches = [...trimmed.matchAll(TIMESTAMP_RE)];
    if (!matches.length) continue;

    const text = trimmed.replace(TIMESTAMP_RE, '').trim();
    if (!text) continue;

    for (const m of matches) {
      const min = Number(m[1]);
      const sec = Number(m[2]);
      const fracRaw = m[3] || '0';
      const frac = Number(fracRaw) / (10 ** fracRaw.length);
      lines.push({ time: Math.max(0, min * 60 + sec + frac + offsetSec), text });
    }
  }

  lines.sort((a, b) => a.time - b.time);
  return { lines, meta };
}

export function formatLRC(lines, meta = {}) {
  const header = [];
  if (meta.ti) header.push(`[ti:${meta.ti}]`);
  if (meta.ar) header.push(`[ar:${meta.ar}]`);
  const body = [...lines]
    .sort((a, b) => a.time - b.time)
    .map(l => {
      const t = Math.max(0, l.time);
      const min = String(Math.floor(t / 60)).padStart(2, '0');
      const sec = String(Math.floor(t % 60)).padStart(2, '0');
      const cs = String(Math.floor((t % 1) * 100)).padStart(2, '0');
      return `[${min}:${sec}.${cs}]${l.text}`;
    });
  return [...header, ...body].join('\n');
}

export function importPlainText(raw, duration = 60) {
  const rows = String(raw || '')
    .split(/\r?\n/)
    .map(s => s.trim())
    .filter(Boolean);
  if (!rows.length) return [];
  const step = Math.max(1, duration / rows.length);
  return rows.map((text, i) => ({ time: Number((i * step).toFixed(2)), text }));
}

export function getActiveLyricState(lines, currentTime, duration = 0) {
  if (!lines?.length) return { index: -1, line: null, prev: null, next: null, progress: 0 };

  // Binary search for last line with line.time <= currentTime
  let lo = 0, hi = lines.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lines[mid].time <= currentTime + 0.02) {
      idx = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }

  if (idx < 0) {
    return { index: -1, line: null, prev: null, next: lines[0], progress: 0 };
  }

  const line = lines[idx];
  const next = lines[idx + 1] || null;
  const endTime = next ? next.time : (duration > line.time ? duration : line.time + 3.5);
  const span = Math.max(0.25, endTime - line.time);
  const progress = Math.max(0, Math.min(1, (currentTime - line.time) / span));

  return {
    index: idx,
    line,
    prev: idx > 0 ? lines[idx - 1] : null,
    next,
    progress
  };
}

// Resample an AudioBuffer to 16 kHz mono Float32Array required by Whisper
async function resampleTo16kMono(buffer) {
  const targetRate = 16000;
  const length = Math.max(1, Math.ceil(buffer.duration * targetRate));
  const offline = new OfflineAudioContext(1, length, targetRate);
  const src = offline.createBufferSource();
  src.buffer = buffer;
  src.connect(offline.destination);
  src.start(0);
  const rendered = await offline.startRendering();
  return rendered.getChannelData(0);
}

let cachedPipeline = null;

// On-demand client-side multilingual Whisper transcription using @xenova/transformers via CDN
export async function transcribeWithWhisper(buffer, { language = 'auto', onStatus } = {}) {
  if (!buffer) throw new Error('Load an audio file first');
  onStatus?.('Preparing 16 kHz mono audio…');
  const audio = await resampleTo16kMono(buffer);

  if (!cachedPipeline) {
    onStatus?.('Loading Transformers.js (Whisper tiny)…');
    let mod;
    try {
      mod = await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2');
    } catch {
      throw new Error('Could not load @xenova/transformers from CDN (check internet connection)');
    }
    const { pipeline, env } = mod;
    env.allowLocalModels = false;
    cachedPipeline = await pipeline('automatic-speech-recognition', 'Xenova/whisper-tiny', {
      progress_callback: info => {
        if (info?.status === 'progress' && info.file) {
          onStatus?.(`Downloading ${info.file}: ${Math.round(info.progress || 0)}%`);
        } else if (info?.status === 'ready') {
          onStatus?.('Whisper model ready — transcribing…');
        }
      }
    });
  }

  onStatus?.('Transcribing audio locally in your browser…');
  const opts = {
    chunk_length_s: 20,
    stride_length_s: 4,
    return_timestamps: true,
    task: 'transcribe'
  };
  if (language && language !== 'auto') opts.language = language;

  const result = await cachedPipeline(audio, opts);
  const chunks = Array.isArray(result?.chunks) ? result.chunks : [];
  const lines = chunks
    .map(c => ({
      time: Math.max(0, Number(c.timestamp?.[0] ?? 0)),
      text: String(c.text || '').trim()
    }))
    .filter(l => l.text);

  if (!lines.length && result?.text?.trim()) {
    return importPlainText(result.text.trim(), buffer.duration);
  }
  return lines;
}
