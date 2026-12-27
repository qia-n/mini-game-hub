/**
 * 把 assets/css/doodle-game-theme.css 注入到每个游戏页面的 <style> 末尾。
 * 主题块用 /* DOODLE-THEME-START *\/ ... /* DOODLE-THEME-END *\/ 包裹，重复执行会原地替换，不会叠加。
 *
 * 用法：
 *   node scripts/apply-game-theme.js            # 处理 games/ 下全部游戏
 *   node scripts/apply-game-theme.js <slug>     # 只处理指定游戏（如 word-search）
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const themePath = path.join(root, 'assets', 'css', 'doodle-game-theme.css');
const START = '/* DOODLE-THEME-START */';
const END = '/* DOODLE-THEME-END */';

const theme = fs.readFileSync(themePath, 'utf8').replace(/\r\n/g, '\n').trim();
const block = START + '\n' + theme + '\n' + END;

const gamesDir = path.join(root, 'games');
const only = process.argv[2];
const slugs = only
  ? [only]
  : fs.readdirSync(gamesDir).filter((n) => {
      const full = path.join(gamesDir, n);
      return !n.startsWith('.') && fs.statSync(full).isDirectory();
    });

let changed = 0;
let skipped = 0;

slugs.forEach((slug) => {
  const file = path.join(gamesDir, slug, 'index.html');
  if (!fs.existsSync(file)) {
    console.error(`跳过 ${slug}：找不到 games/${slug}/index.html`);
    skipped++;
    return;
  }
  let html = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  const s = html.indexOf(START);
  const e = html.indexOf(END);
  if (s !== -1 && e !== -1 && e > s) {
    html = html.slice(0, s) + block + html.slice(e + END.length);
  } else {
    const styleEnd = html.lastIndexOf('</style>');
    if (styleEnd === -1) {
      console.error(`跳过 ${slug}：页面里没有 <style> 块`);
      skipped++;
      return;
    }
    html = html.slice(0, styleEnd) + '\n' + block + '\n' + html.slice(styleEnd);
  }
  fs.writeFileSync(file, html, 'utf8');
  changed++;
});

console.log(`手绘主题已应用到 ${changed} 个游戏页面${skipped ? `，跳过 ${skipped} 个` : ''}。`);
