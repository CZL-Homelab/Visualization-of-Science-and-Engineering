# 当前交接 / Current handoff

**2026-12-25 · Asia/Shanghai**　[变更记录 / Changelog](../CHANGELOG.md) · [协作约定 / Instructions](../AGENTS.md) · [构建与发布 / Contributing](../CONTRIBUTING.md)

## 版本与发布 / Revision and release

- 正式上游为 [CZL-Homelab/Visualization-of-Science-and-Engineering](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering)。`feat/lab-visuals-and-3d` 从 `main` 的 `c6009c1` 分出。上一次功能交付见 [PR #10](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/10) 和 [Pages 工作流修复后的部署](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/46915679983)。
- 用户授权检查、自动审核、PR、合并和发布到组织 GitHub Pages。只使用组织仓库，不改组织权限、保护规则或个人仓库。
- **已合并并上线**。[PR #11](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/11) 的最终提交 `9ed87ee` 通过作者侧自动复核和 15 项 GitHub 检查。合并提交 [`1a05d0f`](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/commit/1a05d0fe3ad2ff2d19686bb1a1af7a83adeedac1) 已由 [Pages 工作流](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/51726160872) 发布到[正式站点](https://czl-homelab.github.io/Visualization-of-Science-and-Engineering/)。
- 2026-12-25 04:43 UTC，JavaScript/TypeScript、Python 和 Actions 对该合并提交的 CodeQL 扫描结果均为 0。逐项核对[主分支告警](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/security/code-scanning?query=is%3Aopen+branch%3Amain)，原 `#1–#45` 均由 GitHub 标记为 `fixed`，无手动忽略。PR 首次扫描的 50 条告警单独统计，也已修复。
- 对照本地构建核验目录与五个实验室的目录地址、显式 `index.html` 及 24 项资源。36 个响应全部为 HTTP 200，内容逐字节一致。线上 Chrome 验证覆盖 1366 × 768 和 390 × 844 下的检索、主题、直达、实验操作和返回目录。五页均从线上加载后断网下载、重开两轮。

The user authorized checks, automated review, a PR, merge and deployment to organization Pages. PR #11 started at `c6009c1`. Its final head `9ed87ee` passed an author-side automated review and 15 GitHub checks. Pages published merge commit `1a05d0f`. Permissions and branch protection were unchanged.

As of 04:43 UTC on 2026-12-25, all three CodeQL analyses of the merge commit reported zero findings. GitHub marked each of the 45 original main-branch alerts as fixed, with no dismissals. The first PR scan counted 50 alerts separately, all fixed. The six directory URLs, their explicit `index.html` pages and 24 assets returned HTTP 200 and matched the local build byte for byte. Live Chrome checks covered search, themes, direct navigation, lab controls and return links at both viewport sizes above. Each live lab was then downloaded and reopened twice while offline.

## 实现 / Changes

| 提交 / Commit | 交接要点 / Notes |
| --- | --- |
| `7b5a929` | 公共顶栏、主题和实验台。淡化 B/C/G 与精馏 H 共用三维控制、标注与二维回退。压力不足时 RO 停止产水。 / Shared shell, model controls and fallback. RO outlets reflect pressure limits. |
| `7b55afa` | 六类电机剖切、轴向取景、部件隔离、同步镜头。 / Six motor cutaways, axial framing, isolation and paired cameras. |
| `35e0bc9` | 聚变偏滤器、人物比例、微观步骤、概念电站管路。 / Fusion divertor, scale figure, reaction stills and conceptual power loops. |
| `af1224c` | 股票五档深度与价格手柄、键盘操作、导入来源。 / Order book depth, OHLC handles, keyboard controls and import labels. |
| `853c470` | 首页环面结、检索、深链、实景预览、浏览器验证。 / Torus knots, search, direct routes, rendered previews and browser checks. |
| `d2f69ac` | 三维离线文件内嵌 Three.js 许可全文。 / Embedded license in standalone 3D labs. |
| `59d758d` | 电机无 WebGL 时的轴向图、双机工作点和 60° 换相边界。 / Axial fallback, paired readings and commutation boundaries. |
| `ff7479e` | 内嵌引擎用浏览器生成对象标识，文件名按文本显示，聚变以正文计时。 / Web Crypto for embedded UUIDs, text-only import messages and timing based on displayed text. |

## 验证与限制 / Verification and limits

- 从 `git archive` 导出的干净源码重建全部五份 HTML，逐字节核对已提交文件。通过 JS 语法、各项目 `tests/check*.cjs`、`scripts/check-theme.cjs`、`scripts/check-knot.cjs`、`scripts/check_site.py` 及 `scripts/check-browser.cjs`。五个实验室分别断网下载并重开两轮。股票与精馏另测带特殊字符的 CSV 文件名、导入切换、清除与报错。
- 本轮开发逐幕检查了电机 48 幕与 4 × 6 幕对比、股票 66 幕、海水淡化 29 幕、聚变 42 幕、精馏 79 幕。覆盖桌面、390px、深浅主题、手动接管、减少动态效果、目录往返和无 WebGL 回退。测试使用 Chrome 软件绘制与模拟视口，未覆盖实体手机、全部 GPU、其他浏览器或语音包。
- 对模型边界的说明保留在各项目 README。ITER 与概念电站分开。仿星器、流动和塔内件属于示意。精馏保留 Aspen Plus V15 对照数据与纯讲解模式。股票采用原有规则核对日期与模拟数据。

A clean archive rebuilt all five committed HTML files byte for byte. Syntax, all lab tests, shared theme, knot geometry, site and browser checks passed. Each offline download was reopened twice. Import tests cover literal CSV file names, switching data, clearing and error messages. Scene reviews during development covered the counts above, desktop and phone layouts, both themes, reduced motion, navigation and unavailable WebGL. Chrome software rendering and emulated viewports do not cover physical phones, every GPU, other browsers or installed voices.

Preserve the teaching limits in the lab READMEs. ITER is separate from the conceptual power plant. The stellarator, fluid paths and internals are illustrative. Keep Distillation's Aspen Plus V15 references and explanation-only format, and Stock's original rule date and simulated-data labels.

## 维护与复核 / Maintenance

- `site/projects.json` 生成首页和各 Lab 互链，清单或公共输入变化后重建受影响页面。精馏复用海水淡化的 `vendor/three.min.js` 和许可。按需运行 `node scripts/render-previews.cjs` 更新目录图。临时截图不发布。
- 本次发布无已知阻塞。后续开发从最新 `main` 开新分支。Pages 采用分开的 `build` 与 `deploy` 任务。只更新本交接和更新记录不会触发站点重新部署。

Rebuild all affected labs after registry or shared changes. Distillation embeds Desalination’s local Three.js and license. Regenerate previews only when needed. No known release blockers remain. Start new work from the latest `main`. Pages has separate build and deploy jobs. Changes limited to this handoff and the changelog do not trigger a redeployment.
