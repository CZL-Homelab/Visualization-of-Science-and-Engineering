# 项目目录 / Project directory

## 中文

`index.template.html`、`catalog.css` 和 `catalog.js` 生成目录布局、筛选和搜索。按 `/` 聚焦搜索框。`showcase.js` 管理 5.5 秒轮播、暂停、手动切换与旋转。`knot.js` 提供环面结和所有展品共用的视口。`exhibit-mesh.js` 构建几何体，并在 WebGL 2 不可用时用 Canvas 投影项目模型。`lab-header.html` 是目录与所有实验室的公共顶栏模板。

`projects.json` 同时驱动首页和各实验室页脚前的目录。新增实验室时请按以下步骤更新。

1. 提供 `Projects/<slug>/index.html`、双语 README 和 AGENTS、源码、构建与检查命令。保留现有路由和独立离线运行能力。
2. 按现有条目填写唯一的短横线 `slug`、`标题 · English` 格式的 `title`、`category`、`topic`、`description`、`english`、`summary`、`tags` 和 `metrics`。`keywords` 补充术语和缩写。`preview`、`previewAlt` 填写相对路径和替代文本。`highlight.label` 与 `highlight.anchor` 指向真实实验，锚点不含 `#`。
3. 每个项目都要有一个可旋转的三维展品。填写 `showcase.name` 和 `showcase.english`，再添加同名 `exhibits/<slug>.js`。橱窗默认沿用 `highlight.anchor`，展品对应其他实验时填写 `showcase.anchor`。例如股票展品直达 K 线模块 B，目录仍可进入五档深度模块 D。构建器固定首件为环面结，按清单顺序追加每个项目，自动生成数量和切换按钮。`knot` 是保留标识。
4. 更新 `scripts/shared_experience.py` 和 `assets/entry.js`，保留首次绘制前的主题初始化、`czl-lab-theme` 共享偏好、入场跳过与回放、减少动态效果和跟随系统。同步根文档、交接、CI 与 Pages 步骤。清单变更后重新构建所有实验室，使离线目录同步。
5. 在仓库根目录执行下方命令。`check_site.py` 会调用 `build_site.py`，将目录页、`assets/` 和各项目的单文件交付物放入被忽略的 `_site/`，并检查路径、图标、预览图和当前页标记。直接打开 `_site/index.html` 可验证相对链接。额外发布文件需显式扩展构建器。

## English

`index.template.html`, `catalog.css` and `catalog.js` define the directory, filters and search. Press `/` to focus the search field. `showcase.js` controls the 5.5-second carousel, pause, manual selection and rotation. `knot.js` supplies torus geometry and the shared viewport. `exhibit-mesh.js` builds the miniatures and provides the Canvas fallback alongside the knot wireframe. The catalog and all labs use `lab-header.html`.

Register each standalone `Projects/<slug>/index.html` in `projects.json`. Provide a unique kebab-case slug, a `中文 · English` title, category, topic, bilingual descriptions, short summary, tags, metrics, optional keywords, relative preview path and alt text. Point `highlight.label` and `highlight.anchor` at a working experiment, omitting the leading hash. The same registry supplies every lab directory.

Give each lab one rotatable 3D miniature. Set `showcase.name` and `showcase.english` and add the matching `exhibits/<slug>.js`. Set `showcase.anchor` only to override `highlight.anchor`. For example, the stock exhibit opens candlesticks in module B while the project card links to the order book in module D. The builder keeps the knot first, appends every project in registry order and generates the counter and selector. The slug `knot` is reserved.

Update the bilingual guides and handoff, shared experience configuration, entrance motif and CI/Pages jobs. Preserve the pre-paint theme, shared `czl-lab-theme` preference, skip/replay, system reset and reduced motion. Rebuild every lab after registry changes. The site check packages the catalog, assets and registered pages in ignored `_site/`, then checks links, previews, identity and directory markers. Open `_site/index.html` locally to try the routes. Extend the builder for extra runtime files.

## 展品接口 / Exhibit format

文件只含一个用括号包裹的函数表达式，末尾不加分号。使用随页提供的几何函数和配色，返回初始偏航角、俯仰角（弧度）。Y 向上，默认视角的 Z 正方向朝向观察者。按需生成模型，尺寸与中心自动适配视口。二维实验也要选取适合立体表达的元素。展品为教学示意，卷式膜加大了层间间隔，集水管孔位用深色标记，K 线使用模拟数据。

Each file contains a single parenthesized function expression without a trailing semicolon. Use the supplied geometry helpers and palette and return the initial yaw and pitch in radians. Y points up and positive Z faces the viewer at zero rotation. Meshes are built on demand and fitted to the viewport. For a 2D lab, choose an element that reads well in 3D. Models are illustrative. The membrane exaggerates layer spacing and uses dark insets for collector openings. Candlesticks use simulated data.

```js
(function spool({ cylinder, torus, colors }) {
  cylinder([0, -1, 0], [0, 1, 0], 0.65, colors.steel);
  for (const y of [-0.8, 0.8]) torus([0, y, 0], [0, 1, 0], 0.66, 0.08, colors.teal);
  return { yaw: -0.4, pitch: 0.35 };
})
```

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
