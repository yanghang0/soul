// ============================================================
// main.js — PIXL MECHA 启动入口
// 负责：装配 Input / Loop / Renderer / Engine；绑定 UI 事件
// ============================================================

import { GameLoop } from './core/gameLoop.js';
import { InputManager } from './core/input.js';
import { SFXManager } from './core/audio.js';
import { Renderer } from './render/renderer.js';
import { Mech, MechState } from './entities/mech.js';
import { Particle, spawnBurst, spawnSpark } from './entities/particle.js';
import { BATTLE, COLOR, ROSTER, VIEW, WORLD, MECH } from './config.js';

class GameEngine {
  constructor() {
    this.canvas = document.getElementById('game');
    this.input = new InputManager();
    this.audio = new SFXManager();
    this.renderer = new Renderer(this.canvas);
    this.loop = new GameLoop({
      onUpdate: (dt) => this.update(dt),
      onRender: (alpha) => this.render(alpha),
    });

    this.state = 'MENU';        // MENU / BATTLE / RESULT
    this.mechs = [
      new Mech('P1', 220, 1),
      new Mech('P2', VIEW.width - 220 - 56, -1),
    ];
    this.particles = [];
    this.fxList = [];
    this.timeLeft = BATTLE.duration;
    this.winner = null;          // 'P1' | 'P2' | 'DRAW'
    this.paused = false;

    this._bindUI();
    this._bindGlobalKeys();
    this._showScreen('menu');
    this.loop.start();
  }

