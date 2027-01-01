# Agent.md — 小游戏聚合页（Mini Game Hub）

> 本文件是项目的「交接说明书」。任何 agent 接手本项目前请先完整阅读本文件；每次新增游戏后必须同步更新本文件。

## 1. 项目简介

一个静态的小游戏聚合页：每天**随机挑一个专栏**，新增并上线一款**全新、不重复**的小游戏，自动集成到聚合页，并推送部署到 GitHub Pages。
站点按玩法气质分为四个专栏：**竞技对战、街机手感、成人心智、速玩**（定义与选题标准见第 4.5 节）。
所有游戏均为零依赖、单文件（内联 CSS/JS）的纯前端小游戏，打开即玩，无需安装。

- 项目目录：`E:\Users\admin\Documents\MyDoc\项目\Web\mini-game-hub`（2026-12-26 起的工作目录；原 `temp_20261225_01\mini-game-hub` 为临时目录，已不再作为主目录）
- 主分支：`main`
- 远端仓库：<https://github.com/qia-n/mini-game-hub>（公开仓库，owner：`qia-n`）
- 线上地址：<https://qia-n.github.io/mini-game-hub/>

## 2. 技术栈

| 项目 | 说明 |
| --- | --- |
| 页面 | 原生 HTML + CSS + JavaScript（ES5 兼容写法，无框架、无构建步骤） |
| 数据 | `data/games.js` 中的 `window.GAME_REGISTRY`（聚合页唯一数据源） |
| 游戏 | 每款游戏为独立目录 `games/<slug>/index.html`，内联 CSS/JS，无外部依赖、无网络请求 |
| 校验 | Node.js 脚本 `scripts/validate-games.js`（本机 Node v14，无需 npm install） |
| 版本管理 | Git，远端 GitHub，主分支 `main` |
| 托管 | GitHub Pages，Source = `main` 分支 `/ (root)` 目录，静态直出，无需 Actions 构建 |

## 3. 项目结构

```text
mini-game-hub/
├─ index.html                 # 首页（三段式：顶部导航+简介+专栏入口 / 按专栏分区+搜索筛选 / 页脚）
├─ category.html              # 专栏页（?c=<专栏id>，列出该专栏全部游戏，按时间倒序）
├─ Agent.md                   # 本文件：项目交接文档（必须持续维护）
├─ .nojekyll                  # 关闭 GitHub Pages 的 Jekyll 处理，原样发布静态文件
├─ .gitignore
├─ assets/
│  ├─ css/style.css           # 聚合页样式（手绘笔记本风 + 四专栏基调，见第 4 节视觉规范）
│  ├─ css/doodle-game-theme.css # 游戏页统一样式层（手绘风唯一来源，由脚本注入各游戏页）
│  └─ js/app.js               # 聚合页逻辑：首页专栏分区、搜索与标签筛选、专栏页渲染、联机探测
├─ data/
│  ├─ categories.js           # 分类专栏定义 window.GAME_CATEGORIES（id / name / blurb / criteria / examples）
│  └─ games.js                # 游戏注册表 window.GAME_REGISTRY（唯一数据源，每条含 category 字段）
├─ games/
│  └─ <slug>/index.html       # 每款小游戏一个目录（自包含单文件，<style> 末尾含 DOODLE-THEME 注入块）
├─ multiplayer/               # 局域网联机前端（index.html / mp.css / mp.js，按游戏渲染联机画面）
├─ server/
│  ├─ lan-server.js           # 零依赖联机服务：静态托管 + /api/info + 自实现 WebSocket(/ws) + 房间管理
│  └─ mp-games.js             # 6 款联机游戏的服务端权威规则（容量、轮次、计分、结算排序）
├─ start-lan.bat              # Windows 一键启动联机服务（双击即可）
├─ preview/                   # 风格备选预览页（历史存档，不属于主站，可忽略）
└─ scripts/
   ├─ validate-games.js       # 校验注册表字段、slug/名称唯一性、目录与入口文件一致性
   └─ apply-game-theme.js     # 把 doodle-game-theme.css 注入全部或指定游戏页（可重复执行）
```

## 4. 聚合页工作原理

1. `index.html` 依次加载 `data/games.js` 与 `assets/js/app.js`。
2. `app.js` 读取 `window.GAME_REGISTRY`，渲染游戏卡片，链接指向 `games/<slug>/index.html`。
3. **展示排序规则（必须遵守）**：按 `addedAt` 倒序，最新加入的排在最前；`addedAt` 相同时（同一天上线的多款游戏）按注册表数组顺序**倒序**，即后添加到 `data/games.js` 的排在前面。因此注册表保持「末尾追加」即可，页面天然呈现「新在前」。
4. 卡片展示（手绘纸片卡）：顶行 `No.xx`（注册表序号，两位数）与日期（`MM-DD`）→ 荧光笔高亮的标题（`h2.title > span`）→ 一句话简介 → 底部 `#标签 #标签` 与「去玩 →」；卡片带胶带贴纸、歪斜角度与硬边投影，hover 摆正并加深投影。**不展示 `icon` emoji**（字段仍保留在注册表中）。
5. **首页三段式结构（2026-12-27 重构）**：
   - **上部**：顶部导航（站名「小游戏集」+ 首页 / 四个专栏 / 联机，通过本地联机服务访问时额外显示「局域网联机已开启」标记与联机入口条）→ 站点简介（大标题 + 副标题 + 一共 N 个 / 更新到 日期）→「四个专栏」入口模块（每类一张手绘卡：专栏编号、名称、一句话定位、选题方向、款数与最新游戏、「翻这本 →」）。
   - **搜索框**：位于专栏入口模块（`<section class="columns">`）上方、简介区之后，固定宽度 `340px`（`flex: 0 1 340px; max-width: 100%`，移动端随容器收缩），不拉满整行；**首页不提供标签筛选按钮**（标签太多观感差，已移除），但搜索仍匹配游戏名、简介、slug 与标签。**输入搜索词时**中部切换为平铺结果视图（`#result-view`，全站按时间倒序过滤），清空搜索后恢复专栏分区。
   - **中部**：默认按专栏分区展示（四个 `<section class="cat-section tone-<id>">`），每个专栏只列**最新 4 款**（按时间倒序取前 4），专栏标题行右侧「看全部 N 款 →」进入 `category.html?c=<id>` 看该类全部游戏。
   - **底部**：页脚（© 年份 + 用纸和笔做的）与真实相关链接：GitHub 仓库、提建议 / 报问题（Issues）、项目说明（Agent.md）、局域网联机（`multiplayer/`）。**没有真实友链就不放友链，禁止编造。**
6. **专栏页 `category.html?c=<id>`**：头部为专栏手绘卡片（回首页链接、专栏编号、名称、选题标准、共 N 款），下方列出该专栏全部游戏（沿用同一时间倒序与卡片），导航对应专栏项高亮；`c` 参数无效时显示「没有这个专栏」提示。
7. 注册表为空时显示空状态；有游戏时显示搜索框与标签筛选；搜索与标签筛选的结果沿用同一排序。
8. 无需构建、无需接口，直接静态托管（`data/categories.js` 需在 `data/games.js` 之前加载）。

### 视觉与文案规范（手绘笔记本风，必须遵守）

