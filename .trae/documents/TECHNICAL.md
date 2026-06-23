# 像素风机甲对战小游戏 — 技术架构

## 1. 架构设计
采用纯前端单页应用，零后端、零构建工具；Canvas 2D 完成所有渲染，原生 ES Module 组织代码。

```mermaid
flowchart LR
    subgraph Frontend["浏览器 (Chrome / Edge / Firefox)"]
        UI["HTML + CSS UI 层<br/>菜单 / 战斗 / 结算"]
        Input["InputManager<br/>键盘事件"]
        Loop["GameLoop<br/>requestAnimationFrame"]
        Engine["GameEngine<br/>状态机 / 场景管理"]
        Entities["Entities<br/>Mech × 2 / Particle / Hitbox"]
        Render["Renderer<br/>像素绘制 / 后处理"]
        Audio["SFXManager<br/>WebAudio 方波合成"]
    end
    UI --> Engine
    Input --> Engine
    Engine --> Loop --> Entities --> Render
    Engine --> Audio
```

## 2. 技术选型
- **语言**：HTML5 + ES2020 JavaScript（原生模块）
- **渲染**：Canvas 2D（`image-rendering: pixelated`）
- **样式**：原生 CSS，CSS 变量管理色板
- **字体**：Google Fonts — `Press Start 2P`（CDN 引入，离线时回退到 monospace）
- **音频**：WebAudio 合成 8-bit 音效（命中、格挡、KO），无需音频文件
- **构建**：无；直接 `python3 -m http.server` 启动静态服务
- **第三方依赖**：0

## 3. 目录结构
```
/workspace
├── index.html              入口与 UI 骨架
├── styles/
│   └── main.css            全局样式 + CRT 后处理
├── src/
│   ├── main.js             启动入口
│   ├── core/
│   │   ├── gameLoop.js     requestAnimationFrame 主循环
│   │   ├── input.js        键盘输入管理
│   │   ├── stateMachine.js 菜单 / 战斗 / 结算 状态切换
│   │   └── audio.js        WebAudio 音效合成
│   ├── entities/
│   │   ├── mech.js         机甲实体（动画 / 状态 / 血量）
│   │   └── particle.js     命中粒子
│   ├── render/
│   │   ├── renderer.js     主渲染管线
│   │   ├── pixelArt.js     像素图块生成（机甲 / 场景）
│   │   └── hud.js          血条 / 倒计时 / 提示
│   └── config.js           角色数值 / 键位 / 颜色常量
├── .trae/documents/        PRD & 技术文档
└── README.md
```

## 4. 关键模块说明

### 4.1 状态机
- 状态枚举：`MENU` / `BATTLE` / `RESULT`
- 切换由 `GameEngine` 触发，进入 / 离开时调用对应 `enter()` / `exit()` 钩子

### 4.2 输入与键位
| 操作 | P1（红） | P2（蓝） |
|------|----------|----------|
| 左 / 右 | A / D | ← / → |
| 跳跃 | W | ↑ |
| 攻击 | F | ； |
| 防御 | G | . |
| 暂停 | Esc | Esc |

- `InputManager` 维护 `keys` 字典，状态变更写入并在 `update(dt)` 中由机甲消费

### 4.3 机甲状态机
`IDLE → WALK ⇄ JUMP → ATTACK / DEFEND → HIT → (knockout) IDLE`
- `ATTACK`：0.3s 前摇 + 0.1s 命中窗口 + 0.2s 收招，命中后扣 12 HP
- `DEFEND`：持续按键，伤害减免 70%
- `JUMP`：抛物线，落地前不可被击飞
- `HIT`：0.4s 硬直，期间无法行动

### 4.4 渲染管线
1. 清屏 → 绘制三层视差背景 → 绘制地面
2. 按 y 排序绘制粒子 → 机甲
3. 绘制 HUD（血条 / 倒计时 / 局分）
4. 叠加扫描线 + 暗角后处理

### 4.5 像素美术方案
- **全部用 Canvas ImageData 编程生成**，不依赖外部素材
- 机甲为 32×32 sprite sheet（4 状态 × 2 帧），绘制策略：基础矩形 + 1px 描边 + 关键高光
- 背景：远景楼群以 4 段程序化梯形叠加；中景管道用 2 段深灰矩形 + 警示条；地面为 64×16 重复金属板

## 5. 胜负规则
- 任一方 HP ≤ 0 → KO 判负
- 60 秒倒计时归零：HP 高者胜
- 计分：胜方 +1，显示在 HUD 顶部

## 6. 性能与约束
- 目标 60 FPS，< 5% CPU（i5 级）
- 像素 sprite 全部预生成到 OffscreenCanvas，主循环仅做 `drawImage`
- 输入采样每帧一次，避免抖动

## 7. 启动方式
```bash
cd /workspace
python3 -m http.server 8080
# 浏览器访问 http://localhost:8080
```

## 8. API / 数据模型
无后端、无数据库；所有数据为运行时内存对象，类型定义见 `src/config.js`：

```ts
interface Mech {
  id: 'P1' | 'P2'
  x: number; y: number
  vx: number; vy: number
  hp: number; maxHp: number
  state: 'IDLE'|'WALK'|'JUMP'|'ATTACK'|'DEFEND'|'HIT'
  facing: -1 | 1
  color: string
  damage: number          // 攻击伤害
  defenseRate: number     // 防御减伤 0~1
  attackCooldown: number
  stateTimer: number
  frame: number
  wins: number
}
```
