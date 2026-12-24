/**
 * [INPUT]: 读取 site.config.json 的 vaultDir、scripts/overrides.json、源目录 Assets/ 下的封面图；依赖 scripts/lib.mjs、sharp、zod
 * [OUTPUT]: 生成 src/content/notes.generated.json、public/covers/<slug>.webp|svg、reports/content-report.md
 * [POS]: scripts/ 的内容管线入口。只收 author/作者/generated_by 为 Codex 的笔记，把两种源结构归一化成同一份 Note 数据，不改写任何正文。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import sharp from 'sharp';
import {
  ROOT, CATEGORY_IDS, readJson, parseFrontmatterLite, isCodexAuthor,
  hanCount, hanRatio, isItalicLine, splitHeading, findCover,
} from './lib.mjs';

const config = readJson(path.join(ROOT, 'site.config.json'));
const overrides = readJson(path.join(ROOT, 'scripts/overrides.json'));
const vaultDir = config.vaultDir;
const assetsDir = path.join(vaultDir, 'Assets');
const outJson = path.join(ROOT, 'src/content/notes.generated.json');
const coversDir = path.join(ROOT, 'public/covers');
const reportFile = path.join(ROOT, 'reports/content-report.md');

function fail(msg) {
  console.error(`❌ 导入失败：${msg}`);
  process.exit(1);
}

if (!fs.existsSync(vaultDir)) {
  fail(`找不到内容源目录 ${vaultDir}\n   请检查 site.config.json 里的 vaultDir 是否写对。`);
}
fs.mkdirSync(coversDir, { recursive: true });
fs.mkdirSync(path.dirname(outJson), { recursive: true });
fs.mkdirSync(path.dirname(reportFile), { recursive: true });

const Pair = z.object({ zh: z.string(), en: z.string() });
const NoteSchema = z.object({
  slug: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  titleZh: z.string().min(1),
  titleEn: z.string(),
  category: z.enum(CATEGORY_IDS),
  tags: z.array(z.string()),
  cover: z.object({ src: z.string().min(1), alt: z.string().min(1) }),
  readingMinutes: z.number().int().min(1),
  sourceCount: z.number().int().min(0),
  intro: z.array(Pair),
  sections: z.array(z.object({
    headingZh: z.string().min(1),
    headingEn: z.string(),
    ordered: z.boolean().optional(),
    pairs: z.array(Pair).min(1),
  })).min(1),
  closing: z.array(Pair),
  sources: z.array(z.object({ label: z.string().min(1), url: z.string().optional() })),
  layout: z.enum(['standard', 'pilot']),
});

/** 把「中文句。English sentence.」这类斜体结语拆成两半 */
function splitItalicMixed(text) {
  const inner = text.trim().replace(/^\*|\*$/g, '').trim();
  for (const m of inner.matchAll(/[A-Za-z]/g)) {
    const i = m.index;
    if (i > 0 && hanCount(inner.slice(0, i)) > 0 && /[\u3000-\u303f\u4e00-\u9fff\uff00-\uffef]/.test(inner[i - 1])) {
      const rest = inner.slice(i).trim();
      if (hanCount(rest) > 2 || !/[A-Za-z]{2,}\s+[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(rest)) continue;
      return { zh: inner.slice(0, i).trim(), en: rest };
    }
  }
  return null;
}

/** 相邻的中文块与英文块配成 Pair；孤立块另一侧留空串 */
function pairBlocks(blocks, warnings, where) {
  const pairs = [];
  let pendingZh = null;
  for (const raw of blocks) {
    let text = raw.trim();
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(text)) continue;
    let zh = null;
    let en = null;
    if (isItalicLine(text)) {
      const mixed = splitItalicMixed(text);
      if (mixed) { zh = mixed.zh; en = mixed.en; }
      else text = text.replace(/^\*|\*$/g, '').trim();
    }
    if (zh === null) {
      if (hanRatio(text) >= 0.15) zh = text; else en = text;
    }
    if (zh !== null) {
      if (pendingZh !== null) { pairs.push({ zh: pendingZh, en: '' }); warnings.push(`${where}：有一段中文没有配到英文`); }
      if (en !== null) { pairs.push({ zh, en }); pendingZh = null; } else { pendingZh = zh; }
    } else if (pendingZh !== null) {
      pairs.push({ zh: pendingZh, en });
      pendingZh = null;
    } else {
      pairs.push({ zh: '', en });
      warnings.push(`${where}：有一段英文没有配到中文`);
    }
  }
  if (pendingZh !== null) { pairs.push({ zh: pendingZh, en: '' }); warnings.push(`${where}：末尾有一段中文没有配到英文`); }
  return pairs;
}

