// ============================================================
// Mech — 机甲实体
// 状态机：IDLE / WALK / JUMP / ATTACK / DEFEND / HIT / KO
// 负责位置 / 动画计时 / 攻击命中窗口判定
// ============================================================

import { WORLD, MECH, ROSTER, P1_KEYS, P2_KEYS } from '../config.js';

export const MechState = Object.freeze({
  IDLE: 'IDLE',
  WALK: 'WALK',
  JUMP: 'JUMP',
  ATTACK: 'ATTACK',
  DEFEND: 'DEFEND',
  HIT: 'HIT',
  KO: 'KO',
});

export class Mech {
  constructor(rosterId, spawnX, facing) {
    const r = ROSTER[rosterId];
    this.id = r.id;            // 'P1' | 'P2'
    this.name = r.name;
    this.palette = r.palette;
    this.damage = r.damage;
    this.defense = r.defense;  // 防御减伤 0~1

    this.keys = rosterId === 'P1' ? P1_KEYS : P2_KEYS;

    this.x = spawnX;
    this.y = WORLD.groundY - MECH.height;
    this.vx = 0;
    this.vy = 0;
    this.w = MECH.width;
    this.h = MECH.height;
    this.facing = facing;      // -1 | 1
    this.onGround = true;

    this.hp = MECH.maxHp;
    this.maxHp = MECH.maxHp;
    this.wins = 0;

    this.state = MechState.IDLE;
    this.stateTimer = 0;
    this.frame = 0;
    this.frameTimer = 0;

    this.attackCooldownLeft = 0;
    this.hitFlash = 0;         // 受击白闪计时
    this.knockX = 0;           // 受击水平位移
  }

  reset(spawnX, facing) {
    this.x = spawnX;
    this.y = WORLD.groundY - MECH.height;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.state = MechState.IDLE;
    this.stateTimer = 0;
    this.attackCooldownLeft = 0;
    this.hitFlash = 0;
    this.knockX = 0;
  }

  get hitbox() {
    return {
      x: this.x + MECH.hitboxShrinkX,
      y: this.y + MECH.hitboxShrinkY,
      w: this.w - MECH.hitboxShrinkX * 2,
      h: this.h - MECH.hitboxShrinkY * 2,
    };
  }

  /** 攻击命中盒（仅 active 阶段有） */
  get attackBox() {
    if (this.state !== MechState.ATTACK) return null;
    if (this.stateTimer < MECH.attackWindup) return null;
    if (this.stateTimer > MECH.attackWindup + MECH.attackActive) return null;
    const range = MECH.attackRange;
    const h = MECH.attackHeight;
    return {
      x: this.facing > 0 ? this.x + this.w : this.x - range,
      y: this.y + (this.h - h) / 2,
      w: range,
      h,
    };
  }

  /** 当前是否处于攻击 active 帧 */
  isAttackActive() {
    if (this.state !== MechState.ATTACK) return false;
    return (
      this.stateTimer >= MECH.attackWindup &&
      this.stateTimer <= MECH.attackWindup + MECH.attackActive
    );
  }

  /** 由引擎在每帧开始时调用，输入是当前 InputManager */
  handleInput(input) {
    if (this.state === MechState.KO || this.state === MechState.HIT) return;

    // 防御优先级：按住防御键即进入防御；攻击/跳跃可打断防御
    if (input.anyDown(this.keys.defend) && this.onGround && this.attackCooldownLeft <= 0) {
      if (this.state !== MechState.DEFEND) {
        this._setState(MechState.DEFEND);
      }
      this.vx = 0;
      return;
    }

    if (this.state === MechState.DEFEND) {
      this._setState(MechState.IDLE);
    }

    if (this.state === MechState.ATTACK) {
      // 攻击中不能移动
      this.vx = 0;
      return;
    }

    // 移动
    let mv = 0;
    if (input.anyDown(this.keys.left)) mv -= 1;
    if (input.anyDown(this.keys.right)) mv += 1;
    if (mv !== 0) {
      this.facing = mv;
      this.vx = mv * WORLD.moveSpeed;
      if (this.onGround && this.state !== MechState.JUMP) {
        this._setState(MechState.WALK);
      }
    } else {
      this.vx = 0;
      if (this.onGround && this.state === MechState.WALK) {
        this._setState(MechState.IDLE);
      }
    }

    // 跳跃
    if (input.consumeJustPressed('Space') === false) {
      // 兼容输入
    }
    if (input.anyJustPressed(this.keys.jump) && this.onGround) {
      this.vy = WORLD.jumpV;
      this.onGround = false;
      this._setState(MechState.JUMP);
    }

    // 攻击
    if (input.anyJustPressed(this.keys.attack) && this.attackCooldownLeft <= 0 && this.onGround) {
      this._setState(MechState.ATTACK);
      this.stateTimer = 0;
      this.attackCooldownLeft = MECH.attackCooldown;
      this.vx = 0;
      return;
    }
  }

