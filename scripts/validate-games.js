/**
 * 校验游戏注册表与游戏目录是否一致。
 * 用法：node scripts/validate-games.js
 * 通过时退出码为 0，存在问题退出码为 1。
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const errors = [];

global.window = {};
require(path.join(root, 'data', 'games.js'));
const games = window.GAME_REGISTRY;

if (!Array.isArray(games)) {
  console.error('data/games.js 中的 window.GAME_REGISTRY 必须是数组');
  process.exit(1);
}

const slugPattern = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const seenSlugs = new Set();
const seenTitles = new Set();

games.forEach((g, i) => {
  const label = `#${i + 1} (${g && g.slug ? g.slug : '无 slug'})`;

  if (!g || typeof g !== 'object') {
    errors.push(`${label}: 记录必须是对象`);
    return;
  }

  ['slug', 'title', 'description', 'icon', 'accent', 'addedAt'].forEach((key) => {
    if (typeof g[key] !== 'string' || !g[key].trim()) {
      errors.push(`${label}: 缺少或为空的字段 ${key}`);
    }
  });

  if (typeof g.slug === 'string') {
    if (!slugPattern.test(g.slug)) {
      errors.push(`${label}: slug 只能包含小写字母、数字和单个连字符`);
    }
    if (seenSlugs.has(g.slug)) {
      errors.push(`${label}: slug 重复 -> ${g.slug}`);
    }
    seenSlugs.add(g.slug);
  }

  if (typeof g.title === 'string') {
    const key = g.title.trim().toLowerCase();
    if (seenTitles.has(key)) {
      errors.push(`${label}: 游戏名称重复 -> ${g.title}`);
    }
    seenTitles.add(key);
  }

  if (!Array.isArray(g.tags) || g.tags.length === 0) {
    errors.push(`${label}: tags 必须是非空数组`);
  } else if (g.tags.some((t) => typeof t !== 'string' || !t.trim())) {
    errors.push(`${label}: tags 中存在空标签`);
  }

  if (typeof g.accent === 'string' && !/^#[0-9a-fA-F]{3,8}$/.test(g.accent)) {
    errors.push(`${label}: accent 必须是十六进制颜色，如 #7c5cff`);
  }

  if (typeof g.addedAt === 'string' && !datePattern.test(g.addedAt)) {
    errors.push(`${label}: addedAt 必须是 YYYY-MM-DD 格式`);
  }

  if (typeof g.slug === 'string' && slugPattern.test(g.slug)) {
    const entry = path.join(root, 'games', g.slug, 'index.html');
    if (!fs.existsSync(entry)) {
      errors.push(`${label}: 缺少入口文件 games/${g.slug}/index.html`);
    } else {
      const html = fs.readFileSync(entry, 'utf8');
      if (html.indexOf('/* DOODLE-THEME-START */') === -1 || html.indexOf('/* DOODLE-THEME-END */') === -1) {
        errors.push(`${label}: 游戏页缺少手绘主题注入块，请运行 node scripts/apply-game-theme.js ${g.slug}`);
      }
    }
  }
});

const gamesDir = path.join(root, 'games');
if (fs.existsSync(gamesDir)) {
  fs.readdirSync(gamesDir).forEach((name) => {
    if (name.startsWith('.')) return;
    const full = path.join(gamesDir, name);
    if (fs.statSync(full).isDirectory() && !seenSlugs.has(name)) {
      errors.push(`目录 games/${name} 未在 data/games.js 中注册`);
    }
  });
}

if (errors.length) {
  console.error(`校验失败，共 ${errors.length} 个问题：`);
  errors.forEach((e) => console.error(' - ' + e));
  process.exit(1);
}

console.log(`校验通过：共 ${games.length} 款游戏。`);
