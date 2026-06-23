// ============================================================
// pixelArt.js — 程序化生成像素美术资源
// 全部在 OffscreenCanvas / 普通 Canvas 上绘制后缓存
// ============================================================

import { COLOR, VIEW } from '../config.js';

/** 创建一个指定尺寸的离屏 canvas（带 ImageData 像素） */
function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 填充矩形（基于 ImageData，速度快） */
function fillRect(img, x, y, w, h, color) {
  const ctx = img.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/* ----------------------------------------------------------
   背景层：远景楼群 / 中景管道 / 地面
   ---------------------------------------------------------- */

export function buildBackdrop() {
  const c = makeCanvas(VIEW.width, VIEW.height);
  const ctx = c.getContext('2d');

  // 渐变天空
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, COLOR.bgSkyTop);
  sky.addColorStop(0.7, COLOR.bgSkyBottom);
  sky.addColorStop(1, '#2a1844');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // 星星
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const x = Math.floor(Math.random() * VIEW.width);
    const y = Math.floor(Math.random() * (VIEW.height * 0.55));
    const s = Math.random() < 0.9 ? 1 : 2;
    ctx.fillRect(x, y, s, s);
  }

  // 月亮
  ctx.fillStyle = '#ffe6a8';
  ctx.beginPath();
  ctx.arc(VIEW.width * 0.78, 90, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOR.bgSkyTop;
  ctx.beginPath();
  ctx.arc(VIEW.width * 0.78 + 10, 84, 26, 0, Math.PI * 2);
  ctx.fill();

  // 远景楼群（深色剪影）
  drawBuildingCluster(ctx, COLOR.buildingFar, VIEW.height * 0.45, 0.4, 12, 6);
  // 中景楼群
  drawBuildingCluster(ctx, COLOR.buildingNear, VIEW.height * 0.6, 0.6, 18, 12);

  // 中景管道
  drawPipes(ctx);

  // 地面
  const groundTop = 460;
  const groundGrad = ctx.createLinearGradient(0, groundTop, 0, VIEW.height);
  groundGrad.addColorStop(0, '#3a4566');
  groundGrad.addColorStop(1, '#1a1f2e');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, groundTop, VIEW.width, VIEW.height - groundTop);

  // 地面网格线
  ctx.fillStyle = COLOR.groundLine;
  for (let x = 0; x < VIEW.width; x += 32) {
    ctx.fillRect(x, groundTop + 6, 16, 1);
  }
  // 透视横向线
  for (let y = groundTop + 14; y < VIEW.height; y += 12) {
    ctx.fillRect(0, y, VIEW.width, 1);
  }

  // 顶部霓虹横条
  ctx.fillStyle = COLOR.neon;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(0, 0, VIEW.width, 2);
  ctx.fillStyle = COLOR.neonPink;
  ctx.fillRect(0, VIEW.height - 2, VIEW.width, 2);
  ctx.globalAlpha = 1;

  return c;
}

function drawBuildingCluster(ctx, color, baseY, scale, count, windowCount) {
  const baseX = 0;
  const segW = VIEW.width / count;
  for (let i = 0; i < count; i++) {
    const w = segW * (0.5 + Math.random() * 0.6);
    const h = (60 + Math.random() * 140) * scale;
    const x = baseX + i * segW + (segW - w) / 2;
    const y = baseY - h;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    // 屋顶天线
    if (Math.random() < 0.4) {
      ctx.fillRect(x + w / 2 - 1, y - 14, 2, 14);
      ctx.fillStyle = Math.random() < 0.5 ? COLOR.neon : COLOR.neonPink;
      ctx.fillRect(x + w / 2 - 1, y - 16, 2, 2);
    }
    // 窗户
    ctx.fillStyle = Math.random() < 0.5 ? '#ffe14a' : COLOR.neon;
    for (let wy = 0; wy < h * 0.8; wy += 10) {
      for (let wx = 4; wx < w - 4; wx += 8) {
        if (Math.random() < 0.35) {
          ctx.globalAlpha = 0.4 + Math.random() * 0.6;
          ctx.fillRect(x + wx, y + 6 + wy, 3, 4);
        }
      }
    }
    ctx.globalAlpha = 1;
  }
}

function drawPipes(ctx) {
  ctx.fillStyle = COLOR.pipe;
  ctx.fillRect(60, 360, 240, 16);
  ctx.fillRect(620, 340, 280, 16);
  ctx.fillRect(720, 300, 60, 60);
  // 警示条纹
  ctx.fillStyle = COLOR.pipeWarn;
  for (let x = 64; x < 296; x += 24) {
    ctx.fillRect(x, 362, 12, 4);
  }
  for (let x = 624; x < 896; x += 24) {
    ctx.fillRect(x, 342, 12, 4);
  }
  // 螺栓
  ctx.fillStyle = '#000';
  ctx.fillRect(64, 372, 4, 4);
  ctx.fillRect(296, 372, 4, 4);
  ctx.fillRect(624, 352, 4, 4);
  ctx.fillRect(896, 352, 4, 4);
}

