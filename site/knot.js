/* Shared orthographic stage for the catalog. All three knot presets have
   coprime winding numbers, so each is a single curve. */
const geometry = (function () {
  'use strict';
  const tau = Math.PI * 2;
  const along = 480, around = 32;
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [
    a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]
  ];

  function knot(p, q) {
    const tube = p === 3 ? 0.23 : q === 5 ? 0.29 : 0.38;
    const path = [];
    const vertices = new Float32Array((along + 1) * (around + 1) * 8);
    const indices = new Uint16Array(along * around * 6);
    let v = 0, k = 0;
    for (let i = 0; i <= along; i++) {
      const t = tau * i / along, u = p * t + Math.PI / 2;
      const c = Math.cos(u), s = Math.sin(u), a = Math.cos(q * t), b = Math.sin(q * t);
      const r = 1.82 + 0.94 * a;
      const center = [r * c, r * s, 0.94 * b];
      path.push(center);
      // The torus normal is perpendicular to the curve everywhere, including
      // the seam. Use it to make a continuous frame for the round tube.
      const normal = [a * c, a * s, b];
      const tangent = [-0.94 * q * b * c - p * r * s, -0.94 * q * b * s + p * r * c, 0.94 * q * a];
      const length = Math.hypot(...tangent);
      const side = cross(tangent, normal).map(value => value / length);
      for (let j = 0; j <= around; j++) {
        const angle = tau * j / around, cs = Math.cos(angle), sn = Math.sin(angle);
        for (let d = 0; d < 3; d++) {
          const n = normal[d] * cs + side[d] * sn;
          vertices[v + d] = center[d] + tube * n;
          vertices[v + d + 3] = n;
        }
        vertices[v + 6] = i / along;
        vertices[v + 7] = j / around;
        v += 8;
        if (i === along || j === around) continue;
        const first = i * (around + 1) + j, next = first + around + 1;
        indices[k++] = first; indices[k++] = first + 1; indices[k++] = next;
        indices[k++] = next; indices[k++] = first + 1; indices[k++] = next + 1;
      }
    }
    return { vertices, indices, path, tube };
  }

  function project(shape, yaw, pitch, w, h) {
    const x = [Math.cos(yaw), 0, Math.sin(yaw)];
    const y = [Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch)];
    const z = cross(x, y);
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    // Knots have a constant tube radius. For a cutaway use all the vertices
    // so that a protruding axle or nozzle stays in frame at every angle.
    const count = shape.path ? shape.path.length : shape.vertices.length / 9;
    for (let i=0; i<count; i++) {
      const v = shape.path ? shape.path[i] : shape.vertices, j = shape.path ? 0 : 9*i;
      const u = v[j]*x[0]+v[j+1]*x[1]+v[j+2]*x[2];
      const t = v[j]*y[0]+v[j+1]*y[1]+v[j+2]*y[2];
      x1 = Math.min(x1, u); x2 = Math.max(x2, u);
      y1 = Math.min(y1, t); y2 = Math.max(y2, t);
    }
    const diameter = 2 * (shape.tube || 0);
    const scale = Math.min((w - 36) / (x2 - x1 + diameter), (h - 114) / (y2 - y1 + diameter));
    return { x, y, z, scale, cx: (x2 + x1) / 2, cy: (y2 + y1) / 2 };
  }

  return { knot, project, along, around, dot };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = geometry;

