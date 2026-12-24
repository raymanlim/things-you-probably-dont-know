// [INPUT]: 依赖 astro、@tailwindcss/vite 与 @astrojs/cloudflare
// [OUTPUT]: 导出 Astro 配置：静态输出、Tailwind v4 插件、Cloudflare 适配器、站点地址 https://tydkd.raymanlim.us.ci
// [POS]: 项目根配置。控制构建方式，不承载业务逻辑；构建产物 dist/ 由根目录 wrangler.jsonc 部署到 Cloudflare Workers。
// [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import cloudflare from '@astrojs/cloudflare';

export default defineConfig({
  site: 'https://tydkd.raymanlim.us.ci',
  output: 'static',
  vite: { plugins: [tailwindcss()] },
  adapter: cloudflare(),
});
