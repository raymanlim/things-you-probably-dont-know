/**
 * [INPUT]: 无外部依赖，仅使用 Node 内置模块
 * [OUTPUT]: 导出共享常量与纯函数：CATEGORIES、parseFrontmatterLite、isCodexAuthor、hanRatio、splitHeading、findCover
 * [POS]: scripts/ 的共享工具层。import-codex.mjs 与 check-content.mjs 共同引用，保证两边对栏目与作者规则的理解一致。
 * [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const CATEGORIES = [
  { id: 'space-physics', zh: '天文与物理', en: 'Space & Physics' },
  { id: 'body-senses', zh: '身体与感官', en: 'Body & Senses' },
  { id: 'mind-psych', zh: '大脑与心理', en: 'Mind & Psychology' },
  { id: 'chem-materials', zh: '化学与材料', en: 'Chemistry & Materials' },
  { id: 'life-science', zh: '生命科学', en: 'Life Science' },
  { id: 'math-chance', zh: '数学与概率', en: 'Math & Chance' },
];

export const CATEGORY_IDS = CATEGORIES.map((c) => c.id);

export function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

export function parseFrontmatterLite(raw) {
  const text = raw.replace(/^\uFEFF/, '');
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) return { fm: {}, body: text };
  const fm = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([^\s:#][^:]*):\s*(.*)$/);
    if (!kv) continue;
    fm[kv[1].trim()] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return { fm, body: text.slice(m[0].length) };
}

export function isCodexAuthor(fm) {
  const keys = ['author', '作者', 'generated_by'];
  return keys.some((k) => String(fm[k] ?? '').trim().toLowerCase() === 'codex');
}

export function hanCount(text) {
  return (text.match(/\p{Script=Han}/gu) || []).length;
}

export function hanRatio(text) {
  const compact = text.replace(/\s/g, '');
  if (!compact) return 0;
  return hanCount(compact) / compact.length;
}

export function isItalicLine(line) {
  const t = line.trim();
  return t.length > 2 && t.startsWith('*') && !t.startsWith('**') && t.endsWith('*') && !t.endsWith('**');
}

/** "中文标题 / English Title" → [zh, en]；没有 " / " 时 en 为空串 */
export function splitHeading(heading) {
  const i = heading.indexOf(' / ');
  if (i === -1) return [heading.trim(), ''];
  return [heading.slice(0, i).trim(), heading.slice(i + 3).trim()];
}

/** 从一行中提取封面：支持 ![[Assets/x.png|alt]] 与 ![alt](path) */
export function findCover(line) {
  let m = line.match(/!\[\[Assets\/([^|\]]+)(?:\|([^\]]*))?\]\]/);
  if (m) return { file: m[1].trim(), alt: (m[2] || '').trim() };
  m = line.match(/!\[([^\]]*)\]\(([^)]+)\)/);
  if (m) {
    const p = m[2].trim().replace(/\\/g, '/');
    return { file: p.split('/').pop(), alt: m[1].trim(), rawPath: p };
  }
  return null;
}
