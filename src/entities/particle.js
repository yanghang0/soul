// ============================================================
// Particle — 命中 / 击退 / 火花粒子
// 简单物理 + 生命周期
// ============================================================

import { COLOR } from '../config.js';

let _id = 0;

export class Particle {
  constructor(x, y, vx, vy, color, life = 0.5, size = 3) {
    this.id = ++_id;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.color = color;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.dead = false;
    this.gravity = 600;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.vx *= 0.94;
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
  }

  draw(ctx) {
    const a = Math.max(0, this.life / this.maxLife);
    const s = Math.max(1, this.size * a);
    ctx.fillStyle = this.color;
    ctx.globalAlpha = a;
    ctx.fillRect(Math.round(this.x - s / 2), Math.round(this.y - s / 2), Math.ceil(s), Math.ceil(s));
    ctx.globalAlpha = 1;
  }
}

/** 生成指定数量粒子，方向沿 fromTo 指向 */
export function spawnBurst(particles, x, y, dir, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (Math.random() - 0.5) * Math.PI * 0.9;
    const base = dir > 0 ? 0 : Math.PI;
    const ang = base + a;
    const sp = 140 + Math.random() * 220;
    const vx = Math.cos(ang) * sp;
    const vy = Math.sin(ang) * sp - 60;
    const size = 2 + Math.random() * 3;
    particles.push(new Particle(x, y, vx, vy, color, 0.4 + Math.random() * 0.3, size));
  }
}

/** 屏幕碎裂短线（命中焦点） */
export function spawnSpark(particles, x, y, dir) {
  for (let i = 0; i < 6; i++) {
    const a = (dir > 0 ? 0 : Math.PI) + (Math.random() - 0.5) * 1.2;
    const sp = 80 + Math.random() * 160;
    particles.push(
      new Particle(
        x,
        y,
        Math.cos(a) * sp,
        Math.sin(a) * sp,
        COLOR.neon,
        0.15 + Math.random() * 0.2,
        2
      )
    );
  }
}