定位：**像一个人用纸和笔做出来的小游戏本子**（手账 / 涂鸦笔记），不是产品官网，也不是模板生成页。2026-12-27 定稿为方案 D「手绘笔记本风」，聚合页与全部游戏页共用同一套视觉语言；后续新增或调整 UI 必须沿用，否则视为不合格。

**设计令牌（聚合页与游戏页一致）**

- 纸底：`#fffdf4` + 点阵 `radial-gradient(#dcd6c2 1.1px, transparent 1.1px)` / `22px 22px`（游戏页由主题层注入，聚合页写在 `style.css`）。
- 墨色 `#2b2b2b`（文字、边框、投影）；次要文字 `#6b6558` / `#555046` / `#777`；荧光笔黄 `#ffe066`（主按钮、当前标签、标题荧光笔）；荧光笔粉 `#ffd6e0`（标题/加粗强调、次按钮 hover）；胶带 `rgba(255,224,102,.82)`；错误/警示红 `#b23a26`，成功绿 `#1f7a3d`。
- 字体：全部系统字体，`"Comic Sans MS", "Chalkboard SE", "KaiTi", "STKaiti", "楷体", "PingFang SC", cursive`，不引外部字体/CDN。
- 形状语言：歪歪扭扭的墨线边框（`border: 2px~2.5px solid #2b2b2b` + 不对称 `border-radius`，如 `18px 7px 20px 8px / 8px 22px 7px 18px`）、**硬边零模糊投影**（`box-shadow: 4px 4px 0 #2b2b2b`，按下时位移 1–2px 并缩短投影）、荧光笔色块（`linear-gradient(transparent 62%, #ffe066 62%)`）、纸片轻微旋转（`rotate(-1deg ~ 0.6deg)`）、胶带贴纸（`::before` 半透明黄条 + 两侧虚线）。

**聚合页（`index.html` / `category.html` / `style.css` / `app.js`）**

- 顶部导航：荧光笔站名「小游戏集」+ 手绘小标签导航（首页 / 竞技对战 / 街机手感 / 成人心智 / 速玩 / 联机），当前项荧光笔黄底加粗；通过本地联机服务访问时显示绿色虚线章「局域网联机已开启」。
- 简介区：荧光笔大标题「小游戏集」+ 手写副标题「每天随机挑一个专栏，加一个新游戏；点开就能玩，不用装～」，右侧两行小字「一共 N 个 / 更新到 日期」。
- 专栏入口：四张手绘纸片卡（胶带、硬投影、轻微倾斜），每张含「专栏 0x」、专栏名（荧光笔）、一句话定位、选题方向、款数与最新游戏、「翻这本 →」。
- 搜索框：歪圆角白底墨线搜索框（前缀「找：」，占位「搜游戏名、玩法或标签…」），放在专栏入口模块上方、宽 340px 不拉满整行；**不再提供标签筛选按钮**（2026-12-27 移除）。
- 游戏区：3 列纸片卡网格，每张卡顶部有胶带、边框歪圆角、`4px 4px 0` 硬投影，按 `nth-child` 轻微左右倾斜，hover 摆正并浮起；卡片内为 `No.xx / MM-DD`、荧光笔标题、简介、`#标签` 与「去玩 →」。卡片胶带与标题荧光笔颜色跟随所在专栏基调（`--tape` / `--marker` 变量，默认黄胶带 + 粉荧光笔）。
- 空状态「这里还空着 / 第一版还在做，过两天再来看看。」；无结果「没找到相关的游戏 / 换个词试试，或者点「全部」看完整列表。」；页脚虚线分隔 +「© 2026 小游戏集 · 用纸和笔做的」+ GitHub 仓库 / Issues / 项目说明 / 局域网联机链接。

**专栏视觉基调（手绘框架内的四种气质，定义在 `style.css` 的 `.tone-*`）**

| 专栏 | tone 类 | 荧光笔 `--marker` | 胶带 `--tape` | 强调色 `--tone` | 形态差异（手绘框架内） |
| --- | --- | --- | --- | --- | --- |
| 竞技对战 `versus` | `.tone-versus` | 红橙 `#ffb3a1` | 红橙胶带 | `#b23a26` | 入口卡/专栏头用**双线章框**（`border-style: double; 4px`），像比赛印章 |
| 街机手感 `arcade` | `.tone-arcade` | 荧光黄 `#ffe066` | 黄胶带 | `#8a6a00` | 标准墨线实框 + 黄胶带，最接近经典手绘卡 |
| 成人心智 `mind` | `.tone-mind` | 淡蓝 `#b8dcff` | 蓝胶带 | `#1f5fa8` | 入口卡/专栏头用**虚线草稿框**（`border-style: dashed`），像草稿纸上的思考题 |
| 速玩 `quick` | `.tone-quick` | 粉 `#ffd6e0` | 粉胶带 | `#b23a66` | 更圆润的不对称边角（`26px 12px 24px 10px`），轻快贴纸感 |

> 基调只通过 `--marker / --tape / --tone` 与边框形态区分，**不得**破坏纸底、墨线、硬投影、歪圆角等手绘基础语言，也不要引入新色系、渐变、发光或 emoji。

**游戏页（`games/<slug>/index.html`，关键，防止以后长歪）**

- 统一由 `assets/css/doodle-game-theme.css` 提供视觉层：每个游戏页 `<style>` 末尾必须包含 `/* DOODLE-THEME-START */ ... /* DOODLE-THEME-END */` 注入块。**新增游戏写完页面后必须执行 `node scripts/apply-game-theme.js <slug>`**（或直接 `node scripts/apply-game-theme.js` 处理全部，幂等可重复执行），并在提交前确认页面里已有该注入块。
- 主题层负责：页面底色与点阵、字体、`:root` 变量（`--bg #fffdf4 / --card #fff / --border #2b2b2b / --text #2b2b2b / --dim #6b6558 / --radius 14px`）、返回链接 `.back`、标题 `.title`（荧光笔）、`.subtitle`、`.best`、计分栏 `.hud-item`、画布外框 `.stage`、模式切换 `.mode-btn`、方向/功能键 `.dbtn/.pad-btn/.pbtn/.op-btn`、主次按钮 `.primary/.ghost/.overlay-btn2`、遮罩 `.overlay` 与结算/开始面板 `.panel`（顶部胶带、硬投影、`.panel-desc b` 粉色荧光笔、`.panel-stats` 虚线框）、提示 `.hint/.status/.msg/.toast/.float/.timer-bar`。
- 游戏页开发时：**不要再写深色霓虹背景、渐变文字、发光、玻璃拟态、圆角药丸按钮**；页面骨架沿用统一模板类名（`.app/.back/.head/.title/.subtitle/.best/.hud/.hud-item/.stage/.hint/.overlay/.panel/.panel-title/.panel-desc/.panel-stats/.actions/.primary/.ghost`），这样主题层自动生效；确需游戏专属配色（棋盘、卡牌、方块、角色等玩法内容）时只用在这些内容元素上，不要改页面底色、字体和 chrome 组件。
- 画布 / 棋盘内部由 JS 绘制的玩法画面（`<canvas>` 或 `.board` 内部格子）属于玩法内容，保持原样、不强制改色；`.stage` 只加手绘外框，不改背景色（部分游戏依赖它做画布底色）。
- 面板里的 `.panel-icon` emoji 属于游戏内容可保留；**不得新增** emoji 装饰、emoji 按钮、营销式文案。
- 玩法逻辑、计分/速度/难度等数值一律不动；改版只允许动 CSS 与文案外层的视觉语言，移动端布局与可点区域不能缩小。

