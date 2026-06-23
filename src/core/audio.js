// ============================================================
// SFXManager — WebAudio 8-bit 音效合成
// 无需音频文件，命中 / 格挡 / KO / 开始 / 倒计时 均由方波 / 噪声合成
// ============================================================

export class SFXManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
  }

  /** 必须在用户手势内触发 */
  ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone({ freq = 440, freq2 = null, dur = 0.12, type = 'square', gain = 0.3, slide = 0 }) {
    if (!this.enabled || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freq2 !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq2), t0 + dur);
    } else if (slide) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    }
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  hit() {
    this._tone({ freq: 220, freq2: 80, dur: 0.18, type: 'square', gain: 0.32 });
    this._tone({ freq: 600, freq2: 100, dur: 0.06, type: 'sawtooth', gain: 0.18 });
  }

  block() {
    this._tone({ freq: 1200, freq2: 600, dur: 0.08, type: 'square', gain: 0.2 });
  }

  ko() {
    if (!this.ctx) return;
    const seq = [
      { f: 660, d: 0.16 },
      { f: 440, d: 0.16 },
      { f: 220, d: 0.16 },
      { f: 110, d: 0.45 },
    ];
    let t = 0;
    for (const s of seq) {
      setTimeout(() => this._tone({ freq: s.f, dur: s.d, type: 'square', gain: 0.32 }), t * 1000);
      t += s.d;
    }
  }

  start() {
    this._tone({ freq: 880, dur: 0.08, type: 'square', gain: 0.25 });
    setTimeout(() => this._tone({ freq: 1320, dur: 0.1, type: 'square', gain: 0.25 }), 90);
  }

  tick() {
    this._tone({ freq: 880, dur: 0.04, type: 'square', gain: 0.18 });
  }

  select() {
    this._tone({ freq: 520, freq2: 720, dur: 0.06, type: 'square', gain: 0.18 });
  }
}
