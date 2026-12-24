// [INPUT]: 依赖 astro 与 @tailwindcss/vite
// [OUTPUT]: 导出 Astro 配置：静态输出、Tailwind v4 插件、站点地址
// [POS]: 项目根配置。控制构建方式，不承载业务逻辑。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://tydkd.pages.dev',
  output: 'static',
  vite: { plugins: [tailwindcss()] },
});