**禁止项（AI 模板痕迹，聚合页与游戏页通用）**

emoji 图标或装饰（空状态图标、搜索图标、按钮图标）；霓虹渐变与渐变文字；发光/模糊光斑；玻璃拟态与半透明模糊卡片；圆角药丸标签与渐变按钮；带模糊投影的悬浮深色卡片网格；「开始游戏 →」式 CTA 按钮（面板按钮文案沿用「开始游戏」即可，不加箭头）；营销式标题与空状态文案。

- 新增游戏无需改聚合页代码，卡片按上述规范自动渲染；但游戏页必须完成上面的主题注入步骤。

### 注册表记录格式（`data/games.js`）

```js
{
  slug: 'snake-classic',        // 必填，唯一，小写字母/数字/连字符，同时是目录名
  title: '经典贪吃蛇',           // 必填，游戏名称（不可与已有游戏重复）
  description: '方向键控制小蛇吃豆，越吃越长，别撞墙。', // 必填，30 字以内
  tags: ['街机', '反应'],        // 必填，非空数组，用于筛选
  category: 'arcade',           // 必填，所属专栏：versus / arcade / mind / quick（见第 4.5 节）
  icon: '🐍',                   // 必填，封面 emoji
  accent: '#22c55e',            // 必填，十六进制主题色
  addedAt: '2026-12-26'         // 必填，上线日期 YYYY-MM-DD
}
```

`validate-games.js` 会强制检查 `category` 必须是 `data/categories.js` 中定义的专栏 id。

### 4.5 分类体系与选题标准（每日新增必须遵守）

专栏定义写在 `data/categories.js`（`window.GAME_CATEGORIES`），共 3 个主专栏 + 1 个最小补充专栏：

| id | 专栏 | 一句话定位 | 选题标准（必须符合） | 选题方向举例 | 数量 |
| --- | --- | --- | --- | --- | --- |
| `versus` | 竞技对战 | 有对手、有比分、有输赢。 | 核心乐趣来自「赢过别人」：直接对战（棋类 / 球拍 / 攻防）或同场竞速（同一道题、同一张盘、同一副牌，比快比准比分数）；规则天然支持 2 人以上，胜负或排名清晰。 | 棋类对战、球拍对打、同题抢答、同盘竞速 | 10 |
| `arcade` | 街机手感 | 靠操作和反应说话。 | 核心是操作与即时反馈：动作、射击、弹球、跑酷、物理、节奏、反应点击；一局几十秒到几分钟，靠手感、连击与节奏感得分，不靠长线推理。 | 弹球打砖块、躲避跑酷、打地鼠、节奏音游、物理推杆 | 16 |
| `mind` | 成人心智 | 慢下来想，想通了才爽。 | 核心是推理、规划与逻辑：深度解谜、策略规划、逻辑推演，需要停下来想，通常有唯一解或最优解，步数或用时越少越好。 | 推箱子、数独、数织、扫雷、接水管、数字规划 | 15 |
| `quick` | 速玩 | 几十秒一局，随手来一把。 | **最小补充类**：30–60 秒一局、以感知 / 记忆 / 节奏复现取胜的轻量挑战，既不属于深度解谜，也没有动作手感；只收录确实放不进前三类的小体量玩法，**不滥加**。 | 色感调色、旋律复现、瞬间判断 | 2 |

- 三个主专栏之外的补充类只保留 `quick` 一个；不要因为个别游戏难归类就继续加新专栏，先检查是否真的不符合任一主专栏标准（在 Agent.md 里写明理由才行）。
- 每日新增：**先随机挑一个专栏**（四个专栏等概率；由定时任务当天随机决定并在汇报中写明所选专栏与理由），再按该专栏的选题标准出题，新游戏必须**同时满足所选专栏标准**且与已有 36+ 款不重复。
- 现有 44 款归属（`data/games.js` 的 `category` 字段）：

| 专栏 | 游戏（slug） |
| --- | --- |
| 竞技对战 `versus`（11） | `connect-four`、`reversi`、`pong-duel`、`speed-math`、`color-trap`、`schulte-grid`、`word-search`、`memory-flip`、`twenty-four`、`code-breaker`、`darts-duel` |
| 街机手感 `arcade`（16） | `neon-breaker`、`whack-a-mole`、`snake-classic`、`tetris`、`pixel-bird`、`tower-stack`、`fruit-catcher`、`stone-skipping`、`bubble-shooter`、`rhythm-tap`、`star-shooter`、`jump-jump`、`mini-golf`、`highway-rush`、`leaf-slash`、`spring-run` |
| 成人心智 `mind`（15） | `lights-out`、`merge-2048`、`maze-quest`、`sokoban`、`slide-puzzle`、`minesweeper`、`tower-of-hanoi`、`mini-sudoku`、`nonogram`、`pipe-connect`、`ice-slide`、`water-jug`、`matchstick`、`balance-fake`、`kenken` |
| 速玩 `quick`（2） | `chroma-lab`、`simon-says` |

> 新增游戏后同步更新上表数量与名单（或至少更新第 5 节清单行的分类信息），保持「注册表 = 文档」一致。

## 5. 已集成游戏清单

> 新增游戏后必须在下方表格追加一行，并保持 `slug`、`title` 与 `data/games.js` 完全一致。**开发新游戏前必须先读此表，禁止与表中任何游戏重复（名称、核心玩法均不可重复）。**

