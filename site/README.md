# 项目目录 / Project directory

## 中文

`index.template.html`、`catalog.css` 和 `catalog.js` 生成目录布局、筛选和搜索。按 `/` 聚焦搜索框。`knot.js` 用参数曲线生成可旋转的三维环面结，WebGL 2 不可用时改用二维投影。`lab-header.html` 是目录与所有实验室的公共顶栏模板。

`projects.json` 同时驱动首页和各实验室页脚前的目录。新增实验室时请按以下步骤更新。

1. 提供 `Projects/<slug>/index.html`、双语 README 和 AGENTS、源码、构建与检查命令。保留现有路由和独立离线运行能力。
2. 按现有条目填写唯一的短横线 `slug`、`标题 · English` 格式的 `title`、`category`、`topic`、`description`、`english`、`summary`、`tags` 和 `metrics`。`keywords` 补充术语和缩写。`preview`、`previewAlt` 填写相对路径和替代文本。`highlight.label` 与 `highlight.anchor` 指向真实实验，锚点不含 `#`。
3. 更新 `scripts/shared_experience.py` 和 `assets/entry.js`，保留首次绘制前的主题初始化、`czl-lab-theme` 共享偏好、入场跳过与回放、减少动态效果和跟随系统。同步根文档、交接、CI 与 Pages 步骤。清单变更后重新构建所有实验室，使离线目录同步。
4. 在仓库根目录执行下方命令。`check_site.py` 会调用 `build_site.py`，将目录页、`assets/` 和各项目的单文件交付物放入被忽略的 `_site/`，并检查路径、图标、预览图和当前页标记。直接打开 `_site/index.html` 可验证相对链接。额外发布文件需显式扩展构建器。

## English

`index.template.html`, `catalog.css` and `catalog.js` define the directory, filters and search. Press `/` to focus the search field. `knot.js` builds interactive torus knots with a projected wireframe fallback when WebGL 2 is unavailable. The catalog and all labs use `lab-header.html`.

Register each standalone `Projects/<slug>/index.html` in `projects.json`. Provide a unique kebab-case slug, a `中文 · English` title, category, topic, bilingual descriptions, short summary, tags, metrics, optional keywords, relative preview path and alt text. Point `highlight.label` and `highlight.anchor` at a working experiment, omitting the leading hash. The same registry supplies every lab directory.

Update the bilingual guides and handoff, shared experience configuration, entrance motif and CI/Pages jobs. Preserve the pre-paint theme, shared `czl-lab-theme` preference, skip/replay, system reset and reduced motion. Rebuild every lab after registry changes. The site check packages the catalog, assets and registered pages in ignored `_site/`, then checks links, previews, identity and directory markers. Open `_site/index.html` locally to try the routes. Extend the builder for extra runtime files.

## 构建与检查 / Build and check

```sh
for file in Projects/*/build.py; do python3 "$file" || exit 1; done
python3 scripts/check_site.py
node scripts/check-theme.cjs
node scripts/check-knot.cjs
node scripts/check-browser.cjs
```

浏览器检查和可选的 `node scripts/render-previews.cjs` 使用本机 Chrome 或 Chromium，可用环境变量 `CHROME` 指定可执行文件。需要更新预览时，在构建后运行导出脚本，目检 `assets/<slug>.webp`，再运行站点检查和浏览器检查。显卡、字体与浏览器版本可能影响画面，常规构建沿用已提交的预览。

The browser check and optional `node scripts/render-previews.cjs` use a local Chrome or Chromium executable. Set `CHROME` to override the default. To refresh previews, run the exporter after the site build, inspect `assets/<slug>.webp`, then repeat the site and browser checks. Normal builds use committed previews because fonts, drivers and browser versions affect rendering.
