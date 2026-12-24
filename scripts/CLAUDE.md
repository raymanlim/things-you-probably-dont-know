module: scripts/
level: L2
parent: ../CLAUDE.md
members:
  import-codex.mjs: 内容管线入口，扫描 vaultDir 根目录 *.md，只收 Codex 作者笔记，归一化 standard 与 pilot 两种结构为 Note JSON，压缩封面为 WebP，写 reports/content-report.md
  check-content.mjs: 发布前校验，核对 JSON 可解析、日期 slug 唯一、栏目合法、标题非空、小节非空、封面存在且 ≤300KB、出处计数一致
  lib.mjs: 共享常量与纯函数，导出 ROOT、CATEGORIES、CATEGORY_IDS、readJson、parseFrontmatterLite、isCodexAuthor、hanCount、hanRatio、isItalicLine、splitHeading、findCover
  run-astro.mjs: Astro CLI 包装器，设置 ASTRO_TELEMETRY_DISABLED=1 后启动 dev/build/preview 并透传退出码
  overrides.json: 以日期 slug 为键的人工覆盖表，提供 category、titleZh、titleEn、tags 与可选 cover
protocol: 变更时更新此头部，然后检查 CLAUDE.md