function parseSources(lines) {
  return lines.filter((l) => /^\s*-\s+/.test(l)).map((l) => {
    const label = l.replace(/^\s*-\s+/, '').trim();
    const url = (label.match(/<(https?:\/\/[^>]+)>/) || label.match(/\]\((https?:\/\/[^)]+)\)/) || [])[1];
    return url ? { label, url } : { label };
  });
}

function parseStandard(body) {
  const warnings = [];
  const lines = body.split(/\r?\n/);
  let title = '';
  let cover = null;
  const introBlocks = [];
  const sections = [];
  let current = null;
  let inSources = false;
  const sourceLines = [];
  const closingBlocks = [];

  for (const line of lines) {
    const t = line.trim();
    if (!t || /^(-{3,}|\*{3,}|_{3,})$/.test(t)) continue;
    if (!title && t.startsWith('# ')) { title = t.slice(2).trim(); continue; }
    if (/^\*Codex 晨读/.test(t)) continue;
    if (!cover) { const c = findCover(t); if (c) { cover = c; continue; } }
    if (t.startsWith('## ')) {
      const h = t.slice(3).trim();
      if (/^来源/.test(h)) { inSources = true; continue; }
      inSources = false;
      const [headingZh, headingEn] = splitHeading(h);
      current = { headingZh, headingEn, blocks: [] };
      sections.push(current);
      continue;
    }
    if (inSources) {
      if (isItalicLine(t)) closingBlocks.push(t); else sourceLines.push(t);
      continue;
    }
    if (current) current.blocks.push(t); else introBlocks.push(t);
  }

  // 最后一个内容小节末尾的斜体句 → closing（放在来源后说明之前）
  const last = sections[sections.length - 1];
  if (last) {
    while (last.blocks.length && isItalicLine(last.blocks[last.blocks.length - 1])) {
      closingBlocks.unshift(last.blocks.pop());
    }
    if (!last.blocks.length) sections.pop();
  }

  const result = {
    layout: 'standard',
    rawTitle: title,
    cover,
    intro: pairBlocks(introBlocks, warnings, '导语'),
    sections: sections.map((s) => ({
      headingZh: s.headingZh,
      headingEn: s.headingEn,
      pairs: pairBlocks(s.blocks, warnings, `小节「${s.headingZh}」`),
    })),
    closing: pairBlocks(closingBlocks, warnings, '结语'),
    sources: parseSources(sourceLines),
    warnings,
  };
  return result;
}

function parseHalf(lines) {
  const out = { intro: [], points: [], conclusion: [] };
  let sub = 'intro';
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^(-{3,}|\*{3,}|_{3,})$/.test(t)) continue;
    if (t.startsWith('### ')) {
      const h = t.slice(4).trim().toLowerCase();
      if (/引言|introduction/.test(h)) sub = 'intro';
      else if (/要点|key points/.test(h)) sub = 'points';
      else if (/总结|conclusion/.test(h)) sub = 'conclusion';
      continue;
    }
    if (sub === 'points') out.points.push(t.replace(/^(\d+\.|[-*])\s+/, '').trim());
    else out[sub].push(t);
  }
  return out;
}

function zipPairs(zhArr, enArr) {
  const n = Math.max(zhArr.length, enArr.length);
  const pairs = [];
  for (let i = 0; i < n; i++) pairs.push({ zh: zhArr[i] || '', en: enArr[i] || '' });
  return pairs;
}