| 序号 | slug | 名称 | 类型 / 核心玩法 | 目录 | 上线日期 |
| --- | --- | --- | --- | --- | --- |
| 1 | chroma-lab | 调色实验室 | 益智 / 色感：观察目标色块，用 R/G/B 滑块调出最接近的颜色，5 轮限时计分 | `games/chroma-lab/` | 2026-12-25 |
| 2 | neon-breaker | 霓虹打砖块 | 街机 / 弹球：拖动挡板反弹小球击碎砖块，3 条命，清空进下一关并逐关提速 | `games/neon-breaker/` | 2026-12-25 |
| 3 | lights-out | 熄灯挑战 | 益智 / 解谜：5×5 灯格，点击翻转自身与上下左右，全部熄灭过关，步数越少得分越高 | `games/lights-out/` | 2026-12-25 |
| 4 | whack-a-mole | 地鼠快打 | 反应 / 街机：30 秒九宫格打地鼠，普通 +10、金色 +30、炸弹 −20 并断连击，连击有额外加分 | `games/whack-a-mole/` | 2026-12-25 |
| 5 | memory-flip | 记忆翻牌 | 记忆 / 休闲：4×4 卡牌配对，60 秒限时，开局预览、连击加分，清空整副 +60 分并奖励 15 秒 | `games/memory-flip/` | 2026-12-25 |
| 6 | merge-2048 | 合成 2048 | 益智 / 数字：4×4 棋盘滑动合并相同数字，合成 2048 达成目标，可继续挑战更高分 | `games/merge-2048/` | 2026-12-25 |
| 7 | snake-classic | 经典贪吃蛇 | 街机 / 经典：20×20 棋盘吃果实变长提速，每 4 个果实刷出限时 6 秒金豆 +50 分，撞墙或撞自己结束 | `games/snake-classic/` | 2026-12-25 |
| 8 | speed-math | 极速心算 | 数学 / 益智：60 秒四选一算术抢答，答对连击加分，答错扣 3 秒并重置连击，难度随答对题数递增 | `games/speed-math/` | 2026-12-25 |
| 9 | pixel-bird | 像素小鸟 | 休闲 / 反应：点击或空格扇动翅膀，穿过管道间隙得分并逐渐提速、收窄间隙，撞管或落地结束 | `games/pixel-bird/` | 2026-12-25 |
| 10 | tower-stack | 方块叠塔 | 休闲 / 精准：塔顶方块左右滑动，点击落下保留重叠部分，完全错开即结束，完美对齐 +2 分并连击，塔越高越快 | `games/tower-stack/` | 2026-12-25 |
| 11 | maze-quest | 迷宫寻宝 | 益智 / 迷宫：每关随机生成迷宫，收集 3 颗宝石开启右下角传送门过关，逐关扩大并提升奖励 | `games/maze-quest/` | 2026-12-25 |
| 12 | sokoban | 推箱子 | 益智 / 解谜：6 关经典仓库番，只能推不能拉，箱子全部推上目标点过关，步数不超过最优步数获完美加分，支持撤销与重来 | `games/sokoban/` | 2026-12-25 |
| 13 | tetris | 俄罗斯方块 | 街机 / 经典：10×20 棋盘七种方块（7-bag 随机），移动旋转落块、幽灵落点提示、满行消除计分，每消 10 行升级提速 | `games/tetris/` | 2026-12-25 |
| 14 | slide-puzzle | 数字华容道 | 益智 / 数字：3×3 / 4×4 滑块拼图，随机合法步打乱保证有解，归位高亮，记录步数与用时最佳 | `games/slide-puzzle/` | 2026-12-25 |
| 15 | minesweeper | 扫雷 | 益智 / 解谜：9×9 / 12×12 / 16×16 三档难度，首次点击必定安全，空格自动扩散，右键 / 长按 / 插旗模式标记地雷，记录各难度最佳用时 | `games/minesweeper/` | 2026-12-25 |
| 16 | fruit-catcher | 水果接接乐 | 街机 / 反应：移动果篮接苹果 +10 / 橙子 +15 / 西瓜 +25，连击加分，躲开炸弹（−1 命），爱心回血，速度与密度随时间提升 | `games/fruit-catcher/` | 2026-12-25 |
| 17 | stone-skipping | 打水漂 | 休闲 / 技巧：两段式锁定力度与角度投掷石子，按入射陡峭度判定弹跳或沉没，每次弹跳 +10 分并按距离加分，累计总分记录最佳 | `games/stone-skipping/` | 2026-12-25 |
| 18 | code-breaker | 密码破译 | 益智 / 逻辑：4 位 6 色密码（可重复），每次提交给出「位置正确 / 颜色正确」反馈，10 次机会内破译，记录最少次数 | `games/code-breaker/` | 2026-12-25 |
| 19 | connect-four | 四子棋 | 策略 / 对战：7×6 棋盘人机对战（玩家红棋先手），启发式评估 + 两步预判 AI，横竖斜连成四子获胜，记录胜负平战绩 | `games/connect-four/` | 2026-12-25 |
| 20 | tower-of-hanoi | 汉诺塔 | 益智 / 逻辑：3 / 4 / 5 层经典汉诺塔，点击或数字键选柱移动圆盘，大不压小校验、支持撤销，记录步数与各难度最佳用时 | `games/tower-of-hanoi/` | 2026-12-25 |
| 21 | mini-sudoku | 迷你数独 | 益智 / 数字：9×9 经典数独，简单 45 / 中等 36 / 困难 28 提示，回溯生成并校验唯一解，冲突标红，记录各难度最佳用时 | `games/mini-sudoku/` | 2026-12-26 |
| 22 | bubble-shooter | 泡泡龙 | 街机 / 消除：六边形网格气泡射击，瞄准可墙壁反弹，3 个以上同色相连消除（+10/个）并掉落悬空气泡（+20/个），清空过关 +100，气泡触底警戒线失败 | `games/bubble-shooter/` | 2026-12-26 |
| 23 | pipe-connect | 接水管 | 益智 / 解谜：6×6 管道旋转谜题，随机生成树保证有解，点击顺时针旋转 90°，水从左侧进水口连通右侧出水口即过关，实时显示通水状态，记录步数、用时与累计通关 | `games/pipe-connect/` | 2026-12-26 |
| 24 | twenty-four | 24 点 | 数学 / 益智：4 张 1-9 数字牌，点击两张牌与运算符合并（分数精确运算），全部用完算出 24 过关，枚举求解保证有解，支持撤销 / 重来 / 换题，记录连续解题最佳 | `games/twenty-four/` | 2026-12-26 |
| 25 | rhythm-tap | 节奏点击 | 节奏 / 音乐：四轨下落式音游，120 BPM 程序化谱面约 60 秒，完美 +300 / 不错 +150，漏击断连击，WebAudio 合成按键音与节拍提示音，结算显示准确率与最大连击 | `games/rhythm-tap/` | 2026-12-26 |
| 26 | schulte-grid | 舒尔特方格 | 反应 / 注意力：5×5 / 6×6 / 7×7 打乱数字方格，按 1→N 顺序点击，首次点击开始计时，点错抖动并计错误次数，记录各难度最佳用时 | `games/schulte-grid/` | 2026-12-26 |
| 27 | star-shooter | 星际防线 | 射击 / 街机：飞船自动开火击落来袭敌机（侦察机 +10 / 游走机 +15 / 重装舰 +30 需 3 发），敌机越线或撞击损失生命（3 条命），难度随时间递增，支持鼠标 / 触屏拖动 / 方向键控制 | `games/star-shooter/` | 2026-12-26 |
| 28 | jump-jump | 跳一跳 | 休闲 / 反应：按住蓄力松开起跳的抛物线跳跃，落在平台正中央触发「完美 +2」，平台间距与宽度随得分变化，相机跟随、视差夜景与蓄力条，记录历史最佳分数 | `games/jump-jump/` | 2026-12-26 |
| 29 | color-trap | 颜色陷阱 | 反应 / 注意力：斯特鲁普色词干扰测试，45 秒内选出文字的实际字体颜色（而非字义），约七成为不一致陷阱，答对 +10 起连击加成最高 +20，结算显示正确数、最大连击与平均反应时间 | `games/color-trap/` | 2026-12-26 |
| 30 | nonogram | 数织拼图 | 益智 / 逻辑：5×5 / 6×6 数织（Nonogram）像素逻辑拼图，行列连续填色提示，随机出题并用行列约束求解器校验唯一解，支持填色 / 标记空白、拖动涂画、右键标记与键盘光标，记录各尺寸最佳用时 | `games/nonogram/` | 2026-12-26 |
| 31 | pong-duel | 乒乓对决 | 街机 / 对战：经典 Pong 式双拍对打，先得 7 分获胜，击球位置改变反弹角度、每次回击球速递增，AI 追踪球路带反应误差，记录最长回合、累计胜场与连胜 | `games/pong-duel/` | 2026-12-26 |
| 32 | reversi | 翻转棋 | 棋类 / 策略：经典黑白棋（Reversi），玩家执黑先行对战 AI 白棋，落子夹住并翻转对方棋子，AI 采用带位置权重与行动力评估的 Alpha-Beta 极小极大搜索（深度 3），自动跳过无子可下回合，记录胜 / 负 / 平战绩 | `games/reversi/` | 2026-12-26 |
| 33 | simon-says | 记忆旋律 | 记忆 / 反应：西蒙记忆序列游戏，四色色块按序亮起并发出音调（WebAudio 合成 C4/E4/G4/C5），玩家按序复现，每轮序列 +1 步并逐渐加快，答对得 N×10 分，3 条命、按错重播，记录最佳分数 | `games/simon-says/` | 2026-12-26 |
| 34 | mini-golf | 迷你高尔夫 | 体育 / 物理：Canvas 弹弓式拖拽推杆，带摩擦减速、四壁与障碍块反弹的物理模拟，随机生成 9 洞球场（每洞 3~5 个障碍），球速过快会滑过洞口，累计总杆数并记录历史最佳 | `games/mini-golf/` | 2026-12-26 |
| 35 | word-search | 单词寻宝 | 文字 / 观察：英文单词搜索（Word Search），8×8 藏 6 词（横竖方向）与 10×10 藏 8 词（含斜向），内置 232 个带中文释义的常用词，拖拽或点选首尾字母圈词，不重叠随机布局，按难度记录最佳用时 | `games/word-search/` | 2026-12-27 |
| 36 | highway-rush | 极速公路 | 竞速 / 街机：四车道无尽躲避赛车，按行生成 1~2 辆车流保证始终有可通行车道，路面速度从 240 递增到 620 px/s，相邻车道错车触发「惊险超车 +20 分」，撞车即结束，记录行驶距离、惊险次数与最佳得分 | `games/highway-rush/` | 2026-12-27 |
| 37 | ice-slide | 冰面滑行 | 益智 / 规划：Canvas 冰面惯性滑行解谜，小企鹅沿方向一滑到底、撞石头或边界才停，途经冰洞即过关；随机生成 5 关（6×6 → 8×8）并用 BFS 校验有解并给出最优步数，按步数差计分（最优 100 分，每多 1 步 −15，最低 30），记录总分最佳 | `games/ice-slide/` | 2026-12-27 |
| 38 | darts-duel | 飞镖对决 | 竞技 / 精准：Canvas 标准 20 分区飞镖靶 301 分减分赛，两次点击分别锁定横 / 纵瞄准线（桌面端空格亦可），双倍 / 三倍 / 红心按真实靶环比例计分，爆镖本回合分数作废，电脑按剩余分数智能选点并带高斯误差（三倍 20 / 双倍收尾 / 红心），先恰好归零者胜，记录胜负战绩 | `games/darts-duel/` | 2026-12-28 |
| 39 | leaf-slash | 一刀斩叶 | 街机 / 切击：Canvas 滑切玩法，落叶与石头从下方抛起，按住拖动划出刀光（线段-圆扫过判定）斩开落叶，绿叶 +10 / 金叶 +30，0.5 秒内连续斩击累计连斩、每 3 连斩 +30，切中石头 −1 命（共 3 命），生成间隔 1.05→0.48s、石头概率 7%→23%，记录得分与最高连斩 | `games/leaf-slash/` | 2026-12-28 |
| 40 | spring-run | 弹簧跑酷 | 街机 / 跑酷：Canvas 横版自动奔跑跳跃，空格 / 点击起跳（初速 560、重力 1700，跳高约 92px）并可二段跳，跳过木桩 / 尖刺 / 高木桩，拾取拱形金币每枚 +10，速度 240→560 px/s 递增且障碍间距按速度放大保证可过，距离每 10px 记 1 米，撞障碍即结束，记录最佳得分 | `games/spring-run/` | 2026-12-28 |
| 41 | water-jug | 量水谜题 | 益智 / 规划：DOM 三只无刻度水壶（容量 12/9/4 等），选中壶后「装满 / 清空 / 倒入另一只」三种操作，让任意一壶恰好达到目标水量；5 关（最优步数 4/5/6/7/8，均经 BFS 验证），每关 100 分、超出最优每步 −15（最低 30），支持撤销 / 重开 / 键盘 1-3、F、E、P、Z、R，记录总分最佳 | `games/water-jug/` | 2026-12-28 |
| 42 | matchstick | 火柴棒算式 | 益智 / 推理：DOM 七段火柴数字 + 运算符（+ 两根 / − 一根 / = 两根），点一根亮火柴拿起、再点虚线空位放下，仅允许移动 1 根且移动后源 / 目标字符必须合法；5 关（4+9=4→4+0=4、7-5=4→7-3=4、1-1=6→1-1=0、4+0=13→4+9=13、0+9=11→8+3=11，均经枚举求解器验证唯一解），每关 100 分、每次错误尝试 −20（最低 40），支持撤销 / 重开 / Esc 取消，记录总分最佳 | `games/matchstick/` | 2026-12-28 |
| 43 | balance-fake | 找假币 | 益智 / 推理：DOM 天平称量，硬币中恰有 1 枚偏轻假币；点硬币循环放左盘 / 右盘 / 未放，「称一称」按两边重量给出左轻 / 右轻 / 平衡并倾斜秤盘，切「指认假币」模式点选提交；5 关 3/6/9/12/15 枚（最少称量 1/2/2/3/3 次），每关 100 分、多称 1 次或错认 1 次各 −20（最低 40），记录总分最佳 | `games/balance-fake/` | 2026-12-28 |
| 44 | kenken | 肯肯数阵 | 益智 / 数学 / 推理：DOM 4×4 肯肯数阵（笼子算术拉丁方），每行每列 1~4 不重复，同色笼子按左上角提示（加法 `+` / 乘法 `×` 目标值，单格直接给数）凑出目标；点格子选中后按数字键盘 / 键盘 1-4 填入、擦除或退格清空、方向键移动，同行同列重复变红提示；页面内置生成器（预计算全部 576 个 4×4 拉丁方，随机合并相邻笼子并扫描全部拉丁方校验唯一解）；5 关笼子数 11/10/9/8/6 逐关递减，每关 100 分、用时超 30 秒后每 10 秒 −10（最低 40），可「换一道本关题」，记录总分最佳 | `games/kenken/` | 2026-12-28 |

