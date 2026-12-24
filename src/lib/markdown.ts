// [INPUT]: 无外部依赖
// [OUTPUT]: 导出 inlineMd（行内 markdown → 安全 HTML）、plainText（去标记纯文本）
// [POS]: src/lib/ 的文本渲染层。先转义全部 HTML，再只还原粗体、斜体、链接、自动链接四种语法。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ESC[c]);
}

function safeUrl(u: string): boolean {
  return /^https?:\/\//i.test(u) || /^mailto:/i.test(u);
}

export function inlineMd(src: string): string {
  let s = escapeHtml(src);
  // 自动链接 &lt;https://…&gt;
  s = s.replace(/&lt;((?:https?:\/\/|mailto:)[^\s&]+)&gt;/g, (_, u) =>
    `<a class="text-link" href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`);
  // [文字](链接)
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, text, u) =>
    safeUrl(u) ? `<a class="text-link" href="${u}" target="_blank" rel="noopener noreferrer">${text}</a>` : m);
  // **粗体**
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // *斜体*
  s = s.replace(/(^|[^*])\*([^*\s][^*]*?)\*(?!\*)/g, '$1<em>$2</em>');
  return s;
}

export function plainText(src: string): string {
  return src
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/<([^>]+)>/g, '$1');
}