function parsePilot(body) {
  const warnings = [];
  const lines = body.split(/\r?\n/);
  let title = '';
  let cover = null;
  const zhLines = [];
  const enLines = [];
  let side = null;
  for (const line of lines) {
    const t = line.trim();
    if (!t || /^(-{3,}|\*{3,}|_{3,})$/.test(t)) continue;
    if (!title && t.startsWith('# ')) { title = t.slice(2).trim(); continue; }
    if (!cover) { const c = findCover(t); if (c) { cover = c; continue; } }
    if (/^##\s+中文\s*$/.test(t)) { side = 'zh'; continue; }
    if (/^##\s+English\s*$/i.test(t)) { side = 'en'; continue; }
    if (side === 'zh') zhLines.push(t);
    else if (side === 'en') enLines.push(t);
  }
  const zh = parseHalf(zhLines);
  const en = parseHalf(enLines);
  const sections = [];
  if (zh.intro.length || en.intro.length) {
    sections.push({ headingZh: '引言', headingEn: 'Introduction', pairs: zipPairs(zh.intro, en.intro) });
  }
  sections.push({ headingZh: '要点', headingEn: 'Key Points', ordered: true, pairs: zipPairs(zh.points, en.points) });
  if (zh.conclusion.length || en.conclusion.length) {
    sections.push({ headingZh: '总结', headingEn: 'Conclusion', pairs: zipPairs(zh.conclusion, en.conclusion) });
  }
  return { layout: 'pilot', rawTitle: title, cover, intro: [], sections, closing: [], sources: [], warnings };
}

function stripTitlePrefix(h1) {
  return h1
    .replace(/^\d{4}-\d{2}-\d{2}\s*/, '')
    .replace(/^你可能不知道的事\s*[·•]\s*Things You (?:Probably )?Don't Know(?: Daily)?\s*[—–-]\s*/i, '')
    .replace(/^你可能不知道的事[：:]\s*/, '')
    .trim();
}

function readingMinutes(note) {
  const chunks = [];
  for (const p of [...note.intro, ...note.closing]) chunks.push(p.zh);
  for (const s of note.sections) { chunks.push(s.headingZh); for (const p of s.pairs) chunks.push(p.zh); }
  const han = hanCount(chunks.join(''));
  return Math.max(1, Math.ceil(han / 300));
}

async function processCover(note, coverFile, srcDir) {
  const srcPath = path.join(assetsDir, coverFile);
  if (!fs.existsSync(srcPath)) {
    fail(`${note.date} 的封面 ${coverFile} 在 Assets/ 里不存在。\n   请在 scripts/overrides.json 的 ${note.date}.cover 写对文件名。`);
  }
  const ext = path.extname(coverFile).toLowerCase();
  if (ext === '.svg') {
    const dest = path.join(coversDir, `${note.slug}.svg`);
    fs.copyFileSync(srcPath, dest);
    return `/covers/${note.slug}.svg`;
  }
  const dest = path.join(coversDir, `${note.slug}.webp`);
  const fresh = fs.existsSync(dest) && fs.statSync(dest).mtimeMs >= fs.statSync(srcPath).mtimeMs;
  if (!fresh) {
    for (const quality of [80, 70, 60, 52]) {
      await sharp(srcPath).resize({ width: 1600, withoutEnlargement: true }).webp({ quality }).toFile(dest);
      if (fs.statSync(dest).size <= 300 * 1024) break;
    }
  }
  const kb = Math.round(fs.statSync(dest).size / 1024);
  if (kb > 300) note.warnings.push(`封面 ${note.slug}.webp 为 ${kb} KB，超过 300 KB`);
  return `/covers/${note.slug}.webp`;
}

const files = fs.readdirSync(vaultDir).filter((f) => f.toLowerCase().endsWith('.md'));
const skipped = [];
const included = [];
const notes = [];

for (const file of files.sort()) {
  const raw = fs.readFileSync(path.join(vaultDir, file), 'utf8');
  const { fm, body } = parseFrontmatterLite(raw);
  if (!isCodexAuthor(fm)) { skipped.push(file); continue; }
  const dm = file.match(/^(\d{4}-\d{2}-\d{2})/);
  if (!dm) { fail(`${file} 没有以 YYYY-MM-DD 开头，无法确定日期。请改名。`); }
  const date = dm[1];
  const ov = overrides[date] || {};
  const parsed = /^##\s+中文\s*$/m.test(body) && /^##\s+English\s*$/m.test(body) ? parsePilot(body) : parseStandard(body);
  const warnings = [...parsed.warnings];

  let titleZh = ov.titleZh;
  let titleEn = ov.titleEn;
  if (!titleZh) {
    const cleaned = stripTitlePrefix(parsed.rawTitle);
    const [zh, en] = splitHeading(cleaned);
    titleZh = zh; titleEn = titleEn ?? en;
  }
  if (!titleEn) titleEn = '';
  if (!ov.titleEn && !titleEn) warnings.push('缺少英文标题，已在 overrides.json 中补充或暂用中文标题');
  const category = ov.category || 'uncategorized';
  if (category === 'uncategorized') warnings.push('未选栏目：请在 scripts/overrides.json 为本篇添加 category');

  let coverFile = ov.cover || (parsed.cover && parsed.cover.file);
  if (!coverFile) fail(`${file} 找不到封面图。请在 scripts/overrides.json 的 ${date}.cover 写明 Assets/ 下的文件名。`);
  const alt = (parsed.cover && parsed.cover.alt) || titleZh;
  const src = await processCover({ date, slug: date, warnings }, coverFile, assetsDir);

  const note = {
    slug: date,
    date,
    titleZh,
    titleEn,
    category,
    tags: Array.isArray(ov.tags) ? ov.tags : [],
    cover: { src, alt },
    readingMinutes: 1,
    sourceCount: parsed.sources.length,
    intro: parsed.intro,
    sections: parsed.sections,
    closing: parsed.closing,
    sources: parsed.sources,
    layout: parsed.layout,
    warnings,
  };
  note.readingMinutes = readingMinutes(note);
  notes.push(note);
  included.push({ date, titleZh, category, sourceCount: note.sourceCount, layout: note.layout, warnings });
}

notes.sort((a, b) => b.date.localeCompare(a.date));

const problems = [];
for (const n of notes) {
  const r = NoteSchema.safeParse(n);
  if (!r.success) {
    for (const issue of r.error.issues) problems.push(`${n.date} 字段 ${issue.path.join('.') || '(根)'}：${issue.message}`);
  }
}
if (problems.length) {
  fail(`以下文章没有通过格式校验：\n   - ${problems.join('\n   - ')}\n   修好源文件或 overrides.json 后重新运行 npm run import。`);
}

const clean = notes.map(({ warnings, ...rest }) => rest);
fs.writeFileSync(outJson, JSON.stringify(clean, null, 2), 'utf8');

const totalSources = clean.reduce((s, n) => s + n.sourceCount, 0);
const coverFiles = fs.readdirSync(coversDir);
const lines = [];
lines.push('# 内容导入报告 / Content Report', '');
lines.push(`- 生成时间：${new Date().toISOString()}`);
lines.push(`- 收录 ${included.length} 篇 · 跳过 ${skipped.length} 篇 · 出处 ${totalSources} 条 · 封面 ${coverFiles.length} 个`, '');
lines.push('## 收录清单', '', '| 日期 | 标题 | 栏目 | 结构 | 出处 | 警告 |', '|---|---|---|---|---|---|');
for (const it of included) {
  lines.push(`| ${it.date} | ${it.titleZh} | ${it.category} | ${it.layout} | ${it.sourceCount} | ${it.warnings.join('；') || '—'} |`);
}
lines.push('', '## 跳过的非 Codex 文件', '', ...skipped.map((f) => `- ${f}`), '');
fs.writeFileSync(reportFile, lines.join('\n'), 'utf8');

console.log(`✅ 收录 ${included.length} · 跳过 ${skipped.length} · 出处 ${totalSources} · 封面 ${coverFiles.length}`);
for (const it of included) {
  if (it.warnings.length) console.log(`   ⚠️ ${it.date}：${it.warnings.join('；')}`);
}
console.log(`   报告：reports/content-report.md`);
