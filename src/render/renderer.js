// ============================================================
// Renderer — 主渲染管线
// 负责：背景缓存、机甲 / 粒子 / HUD / 屏幕后处理
// ============================================================

import { VIEW, COLOR, WORLD } from '../config.js';
import { MechSprite, buildBackdrop, drawHitFlash } from './pixelArt.js';
import { spawnBurst, spawnSpark } from '../entities/particle.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.backdrop = buildBackdrop();
    this.sprites = {
      P1: new MechSprite({
        primary: '#ff3b3b',
        secondary: '#ff8a4a',
        shadow: '#7a0d0d',
        metal: '#c9d0dc',
        metalDark: '#4a5366',
        cockpit: '#ffe14a',
        outline: '#1a0303',
      }),
      P2: new MechSprite({
        primary: '#3b8bff',
        secondary: '#5cc7ff',
        shadow: '#0d2e7a',
        metal: '#c9d0dc',
        metalDark: '#4a5366',
        cockpit: '#5cffd2',
        outline: '#02081f',
      }),
    };
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeT = 0;
  }

  shake(magnitude = 4, duration = 0.18) {
    this.shakeT = duration;
    this.shakeMag = magnitude;
  }

  updateShake(dt) {
    if (this.shakeT > 0) {
      this.shakeT -= dt;
      this.shakeX = (Math.random() - 0.5) * (this.shakeMag || 4);
      this.shakeY = (Math.random() - 0.5) * (this.shakeMag || 4);
      if (this.shakeT <= 0) {
        this.shakeX = 0;
        this.shakeY = 0;
      }
    } else {
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  drawScene({ mechs, particles, fxList }) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(this.shakeX, this.shakeY);

    // 背景
    ctx.drawImage(this.backdrop, 0, 0);

    // 阴影地面
    this._drawGroundGrid(ctx);

    // 攻击命中盒视觉化（命中瞬间闪光）
    for (const fx of fxList) {
      if (fx.kind === 'hit') {
        drawHitFlash(ctx, fx.x, fx.y, 26, fx.t);
      } else if (fx.kind === 'block') {
        this._drawBlockFx(ctx, fx.x, fx.y, fx.t);
      }
    }

    // 粒子（按 y 排序防止遮挡，但简单起见直接画）
    for (const p of particles) p.draw(ctx);

    // 机甲（按 y 排序让跳跃方在上层）
    const sorted = [...mechs].sort((a, b) => a.y - b.y);
    for (const m of sorted) this.sprites[m.id].draw(ctx, m);

    // 地面格线（前景覆盖一层，提高层次）
    this._drawGroundHighlight(ctx);

    ctx.restore();

    // 屏幕后处理（不参与 shake，避免覆盖太花）
    this._drawPostFX(ctx);
  }

  _drawGroundGrid(ctx) {
    const groundY = WORLD.groundY;
    // 视差横向线
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let y = groundY + 18; y < VIEW.height; y += 18) {
      ctx.fillRect(0, y, VIEW.width, 1);
    }
    // 霓虹边线
    ctx.fillStyle = COLOR.neon;
    ctx.globalAlpha = 0.6;
    ctx.fillRect(0, groundY - 1, VIEW.width, 1);
    ctx.globalAlpha = 1;
  }

  _drawGroundHighlight(ctx) {
    // 脚下光圈
    const groundY = WORLD.groundY;
    for (const m of []) {
      // 占位
    }
  }

  _drawBlockFx(ctx, x, y, t) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.8 - t * 5);
    ctx.strokeStyle = '#9ff8ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const r = 8 + i * 6 + t * 30;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawPostFX(ctx) {
    // 扫描线
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#000';
    for (let y = 0; y < VIEW.height; y += 3) {
      ctx.fillRect(0, y, VIEW.width, 1);
    }
    ctx.restore();

    // 暗角
    ctx.save();
    const grad = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45,
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, COLOR.vignette);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }
}