## 6. 每日新增游戏标准流程（SOP）

每天 06:00 的定时任务按以下步骤执行，**每一步都要真实完成并验证**：

1. **读取现状**：阅读本文件第 5 节清单、`data/games.js`、`games/` 目录，确认已有游戏（名称、slug、玩法）。
2. **选题（先随机定专栏，再防重复）**：
   - **先随机挑一个专栏**：在 `versus`（竞技对战）/ `arcade`（街机手感）/ `mind`（成人心智）/ `quick`（速玩）中等概率随机选一个（可用随机数或当天日期取模），并在本次汇报中写明选中的专栏与理由；
   - 按第 4.5 节该专栏的**选题标准**出题，新游戏的核心玩法必须符合所选专栏（不符合就换选题，不要硬塞）；
   - 新游戏的名称、slug、核心玩法均不得与已有游戏重复或高度雷同；
   - slug 采用「英文小写 + 连字符」的语义化命名，如 `2048-merge`、`whack-a-mole`；
   - 优先选择规则简单、单局 1–3 分钟、纯前端可实现的小游戏。
3. **开发游戏**：新建 `games/<slug>/index.html`，要求：
   - 单文件自包含（内联 CSS/JS），不引用任何外部资源、CDN、图片、字体或网络接口；
   - 移动端适配（响应式 + 触屏操作），桌面端支持键盘或鼠标；
   - 有清晰的标题、玩法说明、开始/重开入口、分数或进度反馈；
   - 页面内提供「返回聚合页」链接：`<a href="../../index.html">← 返回游戏大厅</a>`；
   - **视觉必须遵守第 4 节「手绘笔记本风」规范**：页面骨架沿用统一模板类名（`.app/.back/.head/.title/.subtitle/.best/.hud/.hud-item/.stage/.hint/.overlay/.panel/.panel-title/.panel-desc/.panel-stats/.actions/.primary/.ghost`），CSS 里不要再写深色霓虹背景、渐变文字、发光或玻璃拟态。
   - 写完页面后**必须运行 `node scripts/apply-game-theme.js <slug>`** 注入手绘主题块（`/* DOODLE-THEME-START */ ... /* DOODLE-THEME-END */`），`validate-games.js` 会强制检查该注入块，缺失即校验失败。
   - `icon` 字段仍按格式填写（emoji），但聚合页不展示它，仅作数据保留；游戏页里不要新增 emoji 装饰或营销式文案。
