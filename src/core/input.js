// ============================================================
// InputManager — 键盘输入聚合
// 维护按键 down/up 状态、按下沿（justPressed）
// ============================================================

export class InputManager {
  constructor() {
    /** key -> { down: bool, justPressed: bool } */
    this.keys = new Map();
    this._onDown = this._onDown.bind(this);
    this._onUp = this._onUp.bind(this);
    window.addEventListener('keydown', this._onDown);
    window.addEventListener('keyup', this._onUp);
    // 防止页面失焦后按键状态卡住
    window.addEventListener('blur', () => this.clear());
  }

  _onDown(e) {
    if (e.repeat) {
      // 重复触发只更新 down 状态
      const rec = this.keys.get(e.code);
      if (rec) rec.down = true;
      return;
    }
    const rec = this.keys.get(e.code) || { down: false, justPressed: false };
    rec.down = true;
    rec.justPressed = true;
    this.keys.set(e.code, rec);
    // 防止空格等滚动页面
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
  }

  _onUp(e) {
    const rec = this.keys.get(e.code);
    if (rec) {
      rec.down = false;
      this.keys.set(e.code, rec);
    }
  }

  clear() {
    this.keys.clear();
  }

  /** 当前是否按下 */
  isDown(code) {
    return this.keys.get(code)?.down === true;
  }

  /** 本帧是否刚按下（每帧消费） */
  consumeJustPressed(code) {
    const rec = this.keys.get(code);
    if (!rec) return false;
    const jp = rec.justPressed;
    rec.justPressed = false;
    return jp;
  }

  /** 给定一组候选键，是否有任一按下 */
  anyDown(codes) {
    return codes.some((c) => this.isDown(c));
  }

  anyJustPressed(codes) {
    return codes.some((c) => this.consumeJustPressed(c));
  }

  /** 每帧结束由 GameLoop 统一消费 justPressed */
  endFrame() {
    for (const rec of this.keys.values()) {
      rec.justPressed = false;
    }
  }

  destroy() {
    window.removeEventListener('keydown', this._onDown);
    window.removeEventListener('keyup', this._onUp);
  }
}
