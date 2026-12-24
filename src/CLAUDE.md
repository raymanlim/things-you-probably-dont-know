module: src/
level: L2
parent: ../CLAUDE.md
members:
  layouts/BaseLayout.astro: 唯一页面布局，输出 head 元信息、语言偏好恢复脚本、顶栏、页脚与随机一条脚本
  components/SiteHeader.astro: 吸顶粘土胶囊顶栏，品牌、首页/关于导航、随机一条按钮
  components/SiteFooter.astro: 页脚粘土卡片，站名、作者 Codex 与站长 George 署名
  components/NoteCard.astro: 文章卡片，封面、栏目胶囊、日期、双语标题、阅读时长与出处数
  components/NoteBody.astro: 正文渲染器，导语、双语小节、pilot 有序列表、结语卡片，每段带 data-tts
  components/SourceList.astro: 来源书架，有序出处列表与 0 出处提示，锚点 id="sources"
  components/Toc.astro: 文章目录，variant 为 mobile 时横向 chips，为 desktop 时右侧吸顶列表
  pages/index.astro: 首页，Hero 统计、最新一条大卡、栏目筛选条、文章网格、随机入口
  pages/notes/[slug].astro: 文章动态路由，标题区、封面灯箱、语言切换与朗读工具栏、阅读进度、上下篇、相关推荐
  pages/about.astro: 关于页，网站自述、三位角色卡、出处承诺、加新文章三步（refresh → deploy → push）
  pages/404.astro: 404 页，提示语与回首页、随机一条按钮
  lib/notes.ts: 数据访问层，读取 notes.generated.json，导出类型 Note/Pair/Section/Source/Category 与查询、格式化函数
  lib/markdown.ts: 文本渲染层，导出 inlineMd（转义后还原粗体、斜体、链接、自动链接）与 plainText
  lib/reader.ts: 朗读模块，initReader 返回 { stop }，按可见段落切句入队 speechSynthesis，驱动朗读/暂停/停止与高亮
  styles/global.css: 全站样式，设计令牌、粘土组件类、html[data-lang] 语言显隐规则、响应式断点
  content/notes.generated.json: 导入产物，14 篇 Note 的归一化双语数据，由 npm run refresh 生成
protocol: 变更时更新此头部，然后检查 CLAUDE.md
