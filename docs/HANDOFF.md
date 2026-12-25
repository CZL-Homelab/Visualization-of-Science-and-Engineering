# 当前交接 / Current handoff

**2026-12-25 · Asia/Shanghai**　[变更记录 / Changelog](../CHANGELOG.md) · [协作约定 / Instructions](../AGENTS.md) · [构建与发布 / Contributing](../CONTRIBUTING.md)

## 首页三维橱窗 / Catalog showcase

- `feat/catalog-showcase` 从组织 `main` 的 `0aca12d` 分出，实现提交 `31925bb`。按用户要求保留首件环面结和展柜风格，之后每个实验室提供一件可旋转的三维展品，二维项目也选用代表性内容。默认每 5.5 秒横向切换。
- `site/projects.json` 提供顺序、双语展名和目标实验。`scripts/build_site.py` 将 `site/exhibits/<slug>.js` 内嵌到首页。保持 `knot` 为保留标识，新增项目参照[目录维护指南](../site/README.md)。股票橱窗直达 K 线模块 B，目录的五档深度链接仍指向模块 D。
- `site/showcase.js` 处理轮播、触控与键盘。`site/knot.js` 共用一个 WebGL 视口，`site/exhibit-mesh.js` 提供几何和 Canvas 后备绘制。手动选择与旋转后暂停，点击播放继续。减少动态效果时默认暂停且无位移。
- 本地已通过脚本语法、五个实验室重建及全部模型和封装检查、主题、站点、几何和 Chrome 测试。重建的五份实验室 HTML 与提交版本一致。另测 1366 和 390 像素视口下的完整轮播、手机滚动与旋转、五条直达路径、WebGL 丢失和恢复。在临时清单加入三个测试项目，验证九件展品的选中位置随窗口变化保持可见。检查使用 Chrome 软件渲染及模拟视口，未覆盖实体手机或全部显卡。
- **已合并并发布**。[PR #13](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/13) · [`633690e`](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/commit/633690eec95f2ec741c5f301ddae2607a92dad3c) · [GitHub Pages](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/51794870840) · [线上橱窗 / Live showcase](https://czl-homelab.github.io/Visualization-of-Science-and-Engineering/)。按授权完成自动复核，PR 最终版本 `c562f90` 通过 15 项检查。Pages 于 2026-12-25 13:50 UTC 发布合并提交，三类 CodeQL 扫描随后均为 0 条告警。
- 线上核对 36 个地址，全部返回 200，内容与本地生成文件逐字节一致。Chrome 在两种宽度下完整轮播一圈并回到环面结，五个展品链接均抵达预期实验。另测离屏暂停、触控、减少动态效果和 Firefox 无 WebGL 时六件展品的旋转、复位、主题与显示。无已知发布阻塞。下面的历史记录对应上次发布。

The `feat/catalog-showcase` branch starts at `0aca12d`. Commit `31925bb` retains the knot first and adds a rotatable miniature per project, including a 3D interpretation for 2D labs. The carousel slides every 5.5 seconds. Manual use pauses it and reduced motion starts paused without sliding. The registry supplies titles, order and links. The builder embeds the matching exhibit for each slug. The stock exhibit opens module B while the project card still points to D. Follow the [catalog guide](../site/README.md) when adding projects.

Local checks covered syntax, all five builds and lab tests, unchanged lab HTML, themes, routing, geometry and Chrome. Additional checks covered complete cycles at 1366 and 390 px, touch scrolling, rotation, all five destinations, WebGL loss and recovery and a temporary nine-exhibit registry. Chrome used software rendering and emulated screens. Physical mobile devices and other GPU configurations remain untested. PR #13 passed the authorized automated review and all 15 checks at `c562f90`. Pages published merge commit `633690e` at 13:50 UTC on 2026-12-25. All three CodeQL scans reported zero findings.

The 36 live URLs returned HTTP 200 and matched the build byte for byte. Live Chrome tests covered the full cycle back to the knot at both widths and all five destinations, touch, offscreen pausing and reduced motion. Firefox without WebGL verified rotation, reset, themes and rendering for all six exhibits. No release blockers remain. The historical results below apply to the previous release only.

## 上次发布 / Previous release

- 正式上游为 [CZL-Homelab/Visualization-of-Science-and-Engineering](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering)。`feat/lab-visuals-and-3d` 从 `main` 的 `c6009c1` 分出。上一次功能交付见 [PR #10](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/10) 和 [Pages 工作流修复后的部署](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/46915679983)。
- 用户授权检查、自动审核、PR、合并和发布到组织 GitHub Pages。只使用组织仓库，不改组织权限、保护规则或个人仓库。
- **已合并并上线**。[PR #11](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/11) 的最终提交 `9ed87ee` 通过作者侧自动复核和 15 项 GitHub 检查。合并提交 [`1a05d0f`](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/commit/1a05d0fe3ad2ff2d19686bb1a1af7a83adeedac1) 已由 [Pages 工作流](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/51726160872) 发布到[正式站点](https://czl-homelab.github.io/Visualization-of-Science-and-Engineering/)。
- 2026-12-25 04:43 UTC，JavaScript/TypeScript、Python 和 Actions 对该合并提交的 CodeQL 扫描结果均为 0。逐项核对[主分支告警](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/security/code-scanning?query=is%3Aopen+branch%3Amain)，原 `#1–#45` 均由 GitHub 标记为 `fixed`，无手动忽略。PR 首次扫描的 50 条告警单独统计，也已修复。
- 对照本地构建核验目录与五个实验室的目录地址、显式 `index.html` 及 24 项资源。36 个响应全部为 HTTP 200，内容逐字节一致。线上 Chrome 验证覆盖 1366 × 768 和 390 × 844 下的检索、主题、直达、实验操作和返回目录。五页均从线上加载后断网下载、重开两轮。

The user authorized checks, automated review, a PR, merge and deployment to organization Pages. PR #11 started at `c6009c1`. Its final head `9ed87ee` passed an author-side automated review and 15 GitHub checks. Pages published merge commit `1a05d0f`. Permissions and branch protection were unchanged.

As of 04:43 UTC on 2026-12-25, all three CodeQL analyses of the merge commit reported zero findings. GitHub marked each of the 45 original main-branch alerts as fixed, with no dismissals. The first PR scan counted 50 alerts separately, all fixed. The six directory URLs, their explicit `index.html` pages and 24 assets returned HTTP 200 and matched the local build byte for byte. Live Chrome checks covered search, themes, direct navigation, lab controls and return links at both viewport sizes above. Each live lab was then downloaded and reopened twice while offline.

## 维护与复核 / Maintenance

- `site/projects.json` 生成首页和各 Lab 互链，清单或公共输入变化后重建受影响页面。精馏复用海水淡化的 `vendor/three.min.js` 和许可。按需运行 `node scripts/render-previews.cjs` 更新目录图。临时截图不发布。
- 后续开发从最新 `main` 开新分支。Pages 采用分开的 `build` 与 `deploy` 任务。只更新本交接和更新记录不会触发站点重新部署。

Rebuild all affected labs after registry or shared changes. Distillation embeds Desalination’s local Three.js and license. Regenerate previews only when needed. Start new work from the latest `main`. Pages has separate build and deploy jobs. Changes limited to this handoff and the changelog do not trigger a redeployment.
