// [INPUT]: 读取 src/content/notes.generated.json（由 scripts/import-codex.mjs 生成）
// [OUTPUT]: 导出类型 Note/Pair/Category，以及 getAllNotes、getNote、getStats、getCategories、getRelated、getAdjacent、getExcerpt、formatDate
// [POS]: src/lib/ 的数据访问层。所有页面只通过这里取数据，不直接读 JSON 文件。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
import raw from '../content/notes.generated.json';

export type Pair = { zh: string; en: string };
export type Section = { headingZh: string; headingEn: string; ordered?: boolean; pairs: Pair[] };
export type Source = { label: string; url?: string };
export type Note = {
  slug: string;
  date: string;
  titleZh: string;
  titleEn: string;
  category: string;
  tags: string[];
  cover: { src: string; alt: string };
  readingMinutes: number;
  sourceCount: number;
  intro: Pair[];
  sections: Section[];
  closing: Pair[];
  sources: Source[];
  layout: 'standard' | 'pilot';
};

export type Category = { id: string; zh: string; en: string; main: string; soft: string; dark: string };

export const CATEGORIES: Category[] = [
  { id: 'space-physics', zh: '天文与物理', en: 'Space & Physics', main: '#5B8DEF', soft: '#DCE8FF', dark: '#2F5BC4' },
  { id: 'body-senses', zh: '身体与感官', en: 'Body & Senses', main: '#FF7A6B', soft: '#FFE1DC', dark: '#C93B2E' },
  { id: 'mind-psych', zh: '大脑与心理', en: 'Mind & Psychology', main: '#9B7BF0', soft: '#EBE2FF', dark: '#6A48C9' },
  { id: 'chem-materials', zh: '化学与材料', en: 'Chemistry & Materials', main: '#2FB8A6', soft: '#D5F4EF', dark: '#127E71' },
  { id: 'life-science', zh: '生命科学', en: 'Life Science', main: '#6FBF4A', soft: '#E1F5D3', dark: '#3F7F22' },
  { id: 'math-chance', zh: '数学与概率', en: 'Math & Chance', main: '#FFB03A', soft: '#FFEFD1', dark: '#A85F00' },
];

const notes = (raw as Note[]).slice().sort((a, b) => b.date.localeCompare(a.date));

export function getAllNotes(): Note[] {
  return notes;
}

export function getNote(slug: string): Note | undefined {
  return notes.find((n) => n.slug === slug);
}

export function getCategory(id: string): Category {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function getStats() {
  return {
    count: notes.length,
    sources: notes.reduce((s, n) => s + n.sourceCount, 0),
  };
}

export function getCategories() {
  return CATEGORIES.map((c) => ({ ...c, count: notes.filter((n) => n.category === c.id).length }));
}

/** 从正文里取第一段中文纯文本，用于摘要与 meta description */
export function getExcerpt(note: Note, max = 88): string {
  const first = note.intro[0]?.zh || note.sections[0]?.pairs.find((p) => p.zh)?.zh || '';
  const plain = first
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > max ? `${plain.slice(0, max)}…` : plain;
}

export function getRelated(note: Note, limit = 3): Note[] {
  const others = notes.filter((n) => n.slug !== note.slug);
  const score = (n: Note) =>
    (n.category === note.category ? 10 : 0) + n.tags.filter((t) => note.tags.includes(t)).length * 3;
  return others
    .map((n) => ({ n, s: score(n), dist: Math.abs(new Date(n.date).getTime() - new Date(note.date).getTime()) }))
    .sort((a, b) => b.s - a.s || a.dist - b.dist)
    .slice(0, limit)
    .map((x) => x.n);
}

export function getAdjacent(note: Note): { prev?: Note; next?: Note } {
  const i = notes.findIndex((n) => n.slug === note.slug);
  return { prev: notes[i + 1], next: notes[i - 1] };
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${y} 年 ${m} 月 ${d} 日`;
}

export function formatDateEn(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[m - 1]} ${d}, ${y}`;
}
