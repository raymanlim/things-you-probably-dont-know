project: 你可能不知道的事 · Things You Don't Know Daily（TYDKD）- 面向 12 岁站长 George 的中英双语冷知识科普站，粘土风，可朗读
stack: Astro 5.18.2 + Tailwind CSS 4.3.5 + TypeScript + Node 20 内容管线（zod 4.6.7 + sharp 0.34.5）+ Web Speech API + Cloudflare Workers（@astrojs/cloudflare 12 + wrangler 4.177.0）
directory:
  scripts/: 内容管线与 Astro 启动包装（5 个文件：import-codex.mjs、check-content.mjs、lib.mjs、run-astro.mjs、overrides.json）
  src/: 站点源码（6 个子目录：components/、pages/、layouts/、lib/、styles/、content/）
  public/: 静态资源（covers/ 14 张封面、favicon.svg、.assetsignore）
  reports/: 每次导入生成的 content-report.md
config:
  site.config.json: 内容源 vaultDir 与站点中英文名
  astro.config.mjs: 静态输出、Tailwind 插件、Cloudflare 适配器、站点地址 site
  wrangler.jsonc: Cloudflare Worker 名 tydkd、自定义域名 tydkd.raymanlim.us.ci、静态资源目录 dist/
  scripts/overrides.json: 每篇笔记的栏目、双语标题、标签与封面覆盖
  tsconfig.json: 继承 astro/tsconfigs/strict
  .claude/launch.json: 本地预览启动配置（端口 4321）
commands:
  npm run refresh: 从 Obsidian 重新导入 Codex 笔记并校验（import + check）
  npm run dev: 本地开发服务器 http://localhost:4321
  npm run build: 生成静态站点与 Worker 到 dist/
  npm run preview: 构建后用 wrangler dev 本地预览
  npm run deploy: 构建并部署到 Cloudflare Workers（线上 https://tydkd.raymanlim.us.ci）
modules:
  scripts/: scripts/CLAUDE.md
  src/: src/CLAUDE.md