function createStage(view) {
  const { project, along, around, dot } = geometry;
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  view.append(canvas);
  let shape;
  let yaw = 0, pitch = 0, queued = false;

  // Engraved bands use the surface coordinates, so the material follows
  // the strand through every crossing. The depth buffer handles occlusion.
  function surface(gl) {
    const program = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\n' + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in vec2 uv;
      uniform mat3 axes;
      uniform vec4 frame;
      layout(location=3) in vec3 paint;
      out vec3 baseColor;
      out vec2 screen;
      out vec3 n;
      out vec2 st;
      out float depth;
      void main(){
        vec3 point = position * axes;
        n = normal * axes;
        baseColor = paint;
        st = uv;
        depth = point.z;
        screen = (point.xy - frame.xy) * frame.zw;
        gl_Position = vec4(screen, -0.25 * point.z, 1.0);
      }`);
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform bool miniature;
      in vec3 baseColor;
      in vec2 screen;
      in vec3 n;
      in vec2 st;
      in float depth;
      out vec4 result;
      float band(float x, float w){
        float aa = max(0.0005, fwidth(x) * 0.6);
        return 1.0 - smoothstep(w-aa, w+aa, abs(fract(x+0.5)-0.5));
      }
      void main(){
        vec3 N = normalize(n);
        if (miniature && N.z < 0.0) N = -N;
        float twist = st.y - 2.0 * st.x;
        float key = max(0.0, dot(N, normalize(vec3(-0.58,0.82,0.55))));
        float edge = pow(1.0 - max(0.0, N.z), 3.2);
        float sheen = pow(max(0.0, dot(N, normalize(vec3(-0.19,0.55,0.87)))), 16.0);
        float bounce = pow(max(0.0, dot(N, normalize(vec3(0.56,-0.66,0.63)))), 9.0);
        if (miniature) {
          // A broad softbox above and two narrower reflections on the rim.
          float fill = max(0.0,dot(N,normalize(vec3(0.8,0.2,0.6))));
          float strip = pow(max(0.0,dot(N,normalize(vec3(0.68,0.09,0.72)))),38.0);
          float panel = smoothstep(-0.3,0.8,screen.y - 0.3*screen.x);
          float reflection = 0.5 + 0.5*cos(7.0*N.y + 2.0*screen.x - screen.y);
          vec3 lit = baseColor * (0.41 + key*0.55 + fill*0.23 + panel*0.15 + reflection*0.1);
          lit += vec3(0.29,0.35,0.4)*sheen + vec3(0.24,0.32,0.38)*strip;
          lit += vec3(0.15,0.22,0.24)*(edge + 0.65*bounce);
          lit += vec3(0.05,0.073,0.08)*reflection*reflection;
          result = vec4(lit * (0.68+0.32*smoothstep(-1.6,1.3,depth)), 1.0);
          return;
        }
        float copper = band(twist, 0.148);
        float ice = band(twist+0.5, 0.16);
        float rim = band(twist-0.17, 0.012) + band(twist+0.17, 0.012);
        vec3 base = mix(vec3(0.11,0.72,0.67),vec3(1.0,0.52,0.23),copper);
        base = mix(base,vec3(0.69,0.82,0.92),ice);
        float ribs = band(twist*32.0, 0.07);
        float joint = band(st.x*24.0,0.026);
        vec3 lit = base * (0.57 + key*0.51 - ribs*0.24 - joint*0.28);
        lit += sheen*vec3(0.48,0.54,0.60) + bounce*vec3(0.16,0.23,0.27);
        lit += rim*vec3(0.55,0.45,0.29) + edge*vec3(0.28,0.44,0.49);
        result = vec4(lit * (0.79 + 0.21*smoothstep(-1.4,1.4,depth)), 1.0);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    const axes = gl.getUniformLocation(program, 'axes'), frame = gl.getUniformLocation(program, 'frame');
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    const miniature = gl.getUniformLocation(program,'miniature');
    let last;
    return function (m, width, height) {
      if (last !== shape) {
        gl.bufferData(gl.ARRAY_BUFFER, shape.vertices, gl.STATIC_DRAW);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, shape.indices, gl.STATIC_DRAW);
        const stride = shape.path ? 32 : 36;
        gl.uniform1i(miniature, shape.path ? 0 : 1);
        for (let i=0; i<4; i++) gl.disableVertexAttribArray(i);
        for (const i of [0,1,shape.path ? 2 : 3]) {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, i===2 ? 2 : 3, gl.FLOAT, false, stride, Math.min(i,2)*12);
        }
        last = shape;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(axes, false, m.x.concat(m.y, m.z));
      gl.uniform4f(frame, m.cx, m.cy, 2 * m.scale / width, 2 * m.scale / height);
      gl.drawElements(gl.TRIANGLES, shape.indices.length, shape.path ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT, 0);
    };
  }

  // A projected wire model remains draggable if WebGL is unavailable or lost.
  const wire = document.createElement('canvas');
  wire.setAttribute('aria-hidden', 'true');
  view.append(wire);
  function wireframe(m, w, h) {
    const ctx = wire.getContext('2d');
    if (!shape.path) return drawMiniature(ctx,shape,m,w,h);
    ctx.setTransform(wire.width / w, 0, 0, wire.height / h, 0, 0);
    ctx.clearRect(0, 0, w, h);
    function line(start, count, stride, color) {
      const data = shape.vertices;
      ctx.beginPath(); ctx.strokeStyle = color;
      for (let i = 0; i <= count; i++) {
        const index = (start + i * stride) * 8;
        const p = data.subarray(index, index + 3);
        ctx.lineTo((dot(p, m.x) - m.cx) * m.scale + w / 2, (m.cy - dot(p, m.y)) * m.scale + h / 2);
      }
      ctx.stroke();
    }
    for (let i = 0; i < along; i += 6) line(i * (around + 1), around, 1, '#dfecff65');
    for (let j = 0; j < around; j += 3) line(j, along, around + 1, j > 22 ? '#ffb576' : '#7cede2cc');
  }

  const axes = view.querySelectorAll('.axes g');
  function updateAxes(m) {
    axes.forEach((axis, i) => {
      const dx = m.x[i], dy = -m.y[i];
      const line = axis.firstElementChild, label = axis.lastElementChild;
      line.setAttribute('x2', 35 + 22 * dx);
      line.setAttribute('y2', 35 + 22 * dy);
      label.setAttribute('x', 35 + 29 * dx);
      label.setAttribute('y', 35 + 29 * dy);
      label.style.visibility = Math.hypot(dx, dy) < 0.35 ? 'hidden' : 'visible';
    });
  }

  let render = wireframe;
  function init() {
    try {
      const gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
      if (gl) render = surface(gl);
    } catch (error) {
      console.warn('切换到 Canvas 投影', error.message);
    }
    schedule();
  }
  function draw() {
    const w = view.clientWidth, h = view.clientHeight;
    if (!shape || w < 40 || h < 120) return;
    canvas.hidden = render === wireframe;
    wire.hidden = !canvas.hidden;
    const target = canvas.hidden ? wire : canvas;
    const scale = Math.min(window.devicePixelRatio || 1, target === wire ? 1.25 : 2);
    if (target.width !== Math.round(w * scale)) target.width = Math.round(w * scale);
    if (target.height !== Math.round(h * scale)) target.height = Math.round(h * scale);
    const frame = project(shape, yaw, pitch, w, h);
    updateAxes(frame);
    render(frame, w, h);
    return target;
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; draw(); });
  }
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); render = wireframe; schedule();
  });
  canvas.addEventListener('webglcontextrestored', init);
  new ResizeObserver(schedule).observe(view);
  init();

  // Copy only the outgoing frame. Repaint WebGL in this task before taking
  // the snapshot, so a preserved drawing buffer or a second context isn't needed.
  let transition;
  function settle() {
    if (!transition) return;
    transition.old.remove();
    transition.enter.cancel();
    transition.exit.cancel();
    transition = null;
  }
  function show(next, direction) {
    settle();
    let old;
    if (shape && direction && view.animate) {
      const current = draw();
      if (current) {
        old = document.createElement('canvas');
        old.setAttribute('aria-hidden','true');
        old.width = current.width;
        old.height = current.height;
        old.getContext('2d').drawImage(current,0,0);
      }
    }
    shape = next;
    reset();
    const target = draw();
    if (!old || !target) return;
    view.append(old);
    const options = { duration: 520, fill: 'both', easing: 'cubic-bezier(.35,.06,.19,1)' };
    const slide = x => 'translateX(' + (x*100) + '%)';
    const enter = target.animate({transform:[slide(direction),slide(0)]}, options);
    const exit = old.animate({transform:[slide(0),slide(-direction)]}, options);
    transition = {old,enter,exit};
    exit.onfinish = () => { if (transition?.exit === exit) settle(); };
  }
  function reset() {
    yaw = shape.pose?.yaw ?? -0.23;
    pitch = shape.pose?.pitch ?? 0.66;
  }
  function orient(x,y) {
    yaw = x; pitch = y; schedule();
  }
  return {
    show, settle, orient,
    angles: () => [yaw,pitch],
    reset() { settle(); reset(); schedule(); },
    preset(next) { settle(); shape = next; schedule(); }
  };
}
