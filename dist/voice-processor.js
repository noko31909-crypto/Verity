// Capture at most 30 seconds of mono PCM, downsampling the device rate to 16 kHz.
class NoxelVoiceProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Int16Array(16000 * 30);
    this.length = 0;
    this.phase = 0;
    this.sum = 0;
    this.count = 0;
    this.port.onmessage = () => this.finish();
  }
  finish() {
    if (!this.samples) return;
    const clip = this.samples.slice(0, this.length);
    this.samples = null;
    this.port.postMessage(clip, [clip.buffer]);
  }
  process(inputs) {
    if (!this.samples) return false;
    for (const value of inputs[0]?.[0] || []) {
      this.sum += value;
      this.count++;
      this.phase += 16000;
      if (this.phase >= sampleRate) {
        this.phase -= sampleRate;
        const average = Math.max(-1, Math.min(1, this.sum / this.count));
        this.samples[this.length++] = Math.round(average * 32767);
        this.sum = this.count = 0;
        if (this.length === this.samples.length) { this.finish(); return false; }
      }
    }
    return true;
  }
}
registerProcessor("noxel-voice", NoxelVoiceProcessor);