4. **注册游戏**：在 `data/games.js` 的 `window.GAME_REGISTRY` 数组**末尾追加**一条记录（字段见第 4 节，**必须包含 `category` 字段，值为本次选中的专栏 id**）。不要手动调整数组顺序——聚合页按 `addedAt` 倒序、同日按注册表倒序展示（见第 4 节排序规则），追加即自动排在最前。
5. **更新本文件**：
   - 第 5 节表格追加一行；
   - 第 4.5 节「现有 36 款归属」表把新 slug 加进对应专栏并更新数量；
   - 第 8 节「当前状态」更新游戏总数、最近更新日期、最近新增游戏；
   - 若新游戏适合联机（见第 10.2 节入选标准），按第 10.5 节补齐 `server/mp-games.js` 规则、`multiplayer/mp.js` 画面，并在 10.2 表格登记；不适合则默认只做单人，无需改联机代码。
6. **校验**：运行 `node scripts/validate-games.js`，必须输出「校验通过」，否则修复后再继续（校验会检查注册表字段、`category` 合法性、唯一性、目录一致性与游戏页的手绘主题注入块）。
7. **本地冒烟验证**：确认新游戏文件存在、无外部链接（可 grep `http`）、聚合页能引用到它。
8. **提交并推送**：
   ```powershell
   git add -A
   git commit -m "feat(game): 新增 <游戏名称> (<slug>)"
   git push origin main
   ```
9. **确认托管可访问**：等待 GitHub Pages 构建（通常 30–90 秒，可轮询），用 `curl` 检查聚合页与新游戏地址均返回 200：
   - 聚合页：`https://qia-n.github.io/mini-game-hub/`
   - 新游戏：`https://qia-n.github.io/mini-game-hub/games/<slug>/index.html`
   - 若首次检查未生效，间隔 15 秒重试，最多约 5 分钟；仍失败则在最终汇报中说明。
10. **汇报**：输出本次新增的游戏名称、slug、玩法简介、提交哈希、线上地址与验证结果。

### 异常处理约定

- 若 `git push` 因认证/网络失败：保留本地提交，在汇报中明确说明失败原因，不要伪造成功。
- 若 Pages 暂未生效：本地提交与推送已完成即可视为代码已交付，在汇报中标注「Pages 尚未确认生效」。
- 若 `validate-games.js` 失败：禁止提交，先修复问题。
- 不要修改或删除已有游戏的目录与注册表记录（除非是修复该游戏本身的明显缺陷）。

## 7. 部署与托管

- **托管平台**：GitHub Pages（免费、静态、随仓库推送自动发布）
- **发布方式**：分支直出 —— `main` 分支根目录，无构建步骤；仓库设置中 Pages → Build and deployment → Source 选择 `Deploy from a branch`，Branch 选择 `main` / `/ (root)`
- **配置要点**：
  - 仓库必须为 **Public**（免费账号下 Pages 仅对公开仓库开放）
  - 根目录保留 `.nojekyll`，避免 Jekyll 处理静态资源
  - 所有资源使用**相对路径**（如 `assets/css/style.css`、`games/<slug>/index.html`），保证在 `https://<user>.github.io/<repo>/` 子路径下正常访问
- **访问地址**：<https://qia-n.github.io/mini-game-hub/>（已开启：`main` / `/ (root)`，HTTPS 强制）
- **仓库**：<https://github.com/qia-n/mini-game-hub>（Public，默认分支 `main`）
- **查看发布状态**：`GET https://api.github.com/repos/qia-n/mini-game-hub/pages`，或 `GET https://api.github.com/repos/qia-n/mini-game-hub/pages/builds/latest`
- **发布延迟**：推送后通常 30–90 秒生效，CDN 缓存最长约数分钟
- **回滚**：`git revert <commit>` 后推送，或 `git reset --hard <commit> && git push --force-with-lease`（仅在明确需要时使用）

## 8. 当前状态

| 项目 | 状态 |
| --- | --- |
| 阶段 | 每日循环运行中（骨架 / 注册表 / 校验脚本 / 文档 / GitHub 推送 / Pages 托管均已就绪） |
| 分类体系 | 2026-12-27 建立：竞技对战（11）、街机手感（16）、成人心智（15）、速玩（2），定义见 `data/categories.js` 与第 4.5 节；定时任务改为每天随机挑一个专栏出题 |
| 首页结构 | 2026-12-27 重构为三段式：顶部导航 + 简介 + 四专栏入口 / 按专栏分区（各最新 4 款 + 看全部入口）+ 搜索筛选 / 页脚真实链接；新增专栏页 `category.html?c=<id>` |
| 聚合页视觉 | 2026-12-27 定稿为方案 D「手绘笔记本风」（点阵纸、手写字体、歪纸片卡 + 胶带、荧光笔高亮），规范见第 4 节；四专栏用 `--marker / --tape / --tone` 与边框形态区分基调 |
| 游戏页主题 | 2026-12-27 起全部游戏页（44 款）统一注入 `assets/css/doodle-game-theme.css`（`scripts/apply-game-theme.js`），`validate-games.js` 强制校验注入块 |
| 已集成游戏数 | 44 |
| 最近更新 | 2026-12-28 |
| 最近新增游戏 | 肯肯数阵（`kenken`，2026-12-28，成人心智专栏） |
| GitHub 远端 | 已配置：`origin` → <https://github.com/qia-n/mini-game-hub.git>（`main` 分支） |
| GitHub Pages | 已开启：`main` / `/ (root)`，线上地址 <https://qia-n.github.io/mini-game-hub/> |
| 每日定时任务 | 已创建：每天 06:00（Asia/Shanghai），首次执行 2026-12-26 06:00 |
| 局域网联机 | 2026-12-27 上线：`node server/lan-server.js`（或 `start-lan.bat`）启动，6 款游戏支持 2–8 人联机（四子棋 2–4 人），详见第 10 节 |

## 9. 给接手 Agent 的注意事项

