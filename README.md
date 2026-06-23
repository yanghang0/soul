# PIXL MECHA · 像素机甲对战

一个零依赖、纯前端的 1v1 像素风机甲对战 Demo。打开 `index.html` 即可游玩。

## 快速开始

```bash
cd /workspace
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080/
```

> 任意静态服务器都可以（VS Code Live Server、Nginx、Node `http-server` 等）。
> 不可直接 `file://` 打开 —— 浏览器会拒绝 ES Module 跨域加载。

## 操作

| 操作 | P1 · 烈焰（红） | P2 · 寒冰（蓝） |
|------|-----------------|-----------------|
| 左 / 右 移动 | `A` / `D` | `←` / `→` |
| 跳跃 | `W` | `↑` |
| 攻击 | `F` | `;` |
| 防御（按住） | `G` | `.` |
| 暂停 / 返回 | `Esc` | `Esc` |
| 菜单确认 | `Enter` / `Space` | — |

## 玩法

- 60 秒倒计时内，将对方 HP（100）打到 0 即获胜
- 时间到时 HP 高者胜；相同则平局
- 防御可减少大量伤害，但无法移动
- 攻击有前摇 / 命中窗口 / 收招，需要把握节奏
- 命中时屏幕抖动 + 粒子爆炸 + 受击白闪

## 文件结构

```
/workspace
├── index.html              入口 + UI 骨架
├── styles/main.css         主题样式（霓虹 / 像素 / CRT）
├── src/
│   ├── main.js             启动入口 & GameEngine
│   ├── config.js           数值 / 键位 / 调色板
│   ├── core/
│   │   ├── gameLoop.js     固定步长主循环
│   │   ├── input.js        键盘聚合
│   │   └── audio.js        WebAudio 8-bit 音效合成
│   ├── entities/
│   │   ├── mech.js         机甲实体 + 状态机
│   │   └── particle.js     命中粒子
│   └── render/
│       ├── pixelArt.js     程序化像素美术（机甲/背景/特效）
│       ├── renderer.js     渲染管线 + 后处理
│       └── hud.js          HUD 扩展点
├── .trae/documents/        PRD & 技术架构文档
└── README.md
```

## 设计与技术文档

- 产品需求：[PRD.md](.trae/documents/PRD.md)
- 技术架构：[TECHNICAL.md](.trae/documents/TECHNICAL.md)

## 素材方案

游戏未使用任何外部素材文件，所有视觉资源均在 `src/render/pixelArt.js` 中通过 Canvas 2D API 程序化生成：

| 类别 | 生成方式 |
|------|----------|
| 机甲 sprite | 矩形 + 1px 描边 + 梯形躯干，状态由 `Mech.state` 切换 |
| 远景楼群 | 随机宽度 / 高度矩形 + 概率点亮窗户 |
| 中景管道 | 灰矩形 + 黄色警示斜纹 |
| 地面 | 渐变 + 横向格线 + 霓虹边 |
| 命中特效 | 径向渐变 + 火花粒子 |
| 扫描线 / 暗角 | 1px 横向条纹叠加 + 径向透明遮罩 |

音效由 WebAudio 方波 / 锯齿波合成：命中、滑音、KO 序列、倒计时滴答。

## 扩展方向

- 联网对战（WebRTC / WebSocket）
- AI 对手（基于状态机决策树）
- 角色技能多样化（远程、必杀、闪避）
- 关卡 / 场景切换
- sprite sheet 替换为专业像素美术
