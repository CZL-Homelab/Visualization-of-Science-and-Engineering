/* Shared orbit controls, cutaways, annotation layout and lifetime management.
 * A paused viewport draws only on resize, camera changes or model updates. */
(function () {
  'use strict';
  const T = window.THREE;
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
  const SVG = 'http://www.w3.org/2000/svg';
  const icons = {
    play: 'M6 4l13 8-13 8Z', pause: 'M8 5v14M16 5v14',
    reset: 'M4 4v6h6M4 10a8.5 8.5 0 1 1 .7 6',
    plus: 'M5 12h14M12 5v14', minus: 'M5 12h14',
    expand: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
    shrink: 'M4 9h5V4m6 0v5h5M9 20v-5H4m11 5v-5h5'
  };
  function el(tag, parent, className) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    parent.append(node);
    return node;
  }

  function labels(viewport) {
    const layer = el('div', viewport, 'gl-labels');
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    layer.append(svg);
    const list = [];
    function label(text, position, rail = 'top', when = () => true) {
      const tag = el('span', layer, 'gl-label');
      tag.textContent = text;
      const path = document.createElementNS(SVG, 'path');
      const dot = document.createElementNS(SVG, 'circle');
      dot.setAttribute('r', 3.4);
      svg.append(path, dot);
      list.push({tag, path, dot, position, rail, when});
    }
    function layout(camera, state, cut, preset) {
      if (layer.hidden) return;
      const w = viewport.clientWidth, h = viewport.clientHeight;
      const rows = {top: [], bottom: []};
      for (const item of list) {
        const {tag, path, dot, when, position} = item;
        const p = new T.Vector3().fromArray(typeof position === 'function' ? position(state, preset) : position).project(camera);
        const show = when(state, cut, preset) && Math.abs(p.x) <= 0.98 && Math.abs(p.y) <= 1 - 64 / h && Math.abs(p.z) <= 1;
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
  }

  function view(host, options) {
    host.replaceChildren();
    host.classList.add('glhost');
    // Probe before constructing WebGLRenderer. Disabled WebGL is supported
    // and should not leave a broken canvas, a console error or a dead tab.
    const canvas = document.createElement('canvas');
    function fallback() {
      host.dispatchEvent(new CustomEvent('model-unavailable'));
      return {unavailable: true, update() {}, destroy() {}};
    }
    if (!T) return fallback();
    let renderer;
    try {
      const params = {antialias: true, alpha: true, powerPreference: 'low-power'};
      const context = canvas.getContext('webgl2', params) || canvas.getContext('webgl', params);
      if (!context) return fallback();
      renderer = new T.WebGLRenderer({...params, canvas, context});
    } catch { return fallback(); }
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    const viewport = el('div', host, 'gl-viewport');
    viewport.append(canvas);
    canvas.tabIndex = 0;
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', options.title + '。拖动或方向键旋转，双指或加减键缩放，Home 复位。');
    const marks = labels(viewport);
    const toolbar = el('div', host, 'gl-toolbar');
    toolbar.setAttribute('role', 'group');
    toolbar.setAttribute('aria-label', '三维视图控制');
    const readout = el('p', host, 'gl-readout');
    const legend = el('div', host, 'gl-legend');
    for (const [text, color] of options.legend) {
      const item = el('span', legend);
      el('i', item).style.background = color;
      item.append(document.createTextNode(text));
    }

    const scene = new T.Scene(), model = new T.Group();
    scene.add(model, new T.HemisphereLight(0xf3f9ff, 0x627690, 1.64));
    const light = (p, color, strength) => {
      const source = new T.DirectionalLight(color, strength);
      source.position.fromArray(p);
      scene.add(source);
    };
    light([-4, 8, 5], 0xfff4df, 2.05);
    light([4, 3, -5], 0xa1d7ff, 1.83);
    light([3, 1, 5], 0xe1f5ff, 0.57);
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
    const geom = window.CZLModelGeometry();
    options.build(model, {...geom, label: marks.label});

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let paused = motion.matches, cut = true, dirty = true, visible = false, disposed = false;
    let time = 0, last = 0, frameId = 0;
    let az, elevation, zoom = 1, scale = 1, preset = 0;
    let w = 0, h = 0;
    const center = new T.Vector3();
    const presets = options.presets;
    function orient() {
      const c = Math.cos(elevation);
      camera.position.set(Math.sin(az) * c, Math.sin(elevation), Math.cos(az) * c).multiplyScalar(100).add(center);
      camera.lookAt(center);
      camera.updateMatrixWorld();
    }
    function frameModel() {
      const pose = presets[preset];
      const points = pose.bounds || options.bounds;
      const box = new T.Box3();
      center.set(0, 0, 0);
      orient();
      // The envelope omits shadows, particles and hidden sections. Fit the
      // orthographic projection only on presets/resize, never during a drag.
      for (const p of points) box.expandByPoint(new T.Vector3(...p).applyMatrix4(camera.matrixWorldInverse));
      const size = box.getSize(new T.Vector3());
      box.getCenter(center).applyMatrix4(camera.matrixWorld);
      scale = Math.min((w - 26) / size.x, Math.max(40, h - (marks.layer.hidden ? 28 : 91)) / size.y);
    }
    function reset(index = 0) {
      preset = index;
      az = presets[index].az;
      elevation = presets[index].el;
      zoom = 1;
      select.value = String(index);
      frameModel();
      update();
    }
    function resize() {
      w = viewport.clientWidth; h = viewport.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      frameModel();
      update();
    }
    function update() { dirty = true; schedule(); }
    function schedule() {
      if (!disposed && !frameId && visible && !document.hidden && w && h && (dirty || !paused)) {
        frameId = requestAnimationFrame(draw);
      }
    }
    function draw(ts) {
      frameId = 0;
      if (!visible || disposed || document.hidden || !w || !h) return;
      if (!dirty && ts - last < 1000 / 32) { schedule(); return; }
      if (!paused && last) time += Math.min(0.064, (ts - last) / 1000);
      last = ts;
      const state = options.state();
      options.tick(model, state, time, cut);
      if (dirty) {
        const half = 0.5 / (zoom * scale);
        camera.left = -w * half; camera.right = w * half;
        camera.top = h * half; camera.bottom = -h * half;
        camera.updateProjectionMatrix();
        orient();
        marks.layout(camera, state, cut, preset);
        readout.textContent = options.describe(state, cut);
        dirty = false;
      }
      renderer.render(scene, camera);
      schedule();
    }

    function caption(b, label, icon, iconOnly) {
      b.setAttribute('aria-label', label);
      b.title = label;
      b.replaceChildren();
      if (icon) {
        const svg = document.createElementNS(SVG, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        const path = document.createElementNS(SVG, 'path');
        path.setAttribute('d', icons[icon]); svg.append(path); b.append(svg);
      }
      if (!iconOnly) b.append(document.createTextNode(label));
    }
    function button(label, fn, icon, iconOnly = false) {
      const b = el('button', toolbar, iconOnly ? 'gl-icon' : '');
      b.type = 'button'; caption(b, label, icon, iconOnly);
      b.addEventListener('click', fn);
      return b;
    }
    function setPaused(value) {
      paused = value;
      last = 0;
      caption(play, paused ? '播放流动' : '暂停流动', paused ? 'play' : 'pause');
      play.setAttribute('aria-pressed', String(paused));
      update();
    }
    function reduced(e) { if (e.matches) setPaused(true); }
    const play = button('播放流动', () => setPaused(!paused));
    setPaused(paused);
    const select = el('select', toolbar);
    select.setAttribute('aria-label', '预设视角');
    presets.forEach((pose, i) => select.add(new Option(pose.name, String(i))));
    select.addEventListener('change', () => reset(Number(select.value)));
    if (options.cutaway) {
      const section = button('剖切', () => {
        cut = !cut;
        section.setAttribute('aria-pressed', String(cut));
        update();
      });
      section.setAttribute('aria-pressed', 'true');
    }
    const toggle = button('标注', () => {
      marks.layer.hidden = !marks.layer.hidden;
      toggle.setAttribute('aria-pressed', String(!marks.layer.hidden));
      frameModel(); update();
    });
    toggle.setAttribute('aria-pressed', 'true');
    button('复位视角', () => reset(), 'reset', true).classList.add('gl-reset');
    function magnify(amount) { zoom = clamp(zoom * amount, 0.58, 3.5); update(); }
    button('缩小', () => magnify(1 / 1.18), 'minus', true);
    button('放大', () => magnify(1.18), 'plus', true);
    let dialog, anchor;
    function restore() {
      if (!dialog) return;
      anchor.replaceWith(host);
      if (dialog.open) dialog.close();
      dialog.remove();
      dialog = null;
      caption(enlarge, '放大查看', 'expand', true);
      if (!disposed) { resize(); enlarge.focus({preventScroll: true}); }
    }
    const enlarge = button('放大查看', () => {
      if (dialog) return restore();
      anchor = document.createComment('model');
      host.before(anchor);
      dialog = el('dialog', document.body, 'gl-dialog');
      dialog.setAttribute('aria-label', options.title);
      dialog.append(host);
      dialog.addEventListener('cancel', e => { e.preventDefault(); restore(); });
      dialog.addEventListener('click', e => { if (e.target === dialog) restore(); });
      caption(enlarge, '退出放大', 'shrink', true);
      dialog.showModal();
      enlarge.focus({preventScroll: true});
      resize();
    }, 'expand', true);
    enlarge.hidden = !window.HTMLDialogElement;

    const active = new Map();
    const spacing = () => {
      const [a, b] = active.values();
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    function rotate(x, y) {
      az += x;
      elevation = clamp(elevation + y, -1.42, 1.563);
      update();
    }
    canvas.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      active.set(e.pointerId, e);
    });
    canvas.addEventListener('pointermove', e => {
      const prev = active.get(e.pointerId);
      if (!prev) return;
      const oldDistance = active.size === 2 ? spacing() : 0;
      active.set(e.pointerId, e);
      if (active.size === 1) rotate((prev.clientX - e.clientX) * 0.009, (e.clientY - prev.clientY) * 0.008);
      else if (oldDistance > 4) magnify(spacing() / oldDistance);
    });
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(event, e => active.delete(e.pointerId));
    }
    canvas.addEventListener('wheel', e => {
      // Let the page scroll until the user engages the canvas.
      if (!dialog && document.activeElement !== canvas && !e.ctrlKey) return;
      e.preventDefault();
      magnify(Math.exp(clamp(-e.deltaY, -120, 120) * 0.0016));
    }, {passive: false});
    canvas.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const actions = {
        ArrowLeft: () => rotate(-0.12, 0), ArrowRight: () => rotate(0.12, 0),
        ArrowUp: () => rotate(0, 0.1), ArrowDown: () => rotate(0, -0.1),
        '+': () => magnify(1.12), '=': () => magnify(1.12), '-': () => magnify(1 / 1.12),
        Home: () => reset(), ' ': () => { if (!e.repeat) setPaused(!paused); }
      };
      if (Object.hasOwn(actions, e.key)) { e.preventDefault(); actions[e.key](); }
    });
    const ro = new ResizeObserver(resize);
    function visibility() { last = 0; schedule(); }
    const io = new IntersectionObserver(entries => {
      visible = entries.at(-1).isIntersecting;
      visibility();
    });
    reset();
    resize();
    ro.observe(viewport);
    io.observe(viewport);
    motion.addEventListener('change', reduced);
    document.addEventListener('visibilitychange', visibility);

    function destroy() {
      if (disposed) return;
      disposed = true;
      restore();
      cancelAnimationFrame(frameId);
      io.disconnect(); ro.disconnect();
      motion.removeEventListener('change', reduced);
      document.removeEventListener('visibilitychange', visibility);
      const resources = new Set();
      scene.traverse(o => {
        if (o.isInstancedMesh) resources.add(o);
        if (o.geometry) resources.add(o.geometry);
        if (o.material) for (const m of [].concat(o.material)) {
          resources.add(m);
          if (m.map) resources.add(m.map);
        }
      });
      resources.forEach(item => item.dispose());
      renderer.dispose();
      if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
      host.replaceChildren();
    }
    canvas.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      if (!disposed) { destroy(); fallback(); }
    });
    return {destroy, update};
  }

  function corners(lo, hi) {
    return Array.from({length: 8}, (_, bits) => lo.map((v, i) => bits & (1 << i) ? hi[i] : v));
  }
  // Construct the original diagram independently, so it also works with a
  // disabled GPU or after a lost WebGL context. Both modes use one lesson.
  function switcher(row, host, diagrams, names, create, groups) {
    const btn2 = document.createElement('button'), btn3 = document.createElement('button');
    btn2.type = btn3.type = 'button';
    btn2.textContent = names[0]; btn3.textContent = names[1];
    row.appendChild(btn2); row.appendChild(btn3);
    function show(three) {
      host.hidden = !three;
      diagrams.forEach(node => { node.hidden = three; });
      btn2.className = three ? '' : 'on';
      btn3.className = three ? 'on' : '';
      btn2.setAttribute('aria-pressed', String(!three));
      btn3.setAttribute('aria-pressed', String(three));
    }
    btn2.addEventListener('click', () => show(false));
    btn3.addEventListener('click', () => show(true));
    host.addEventListener('model-unavailable', () => {
      show(false);
      btn3.disabled = true;
      const message = document.createElement('span');
      message.className = 'model-note';
      message.setAttribute('role', 'status');
      message.textContent = 'WebGL 不可用，已切换为二维图。';
      row.appendChild(message);
    }, {once: true});
    show(true);
    const model = create(host);
    if (!groups?.length || !window.matchMedia) return model;

    // On phones move the actual controls beside the model. This preserves
    // numeric inputs, focus order, reset behaviour and the lesson's state.
    const narrow = matchMedia('(max-width: 900px)');
    const panel = groups[0].parentElement, next = groups.at(-1).nextSibling;
    const controls = document.createElement('div');
    controls.className = 'model-parameters';
    host.after(controls);
    function dock() {
      controls.hidden = !narrow.matches;
      if (narrow.matches) controls.append(...groups);
      else if (controls.childElementCount) groups.forEach(group => panel.insertBefore(group, next));
    }
    narrow.addEventListener('change', dock);
    dock();
    return {
      update: model.update,
      destroy() { narrow.removeEventListener('change', dock); model.destroy(); }
    };
  }
  window.CZLModel = {view, corners, switcher};
})();
