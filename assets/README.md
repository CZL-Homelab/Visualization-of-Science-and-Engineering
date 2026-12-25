# 视觉标识 / Visual identity

## 中文

- `icon.svg`：仓库的原始 SVG 标识，128 × 128 视口，可无损缩放。灰白等轴测框架表示工程结构，前后分层的蓝色轨道表示观察和运动，短青色边与铜色焦点只作点缀。16–32px 隐去次要后轨道并加粗线条；维持 128 × 128 视口和石墨底，不通过整图反色适配主题。
- 目录采用五个实验的实际画布预览。`<slug>.webp` 由 `node scripts/render-previews.cjs` 离线生成，尺寸为 930 × 570。路径与替代文字登记在 `site/projects.json`，导出流程见[目录维护](../site/README.md)。旧的 `*-preview.svg` 作为独立示意插画保留。
- `lab-shell.css` 与 `lab-shell.js` 管理公共配色、控件、顶栏、窄屏菜单、回到顶部和单文件下载。`workbench.css` 用于股票、海水淡化和精馏实验台，`quiz.css` 仅在股票和海水淡化中使用。
- `model-geometry.js` 提供海水淡化、聚变和精馏的几何体与材质工具。海水淡化和精馏使用 `model-view.js` / `.css` 管理相机、输入、剖切、视口与二维回退。电机、海水淡化和精馏共用 `model-labels.js` / `.css` 放置标注。聚变沿用场景自身的标注和选件系统。
- README 与站点使用同一标识；目录以相对路径引用，所有实验室构建时内嵌为 data URI，以保持单文件离线运行。
- `theme.js`：首次绘制前和运行时的唯一主题控制器，处理系统默认、手动持久化、恢复自动、旧键迁移及跨页面同步。
- `entry.js` / `entry.css`：目录及各 Lab 的有限入场、跳过、回放、减少动态效果和页脚恢复系统主题入口。通过 `scripts/shared_experience.py` 内嵌；不改为运行时远程资源。
- `scripts/shared_experience.py` 构建时仅替换固定版本 Three.js 中 UUID 的随机字来源，使用浏览器 `crypto.getRandomValues` 并附带 MIT 许可全文。原始库保持不变，升级时复核 `three_for_browser` 及离线浏览器检查。

- 原始图形使用仓库 MIT 许可。可以复制 SVG 作为其他演示或文档的标识，但请保持长宽比和小尺寸下的可读性。
- GitHub 仓库没有独立头像上传功能。本标识通过 README 识别项目；它不代表更改 CZL-Homelab 的组织头像。

## English

- `icon.svg` is the original repository emblem with a scalable 128 × 128 viewBox. The gray/white isometric frame represents structure; the depth-ordered blue orbit represents observation/motion, with a short cyan edge and copper focal point. At 16–32px, hide the secondary rear orbit and strengthen strokes. Preserve the 128 × 128 viewBox and graphite base rather than inverting the entire image for a theme.
- The catalog uses 930 × 570 WebP renders of the five lab canvases. Generate `<slug>.webp` locally with `node scripts/render-previews.cjs` and maintain paths and alt text in `site/projects.json`. The earlier `*-preview.svg` illustrations remain available. See [catalog maintenance](../site/README.md).
- `lab-shell.css` and `lab-shell.js` supply the palette, controls, header, small-screen menu, back-to-top button and clean HTML download. Stock, Desalination and Distillation share `workbench.css`. Only Stock and Desalination use `quiz.css`.
- Desalination, Fusion and Distillation use `model-geometry.js` for shapes and materials. Desalination and Distillation share `model-view.js` / `.css` for cameras, input, cutaways and 2D fallback. Motor shares their projected labels in `model-labels.js` / `.css`. Fusion keeps its own scene labels and part selection.
- The README and website share this identity. The directory references it relatively; all labs embed it as a data URI to preserve standalone offline operation.
- `theme.js` is the shared pre-paint/runtime controller for system defaults, manual persistence, automatic reset, legacy migration and same-origin synchronization.
- `entry.js` / `entry.css` implement the finite catalog/lab entrance, skip/replay, reduced motion and footer system-theme control. `scripts/shared_experience.py` embeds these assets for offline use.
- At build time `scripts/shared_experience.py` switches only the pinned Three.js UUID random source to `crypto.getRandomValues` and embeds the full MIT license. The vendor files stay intact. Review `three_for_browser` and rerun the offline browser checks on library upgrades.

- Original graphics use the repository's MIT license. Reuse the SVG in related demonstrations or documentation while preserving its aspect ratio and small-size readability.
- GitHub does not provide a separate repository-avatar upload setting. This emblem identifies the project in its README and website; it does not change the CZL-Homelab organization avatar.
