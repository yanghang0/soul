// ============================================================
// PIXL MECHA — 全局配置
// 集中管理键位、数值、颜色，避免散落
// ============================================================

export const VIEW = {
  width: 960,
  height: 540,
};

// 物理 / 场地
export const WORLD = {
  groundY: 460,        // 地面 Y 坐标
  leftBound: 60,
  rightBound: 900,
  gravity: 1800,       // px / s^2
  jumpV: -720,         // 起跳速度
  moveSpeed: 240,      // 地面移动速度
  friction: 0.82,
};

// 角色数值
export const MECH = {
  maxHp: 100,
  width: 56,           // 碰撞盒宽
  height: 84,          // 碰撞盒高
  hitboxShrinkX: 8,
  hitboxShrinkY: 6,
  attackRange: 64,     // 攻击距离（前方）
  attackHeight: 56,
  attackWindup: 0.18,  // 前摇
  attackActive: 0.10,  // 命中窗口
  attackRecover: 0.22, // 收招
  attackCooldown: 0.55,
  hitStun: 0.42,       // 受击硬直
  knockback: 220,      // 受击位移
};

export const P1_KEYS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  jump: ['KeyW', 'ArrowUp'],
  attack: ['KeyF', 'KeyJ'],
  defend: ['KeyG', 'KeyK'],
};

export const P2_KEYS = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  jump: ['ArrowUp'],
  attack: ['Semicolon', 'KeyL'],
  defend: ['Period', 'KeyK'],
};

// 角色配方
export const ROSTER = {
  P1: {
    id: 'P1',
    name: '烈焰',
    palette: {
      primary: '#ff3b3b',
      secondary: '#ff8a4a',
      shadow: '#7a0d0d',
      metal: '#c9d0dc',
      metalDark: '#4a5366',
      cockpit: '#ffe14a',
      outline: '#1a0303',
    },
    damage: 14,
    defense: 0.65,        // 防御减伤 65%
  },
  P2: {
    id: 'P2',
    name: '寒冰',
    palette: {
      primary: '#3b8bff',
      secondary: '#5cc7ff',
      shadow: '#0d2e7a',
      metal: '#c9d0dc',
      metalDark: '#4a5366',
      cockpit: '#5cffd2',
      outline: '#02081f',
    },
    damage: 11,
    defense: 0.78,        // 防御减伤 78%
  },
};

export const BATTLE = {
  duration: 60,            // 秒
};

// 颜色
export const COLOR = {
  bg0: '#06080f',
  bg1: '#0b0f1a',
  bg2: '#131a2c',
  bgSkyTop: '#0a1024',
  bgSkyBottom: '#1b1438',
  buildingNear: '#1a2138',
  buildingFar: '#0e1428',
  ground: '#2a3144',
  groundLine: '#3a4566',
  pipe: '#1a2236',
  pipeWarn: '#ffd23f',
  neon: '#00e5ff',
  neonPink: '#ff2a6d',
  scanline: 'rgba(0, 0, 0, 0.18)',
  vignette: 'rgba(0, 0, 0, 0.55)',
};
