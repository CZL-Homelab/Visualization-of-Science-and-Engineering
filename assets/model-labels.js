/* Collision-free upper and lower annotation rails for orbitable models. */
(function () {
  'use strict';
  const SVG = 'http://www.w3.org/2000/svg';
  window.CZLModelLabels = function (viewport) {
    const T = window.THREE;
    const layer = document.createElement('div');
    layer.className = 'gl-labels';
    viewport.append(layer);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    layer.append(svg);
    const list = [];
    function label(text, position, rail = 'top', when = () => true) {
      const tag = document.createElement('span');
      tag.className = 'gl-label';
      layer.append(tag);
      tag.textContent = text;
      const path = document.createElementNS(SVG, 'path');
      const dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('r', 3.4);
      svg.append(path, dot);
      list.push({tag, path, dot, position, rail, when});
      return tag;
    }
    function layout(camera, state, cut, preset) {
      if (layer.hidden) return;
      const w = viewport.clientWidth, h = viewport.clientHeight;
      const rows = {top: [], bottom: []};
      for (const item of list) {
        const {tag, path, dot, when, position} = item;
        const p = when(state, cut, preset)
          ? new T.Vector3().fromArray(typeof position === 'function' ? position(state, preset) : position).project(camera)
          : null;
        const show = p && Math.abs(p.x) <= 0.98 && Math.abs(p.y) <= 1 - 64 / h && Math.abs(p.z) <= 1;
        tag.hidden = !show;
        dot.style.display = path.style.display = show ? '' : 'none';
        if (!show) continue;
        item.x = (1 + p.x) * w / 2;
        item.y = (1 - p.y) * h / 2;
        rows[item.rail].push(item);
      }
      for (const [rail, items] of Object.entries(rows)) {
        // Sort by the projected points, then pack forwards and back. Equal
        // offsets keep adjacent labels separated even at an end-on view.
        const top = rail === 'top', gap = 5;
        items.sort((a, b) => a.x - b.x);
        let edge = 8;
        for (const item of items) {
          item.width = item.tag.offsetWidth;
          item.height = item.tag.offsetHeight;
          item.left = Math.max(edge, item.x - item.width / 2);
          edge = item.left + item.width + gap;
        }
        edge = w - 8;
        for (let i = items.length - 1; i >= 0; i--) {
          const {width, height, tag, path, dot, x, y, left} = items[i];
          const tx = Math.min(left, edge - width), ty = top ? 9 : h - height - 9;
          if (tx < 2) {
            tag.hidden = true;
            dot.style.display = path.style.display = 'none';
            continue;
          }
          edge = tx - gap;
          tag.style.transform = 'translate(' + Math.round(tx) + 'px,' + ty + 'px)';
          const start = top ? ty + height : ty;
          const mid = start + (top ? 1 : -1) * Math.min(14, Math.abs(y - start) * 0.4);
          path.setAttribute('d', 'M' + (tx + width / 2) + ' ' + start + 'V' + mid + 'L' + x + ' ' + y);
          dot.setAttribute('cx', x); dot.setAttribute('cy', y);
        }
      }
    }
    return {label, layout, layer};
  };
})();
