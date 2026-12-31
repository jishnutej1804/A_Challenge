const FFT_SIZE = 2048;

const DEFAULT_FILTER = {
  enabled: false,
  type: 'lowpass',
  frequency: 1200,
  Q: 1,
  gain: 0
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

// Analytical RBJ biquad magnitude response fallback (used before AudioContext starts)
function computeBiquadMag(type, freq0, q, gainDb, sampleRate, freqs) {
  const mag = new Float32Array(freqs.length);
  const w0 = 2 * Math.PI * clamp(freq0, 20, sampleRate * 0.49) / sampleRate;
  const cosw0 = Math.cos(w0);
  const sinw0 = Math.sin(w0);
  const Q = Math.max(0.05, q);
  const alpha = sinw0 / (2 * Q);
  const A = 10 ** (gainDb / 40);
  let b0 = 1, b1 = 0, b2 = 0, a0 = 1, a1 = 0, a2 = 0;

  switch (type) {
    case 'lowpass':
      b0 = (1 - cosw0) / 2; b1 = 1 - cosw0; b2 = (1 - cosw0) / 2;
      a0 = 1 + alpha; a1 = -2 * cosw0; a2 = 1 - alpha;
      break;
    case 'highpass':
      b0 = (1 + cosw0) / 2; b1 = -(1 + cosw0); b2 = (1 + cosw0) / 2;
      a0 = 1 + alpha; a1 = -2 * cosw0; a2 = 1 - alpha;
      break;
    case 'bandpass':
      b0 = alpha; b1 = 0; b2 = -alpha;
      a0 = 1 + alpha; a1 = -2 * cosw0; a2 = 1 - alpha;
      break;
    case 'notch':
      b0 = 1; b1 = -2 * cosw0; b2 = 1;
      a0 = 1 + alpha; a1 = -2 * cosw0; a2 = 1 - alpha;
      break;
    case 'peaking':
      b0 = 1 + alpha * A; b1 = -2 * cosw0; b2 = 1 - alpha * A;
      a0 = 1 + alpha / A; a1 = -2 * cosw0; a2 = 1 - alpha / A;
      break;
    case 'lowshelf': {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * ((A + 1) - (A - 1) * cosw0 + sq);
      b1 = 2 * A * ((A - 1) - (A + 1) * cosw0);
      b2 = A * ((A + 1) - (A - 1) * cosw0 - sq);
      a0 = (A + 1) + (A - 1) * cosw0 + sq;
      a1 = -2 * ((A - 1) + (A + 1) * cosw0);
      a2 = (A + 1) + (A - 1) * cosw0 - sq;
      break;
    }
    case 'highshelf': {
      const sq = 2 * Math.sqrt(A) * alpha;
      b0 = A * ((A + 1) + (A - 1) * cosw0 + sq);
      b1 = -2 * A * ((A - 1) + (A + 1) * cosw0);
      b2 = A * ((A + 1) + (A - 1) * cosw0 - sq);
      a0 = (A + 1) - (A - 1) * cosw0 + sq;
      a1 = 2 * ((A - 1) - (A + 1) * cosw0);
      a2 = (A + 1) - (A - 1) * cosw0 - sq;
      break;
    }
    default:
      mag.fill(1);
      return mag;
  }

  for (let i = 0; i < freqs.length; i++) {
    const w = 2 * Math.PI * clamp(freqs[i], 1, sampleRate * 0.499) / sampleRate;
    const cw = Math.cos(w), sw = Math.sin(w);
    const c2w = Math.cos(2 * w), s2w = Math.sin(2 * w);
    const numRe = b0 + b1 * cw + b2 * c2w;
    const numIm = -(b1 * sw + b2 * s2w);
    const denRe = a0 + a1 * cw + a2 * c2w;
    const denIm = -(a1 * sw + a2 * s2w);
    const denMag = Math.hypot(denRe, denIm) || 1e-9;
    mag[i] = Math.hypot(numRe, numIm) / denMag;
  }
  return mag;
}

class AudioEngine extends EventTarget {
  context = null;
  analyser = null;
  preAnalyser = null;
  buffer = null;
  isPlaying = false;
  isLoop = false;
  #input = null;
  #filter = null;
  #postFilter = null;
  #monitorGain = null;
  #gain = null;
  #captureDest = null;
  #source = null;
  #micStream = null;
  #micSource = null;
  #offset = 0;
  #startedAt = 0;
  #volume = 0.8;
  #loadId = 0;
  #micId = 0;
  #filterState = { ...DEFAULT_FILTER };
  #filterConnected = false;
  #freq = new Uint8Array(FFT_SIZE / 2);
  #preFreq = new Uint8Array(FFT_SIZE / 2);
  #time = new Uint8Array(FFT_SIZE).fill(128);

  get isMicActive() { return this.#micStream !== null; }
  get duration() { return this.buffer?.duration ?? 0; }
  get sampleRate() { return this.context?.sampleRate ?? 44100; }
  get filter() { return this.#filter; }
  get filterState() { return { ...this.#filterState }; }

  get currentTime() {
    if (!this.isPlaying) return this.#offset;
    const elapsed = this.#offset + this.context.currentTime - this.#startedAt;
    return this.isLoop ? elapsed % this.duration : Math.min(elapsed, this.duration);
  }

  async init() {
    if (!this.context) {
      this.context = new AudioContext();
      this.#input = new GainNode(this.context, { gain: 1 });
      this.preAnalyser = new AnalyserNode(this.context, { fftSize: FFT_SIZE, smoothingTimeConstant: 0.8 });
      this.#filter = new BiquadFilterNode(this.context, {
        type: this.#filterState.type,
        frequency: clamp(this.#filterState.frequency, 20, this.context.sampleRate * 0.49),
        Q: this.#filterState.Q,
        gain: this.#filterState.gain
      });
      this.#postFilter = new GainNode(this.context, { gain: 1 });
      this.analyser = new AnalyserNode(this.context, { fftSize: FFT_SIZE, smoothingTimeConstant: 0.8 });
      this.#monitorGain = new GainNode(this.context, { gain: 1 });
      this.#gain = new GainNode(this.context, { gain: this.#volume });

      this.#input.connect(this.preAnalyser);
      this.#postFilter.connect(this.analyser);
      this.#postFilter.connect(this.#monitorGain);
      this.#monitorGain.connect(this.#gain);
      this.#gain.connect(this.context.destination);

      this.#wireFilterRouting();
    }
    if (this.context.state === 'suspended') await this.context.resume();
  }

  #wireFilterRouting() {
    if (!this.#input || !this.#filter || !this.#postFilter) return;
    try { this.#input.disconnect(this.#postFilter); } catch {}
    try { this.#input.disconnect(this.#filter); } catch {}
    try { this.#filter.disconnect(this.#postFilter); } catch {}

    if (this.#filterState.enabled) {
      this.#input.connect(this.#filter);
      this.#filter.connect(this.#postFilter);
      this.#filterConnected = true;
    } else {
      this.#input.connect(this.#postFilter);
      this.#filterConnected = false;
    }
  }

  setFilter(patch = {}) {
    const next = { ...this.#filterState, ...patch };
    next.enabled = Boolean(next.enabled);
    next.frequency = clamp(Number(next.frequency) || 1000, 20, 20000);
    next.Q = clamp(Number(next.Q) || 1, 0.1, 20);
    next.gain = clamp(Number(next.gain) || 0, -24, 24);
    this.#filterState = next;

    if (this.#filter && this.context) {
      const now = this.context.currentTime;
      const nyquist = this.context.sampleRate * 0.49;
      if (this.#filter.type !== next.type) this.#filter.type = next.type;
      this.#filter.frequency.setTargetAtTime(clamp(next.frequency, 20, nyquist), now, 0.015);
      this.#filter.Q.setTargetAtTime(next.Q, now, 0.015);
      this.#filter.gain.setTargetAtTime(next.gain, now, 0.015);
      if (next.enabled !== this.#filterConnected) this.#wireFilterRouting();
    }
    this.dispatchEvent(new CustomEvent('filterchange', { detail: this.filterState }));
  }

  resetFilter() {
    this.setFilter({ ...DEFAULT_FILTER });
  }

  getFilterResponse(freqs) {
    const mag = new Float32Array(freqs.length);
    const phase = new Float32Array(freqs.length);
    if (!this.#filterState.enabled) {
      mag.fill(1);
      return { mag, phase };
    }
    if (this.#filter && this.context) {
      this.#filter.getFrequencyResponse(freqs, mag, phase);
      return { mag, phase };
    }
    return {
      mag: computeBiquadMag(
        this.#filterState.type,
        this.#filterState.frequency,
        this.#filterState.Q,
        this.#filterState.gain,
        this.sampleRate,
        freqs
      ),
      phase
    };
  }

  getPreFreqData() {
    this.preAnalyser?.getByteFrequencyData(this.#preFreq);
    return this.#preFreq;
  }

  getFreqData() {
    this.analyser?.getByteFrequencyData(this.#freq);
    return this.#freq;
  }

  getTimeData() {
    this.analyser?.getByteTimeDomainData(this.#time);
    return this.#time;
  }

  getCaptureStream() {
    if (!this.context || !this.#postFilter) return null;
    if (!this.#captureDest) {
      this.#captureDest = new MediaStreamAudioDestinationNode(this.context);
      this.#gain.connect(this.#captureDest);
    }
    return this.#captureDest.stream;
  }

  async decodeFile(file) {
    await this.init();
    return this.context.decodeAudioData(await file.arrayBuffer());
  }

  async loadFile(file) {
    const id = ++this.#loadId;
    await this.init();
    const buffer = await this.context.decodeAudioData(await file.arrayBuffer());
    if (id !== this.#loadId) return false;
    this.#setBuffer(buffer, false);
    return true;
  }

  async loadDemo() {
    const id = ++this.#loadId;
    await this.init();
    const buffer = await renderDemoLoop(this.context.sampleRate);
    if (id !== this.#loadId) return false;
    this.#setBuffer(buffer, true);
    return true;
  }

  async play() {
    if (!this.buffer) return;
    await this.init();
    this.stopMic();
    if (this.isPlaying) return;
    if (this.#offset >= this.duration) this.#offset = 0;
    this.#monitorGain.gain.setValueAtTime(1, this.context.currentTime);
    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffer, loop: this.isLoop });
    source.connect(this.#input);
    source.onended = () => {
      this.#releaseSource();
      this.#offset = 0;
      this.#emit();
    };
    source.start(0, this.#offset);
    this.#source = source;
    this.#startedAt = this.context.currentTime;
    this.isPlaying = true;
    this.#emit();
  }

  pause() {
    if (!this.isPlaying) return;
    this.#offset = this.currentTime;
    this.#releaseSource();
    this.#emit();
  }

  async seek(seconds) {
    if (!this.buffer) return;
    const resume = this.isPlaying;
    this.#releaseSource();
    this.#offset = Math.max(0, Math.min(seconds, this.duration));
    if (resume && this.#offset < this.duration) await this.play();
    else this.#emit();
  }

  setVolume(value) {
    this.#volume = value;
    this.#gain?.gain.setTargetAtTime(value, this.context.currentTime, 0.01);
  }

  async toggleMic() {
    if (this.isMicActive) {
      this.stopMic();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('Microphone requires HTTPS or localhost');
    const id = ++this.#micId;
    await this.init();
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }
    });
    if (id !== this.#micId) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }
    this.pause();
    this.#monitorGain.gain.setValueAtTime(0, this.context.currentTime);
    this.#micStream = stream;
    this.#micSource = new MediaStreamAudioSourceNode(this.context, { mediaStream: stream });
    this.#micSource.connect(this.#input);
    stream.getAudioTracks()[0].onended = () => this.stopMic();
    this.#emit();
  }

  stopMic() {
    this.#micId++;
    if (!this.#micStream) return;
    this.#micSource.disconnect();
    this.#micStream.getTracks().forEach(track => track.stop());
    this.#micSource = this.#micStream = null;
    if (this.#monitorGain && this.context) {
      this.#monitorGain.gain.setValueAtTime(1, this.context.currentTime);
    }
    this.#emit();
  }

  #setBuffer(buffer, loop) {
    this.stopMic();
    this.#releaseSource();
    this.buffer = buffer;
    this.isLoop = loop;
    this.#offset = 0;
    this.#emit();
  }

  #releaseSource() {
    if (this.#source) {
      this.#source.onended = null;
      this.#source.stop();
      this.#source.disconnect();
      this.#source = null;
    }
    this.isPlaying = false;
  }

  #emit() {
    this.dispatchEvent(new Event('statechange'));
  }
}

async function renderDemoLoop(sampleRate) {
  const beat = 0.5;
  const beats = 16;
  const ctx = new OfflineAudioContext(2, beats * beat * sampleRate, sampleRate);
  const noise = ctx.createBuffer(1, sampleRate, sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const envelope = (time, peak, length) => {
    const gain = new GainNode(ctx, { gain: 0 });
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(peak, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + length);
    gain.connect(ctx.destination);
    return gain;
  };

  const tone = (type, freq, time, length, peak, endFreq) => {
    const osc = new OscillatorNode(ctx, { type, frequency: freq });
    if (endFreq) {
      osc.frequency.setValueAtTime(freq, time);
      osc.frequency.exponentialRampToValueAtTime(endFreq, time + length);
    }
    osc.connect(envelope(time, peak, length));
    osc.start(time);
    osc.stop(time + length);
  };

  const hit = (type, frequency, time, length, peak) => {
    const source = new AudioBufferSourceNode(ctx, { buffer: noise });
    const filter = new BiquadFilterNode(ctx, { type, frequency });
    source.connect(filter).connect(envelope(time, peak, length));
    source.start(time);
    source.stop(time + length);
  };

  const roots = [55, 43.65, 65.41, 49];
  const arp = [1, 1.5, 2, 3];

  for (let i = 0; i < beats; i++) {
    const t = i * beat;
    const root = roots[Math.floor(i / 4)];
    tone('sine', 150, t, 0.35, 0.7, 45);
    if (i % 2) hit('bandpass', 1800, t, 0.18, 0.4);
    hit('highpass', 7000, t + beat / 2, 0.07, 0.2);
    tone('sawtooth', root * 2, t + beat / 2, 0.22, 0.14);
    arp.forEach((ratio, n) => tone('triangle', root * 8 * ratio, t + n * beat / 4, 0.11, 0.07));
  }

  return ctx.startRendering();
}

export default new AudioEngine();