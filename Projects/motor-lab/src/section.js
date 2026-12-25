/* Axial diagram for browsers that cannot allocate a WebGL context. The
 * lesson, shaft angle, current sequence and operating point stay shared. */
function motorView(canvas, labels) {
  try {
    return { engine: new MotorScene(canvas, labels) };
  } catch (error) {
    if (error.message !== 'WebGL unavailable') console.error(error);
    // A failed renderer may have already claimed the canvas for a GL context.
    const section = canvas.cloneNode(false);
    section.removeAttribute('tabindex');
    section.setAttribute('aria-label', '二维轴向示意图，显示定子、转子和磁场。读数与分步讲解同步。');
    section.classList.add('motor-section');
    canvas.replaceWith(section);
    return { engine: null, draw: axialSection(section) };
  }
}

function axialSection(canvas) {
  const ctx = canvas.getContext('2d');
  let key, theme, colors;
  new ResizeObserver(() => { key = null; }).observe(canvas);
  function arc(r, color, width, start = 0, end = TAU) {
    ctx.beginPath();
    ctx.arc(0, 0, r, start, end);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function label(text, x, y, color, size = 14) {
    ctx.font = '600 ' + size + 'px system-ui,sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }
  function arrow(angle, length) {
    ctx.save();
    ctx.rotate(-angle);
    ctx.beginPath();
    ctx.moveTo(-3, -10);
    ctx.lineTo(-3, -length + 15);
    ctx.lineTo(-9, -length + 15);
    ctx.lineTo(0, -length);
    ctx.lineTo(9, -length + 15);
    ctx.lineTo(3, -length + 15);
    ctx.lineTo(3, -10);
    ctx.closePath();
    ctx.lineWidth = 3;
    ctx.strokeStyle = colors.panel;
    ctx.stroke();
    ctx.fillStyle = colors.yellow;
    ctx.fill();
    ctx.restore();
  }
  function rotorLabel(text, x, y, size) {
    // Anchor the symbol to the rotor without turning a minus into a vertical bar.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(state.rot);
    label(text, 0, 0, text === 'N' || text === 'S' ? colors.panel : colors.text, size);
    ctx.restore();
  }
  return function draw() {
    const mode = document.documentElement.dataset.theme;
    const next = [mode, state.motor, state.theta, state.rot, state.field, devicePixelRatio].join('/');
    if (next === key) return;
    key = next;
    if (theme !== mode || !colors) {
      const style = getComputedStyle(canvas);
      const names = ['text','panel','panel-3','line','muted','yellow','cyan','orange','red','blue','green'];
      colors = Object.fromEntries(names.map(n => [n, style.getPropertyValue('--' + n).trim()]));
      theme = mode;
    }
    const [w, h] = resize(canvas);
    ctx.clearRect(0, 0, w, h);
    const c = colors, cur = currents(state.theta), brush = state.motor === 'brushed',
      shade = state.motor === 'shaded', cap = state.motor === 'capacitor';
    const scale = Math.min((w - 20) / 340, (h - 46) / 340);
    if (scale <= 0) return;
    label(brush ? '永磁定子' : shade ? '主磁极与罩极铜环' : cap ? '主、副绕组' : '三相定子绕组', w / 2, 15, c.muted, 12);
    label(brush ? '电枢绕组随轴旋转' : isInd() ? '鼠笼转子' : '永磁转子', w / 2, h - 14, c.muted, 12);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    arc(156, c.line, 11);
    arc(164, c.muted, 1);
    for (let i = 0; i < 60; i++) {
      ctx.rotate(TAU / 60);
      ctx.fillStyle = i % 5 ? c.muted : c.text;
      ctx.fillRect(-0.8, -160, 1.6, i % 5 ? 4 : 9);
    }
    if (brush) {
      for (let i = 0; i < 2; i++) {
        arc(123, i ? c.blue : c.red, 48, (i - 0.5) * Math.PI - 0.92, (i - 0.5) * Math.PI + 0.92);
        label(i ? 'S' : 'N', 0, i ? 124 : -124, c.panel, 18);
      }
    } else if (shade) {
      for (let i = 0; i < 2; i++) {
        ctx.save();
        ctx.rotate(i * Math.PI);
        for (let k = 0; k < 2; k++) {
          const sign = Math.sign(cur[k]) * (i ? -1 : 1);
          ctx.globalAlpha = state.field ? 0.18 + Math.abs(cur[k]) * 0.8 : 0.32;
          arc(123, state.field ? (sign > 0 ? c.red : c.blue) : c.muted, 43,
            -Math.PI / 2 + (k ? -0.83 : -0.17), -Math.PI / 2 + (k ? -0.19 : 0.83));
        }
        ctx.globalAlpha = 1;
        ctx.rotate(-0.51);
        ctx.strokeStyle = c.orange;
        ctx.lineWidth = 6;
        ctx.strokeRect(-39, -148, 78, 59);
        ctx.restore();
      }
    } else {
      const n = cap ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const phase = cap ? i % 2 : (2 * i) % 3;
        const relative = cur[phase] * (cap ? (i < 2 ? 1 : -1) : (i % 2 ? -1 : 1));
        const color = [c.orange, c.blue, c.green][phase];
        const a = -i * TAU / n;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = c.line;
        ctx.fillRect(-16, -150, 32, 56);
        ctx.fillRect(-29, -97, 58, 6);
        ctx.globalAlpha = 0.34 + 0.66 * Math.abs(relative);
        ctx.strokeStyle = color;
        ctx.lineWidth = 3;
        for (let j = 0; j < 4; j++) ctx.strokeRect(-22, -144 + j * 11, 44, 7);
        ctx.globalAlpha = 1;
        ctx.fillStyle = c.panel;
        ctx.fillRect(-20, -135, 40, 24);
        ctx.translate(0, -123);
        ctx.rotate(-a);
        label((cap ? '主副' : 'ABC')[phase] + (Math.abs(relative) < 0.01 ? '0' : relative > 0 ? '+' : '−'), 0, 0, color, 16);
        ctx.restore();
      }
    }
    ctx.save();
    ctx.rotate(-state.rot);
    dot(0, 0, 81, c['panel-3']);
    arc(80, c.muted, 2);
    if (isInd()) {
      arc(68, c.orange, 3);
      for (let i = 0; i < 20; i++) {
        dot(0, -68, 6, c.orange);
        ctx.rotate(TAU / 20);
      }
    } else if (brush) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = c.orange;
      for (let i = 0; i < 5; i++) ctx.strokeRect(-59 + i * 5, -37, 118 - i * 10, 74);
      for (const side of [-1, 1]) {
        dot(side * 49, 0, 13, c.panel);
        rotorLabel(side * cur[0] > 0 ? '+' : '−', side * 49, 0, 19);
      }
    } else {
      arc(64, c.red, 29, -Math.PI + 0.03, -0.03);
      arc(64, c.blue, 29, 0.03, Math.PI - 0.03);
      rotorLabel('N', 0, -64, 16);
      rotorLabel('S', 0, 64, 16);
    }
    ctx.fillStyle = c.cyan;
    ctx.fillRect(-2, -46, 4, 46);
    ctx.restore();
    if (state.field && !shade) {
      const field = motorField(cur);
      arrow(field.angle, 89 * field.length);
    }
    dot(0, 0, 13, c.muted);
    dot(0, 0, 9, c.panel);
    ctx.restore();
  };
}