1. **先读后写**：动手前先读本文件与 `data/games.js`，确认不重复。
2. **保持零依赖**：不要引入框架、构建工具、npm 包或外部 CDN；Pages 是纯静态直出，没有构建流程。
3. **相对路径**：聚合页在仓库根，游戏在 `games/<slug>/` 下，注意资源引用层级（游戏内返回聚合页用 `../../index.html`）。
4. **编码**：所有文件使用 UTF-8（无 BOM），换行 LF 或 CRLF 均可（仓库开启 `core.autocrlf=true`）。
5. **每次改动都要同步本文件**：清单、当前状态、必要时补充约定。
6. **不要跳过校验与线上验证**：`node scripts/validate-games.js` + `curl` 检查 Pages 地址。
7. **视觉规范是硬性要求**：聚合页与游戏页都必须是手绘笔记本风（第 4 节），专栏基调只能用 `.tone-*` 的既有变量与边框形态，不得引入新色系、渐变或 emoji。新增游戏后先跑 `node scripts/apply-game-theme.js <slug>`；若想调整主题，改 `assets/css/doodle-game-theme.css` 后重新跑 `node scripts/apply-game-theme.js`（幂等），不要逐个页面手改主题块。
8. **分类是硬性要求**：每条注册记录必须有合法的 `category`（`versus / arcade / mind / quick`，见第 4.5 节），`validate-games.js` 会拦截缺失或非法值；不要新增专栏，除非确实有游戏放不进四个专栏并在本文件写明理由。
9. **Git 身份与推送认证**：本机已配置 `user.name=Lihaoyan` / `user.email=hy.li@wxmilo.com`；GitHub 推送认证使用本机 Windows 凭据管理器中的 `git:https://github.com`（账号 `qia-n`，credential helper 为 `manager-core`），`git push origin main` 可直接执行，无需交互输入。
   - 若推送报 401/403：凭据可能已过期，需要用户在凭据管理器或 GitHub 重新授权后再推送。
   - 不要把任何 token / 密码写入仓库文件或提交历史。
   - 本机没有 `gh` CLI、没有 SSH key，统一走 HTTPS remote。
   - 网络说明：本机访问 `github.com` 偶发较慢，push 可能需要等待 30–120 秒；`api.github.com` 可直接访问。
10. **联机改动不要破坏单人**：GitHub Pages 上没有联机服务，聚合页靠 `fetch('api/info')` 探测，404 时联机入口条保持隐藏；所有联机代码只在 `multiplayer/` 与 `server/`，游戏页单人逻辑不受影响（详见第 10 节）。

## 10. 局域网联机（LAN 联机模式）

2026-12-27 新增。目标：同一个 WiFi 下，2–8 人用手机 / 电脑一起玩；**GitHub Pages 静态站仍为纯单人模式，完全不受影响**。

### 10.1 启动与局域网访问

- **一键启动**：Windows 双击仓库根目录的 `start-lan.bat`；或命令行 `node server/lan-server.js`（可用 `--port 9000` 或环境变量 `PORT` 改端口，默认 `8080`）。零依赖，只需 Node.js（≥14 即可）。
- **本机访问**：`http://localhost:8080/`。
- **同 WiFi 其他人访问**：终端启动时会打印 `局域网访问：http://<本机IP>:8080/`（如 `http://192.168.1.23:8080/`），把这个地址发给伙伴即可；Windows 首次启动若弹出防火墙提示，需允许「专用网络」。
- **入口**：通过联机服务打开聚合页时，页面顶部会出现「局域网联机已开启」条，列出 6 个联机入口，点进去即 `multiplayer/?game=<slug>`；也可以直接访问 `http://<本机IP>:8080/multiplayer/` 建房 / 加入。单人游戏页在同一站点下照常玩。
- **不进仓库 / 不外网**：联机服务只监听本机局域网，房间数据保存在内存，进程退出即清空；`server/` 目录被静态服务屏蔽，不能被外部下载。

### 10.2 哪些游戏支持联机（及为什么）

入选标准：**玩法天然支持多人同场、且不写死双人** —— 同题竞速（所有人做同一道题 / 同一张盘）、轮流回合（按顺序轮转）、同盘并行操作；人数、开局条件、计分、轮次、等待 / 观战全部按房间人数泛化。

| slug | 游戏 | 人数 | 类型 | 多人规则与计分 |
| --- | --- | --- | --- | --- |
| `memory-flip` | 记忆翻牌 | 2–8 | 轮流回合 | 16 张牌 8 对；按座位轮流转，配对成功 +1 分并继续翻，没配上换下一人；配完结算，分高者胜 |
| `speed-math` | 极速心算 | 2–8 | 同题竞速 | 共 8 题，所有人同时作答；每题第 1 个答对 +3、第 2 个 +2、之后答对 +1，答错不得分；8 题后按总分排名 |
| `schulte-grid` | 数字方格 | 2–8 | 同盘竞速 | 同一张 5×5 打乱数字盘，各自按 1→25 顺序点，先点完者直接获胜并结束 |
| `word-search` | 单词寻宝 | 2–8 | 同盘竞速 | 同一张 8×8 字母盘找 6 个单词，各自记录已找到的词（每词 +10 分），先找齐 6 个的人获胜结束 |
| `lights-out` | 熄灯挑战 | 2–8 | 同盘竞速 | 同一张 5×5 可解灯盘，各自在本地点灯，最先全部熄灭的人获胜，得分 = max(10, 100 − 步数×2) |
| `connect-four` | 四子棋（多人版） | 2–4 | 轮流回合 | 7×6 棋盘，2–4 人各执一色（红/黄/蓝/绿）按座位轮流落子，先连成自己 4 子者胜（+10 分）；棋盘落满按棋子数排名平局 |

**不适合 / 暂不做联机的游戏及原因**（保持纯单人，不要硬改）：

- **单人闯关 / 关卡解谜类**：`sokoban`、`tower-of-hanoi`、`maze-quest`、`mini-golf`、`stone-skipping`、`nonogram`、`mini-sudoku`、`pipe-connect`、`slide-puzzle`、`ice-slide`、`water-jug`、`matchstick`、`balance-fake`、`kenken` —— 核心是「一个人慢慢想」，多人同时操作没有对抗点或同步点，强行联机只会互相干扰。
- **单人手感 / 跑分挑战类**：`snake-classic`、`tetris`、`merge-2048`、`pixel-bird`、`jump-jump`、`fruit-catcher`、`star-shooter`、`neon-breaker`、`bubble-shooter`、`tower-stack`、`whack-a-mole`、`rhythm-tap`、`color-trap`、`chroma-lab`、`minesweeper`、`code-breaker`、`twenty-four`、`simon-says`、`leaf-slash`、`spring-run` —— 各自独立计时跑分，改成多人需要重写核心循环（实时同步 / 帧同步），投入与收益不匹配，暂保留单人。
- **纯双人棋类 / 双人物理对战**：`reversi`（黑白棋，规则只有两方）、`pong-duel`（双人球拍物理）、`darts-duel`（飞镖 301 减分赛，轮流回合的精准瞄准对战，多人需共享同一块靶面的实时瞄准同步，本期保持单人对战电脑）—— 棋类扩到 3+ 会改变博弈规则，物理对战扩到 3+ 需重做操控与碰撞，本期不做，保持单人。

### 10.3 架构