  // ---------- UI ----------
  _bindUI() {
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.ensure();
        this.audio.resume();
        this.audio.select();
        const a = btn.dataset.action;
        if (a === 'start') this._startBattle();
        else if (a === 'rematch') this._startBattle();
        else if (a === 'menu') this._showScreen('menu');
        else if (a === 'howto') this._toggleHowto(true);
        else if (a === 'close-howto') this._toggleHowto(false);
      });
    });
  }

  _bindGlobalKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state === 'BATTLE') {
          this._togglePause();
        } else if (this.state === 'RESULT') {
          this._showScreen('menu');
        }
      }
      // 回车 / 空格：在菜单开始游戏
      if (this.state === 'MENU' && (e.code === 'Enter' || e.code === 'Space')) {
        this.audio.ensure();
        this.audio.resume();
        this.audio.select();
        this._startBattle();
      }
    });
  }

  _showScreen(name) {
    document.getElementById('screen-menu').classList.toggle('visible', name === 'menu');
    document.getElementById('screen-battle').classList.toggle('visible', name === 'battle');
    document.getElementById('screen-result').classList.toggle('visible', name === 'result');
  }

  _toggleHowto(show) {
    document.getElementById('howto-modal').classList.toggle('hidden', !show);
  }

  _togglePause() {
    this.paused = !this.paused;
    document.getElementById('pause-overlay').classList.toggle('hidden', !this.paused);
  }

  _startBattle() {
    this._toggleHowto(false);
    this.paused = false;
    document.getElementById('pause-overlay').classList.add('hidden');
    this.mechs[0].reset(220, 1);
    this.mechs[1].reset(VIEW.width - 220 - 56, -1);
    this.particles.length = 0;
    this.fxList.length = 0;
    this.timeLeft = BATTLE.duration;
    this.winner = null;
    this._showScreen('battle');
    this.state = 'BATTLE';
    this._updateHUD();
    this.audio.start();
  }

  _endBattle(winner) {
    this.winner = winner;
    this.state = 'RESULT';
    if (winner === 'P1') this.mechs[0].wins += 1;
    if (winner === 'P2') this.mechs[1].wins += 1;
    const t = document.getElementById('result-title');
    const s = document.getElementById('result-sub');
    t.classList.remove('p1', 'p2', 'draw');
    if (winner === 'DRAW') {
      t.textContent = 'DRAW';
      t.classList.add('draw');
      s.textContent = '势均力敌！';
    } else {
      t.textContent = 'VICTORY';
      const m = this.mechs.find((x) => x.id === winner);
      t.classList.add(winner.toLowerCase());
      s.textContent = `${winner} · ${m.name} 获胜`;
    }
    this._showScreen('result');
    this._updateHUD();
    this.audio.ko();
  }

  // ---------- 主循环 ----------
  update(dt) {
    this.renderer.updateShake(dt);
    if (this.paused) return;
    if (this.state !== 'BATTLE') return;

    // 倒计时
    const prev = this.timeLeft;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (Math.floor(prev) !== Math.floor(this.timeLeft) && this.timeLeft <= 5 && this.timeLeft > 0) {
      this.audio.tick();
    }
    if (this.timeLeft <= 0) {
      const [a, b] = this.mechs;
      if (a.hp === b.hp) this._endBattle('DRAW');
      else this._endBattle(a.hp > b.hp ? 'P1' : 'P2');
      return;
    }

    // 输入处理
    for (const m of this.mechs) m.handleInput(this.input);

    // 物理 / 动画更新
    for (const m of this.mechs) m.update(dt);

    // 攻击命中判定（A 攻击 vs B）
    this._resolveAttacks();

    // 粒子 / fx 更新
    for (const p of this.particles) p.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    for (const fx of this.fxList) fx.t += dt;
    this.fxList = this.fxList.filter((fx) => fx.t < 0.4);

    // 死亡
    for (const m of this.mechs) {
      if (m.hp <= 0 && m.state !== MechState.KO) m.state = MechState.KO;
    }
    const alive = this.mechs.filter((m) => m.hp > 0);
    if (alive.length === 1) {
      this._endBattle(alive[0].id);
      return;
    }

    this._updateHUD();
  }

  _resolveAttacks() {
    const [a, b] = this.mechs;
    if (a.isAttackActive() && !a._didHitThisSwing) {
      const box = a.attackBox;
      if (box && this._boxHit(box, b.hitbox)) {
        this._applyHit(a, b);
        a._didHitThisSwing = true;
      }
    } else if (!a.isAttackActive()) {
      a._didHitThisSwing = false;
    }
    if (b.isAttackActive() && !b._didHitThisSwing) {
      const box = b.attackBox;
      if (box && this._boxHit(box, a.hitbox)) {
        this._applyHit(b, a);
        b._didHitThisSwing = true;
      }
    } else if (!b.isAttackActive()) {
      b._didHitThisSwing = false;
    }
  }

  _boxHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  _applyHit(attacker, victim) {
    const defended = victim.state === MechState.DEFEND;
    const dmg = victim.takeHit(attacker.damage, attacker.x);
    // 受击位置
    const cx = victim.x + victim.w / 2 + attacker.facing * 14;
    const cy = victim.y + victim.h / 2;
    if (defended) {
      this.audio.block();
      this.fxList.push({ kind: 'block', x: cx, y: cy, t: 0 });
      spawnSpark(this.particles, cx, cy, attacker.facing);
    } else {
      this.audio.hit();
      this.fxList.push({ kind: 'hit', x: cx, y: cy, t: 0 });
      const c = victim.palette.primary;
      spawnBurst(this.particles, cx, cy, attacker.facing, c, 14);
      spawnBurst(this.particles, cx, cy, attacker.facing, COLOR.neon, 6);
      this.renderer.shake(5, 0.18);
    }
  }

  render(alpha) {
    if (this.state === 'MENU') {
      // 菜单态：背景 + 一些流动粒子
      this._renderMenu();
      return;
    }
    this.renderer.drawScene({
      mechs: this.mechs,
      particles: this.particles,
      fxList: this.fxList,
    });
  }

  _renderMenu() {
    const ctx = this.renderer.ctx;
    ctx.drawImage(this.renderer.backdrop, 0, 0);
    // 流动光点
    const t = performance.now() / 1000;
    for (let i = 0; i < 20; i++) {
      const x = (i * 53 + t * 18) % VIEW.width;
      const y = ((i * 91) % VIEW.height * 0.6) + 30;
      ctx.fillStyle = i % 2 ? COLOR.neon : COLOR.neonPink;
      ctx.globalAlpha = 0.35 + 0.4 * Math.sin(t * 2 + i);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
    // 后处理
    this.renderer._drawPostFX(ctx);
  }

  // ---------- HUD DOM 更新 ----------
  _updateHUD() {
    const [p1, p2] = this.mechs;
    const hp1 = document.getElementById('hp-p1');
    const hp2 = document.getElementById('hp-p2');
    const w1 = document.getElementById('wins-p1');
    const w2 = document.getElementById('wins-p2');
    const t = document.getElementById('timer');

    const r1 = Math.max(0, p1.hp / p1.maxHp);
    const r2 = Math.max(0, p2.hp / p2.maxHp);
    hp1.style.width = (r1 * 100).toFixed(1) + '%';
    hp2.style.width = (r2 * 100).toFixed(1) + '%';
    hp1.classList.toggle('low', r1 < 0.4 && r1 > 0.2);
    hp1.classList.toggle('critical', r1 <= 0.2);
    hp2.classList.toggle('low', r2 < 0.4 && r2 > 0.2);
    hp2.classList.toggle('critical', r2 <= 0.2);

    w1.textContent = `WINS ${p1.wins}`;
    w2.textContent = `WINS ${p2.wins}`;

    const sec = Math.ceil(this.timeLeft);
    t.textContent = String(sec).padStart(2, '0');
    t.classList.remove('warn', 'danger');
    if (sec <= 5) t.classList.add('danger');
    else if (sec <= 10) t.classList.add('warn');
  }
}

// 启动
window.addEventListener('DOMContentLoaded', () => {
  // 暴露用于调试
  window.__game = new GameEngine();
});
