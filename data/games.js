/**
 * 游戏注册表 —— 聚合页的唯一数据源
 *
 * 新增游戏时在数组末尾追加一条记录（保持字段完整），slug 必须全局唯一。
 * 字段说明：
 *   slug        string    唯一标识，小写字母/数字/连字符，同时是目录名 games/<slug>/
 *   title       string    游戏名称
 *   description string    一句话简介（建议 30 字以内）
 *   tags        string[]  玩法标签（用于聚合页筛选）
 *   category    string    所属专栏 id，必须是 data/categories.js 中定义的 id：
 *                         versus=竞技对战 / arcade=街机手感 / mind=成人心智 / quick=速玩
 *   icon        string    封面 emoji
 *   accent      string    主题色（十六进制，如 #7c5cff）
 *   addedAt     string    上线日期 YYYY-MM-DD
 */
window.GAME_REGISTRY = [
  {
    slug: 'chroma-lab',
    title: '调色实验室',
    description: '凭色感调出目标颜色，5 轮配色挑战你的眼力。',
    tags: ['益智', '色感', '休闲'],
    category: 'quick',
    icon: '🎨',
    accent: '#f59e0b',
    addedAt: '2026-12-25'
  },
  {
    slug: 'neon-breaker',
    title: '霓虹打砖块',
    description: '拖动挡板弹球击碎霓虹砖块，清空进入下一关。',
    tags: ['街机', '反应', '弹球'],
    category: 'arcade',
    icon: '🧱',
    accent: '#22d3ee',
    addedAt: '2026-12-25'
  },
  {
    slug: 'lights-out',
    title: '熄灯挑战',
    description: '翻转灯格与相邻灯光，用最少步数熄灭全部灯。',
    tags: ['益智', '烧脑', '解谜'],
    category: 'mind',
    icon: '💡',
    accent: '#eab308',
    addedAt: '2026-12-25'
  },
  {
    slug: 'whack-a-mole',
    title: '地鼠快打',
    description: '30 秒内敲中更多地鼠，连击加分，小心炸弹！',
    tags: ['反应', '街机', '休闲'],
    category: 'arcade',
    icon: '🔨',
    accent: '#22c55e',
    addedAt: '2026-12-25'
  },
  {
    slug: 'memory-flip',
    title: '记忆翻牌',
    description: '60 秒翻牌配对，连击加分，清空整副奖励时间。',
    tags: ['记忆', '休闲', '益智'],
    category: 'versus',
    icon: '🃏',
    accent: '#a855f7',
    addedAt: '2026-12-25'
  },
  {
    slug: 'merge-2048',
    title: '合成 2048',
    description: '滑动合并相同数字，向 2048 进发！',
    tags: ['益智', '数字', '休闲'],
    category: 'mind',
    icon: '🔢',
    accent: '#3b82f6',
    addedAt: '2026-12-25'
  },
  {
    slug: 'snake-classic',
    title: '经典贪吃蛇',
    description: '控制小蛇吃果实变长，抢限时金豆，别撞墙！',
    tags: ['街机', '经典', '反应'],
    category: 'arcade',
    icon: '🐍',
    accent: '#84cc16',
    addedAt: '2026-12-25'
  },
  {
    slug: 'speed-math',
    title: '极速心算',
    description: '60 秒算术抢答，连击加分，答错扣时！',
    tags: ['数学', '益智', '反应'],
    category: 'versus',
    icon: '🧮',
    accent: '#f43f5e',
    addedAt: '2026-12-25'
  },
  {
    slug: 'pixel-bird',
    title: '像素小鸟',
    description: '点击扇动翅膀，穿过管道间隙，越飞越快！',
    tags: ['休闲', '反应', '街机'],
    category: 'arcade',
    icon: '🐤',
    accent: '#14b8a6',
    addedAt: '2026-12-25'
  },
  {
    slug: 'tower-stack',
    title: '方块叠塔',
    description: '精准落块叠高塔，完美对齐额外加分！',
    tags: ['休闲', '反应', '精准'],
    category: 'arcade',
    icon: '🗼',
    accent: '#6366f1',
    addedAt: '2026-12-25'
  },
  {
    slug: 'maze-quest',
    title: '迷宫寻宝',
    description: '探索随机迷宫，集齐宝石开启传送门过关！',
    tags: ['益智', '迷宫', '冒险'],
    category: 'mind',
    icon: '🧭',
    accent: '#0ea5e9',
    addedAt: '2026-12-25'
  },
  {
    slug: 'sokoban',
    title: '推箱子',
    description: '把箱子推上目标点，挑战 6 关经典仓库番！',
    tags: ['益智', '解谜', '经典'],
    category: 'mind',
    icon: '📦',
    accent: '#f97316',
    addedAt: '2026-12-25'
  },
  {
    slug: 'tetris',
    title: '俄罗斯方块',
    description: '旋转落下七种方块，填满整行消除得分！',
    tags: ['街机', '经典', '益智'],
    category: 'arcade',
    icon: '🧊',
    accent: '#e879f9',
    addedAt: '2026-12-25'
  },
  {
    slug: 'slide-puzzle',
    title: '数字华容道',
    description: '滑动数字块，按顺序复原 3×3 / 4×4 棋盘！',
    tags: ['益智', '数字', '经典'],
    category: 'mind',
    icon: '🧩',
    accent: '#ec4899',
    addedAt: '2026-12-25'
  },
  {
    slug: 'minesweeper',
    title: '扫雷',
    description: '翻开安全格，推理并标记所有地雷！',
    tags: ['益智', '解谜', '经典'],
    category: 'mind',
    icon: '💣',
    accent: '#ef4444',
    addedAt: '2026-12-25'
  },
  {
    slug: 'fruit-catcher',
    title: '水果接接乐',
    description: '移动果篮接水果躲炸弹，连击加分！',
    tags: ['街机', '反应', '休闲'],
    category: 'arcade',
    icon: '🍉',
    accent: '#10b981',
    addedAt: '2026-12-25'
  },
  {
    slug: 'stone-skipping',
    title: '打水漂',
    description: '锁定力度与角度，让石子在水面连续弹跳！',
    tags: ['休闲', '技巧', '街机'],
    category: 'arcade',
    icon: '🌊',
    accent: '#0891b2',
    addedAt: '2026-12-25'
  },
  {
    slug: 'code-breaker',
    title: '密码破译',
    description: '10 次机会推理破译 4 色密码！',
    tags: ['益智', '逻辑', '解谜'],
    category: 'versus',
    icon: '🔐',
    accent: '#7c3aed',
    addedAt: '2026-12-25'
  },
  {
    slug: 'connect-four',
    title: '四子棋',
    description: '人机对战四子棋，横竖斜先连成四子者胜！',
    tags: ['策略', '对战', '益智'],
    category: 'versus',
    icon: '🎯',
    accent: '#2563eb',
    addedAt: '2026-12-25'
  },
  {
    slug: 'tower-of-hanoi',
    title: '汉诺塔',
    description: '小盘压大盘，用最少步数搬完整座塔！',
    tags: ['益智', '逻辑', '经典'],
    category: 'mind',
    icon: '🏗️',
    accent: '#d97706',
    addedAt: '2026-12-25'
  },
  {
    slug: 'mini-sudoku',
    title: '迷你数独',
    description: '经典 9×9 数独，三档难度唯一解题目！',
    tags: ['益智', '数字', '解谜'],
    category: 'mind',
    icon: '🔲',
    accent: '#0f766e',
    addedAt: '2026-12-26'
  },
  {
    slug: 'bubble-shooter',
    title: '泡泡龙',
    description: '瞄准射击同色气泡，三个相连即消除！',
    tags: ['街机', '消除', '益智'],
    category: 'arcade',
    icon: '🎈',
    accent: '#c026d3',
    addedAt: '2026-12-26'
  },
  {
    slug: 'pipe-connect',
    title: '接水管',
    description: '旋转管道，把水从进水口接到出水口！',
    tags: ['益智', '解谜', '管道'],
    category: 'mind',
    icon: '🔧',
    accent: '#0369a1',
    addedAt: '2026-12-26'
  },
  {
    slug: 'twenty-four',
    title: '24 点',
    description: '四张数字牌，用加减乘除算出 24！',
    tags: ['数学', '益智', '逻辑'],
    category: 'versus',
    icon: '🎴',
    accent: '#b45309',
    addedAt: '2026-12-26'
  },
  {
    slug: 'rhythm-tap',
    title: '节奏点击',
    description: '跟着节拍敲击落下的音符，挑战高连击！',
    tags: ['节奏', '音乐', '反应'],
    category: 'arcade',
    icon: '🎵',
    accent: '#db2777',
    addedAt: '2026-12-26'
  },
  {
    slug: 'schulte-grid',
    title: '舒尔特方格',
    description: '按顺序点出 1 到 N，越快越厉害！',
    tags: ['反应', '注意力', '数字'],
    category: 'versus',
    icon: '🧠',
    accent: '#4338ca',
    addedAt: '2026-12-26'
  },
  {
    slug: 'star-shooter',
    title: '星际防线',
    description: '自动开火击落敌机，守住底部防线！',
    tags: ['射击', '街机', '反应'],
    category: 'arcade',
    icon: '🚀',
    accent: '#be185d',
    addedAt: '2026-12-26'
  },
  {
    slug: 'jump-jump',
    title: '跳一跳',
    description: '按住蓄力松开起跳，落在平台正中央！',
    tags: ['休闲', '反应', '跳跃'],
    category: 'arcade',
    icon: '🐸',
    accent: '#0d9488',
    addedAt: '2026-12-26'
  },
  {
    slug: 'color-trap',
    title: '颜色陷阱',
    description: '选出字体颜色，别被字义骗了！',
    tags: ['反应', '注意力', '颜色'],
    category: 'versus',
    icon: '🌈',
    accent: '#c2410c',
    addedAt: '2026-12-26'
  },
  {
    slug: 'nonogram',
    title: '数织拼图',
    description: '看行列数字提示，填出隐藏像素图案！',
    tags: ['益智', '逻辑', '解谜'],
    category: 'mind',
    icon: '🖼️',
    accent: '#15803d',
    addedAt: '2026-12-26'
  },
  {
    slug: 'pong-duel',
    title: '乒乓对决',
    description: '经典双拍对打，先得 7 分获胜！',
    tags: ['街机', '对战', '反应'],
    category: 'versus',
    icon: '🏓',
    accent: '#3730a3',
    addedAt: '2026-12-26'
  },
  {
    slug: 'reversi',
    title: '翻转棋',
    description: '夹住对方棋子翻过来，终局棋子多者胜！',
    tags: ['棋类', '对战', '策略'],
    category: 'versus',
    icon: '🎱',
    accent: '#475569',
    addedAt: '2026-12-26'
  },
  {
    slug: 'simon-says',
    title: '记忆旋律',
    description: '看灯光听音调，复现越来越长的旋律！',
    tags: ['记忆', '音游', '反应'],
    category: 'quick',
    icon: '🎼',
    accent: '#9333ea',
    addedAt: '2026-12-26'
  },
  {
    slug: 'mini-golf',
    title: '迷你高尔夫',
    description: '拖拽蓄力推杆，绕过障碍打进洞！',
    tags: ['体育', '物理', '休闲'],
    category: 'arcade',
    icon: '⛳',
    accent: '#047857',
    addedAt: '2026-12-26'
  },
  {
    slug: 'word-search',
    title: '单词寻宝',
    description: '在字母网格中找出隐藏的英文单词！',
    tags: ['文字', '益智', '观察'],
    category: 'versus',
    icon: '🔤',
    accent: '#4d7c0f',
    addedAt: '2026-12-27'
  },
  {
    slug: 'highway-rush',
    title: '极速公路',
    description: '四车道无尽躲避，车速越来越快！',
    tags: ['竞速', '街机', '反应'],
    category: 'arcade',
    icon: '🏎️',
    accent: '#1e40af',
    addedAt: '2026-12-27'
  },
  {
    slug: 'ice-slide',
    title: '冰面滑行',
    description: '小企鹅一滑到底，用最少步数滑进冰洞！',
    tags: ['益智', '解谜', '规划'],
    category: 'mind',
    icon: '⛸️',
    accent: '#38bdf8',
    addedAt: '2026-12-27'
  },
  {
    slug: 'darts-duel',
    title: '飞镖对决',
    description: '两次点击瞄准，301 分减分赛对决电脑！',
    tags: ['竞技', '精准', '回合'],
    category: 'versus',
    icon: '🏆',
    accent: '#be123c',
    addedAt: '2026-12-28'
  },
  {
    slug: 'leaf-slash',
    title: '一刀斩叶',
    description: '滑动挥刀斩落叶，连斩加分，小心石头！',
    tags: ['街机', '反应', '切击'],
    category: 'arcade',
    icon: '🍂',
    accent: '#8a6a00',
    addedAt: '2026-12-28'
  },
  {
    slug: 'spring-run',
    title: '弹簧跑酷',
    description: '一键跳跃躲障碍，二段跳吃金币，越跑越快！',
    tags: ['街机', '跑酷', '跳跃'],
    category: 'arcade',
    icon: '🏃',
    accent: '#9a3412',
    addedAt: '2026-12-28'
  },
  {
    slug: 'water-jug',
    title: '量水谜题',
    description: '三只无刻度水壶，倒出目标水量，步数越少越好！',
    tags: ['益智', '规划', '逻辑'],
    category: 'mind',
    icon: '💧',
    accent: '#1e3a8a',
    addedAt: '2026-12-28'
  },
  {
    slug: 'matchstick',
    title: '火柴棒算式',
    description: '移动 1 根火柴，让错误的算式成立，每关唯一解！',
    tags: ['益智', '逻辑', '推理'],
    category: 'mind',
    icon: '🔥',
    accent: '#b91c1c',
    addedAt: '2026-12-28'
  },
  {
    slug: 'balance-fake',
    title: '找假币',
    description: '天平找偏轻假币，用最少称量次数锁定它！',
    tags: ['益智', '推理', '称量'],
    category: 'mind',
    icon: '⚖️',
    accent: '#7c2d12',
    addedAt: '2026-12-28'
  },
  {
    slug: 'kenken',
    title: '肯肯数阵',
    description: '4×4 数阵填 1~4，行列不重复且同色笼子凑出目标数！',
    tags: ['益智', '数学', '推理'],
    category: 'mind',
    icon: '🎲',
    accent: '#5b21b6',
    addedAt: '2026-12-28'
  },
  {
    slug: 'battleship',
    title: '海战棋',
    description: '排兵布阵对战电脑，轮流开炮，先击沉对方整支舰队获胜！',
    tags: ['对战', '策略', '海战'],
    category: 'versus',
    icon: '⚓',
    accent: '#155e75',
    addedAt: '2026-12-28'
  }
];
