// ============================================================
// GameLoop — 固定时间步长主循环
// 使用 requestAnimationFrame + 累加器，逻辑以 1/60s 更新
// ============================================================

export class GameLoop {
  constructor({ step = 1 / 60, maxFrame = 0.25, onUpdate, onRender }) {
    this.step = step;                 // 固定步长（秒）
    this.maxFrame = maxFrame;         // 单帧最大补偿
    this.onUpdate = onUpdate;         // (dt) => void
    this.onRender = onRender;         // (alpha) => void  alpha 用于插值
    this.running = false;
    this._last = 0;
    this._acc = 0;
    this._raf = 0;
    this._loop = this._loop.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this._last = performance.now();
    this._acc = 0;
    this._raf = requestAnimationFrame(this._loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  _loop(now) {
    if (!this.running) return;
    let delta = (now - this._last) / 1000;
    this._last = now;
    // 防止长时间挂起后大跳跃
    if (delta > this.maxFrame) delta = this.maxFrame;
    this._acc += delta;
    while (this._acc >= this.step) {
      this.onUpdate?.(this.step);
      this._acc -= this.step;
    }
    const alpha = this._acc / this.step;
    this.onRender?.(alpha);
    this._raf = requestAnimationFrame(this._loop);
  }
}
