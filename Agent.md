# Agent.md — 小游戏聚合页（Mini Game Hub）

> 本文件是项目的「交接说明书」。任何 agent 接手本项目前请先完整阅读本文件；每次新增游戏后必须同步更新本文件。

## 1. 项目简介

一个静态的小游戏聚合页：每天新增并上线一款**全新、不重复**的小游戏，自动集成到聚合页，并推送部署到 GitHub Pages。
所有游戏均为零依赖、单文件（内联 CSS/JS）的纯前端小游戏，打开即玩，无需安装。

- 项目目录：`E:\Users\admin\Documents\Trae-CN\temp_20261225_01\mini-game-hub`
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
├─ index.html                 # 聚合页入口（头部、搜索、标签筛选、游戏网格、空状态）
├─ Agent.md                   # 本文件：项目交接文档（必须持续维护）
├─ .nojekyll                  # 关闭 GitHub Pages 的 Jekyll 处理，原样发布静态文件
├─ .gitignore
├─ assets/
│  ├─ css/style.css           # 聚合页样式（深色主题、响应式网格）
│  └─ js/app.js               # 聚合页逻辑：读取注册表、渲染卡片、搜索与标签筛选
├─ data/
│  └─ games.js                # 游戏注册表 window.GAME_REGISTRY（唯一数据源）
├─ games/
│  └─ <slug>/index.html       # 每款小游戏一个目录（自包含单文件）
└─ scripts/
   └─ validate-games.js       # 校验注册表字段、slug/名称唯一性、目录与入口文件一致性
```

## 4. 聚合页工作原理

1. `index.html` 依次加载 `data/games.js` 与 `assets/js/app.js`。
2. `app.js` 读取 `window.GAME_REGISTRY`，渲染游戏卡片，链接指向 `games/<slug>/index.html`。
3. **展示排序规则（必须遵守）**：按 `addedAt` 倒序，最新加入的排在最前；`addedAt` 相同时（同一天上线的多款游戏）按注册表数组顺序**倒序**，即后添加到 `data/games.js` 的排在前面。因此注册表保持「末尾追加」即可，页面天然呈现「新在前」。
4. 卡片展示：emoji 图标、名称、简介、标签、上线日期、主题色 `accent`。
5. 注册表为空时显示空状态；有游戏时显示搜索框与标签筛选；搜索与标签筛选的结果沿用同一排序。
6. 无需构建、无需接口，直接静态托管。

### 注册表记录格式（`data/games.js`）

```js
{
  slug: 'snake-classic',        // 必填，唯一，小写字母/数字/连字符，同时是目录名
  title: '经典贪吃蛇',           // 必填，游戏名称（不可与已有游戏重复）
  description: '方向键控制小蛇吃豆，越吃越长，别撞墙。', // 必填，30 字以内
  tags: ['街机', '反应'],        // 必填，非空数组，用于筛选
  icon: '🐍',                   // 必填，封面 emoji
  accent: '#22c55e',            // 必填，十六进制主题色
  addedAt: '2026-12-26'         // 必填，上线日期 YYYY-MM-DD
}
```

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

## 6. 每日新增游戏标准流程（SOP）

每天 06:00 的定时任务按以下步骤执行，**每一步都要真实完成并验证**：

1. **读取现状**：阅读本文件第 5 节清单、`data/games.js`、`games/` 目录，确认已有游戏（名称、slug、玩法）。
2. **选题（防重复）**：
   - 新游戏的名称、slug、核心玩法均不得与已有游戏重复或高度雷同；
   - slug 采用「英文小写 + 连字符」的语义化命名，如 `2048-merge`、`whack-a-mole`；
   - 优先选择规则简单、单局 1–3 分钟、纯前端可实现的小游戏（益智、街机、反应、记忆、文字、休闲等）。
3. **开发游戏**：新建 `games/<slug>/index.html`，要求：
   - 单文件自包含（内联 CSS/JS），不引用任何外部资源、CDN、图片、字体或网络接口；
   - 移动端适配（响应式 + 触屏操作），桌面端支持键盘或鼠标；
   - 有清晰的标题、玩法说明、开始/重开入口、分数或进度反馈；
   - 页面内提供「返回聚合页」链接：`<a href="../../index.html">← 返回游戏大厅</a>`；
   - 视觉风格与聚合页协调（深色背景、圆角卡片），并使用注册表中对应的 `accent` 主题色。
4. **注册游戏**：在 `data/games.js` 的 `window.GAME_REGISTRY` 数组**末尾追加**一条记录（字段见第 4 节）。不要手动调整数组顺序——聚合页按 `addedAt` 倒序、同日按注册表倒序展示（见第 4 节排序规则），追加即自动排在最前。
5. **更新本文件**：
   - 第 5 节表格追加一行；
   - 第 8 节「当前状态」更新游戏总数、最近更新日期、最近新增游戏。
6. **校验**：运行 `node scripts/validate-games.js`，必须输出「校验通过」，否则修复后再继续。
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
| 已集成游戏数 | 35 |
| 最近更新 | 2026-12-27 |
| 最近新增游戏 | 单词寻宝（`word-search`，2026-12-27） |
| GitHub 远端 | 已配置：`origin` → <https://github.com/qia-n/mini-game-hub.git>（`main` 分支） |
| GitHub Pages | 已开启：`main` / `/ (root)`，线上地址 <https://qia-n.github.io/mini-game-hub/> |
| 每日定时任务 | 已创建：每天 06:00（Asia/Shanghai），首次执行 2026-12-26 06:00 |

## 9. 给接手 Agent 的注意事项

1. **先读后写**：动手前先读本文件与 `data/games.js`，确认不重复。
2. **保持零依赖**：不要引入框架、构建工具、npm 包或外部 CDN；Pages 是纯静态直出，没有构建流程。
3. **相对路径**：聚合页在仓库根，游戏在 `games/<slug>/` 下，注意资源引用层级（游戏内返回聚合页用 `../../index.html`）。
4. **编码**：所有文件使用 UTF-8（无 BOM），换行 LF 或 CRLF 均可（仓库开启 `core.autocrlf=true`）。
5. **每次改动都要同步本文件**：清单、当前状态、必要时补充约定。
6. **不要跳过校验与线上验证**：`node scripts/validate-games.js` + `curl` 检查 Pages 地址。
7. **Git 身份与推送认证**：本机已配置 `user.name=Lihaoyan` / `user.email=hy.li@wxmilo.com`；GitHub 推送认证使用本机 Windows 凭据管理器中的 `git:https://github.com`（账号 `qia-n`，credential helper 为 `manager-core`），`git push origin main` 可直接执行，无需交互输入。
   - 若推送报 401/403：凭据可能已过期，需要用户在凭据管理器或 GitHub 重新授权后再推送。
   - 不要把任何 token / 密码写入仓库文件或提交历史。
   - 本机没有 `gh` CLI、没有 SSH key，统一走 HTTPS remote。
   - 网络说明：本机访问 `github.com` 偶发较慢，push 可能需要等待 30–120 秒；`api.github.com` 可直接访问。