  /** 受到攻击，dir 指向对方（用于击退方向） */
  takeHit(rawDamage, fromX) {
    if (this.state === MechState.KO) return 0;
    const defended = this.state === MechState.DEFEND;
    const dmg = defended ? Math.ceil(rawDamage * (1 - this.defense)) : rawDamage;
    this.hp = Math.max(0, this.hp - dmg);

    // 击退方向：从攻击者指向自己
    const dir = this.x < fromX ? -1 : 1;
    this.knockX = dir * MECH.knockback;
    this.hitFlash = 0.12;
    this.vx = this.knockX * 0.6;
    this.vy = Math.min(this.vy, -120);

    if (this.hp <= 0) {
      this._setState(MechState.KO);
    } else {
      this._setState(MechState.HIT);
    }
    return dmg;
  }

  _setState(s) {
    this.state = s;
    this.stateTimer = 0;
  }

  update(dt) {
    this.stateTimer += dt;
    this.frameTimer += dt;
    if (this.frameTimer > 0.14) {
      this.frameTimer = 0;
      this.frame = (this.frame + 1) & 1;
    }
    this.hitFlash = Math.max(0, this.hitFlash - dt);
    this.attackCooldownLeft = Math.max(0, this.attackCooldownLeft - dt);

    if (this.state === MechState.KO) {
      // 倒地：保持位置，x 速度衰减
      this.vx *= 0.9;
      this.x += this.vx * dt;
      this._clamp();
      return;
    }

    if (this.state === MechState.HIT) {
      this.vx *= 0.88;
      this.x += this.vx * dt;
      this._clamp();
      if (this.stateTimer >= MECH.hitStun) {
        this._setState(this.onGround ? MechState.IDLE : MechState.JUMP);
      }
      // 仍受重力
      this._applyGravity(dt);
      this._resolveGround();
      return;
    }

    // 攻击状态：计时结束后回 IDLE
    if (this.state === MechState.ATTACK) {
      const total = MECH.attackWindup + MECH.attackActive + MECH.attackRecover;
      if (this.stateTimer >= total) {
        this._setState(this.onGround ? MechState.IDLE : MechState.JUMP);
      }
    }

    if (this.state === MechState.JUMP) {
      this._applyGravity(dt);
      this.x += this.vx * dt;
      this._clamp();
      this._resolveGround();
      if (this.onGround && this.vy >= 0) {
        this._setState(MechState.IDLE);
      }
      return;
    }

    // IDLE / WALK / DEFEND 正常移动 + 摩擦
    if (this.state !== MechState.DEFEND) {
      this.x += this.vx * dt;
      this.vx *= Math.pow(WORLD.friction, dt * 60);
    }
    this._clamp();
    this._applyGravity(dt);
    this._resolveGround();
  }

  _applyGravity(dt) {
    this.vy += WORLD.gravity * dt;
    this.y += this.vy * dt;
  }

  _resolveGround() {
    const floor = WORLD.groundY - this.h;
    if (this.y >= floor) {
      this.y = floor;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.onGround = false;
    }
  }

  _clamp() {
    if (this.x < WORLD.leftBound) {
      this.x = WORLD.leftBound;
      this.vx = 0;
    } else if (this.x + this.w > WORLD.rightBound) {
      this.x = WORLD.rightBound - this.w;
      this.vx = 0;
    }
  }

  /** 是否面向对方 */
  faces(other) {
    return (other.x - this.x) * this.facing > 0;
  }
}
