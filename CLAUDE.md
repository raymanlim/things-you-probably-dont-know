project: 你可能不知道的事 · Things You Probably Don't Know - 面向 12 岁站长 George 的中英双语冷知识科普站，粘土风，可朗读
stack: Astro 5.18.2 + Tailwind CSS 4.3.5 + TypeScript + Node 20 内容管线（zod 4.6.7 + sharp 0.34.5）+ Web Speech API
directory:
  scripts/: 内容管线与 Astro 启动包装（5 个文件：import-codex.mjs、check-content.mjs、lib.mjs、run-astro.mjs、overrides.json）
  src/: 站点源码（6 个子目录：components/、pages/、layouts/、lib/、styles/、content/）
  public/: 静态资源（covers/ 14 张封面、favicon.svg）
  reports/: 每次导入生成的 content-report.md
config:
  site.config.json: 内容源 vaultDir 与站点中英文名
  astro.config.mjs: 静态输出、Tailwind 插件、站点地址 site
  scripts/overrides.json: 每篇笔记的栏目、双语标题、标签与封面覆盖
  tsconfig.json: 继承 astro/tsconfigs/strict
  .claude/launch.json: 本地预览启动配置（端口 4321）
commands:
  npm run refresh: 从 Obsidian 重新导入 Codex 笔记并校验（import + check）
  npm run dev: 本地开发服务器 http://localhost:4321
  npm run build: 生成静态站点到 dist/
  npm run preview: 预览 dist/ 构建产物
modules:
  scripts/: scripts/CLAUDE.md
  src/: src/CLAUDE.md