/* ----------------------------------------------------------
   机甲 sprite 生成
   每只机甲为 56×84 主体 + 头顶天线 / 武器 sprite
   我们直接在主循环 draw 时根据 state / facing / frame 现场绘制
   因此这里只暴露一些原子 draw 方法
   ---------------------------------------------------------- */

export class MechSprite {
  constructor(palette) {
    this.p = palette;
  }

  /** 在指定位置绘制一帧机甲（统一接口） */
  draw(ctx, mech) {
    const { p } = this;
    const x = Math.round(mech.x);
    const y = Math.round(mech.y);
    const w = mech.w;
    const h = mech.h;
    const f = mech.facing;
    const state = mech.state;
    const flash = mech.hitFlash > 0;

    // 受击白闪覆盖
    if (flash) {
      ctx.save();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#fff';
      this._drawMech(ctx, x, y, w, h, f, state, mech.frame, true);
      ctx.restore();
    }
    this._drawMech(ctx, x, y, w, h, f, state, mech.frame, false);

    // 防御护盾
    if (state === 'DEFEND') {
      this._drawShield(ctx, x, y, w, h, f, mech.frame);
    }
    // 攻击残影
    if (state === 'ATTACK' && mech.stateTimer > 0.18) {
      this._drawAttackFx(ctx, x, y, w, h, f, mech.stateTimer);
    }
  }

