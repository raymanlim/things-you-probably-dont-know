/**
 * [INPUT]: 读取 src/content/notes.generated.json、public/covers/、scripts/lib.mjs
 * [OUTPUT]: 终端输出 ✅/❌ 中文校验结果；任一失败以退出码 1 结束
 * [POS]: scripts/ 的发布前守门员。npm run refresh 的第二步，保证网站拿到的是完整、可渲染的 13 篇数据。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, CATEGORY_IDS, readJson } from './lib.mjs';

const jsonFile = path.join(ROOT, 'src/content/notes.generated.json');
const coversDir = path.join(ROOT, 'public/covers');
let failed = 0;

function check(ok, okMsg, badMsg) {
  if (ok) console.log(`✅ ${okMsg}`);
  else { console.log(`❌ ${badMsg}`); failed++; }
}

if (!fs.existsSync(jsonFile)) {
  console.log('❌ 找不到 src/content/notes.generated.json');
  console.log('下一步：先运行 npm run import');
  process.exit(1);
}

let notes;
try { notes = readJson(jsonFile); }
catch { console.log('❌ notes.generated.json 不是合法 JSON'); console.log('下一步：重新运行 npm run import'); process.exit(1); }

check(Array.isArray(notes), `数据可解析，共 ${notes.length} 篇`, '数据不是数组');
check(notes.length >= 13, `篇数为 ${notes.length}（不少于 13）`, `篇数为 ${notes.length}，少于 13，可能漏导了文章`);
check(new Set(notes.map((n) => n.slug)).size === notes.length, 'slug 唯一', '存在重复 slug');
check(notes.every((n) => /^\d{4}-\d{2}-\d{2}$/.test(n.slug)), 'slug 均为合法日期', '有 slug 不是 YYYY-MM-DD');

for (const n of notes) {
  const bad = [];
  if (!CATEGORY_IDS.includes(n.category)) bad.push(`栏目 ${n.category} 不认识`);
  if (!n.titleZh) bad.push('缺少中文标题');
  if (!Array.isArray(n.sections) || n.sections.length === 0) bad.push('没有小节');
  if (!n.cover?.src) bad.push('缺少封面');
  else {
    const f = path.join(ROOT, 'public', n.cover.src.replace(/^\//, ''));
    if (!fs.existsSync(f)) bad.push(`封面文件不存在 ${n.cover.src}`);
    else if (fs.statSync(f).size > 300 * 1024) bad.push(`封面超过 300KB（${Math.round(fs.statSync(f).size / 1024)}KB）`);
  }
  if (n.sourceCount !== n.sources.length) bad.push('sourceCount 与 sources 数量不一致');
  check(bad.length === 0, `${n.date} ${n.titleZh}`, `${n.date}：${bad.join('；')}`);
}

const totalSources = notes.reduce((s, n) => s + (n.sources?.length || 0), 0);
console.log(`\n统计：${notes.length} 篇 · ${totalSources} 条出处`);
if (failed) {
  console.log(`\n共 ${failed} 项未通过。`);
  console.log('下一步：修好后重新运行 npm run refresh');
  process.exit(1);
}
console.log('\n全部通过，可以 npm run build 或 npm run dev。');
