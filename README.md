# 你可能不知道的事 · Things You Probably Don't Know

George 的第一个 AI 项目。一个粘土风、中英双语、可以朗读的冷知识科普网站。
每篇文章由 AI 助手 Codex 撰写，每一条都附出处。

- 线上地址：https://tydkd.raymanlim.us.ci
- 代码仓库：https://github.com/raymanlim/things-you-probably-dont-know

## 加一篇新文章（3 步）

1. **写**：让 Codex 在 Obsidian 的 `I don't know` 文件夹里写一篇新笔记。笔记开头要写 `author: Codex`（或 `generated_by: Codex`）。
2. **导入**：如果这篇是新栏目或新标题，先在 `scripts/overrides.json` 里加一条（按日期 `YYYY-MM-DD` 写 `category`、`titleZh`、`titleEn`、`tags`）。然后在项目文件夹里运行：

   ```powershell
   npm run refresh
   ```

   终端出现「全部通过」就说明导入成功。想看效果再运行 `npm run dev`，打开 http://localhost:4321 。
3. **发布**：先发布到 Cloudflare，再把代码推送到 GitHub 备份。

   ```powershell
   npm run deploy
   git add -A
   git commit -m "新文章：标题"
   git push
   ```

   `npm run deploy` 会先构建网站，再上传到 Cloudflare Workers，几十秒后 https://tydkd.raymanlim.us.ci 就更新了。

## 栏目（category）可选值

| 值 | 中文 | English |
| --- | --- | --- |
| `space-physics` | 天文与物理 | Space & Physics |
| `body-senses` | 身体与感官 | Body & Senses |
| `mind-psych` | 大脑与心理 | Mind & Psychology |
| `chem-materials` | 化学与材料 | Chemistry & Materials |
| `life-science` | 生命科学 | Life Science |
| `math-chance` | 数学与概率 | Math & Chance |

## 常用命令

| 命令 | 作用 |
| --- | --- |
| `npm run refresh` | 从 Obsidian 导入 Codex 笔记并检查（= `import` + `check`） |
| `npm run import` | 只导入 |
| `npm run check` | 只检查 |
| `npm run dev` | 本地开发，改代码自动刷新 |
| `npm run build` | 生成可发布的网站到 `dist/` |
| `npm run deploy` | 构建并发布到 Cloudflare（线上网站更新） |
| `npm run preview` | 构建后在本地用 Cloudflare 环境预览 |

## 文件夹地图

- `scripts/` — 把 Obsidian 笔记变成网站数据的脚本。`import-codex.mjs` 负责导入，`check-content.mjs` 负责检查。
- `src/` — 网站源码。`pages/` 是页面，`components/` 是积木，`lib/` 是数据和朗读逻辑，`styles/global.css` 是粘土风样式。
- `public/` — 封面图和网站图标。
- `reports/content-report.md` — 每次导入后生成的报告，告诉你收了哪些、跳过了哪些。
- `site.config.json` — Obsidian 文件夹路径和网站名字。
- `wrangler.jsonc` — Cloudflare 部署配置：项目名 `tydkd`、自定义域名 `tydkd.raymanlim.us.ci`、静态资源目录 `dist/`。

## 常见问题

**为什么新文章没出现？**
打开 `reports/content-report.md` 看「跳过」列表。最常见的原因是笔记里没有 `author: Codex`，或者新栏目没在 `scripts/overrides.json` 里登记。

**朗读按钮点了没声音？**
朗读用的是浏览器自带的语音。电脑或手机需要装过中文/英文语音包；切换浏览器（推荐 Chrome 或 Edge）通常就能听到。

**英文模式听不到英文朗读？**
如果系统没有英文语音，浏览器会用默认语音读英文，听起来会有点怪。在系统设置里添加 English 语音即可。

**封面图很大怎么办？**
不用管。导入脚本会自动把它压成 WebP，并保证不超过 300KB。

**怎么改网站风格？**
所有颜色和粘土效果都在 `src/styles/global.css` 顶部的 `@theme` 里。改一个颜色变量，全站一起变。
