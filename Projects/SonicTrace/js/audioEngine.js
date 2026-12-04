const FFT_SIZE = 2048;

class AudioEngine extends EventTarget {
  context = null;
  analyser = null;
  buffer = null;
  isPlaying = false;
  isLoop = false;
  #gain = null;
  #source = null;
  #micStream = null;
  #micSource = null;
  #offset = 0;
  #startedAt = 0;
  #volume = 0.8;
  #loadId = 0;
  #micId = 0;
  #freq = new Uint8Array(FFT_SIZE / 2);
  #time = new Uint8Array(FFT_SIZE).fill(128);

  get isMicActive() { return this.#micStream !== null; }
  get duration() { return this.buffer?.duration ?? 0; }
  get sampleRate() { return this.context?.sampleRate ?? 44100; }

  get currentTime() {
    if (!this.isPlaying) return this.#offset;
    const elapsed = this.#offset + this.context.currentTime - this.#startedAt;
    return this.isLoop ? elapsed % this.duration : Math.min(elapsed, this.duration);
  }

  async init() {
    if (!this.context) {
      this.context = new AudioContext();
      this.analyser = new AnalyserNode(this.context, { fftSize: FFT_SIZE, smoothingTimeConstant: 0.8 });
      this.#gain = new GainNode(this.context, { gain: this.#volume });
      this.#gain.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') await this.context.resume();
  }

  getFreqData() {
    this.analyser?.getByteFrequencyData(this.#freq);
    return this.#freq;
  }

  getTimeData() {
    this.analyser?.getByteTimeDomainData(this.#time);
    return this.#time;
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
    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffer, loop: this.isLoop });
    source.connect(this.analyser);
    source.connect(this.#gain);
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
    this.#micStream = stream;
    this.#micSource = new MediaStreamAudioSourceNode(this.context, { mediaStream: stream });
    this.#micSource.connect(this.analyser);
    stream.getAudioTracks()[0].onended = () => this.stopMic();
    this.#emit();
  }

  stopMic() {
    this.#micId++;
    if (!this.#micStream) return;
    this.#micSource.disconnect();
    this.#micStream.getTracks().forEach(track => track.stop());
    this.#micSource = this.#micStream = null;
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