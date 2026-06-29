/**
 * 音效管理器（Web Audio API 合成）
 * - snap: 磁吸卡扣（短促咔哒）
 * - error: 错误警告（低频警示）
 * - success: 通关琶音
 * - tick: UI 悬停（轻快 tick）
 * - click: 按钮点击
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private muted = false;
  private masterGain: GainNode | null = null;

  setMuted(m: boolean) {
    this.muted = m;
  }

  isMuted() {
    return this.muted;
  }

  /** 首次用户交互后调用以解锁 AudioContext */
  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.25;
        this.masterGain.connect(this.ctx.destination);
      } catch {
        // 不支持 Web Audio，静默
      }
    }
    if (this.ctx?.state === "suspended") {
      this.ctx.resume().catch(() => undefined);
    }
  }

  snap() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.blip(440, 880, 0.1, "square", t, 0.18);
  }

  error() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.blip(220, 180, 0.3, "sawtooth", t, 0.22);
  }

  success() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => this.blip(f, f, 0.18, "sine", t + i * 0.12, 0.25));
  }

  tick() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.blip(800, 800, 0.03, "square", t, 0.05);
  }

  click() {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    this.blip(600, 600, 0.05, "sine", t, 0.1);
  }

  private blip(from: number, to: number, dur: number, type: OscillatorType, start: number, gain: number) {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.linearRampToValueAtTime(to, start + dur);
    g.gain.setValueAtTime(0, start);
    g.gain.linearRampToValueAtTime(gain, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private ensure() {
    if (!this.ctx) this.unlock();
  }

  dispose() {
    this.ctx?.close().catch(() => undefined);
    this.ctx = null;
  }
}

export const audioManager = new AudioManager();