  _drawMech(ctx, x, y, w, h, f, state, frame, white) {
    const p = white ? this._whitePalette() : this.p;
    const sy = this._bodyOffset(state, frame);

    // 阴影（地面投影）
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, 462, 30, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // === 双脚 ===
    const stepOffset = state === 'WALK' ? (frame ? 2 : -2) : 0;
    // 左脚
    ctx.fillStyle = p.metalDark;
    ctx.fillRect(x + 8, y + h - 12, 14, 12);
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + 8, y + h - 12, 14, 3);
    // 右脚
    ctx.fillStyle = p.metalDark;
    ctx.fillRect(x + w - 22, y + h - 12 - stepOffset, 14, 12);
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + w - 22, y + h - 12 - stepOffset, 14, 3);

    // === 腿部 ===
    ctx.fillStyle = p.shadow;
    ctx.fillRect(x + 10, y + h - 28, 12, 18);
    ctx.fillRect(x + w - 22, y + h - 28 - stepOffset, 12, 18);
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + 10, y + h - 28, 12, 3);
    ctx.fillRect(x + w - 22, y + h - 28 - stepOffset, 12, 3);

    // === 髋部 ===
    ctx.fillStyle = p.shadow;
    ctx.fillRect(x + 4, y + h - 36, w - 8, 12);
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + 4, y + h - 36, w - 8, 3);

    // === 躯干（梯形）===
    ctx.fillStyle = p.primary;
    this._trapezoid(ctx, x + 6, y + 16 + sy, w - 12, 36, 4);
    // 胸甲条纹
    ctx.fillStyle = p.secondary;
    ctx.fillRect(x + 8, y + 18 + sy, w - 16, 3);
    ctx.fillRect(x + 12, y + 38 + sy, w - 24, 3);
    // 胸前标识（阵营色块）
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + w / 2 - 4, y + 24 + sy, 8, 8);
    ctx.fillStyle = p.cockpit;
    ctx.fillRect(x + w / 2 - 2, y + 26 + sy, 4, 4);

    // === 肩部 ===
    const armY = y + 14 + sy;
    // 肩甲
    ctx.fillStyle = p.shadow;
    ctx.fillRect(x, armY, 14, 18);
    ctx.fillRect(x + w - 14, armY, 14, 18);
    ctx.fillStyle = p.secondary;
    ctx.fillRect(x, armY, 14, 4);
    ctx.fillRect(x + w - 14, armY, 14, 4);

    // === 头/驾驶舱 ===
    ctx.fillStyle = p.metalDark;
    ctx.fillRect(x + w / 2 - 10, y + sy, 20, 18);
    ctx.fillStyle = p.metal;
    ctx.fillRect(x + w / 2 - 10, y + sy, 20, 3);
    ctx.fillStyle = p.cockpit;
    ctx.fillRect(x + w / 2 - 7, y + 3 + sy, 14, 9);
    ctx.fillStyle = '#fff';
    ctx.fillRect(x + w / 2 - 5, y + 5 + sy, 4, 4);
    // 天线
    ctx.fillStyle = p.metalDark;
    ctx.fillRect(x + w / 2 - 8, y - 6 + sy, 2, 6);
    ctx.fillRect(x + w / 2 + 6, y - 4 + sy, 2, 4);
    ctx.fillStyle = p.cockpit;
    ctx.fillRect(x + w / 2 - 8, y - 8 + sy, 2, 2);

    // === 手臂（依据状态）===
    this._drawArms(ctx, x, y, w, h, p, state, frame);

    // === 整体描边（细黑边提升像素感） ===
    ctx.strokeStyle = p.outline;
    ctx.lineWidth = 1;
    this._strokeMechOutline(ctx, x, y, w, h, sy);
  }

  _whitePalette() {
    return {
      primary: '#fff',
      secondary: '#fff',
      shadow: '#cccccc',
      metal: '#fff',
      metalDark: '#aaaaaa',
      cockpit: '#fff',
      outline: '#888',
    };
  }

  _bodyOffset(state, frame) {
    if (state === 'JUMP') return -4;
    if (state === 'HIT') return 2;
    if (state === 'KO') return 8;
    if (state === 'IDLE') return frame ? 0 : 1; // 呼吸
    return 0;
  }

  _trapezoid(ctx, x, y, w, h, slope) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - slope, y + h);
    ctx.lineTo(x + slope, y + h);
    ctx.closePath();
    ctx.fill();
  }

  _drawArms(ctx, x, y, w, h, p, state, frame) {
    const armY = y + 30;
    if (state === 'ATTACK') {
      // 前伸拳头
      const fx = x + w / 2;
      const fy = armY + 4;
      // 拳套
      ctx.fillStyle = p.metalDark;
      if (frame) {
        ctx.fillRect(fx - 6, fy - 6, 18, 12);
        ctx.fillStyle = p.secondary;
        ctx.fillRect(fx - 6, fy - 6, 18, 3);
      } else {
        ctx.fillRect(fx - 4, fy - 8, 14, 14);
        ctx.fillStyle = p.secondary;
        ctx.fillRect(fx - 4, fy - 8, 14, 3);
      }
    } else if (state === 'DEFEND') {
      // 双臂交叉胸前
      ctx.fillStyle = p.metalDark;
      ctx.fillRect(x + 8, armY, w - 16, 8);
      ctx.fillStyle = p.secondary;
      ctx.fillRect(x + 8, armY, w - 16, 3);
    } else {
      // 自然下垂
      const sway = state === 'WALK' && frame ? 2 : 0;
      ctx.fillStyle = p.shadow;
      ctx.fillRect(x + 2, armY - sway, 8, 24);
      ctx.fillRect(x + w - 10, armY + sway, 8, 24);
      ctx.fillStyle = p.metal;
      ctx.fillRect(x + 2, armY - sway, 8, 3);
      ctx.fillRect(x + w - 10, armY + sway, 8, 3);
      // 手
      ctx.fillStyle = p.metalDark;
      ctx.fillRect(x + 1, armY + 22 - sway, 10, 6);
      ctx.fillRect(x + w - 11, armY + 22 + sway, 10, 6);
    }
  }

  _drawShield(ctx, x, y, w, h, f, frame) {
    ctx.save();
    ctx.globalAlpha = 0.55 + 0.15 * frame;
    ctx.strokeStyle = '#9ff8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, 38, 50, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#00e5ff';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + h / 2, 32, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    // 闪光
    ctx.fillStyle = '#fff';
    ctx.globalAlpha = 0.4;
    ctx.fillRect(x + w / 2 - 2, y + 4, 4, 4);
    ctx.restore();
  }

  _drawAttackFx(ctx, x, y, w, h, f, t) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, 0.6 - (t - 0.18) * 1.6);
    ctx.fillStyle = '#fff5a8';
    const fx = x + w / 2 + (f > 0 ? 18 : -18);
    const fy = y + 34;
    // 弧形残影
    ctx.beginPath();
    ctx.arc(fx, fy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff8a3a';
    ctx.beginPath();
    ctx.arc(fx, fy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _strokeMechOutline(ctx, x, y, w, h, sy) {
    // 简化：仅描出躯干 / 头 描边
    ctx.strokeRect(x + 6, y + 16 + sy, w - 12, 36);
    ctx.strokeRect(x + w / 2 - 10, y + sy, 20, 18);
  }
}

/* ----------------------------------------------------------
   公共：地面 / 战斗焦点的图标
   ---------------------------------------------------------- */

export function drawHitFlash(ctx, x, y, radius, t) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, 1 - t * 4);
  const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, '#fff');
  grad.addColorStop(0.3, '#ffd23f');
  grad.addColorStop(1, 'rgba(255, 90, 90, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