```text
浏览器（手机 / 电脑）
  ├─ 聚合页 index.html ── fetch('api/info') ── 有联机服务 → 显示「局域网联机已开启」入口条
  ├─ 单人游戏页 games/<slug>/index.html（静态，完全不变）
  └─ multiplayer/index.html + mp.js ── WebSocket(/ws, JSON 文本帧) ──┐
                                                                    ▼
server/lan-server.js（Node，零依赖）
  ├─ HTTP 静态托管仓库根目录（聚合页 / 游戏页 / multiplayer）
  ├─ GET /api/info → { name:'mini-game-hub-lan', port, addresses, games:[...] }
  ├─ 自实现 WebSocket（握手 / 帧编解码 / ping-pong，单连接单房间）
  ├─ 房间管理：4 位房间码、容量、房主、观战、掉线 / 重连、超时清理
  └─ server/mp-games.js：每款联机游戏的服务端权威状态机（服务端说了算，客户端只发动作）
```

- 服务端是权威：客户端只发送「动作」（翻牌 / 提交答案 / 点数字 / 报单词 / 报解开 / 落子），合法性、计分、轮次、结算排序全部在服务端计算后再广播 `room` 快照。
- 客户端 `mp.js` 按 `renderers[slug]` 分发画面，复用聚合页的手绘笔记本视觉（`mp.css`）；联机页与单人页互不依赖。

### 10.4 房间协议（JSON over WebSocket `/ws`）

客户端 → 服务端：

| type | 字段 | 说明 |
| --- | --- | --- |
| `create` | `game`, `name`, `capacity` | 创建房间（容量夹在 `minPlayers..maxPlayers`），创建者成为房主，回 `room` |
| `join` | `code`, `name`, `spectate?`, `token?` | 加入房间；带 `token` 为断线重连原席位；`spectate:true` 为观战；非 lobby 状态或满员只能观战 |
| `leave` | — | 离开房间（大厅直接移除席位；对局中标记掉线并保留席位） |
| `start` | — | 房主开局：要求在线玩家 ≥ `minPlayers`，状态 lobby |
| `rematch` | — | 房主「再来一局」：状态 finished → 立即重开，分数清零、`gameId+1` |
| `action` | `action`, 其余字段 | 游戏动作：`flip{index}` / `answer{index}` / `progress{n}` / `found{word}` / `solved{moves}` / `drop{col}`；观战者与非当前回合者会被忽略 |
| `ping` | `t` | 心跳（客户端 25s 服务端也会发 WS ping 帧） |

服务端 → 客户端：

| type | 说明 |
| --- | --- |
| `hello` | 连接建立，带 `games` 列表（slug / title / minPlayers / maxPlayers） |
| `room` | 房间完整快照（code / game / state / capacity / hostId / gameId / round / totalRounds / players[{id,name,score,connected,isHost,...}] / spectators / data / ranking）；加入与重连时额外带 `you:{id, role, token}` |
| `event` | 瞬时事件：`joined`、`started`、`flip`、`match`、`miss`、`turn`、`question`、`answered`、`round-end`、`finished-one`、`found`、`solved`、`drop`、`win`、`draw`、`finished`，用于飘字提示与音效类反馈 |
| `error` | `{message}` 中文错误提示（房间不存在 / 已满 / 已开局 / 非房主 / 人数不足 等） |
| `left` | 已离开房间 |
| `pong` | 心跳回应 |

房间状态机：`lobby`（等待，人数 1..capacity）→ `playing`（`start`/`rematch` 触发，`gameId+1`、分数清零、`create()` 初始化）→ `finished`（结算 `ranking[{rank,id,name,score}]`）→ 可 `rematch` 回到 `playing` 或留在房间。

通用规则（全部按人数泛化，不写死双人）：

- **容量**：建房时选 2..`maxPlayers`（记忆翻牌 / 极速心算 / 数字方格 / 单词寻宝 / 熄灯挑战 最多 8 人，四子棋 2–4 人）；满员后加入返回错误，可转观战。
- **开局条件**：仅房主可开局，要求在线玩家 ≥ `minPlayers`（均为 2）且不超容量；不足时按钮禁用并提示还差几人。
- **观战**：`spectators` 与玩家分开管理，不进轮次、不计分、不能动作，但同步收到所有 `room` 与 `event`。
- **掉线**：对局中掉线 → `connected=false`，席位与分数保留；轮到掉线玩家的回合自动跳过（`nextConnected`）；在线人数 < 2 时立即按当前分数结算；大厅中离开则直接释放席位。房主掉线 / 离开 → 房主自动转给下一位在线玩家。
- **重连**：客户端把 `{code, token}` 存 sessionStorage，断线后每 1.5s 自动带 token `join` 回到原席位（观战者同理）。
- **清理**：房间内没有任何在线玩家（含观众）时立即解散并清除所有定时器。
- **超时兜底**：极速心算每题 10s、数字方格 120s、单词寻宝 120s、熄灯挑战 150s，超时按当前进度结算，避免挂机卡死。

### 10.5 以后新增游戏的联机适配要求

新游戏默认只做单人；如果玩法满足 10.2 的入选标准（同题竞速 / 轮流回合 / 同盘并行且天然公平），要接入联机必须补齐四处，缺一不可：

1. **服务端规则** `server/mp-games.js`：新增 `GAMES[slug]` 模块，写清 `title`、`minPlayers`、`maxPlayers`（按玩法合理定，至少支持 2–6 人，不要写死 2 人）、`desc`、`create(room, api)`（初始化 `room.data` 与玩家字段、设置 `room.round/totalRounds`、超时用 `api.after`）、`action(room, player, msg, api)`（校验回合 / 状态 / 动作合法性，改分后 `api.sync`，结束调用 `api.finish(room, orderedIds?)`）、`onLeave(room, player, api)`（掉线时跳过回合或人数不足时结算）。
2. **客户端画面** `multiplayer/mp.js`：在 `renderers[slug]` 增加 `init(room)`、`render(ctx)`（用 `ctx.board.innerHTML` 渲染，事件里用 `ctx.send({action:...})`，观战 / 非本人回合禁用操作）、`onEvent(ctx, name, data)`（飘字提示）；视觉必须沿用手绘风（`mp.css` 现有类或同风格新增）。
3. **文档**：把新游戏加进 10.2 表格（人数、类型、规则计分），并在第 8 节当前状态注明联机变更；不适合联机的游戏也要在 10.2「不适合」里归类说明原因。
4. **验证**：至少 3 个客户端（3 个浏览器标签或协议脚本）实测建房 → 加入 → 开局 → 同步动作 → 计分 → 结算 → 掉线 / 重连；单人页面回归不受影响（联机代码不得侵入 `games/`）。

### 10.6 验证记录（2026-12-27）

- 协议脚本（临时 Node WS 客户端，3–4 客户端并发）：19/19 通过 —— 容量限制与转观战、观战动作被忽略、非房主开局被拒、3 人记忆翻牌 + 1 观战 + 掉线跳过 + 8 对结算、4 人极速心算 8 轮 3/2/1 计分（24/16/8/0）、3 人数字方格乱序拒绝与竞速、3 人单词寻宝假词拒绝与找齐结算、3 人熄灯同盘结算、3 人四子棋轮流落子 + 四连获胜 + 断线重连 + 再来一局。
- 浏览器实测：3 个标签页同时进入记忆翻牌房间（3/3 人），同步开局、翻牌与轮次提示；关闭一个标签后其余页面显示「掉线」；控制台无报错。
