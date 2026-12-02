# 当前交接 / Current handoff

核对日期 / Checked: **2026-12-02（Asia/Shanghai）**。此文件是可更新的当前状态摘要；历史功能变更见 [CHANGELOG](../CHANGELOG.md)，长期协作规则见 [AGENTS](../AGENTS.md)，构建与提交流程见 [CONTRIBUTING](../CONTRIBUTING.md)。后续交付应替换过时状态，不累积聊天全文。

## 分支与发布状态 / Branch and release

- 唯一正式上游：`CZL-Homelab/Visualization-of-Science-and-Engineering`；经用户授权，`feat/add-distillation-lab`（合入 `upstream/main` 后的 `1bc960d`）已于 2026-12-02 合并入组织 `main`（合并提交 `9e1133c`，[PR #10](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/pull/10) 自动标记为已合并）。
- Pages 工作流修复与部署：`9e1133c` 首次触发的 Pages 运行（`46914684280`）与此前 `78fc5b3` 的运行（`44597317420`）同样在 `deploy-pages@v4` 报 `No artifacts named "github-pages" were found`。提交 `b4cf4c2` 将 `.github/workflows/pages.yml` 拆分为 `build` 与 `deploy`（`needs: build`）双 job 并升级为 Node 24 官方动作（`configure-pages@v6`、`upload-pages-artifact@v5` 含 `include-hidden-files: true`、`deploy-pages@v5`）。
- CI 与部署结果（针对 `b4cf4c2`）：[Pages 工作流](https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/actions/runs/46915679983) 的 `build` 与 `deploy` 两个 job 均于 2026-12-02 15:32 UTC 成功；五个实验室 CI（Motor `46915679970`、Stock Market `46915680191`、Desalination `46915680426`、Fusion `46915679985`、Distillation `46915679990`）全部通过。
- **线上核对限制**：从本机终端直连 `https://czl-homelab.github.io/Visualization-of-Science-and-Engineering/` 及各实验室路由均超时，本次未能完成 `github.io` 域名侧的 HTTP 内容抓取与真实浏览器交互验收，需在可访问 `github.io` 的浏览器环境复核。
- 本地工作区当前在 `main`；历史已合并分支（`feat/fusion-lab`、`improve/desalination-3d`、`feat/fusion-stellarator`、`feat/add-distillation-lab`）不要继续开发。未修改组织权限或分支保护。

The canonical upstream is `CZL-Homelab/Visualization-of-Science-and-Engineering`. With the user's authorization, `feat/add-distillation-lab` (`1bc960d`) was merged into organization `main` on 2026-12-02 as `9e1133c` (automatically marking PR #10 as merged). The initial Pages run (`46914684280`) hit the same `No artifacts named "github-pages" were found` error seen on `78fc5b3` (`44597317420`). Commit `b4cf4c2` split `.github/workflows/pages.yml` into `build` and `deploy` (`needs: build`) jobs and upgraded the Pages actions to Node 24 (`configure-pages@v6`, `upload-pages-artifact@v5` with `include-hidden-files: true`, `deploy-pages@v5`). On `b4cf4c2`, Pages workflow run `46915679983` (`build` and `deploy`) and all five lab CI workflows succeeded. Limit: direct HTTP requests to `czl-homelab.github.io` timed out from the local terminal network, so live URL and real-browser verification of the published five-lab site remain open. The local tree is on `main`; merged branches including `feat/add-distillation-lab` should not be developed further. Organization permissions and branch protection were not modified.

## 精馏实验室 / Distillation Lab

- `Projects/distillation-lab`：10 个模块、79 幕讲解、9 组同步对比，单文件离线。热力学集中在 `src/thermo.js`（Antoine、Raoult / NRTL / van Laar、泡点、闪蒸、Rayleigh、McCabe–Thiele、Rmin、FUG、间歇、水蒸气蒸馏、TBP、操作型逐级计算）。
- `src/aspen.js` 收录用户用 Aspen Plus V15（中文界面，NRTL，APV150）导出的数据：10 组 NRTL 二元参数、乙醇–水 20/101.325/500/1000 kPa T–x–y（含 γ）、苯–甲苯 16 级 RadFrac 基准塔（第 8 级进料、R 1.9、D/F 0.45、IDEAL）。用户已确认 `ETHYL-01` 为乙二醇、RadFrac 使用 IDEAL。对照结果：γ 相对误差 < 1e-5，泡点 ≤ 0.21 °C，|Δy| ≤ 0.0024，恒沸组成 < 0.008；RadFrac 逐级组成 ≤ 0.025、温度 ≤ 0.6 °C，再沸蒸汽 Aspen 123.5 vs 恒摩尔流 130.5 kmol/h。
- 已知边界：乙醇–水在约 9 kPa 以下恒沸点消失不能保证再现；萃取精馏假定萃取段溶剂分数恒定；非均相共沸只画流程；原油 TBP、成本曲线、塔板操作窗口为示意。
- 接入：`site/projects.json` 与 `assets/distillation-preview.svg`；`scripts/shared_experience.py` 配置 `distillation-lab`（事件 `distl:theme`），`assets/entry.js` 增加精馏塔入场图形；其余四个 Lab 的目录加第五张卡片并重建；新增 `.github/workflows/distillation-lab.yml`，`pages.yml` 增加构建步骤。
- 验证（2026-12-02 合入 `upstream/main` 后本机复验）：五个 Lab 全部重建核对；`scripts/check-theme.cjs`、公共与各项目 JS 语法、Motor/Stock/Desalination/Fusion 原有检查、精馏 40 项热力学 + 12 项封装检查、`scripts/check_site.py`、`git diff --check` 通过。本次合并只涉及文档与目录元数据，未改各 Lab 运行代码，因此未重跑无头 Chrome UI 检查；此前 `649e2ac` 的无头 Chrome 检查覆盖了精馏入场、主题切换/恢复系统、目录页与五个 Lab 在深浅主题与 1440/390px 下的五卡片目录与随机操作压力测试（0 问题）。其他四个 Lab 未重测模型交互；未在真实 GPU、其他浏览器或触屏设备上检查。
- 用户决定：本项目为纯科普，不要测验和提问。已删除 10 个模块的全部自测题（31 道）、页面“理解检验”区块与相关样式，5 处设问式标题/提示改为陈述句；`check-build.cjs` 改为检查不含 quiz（12 项）。
- 用户决定：去掉左侧“学习进度”及模块完成标记（不再写 `dl.progress.v1`）；模块 A 扩为 13 幕讲透泡点、露点与相对挥发度（泡点/露点/加热全过程三种观察、加热温度滑块、连结线与杠杆规则、K 值、α 随组成视图、N_min）；连结线计算放在 `thermo.js` 的 `tieLine`，热力学检查增至 40 项。用户明确不再调整课程顺序，其余意见不做。

`Projects/distillation-lab` adds ten modules, 79 scenes and nine synchronized comparisons, all offline, with thermodynamics in `src/thermo.js`. `src/aspen.js` bundles the user's Aspen Plus V15 exports (ten NRTL sets, ethanol–water T–x–y at four pressures with γ, a 16-stage benzene–toluene RadFrac column, IDEAL); the user confirmed `ETHYL-01` is ethylene glycol and that RadFrac used IDEAL. The page matches Aspen's γ within 1e-5, bubble points within 0.21 °C, azeotropes within 0.008 and the RadFrac profile within 0.025 in x and 0.6 °C. Limits: the disappearance of the ethanol–water azeotrope below about 9 kPa is not guaranteed, extractive distillation assumes a constant solvent fraction, heterogeneous azeotropic distillation is a flowsheet only, and crude TBP, cost and tray-window curves are illustrative. Integration covers the registry, preview, shared entrance motif, a fifth directory card in the other labs, a new CI workflow and a Pages step. Local checks after merging `upstream/main` on 2026-12-02: all five lab builds checked; shared theme test, script syntax, existing Motor/Stock/Desalination/Fusion checks, 40 distillation thermodynamic checks plus 12 packaging checks, `scripts/check_site.py` and `git diff --check` pass. Because this merge only touched documentation and catalog metadata without altering lab runtime code, headless Chrome UI checks were not rerun; prior headless Chrome coverage on `649e2ac` checked the distillation entrance, theme persistence/reset, five directory cards in both themes at 1440/390 px and a random stress run with zero issues. The other labs' model interactions, real GPUs, other browsers and touch devices were not checked. The user wants a pure popular-science lab without tests or questions: all 31 module quiz questions, the page's check section and its styles are removed, five question-style titles/guides now read as statements, and `check-build.cjs` (12 checks) rejects quiz data. The learning-progress box and module completion marks are removed. Module A now has 13 scenes on bubble and dew points and relative volatility (bubble / dew / full-heating views, a heating-temperature slider, tie lines and the lever rule, K-values, an α-versus-composition view and N_min); the tie line lives in `thermo.js` as `tieLine`, and the thermodynamic checks grow to 40. The user decided not to reorder the course.

## 文档幕数修正 / Scene-count fix (2026-11-19)

- 经用户授权以 hotfix 直接推送 `main`（无 PR）：海水淡化 25 → 29 幕（根 README、项目 README、`site/projects.json`），根 README 英文段 Fusion 41 → 42 幕；CHANGELOG 加未发布条目。只改文档与目录元数据，未改运行代码，因此只跑了 `git diff --check` 与 JSON 解析。
- 核对方法：各模块 `scenes` 中 `guide:` 与 `patch:` 计数一致（4+4+5+4+4+4+4），加载模块定义复核 6 个模块合计 25、f-energy 4。用户决定：文档类 hotfix 统一直接推送 `main`。

A hotfix pushed directly to `main` with the user's authorization (no PR) corrects Desalination from 25 to 29 scenes in the root README, project README and `site/projects.json`, and Fusion from 41 to 42 in the root README's English paragraph, with an Unreleased CHANGELOG entry. Documentation and catalog metadata only; runtime code is unchanged, so only `git diff --check` and a JSON parse were run. Counts were taken from matching `guide:`/`patch:` fields per module and confirmed by loading the module definitions. The user decided that documentation hotfixes go straight to `main`.

## 双语事实补齐 / Bilingual fact parity (2026-11-19)

- 以 hotfix 直接推送 `main`：补齐只在一种语言出现的事实（各 Lab 幕数、390px、600px 回顶按钮、直接推送 main 的发布条件、海水淡化核对日期与 23 项测试），并为 `Projects/stock-market-lab/AGENTS.md` 补全中文。只改文档；运行了 `git diff --check` 与 `scripts/check_site.py`。

A hotfix pushed to `main` adds facts that appeared in only one language (lab scene counts, the 390px width, the 600px back-to-top threshold, the direct-push publishing condition, the Desalination check date and its 23 tests) and a full Chinese section for `Projects/stock-market-lab/AGENTS.md`. Documentation only; `git diff --check` and `scripts/check_site.py` were run.

## 仿星器 / Stellarator (Fusion Lab b6)

- 状态：随 PR #9 合并并已上线（见上）；2026-11-16 线上内容级核对确认该幕已在页面中，浏览器交互仍未实测。
- 第 02 章新增 b6「另一种拧法：仿星器」，全课 42 幕。新增 `src/stellarator.js`（磁面、磁力线、50 + 20 个线圈、标注锚点）和 `stellarator` 仪器面板（ι 滑块、线圈剖开/全部/隐藏、托卡马克对照表、W7-X 数字）。`app.js` 的舞台从“微观 / 装置”两套扩展为三套，切换时淡入淡出。
- 物理放在 `core.js`：旋转椭圆磁面、螺旋磁轴、磁力线角度；`check-physics.cjs` 增至 44 项，新增场周期性、仿星器对称性、磁力线平均旋转变换三类不变量。
- Wendelstein 7-X 的数字于 2026-11-13 对照 IPP 官方页面核对：50 个非平面 + 20 个平面线圈、5 个模块、大半径 5.5 m、小半径 0.53 m、30 m³、3 T；2025 年 OP 2.3 的 1.8 GJ / 360 s 与三重积高值维持 43 s。IPP 页面上没有查到 ι 的取值范围和超导材料，所以页面没有写这两项，滑块范围标为示意值。2025 年 6 月之后的新纪录没有核对。
- 明确的简化：磁面与线圈是示意几何，只借用 W7-X 的线圈和模块数量；小半径放大约 1.7 倍；正面扇区的线圈默认剖开。页面的角标、幕内说明、仪器注释、模型边界和 README 都写了这一点。
- 验证（本机，针对本分支的构建）：Fusion 构建、44 项物理检查、封装检查、全部 `src/*.js` 语法、`scripts/check-theme.cjs`、`scripts/check_site.py`、`git diff --check` 通过。无头 Chrome（软件 WebGL）按真实时间驱动检查了 b5 → b6 → c1 → b6 的转场、深浅主题、桌面与 390px（无横向溢出）、三种线圈显示及对应标注、ι 滑块接管自动讲解、暂停动效后时钟停止、减少动态效果下默认暂停，无脚本错误。没有在真实 GPU、其他浏览器或触屏设备上检查；其余三个 Lab 的运行代码没有改动，没有重测。

Status: merged and live via PR #9 (see above); the 2026-11-16 live check confirmed the scene on the published page at content level, while browser interaction remains untested. Scene b6 adds a stellarator to chapter 02 (42 scenes). `src/stellarator.js` builds the surfaces, field lines, 50 + 20 coils and label anchors; a `stellarator` instrument offers the ι slider, cut / all / hidden coils, a tokamak comparison and W7-X figures. `app.js` now switches between three stage worlds with a fade. The schematic surface lives in `core.js`, and the physics checks grow to 44 with field periodicity, stellarator symmetry and mean field-line winding. W7-X figures were checked against IPP pages on 2026-11-13; the ι range and superconductor were not found there and are therefore not stated, and results after June 2025 were not checked. Surfaces and coils are schematic, the minor radius is drawn about 1.7× too large and the front coils are cut away by default; the page and documentation say so. Local checks on this branch passed: build, 44 physics checks, packaging, syntax, shared theme, site check and whitespace. Headless Chrome with software WebGL, driven in real time, covered the b5 → b6 → c1 → b6 transitions, both themes, desktop and 390px without overflow, the three coil views and their labels, slider takeover, pause and reduced motion, with no script errors. Real GPUs, other browsers and touch devices were not checked, and the other three labs were not retested because their runtime code is unchanged.

## 本轮共享体验 / Current shared experience

- 用户选择：默认“跟随系统，记住手动选择”，不按本地白天/夜晚时钟强制切换。
- Logo 简化为灰白等轴测框架与前后蓝色轨道，保留少量青/铜色点缀，16–32px 调整次要细节和线宽。
- 目录与四个 Lab 都有独立学科图形的入场，约 1.6 秒结束，支持立即跳过/顶栏回放；锚点直达、用户操作、隐藏页面及减少动态效果遵循公共规则。重型初始化后再开始计时，不影响实际模型或讲解。
- assets/theme.js 统一首次绘制前及运行时主题：实时系统跟随、手动持久化、同源同步、旧键迁移、存储禁用回退；页脚可恢复系统模式。Motor 通过挂接回调更新引擎，图表/聚变继续使用原有主题事件。
- assets/entry.js 与 entry.css 维护入场和公共控件；scripts/shared_experience.py 内嵌到所有页面。离线快照重开清理旧节点/按钮。手机 Motor 标题与目录 GitHub 链接保持单行，窄屏下载按钮保留可读名称。
- README、各项目 README/AGENTS、资源与站点/贡献指南已同步；共享主题测试加入 CI 与 Pages，站点检查核对内嵌 Logo 和入场身份。

The user chose system defaults with remembered manual overrides, not clock-based day/night rules. This round refines the logo and unifies finite subject-specific entrances, immediate skip/replay, deep links, reduced motion and cleanup. Shared theme.js handles first paint, live system changes, persistence, same-origin sync, migration, storage denial and footer automatic reset; existing engine/chart theme hooks remain connected. Shared entry.js/CSS are embedded by scripts/shared_experience.py. Download snapshots avoid duplicate controls and compact headers retain readable labels. Related READMEs, AGENTS and guides are updated; CI/Pages run the shared theme tests and site checks verify embedded identity.

## 已完成 / Completed

- 五个 Lab：Motor、Stock Market、Desalination、Fusion，以及本分支新增的 Distillation。项目清单、各 Lab 目录、路由和 CI/Pages 构建已整合。
- 海水淡化 B/C/G 默认 3D：卷绕膜片与独立集水管、进水/产水/浓水水路、整厂连通管线和扩散器；增加标注、读数、暂停、缩放、复位、剖切及键盘操作。
- 修正盐水侧压力、平衡显示及自动讲解只改控件外观的问题。减少动态效果默认暂停；WebGL 不可用时可切回 2D；模块销毁释放 GPU 资源。模型为教学示意，不计算工程尺寸、排海羽流或环评。
- 文档跟进：将代码、说明、指南、AGENTS 自身和交接同步纳入交付要求；补齐四 Lab 的中英文 README、目录树、构建/测试/发布指南和 PR 模板；补充海水淡化专用 AGENTS。

The branch integrates Motor, Stock Market, Desalination and Fusion Labs. Desalination's B/C/G scenes now expose annotated, pausable 3D models, separate RO flow paths and connected plant pipes. Pressure-side and lesson-state synchronization issues are corrected; reduced motion, offline use, 2D fallback and GPU disposal are retained. Geometry remains educational. Documentation follow-up makes README, guides, AGENTS, changelog and handoff maintenance part of delivery and corrects the four-lab guidance in both languages.

## 验证与限制 / Validation and limits

实现提交 `d3cda84` 已执行：

- 四个项目构建、全部源码语法、各自模型与离线封装检查通过；海水淡化含 23 项物理检查及 `check-scenes.cjs` 的讲解到 3D 状态联动检查。
- `scripts/check_site.py` 和 `git diff --check` 通过；四个 Lab 能打开，目录覆盖清单全部项目并正确标记当前页。
- 海水淡化 B/C/G 的深浅主题、桌面与 390px 共 12 组浏览器视图检查；验证暂停/播放、键盘/复位、2D/3D 切换、渗透方向与低压停产、`file://`、WebGL 禁用回退、资源释放，无脚本错误和横向溢出。使用无头 Chrome 软件 WebGL；未验证所有物理设备/GPU、系统语音或生产页面的新版本。
- 该实现提交的 GitHub 四个 Lab × Windows/Linux 共 8 项检查全部通过。

文档提交 `f2ed31a` 已核对 21 份 Markdown 的 78 个本地链接、项目清单、命令/路径及 `git diff --check`；该提交不改变运行代码。

本轮共享体验的验证与限制（本机检查，提交号见 PR 最新 head）：

- 四个 Lab 已重新构建，公共主题行为测试、公共/项目 JS 语法及现有模型/封装检查通过；站点检查核对全部路由、目录及内嵌标识。
- 浏览器已检查目录和四个 Lab 的深浅主题、入场跳过/回放/自动结束、运行中减少动态效果；检查 390px 无横向溢出；深链、系统实时切换、跨页主题同步、存储禁用、离线快照重开无重复控件均通过。最新输入处理额外检查点击、滚轮和键盘立即跳过，不误触遮挡下的控件。最终提交的 CI 以 PR 最新 head 为准，不能沿用旧提交结果。
- 所有可视验收使用本机无头 Chrome，三维为软件 WebGL；未宣称覆盖全部浏览器、GPU 或系统语音。

Implementation commit `d3cda84` passed all four builds, source syntax and applicable model/packaging tests, site checks and eight GitHub Windows/Linux jobs. Desalination additionally passed 23 physics checks and lesson-to-3D regression checks. Browser checks covered B/C/G in two themes at desktop/390px, pause/play, keyboard/reset, 2D switching, pressure/direction changes, offline file use, disabled-WebGL fallback and GPU disposal. These used headless Chrome with software WebGL, not every hardware/GPU or system speech environment; unreleased production content was not tested.

Documentation commit f2ed31a checked 78 local links across 21 Markdown files, registry/command/path consistency and whitespace without runtime changes. This shared-experience round rebuilds all labs and runs shared theme, syntax, model/packaging and site checks. Browser coverage includes catalog/all labs in both themes, entrance skip/replay/end and runtime reduced motion; 390px headers have no horizontal overflow, and deep links, live/cross-tab themes, blocked storage and reopened offline snapshots pass. Final input checks cover immediate pointer/wheel/keyboard dismissal without activating hidden controls. Verification uses headless Chrome/software WebGL, not every browser/GPU or system speech setup. Consult the latest PR head for current CI results.

## 下一步 / Next steps

1. 在可访问 `czl-homelab.github.io` 的真实浏览器中完成五实验室线上验收：打开根目录与五个 Lab（含 `/distillation-lab/`），确认首页列出 5 张卡片（海水淡化 29 幕、聚变 42 幕、精馏 79 幕），并检查深浅主题切换、海水淡化 B/C/G 3D、Fusion Lab b5 → b6 → c1 与仿星器交互、精馏实验室入场/相图/塔计算交互及 390px 窄屏。
2. 下一位维护者开始新工作前重新核对远端、分支、账号和部署，本快照不是实时监控。已合并分支（`feat/fusion-lab`/PR #7、`improve/desalination-3d`/PR #8、`feat/fusion-stellarator`/PR #9、`feat/add-distillation-lab`/PR #10）不要继续开发。
3. 新的用户可见改动产生时，在 `CHANGELOG.md` 顶部增加新的 Unreleased 条目；本次 2026-12-02 与 2026-11-19 两条已随 Pages run `46915679983` 部署完成整理为已发布。

Next steps: in a real browser with access to `czl-homelab.github.io`, perform live acceptance across the catalog and all five labs (including `/distillation-lab/`): confirm five catalog cards (Desalination 29 scenes, Fusion 42, Distillation 79), theme switching, Desalination B/C/G 3D, Fusion b5 → b6 → c1 and stellarator controls, Distillation entrance/plots/column interactions, and 390px layouts. Recheck remote, branches, account and deployment when resuming; merged branches (`feat/fusion-lab`/PR #7, `improve/desalination-3d`/PR #8, `feat/fusion-stellarator`/PR #9, `feat/add-distillation-lab`/PR #10) should not be developed further. Add new Unreleased CHANGELOG entries for future user-visible changes.
