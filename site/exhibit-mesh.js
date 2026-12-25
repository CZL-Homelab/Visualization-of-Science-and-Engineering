/* A single indexed mesh per miniature. Coordinates use Y up and Z toward
   the viewer. Each surface has its own normals so cut edges stay sharp. */
function exhibitMesh(build) {
  const vertices = [],
    indices = [];
  const tau = Math.PI * 2;
  const colors = {
    steel: '#9bb4c8',
    silver: '#deeaf1',
    dark: '#33495f',
    ink: '#172b3a',
    copper: '#e88d49',
    gold: '#ffc576',
    teal: '#19acaa',
    mint: '#71e8d1',
    blue: '#327cc0',
    red: '#ec605a'
  };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const perpendicular = a => unit(cross(a, Math.abs(a[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const radial = (x, y, t) => add(mul(x, Math.cos(t)), mul(y, Math.sin(t)));
  const paints = new Map();
  function rgb(color) {
    if (!paints.has(color)) {
      if (!/^#[0-9a-f]{6}$/i.test(color)) throw Error('Invalid exhibit color: ' + color);
      paints.set(
        color,
        [1, 3, 5].map(i => parseInt(color.slice(i, i + 2), 16) / 255)
      );
    }
    return paints.get(color);
  }
  function point(p, n, c) {
    vertices.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2]);
  }
  // Evaluate the grid once, then use central differences for custom surfaces.
  function surface(nu, nv, at, color, normal) {
    const start = vertices.length / 9,
      stride = nv + 1,
      c = rgb(color);
    const grid = [];
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) grid.push(at(i / nu, j / nv));
    }
    for (let i = 0; i <= nu; i++) {
      for (let j = 0; j <= nv; j++) {
        const k = i * stride + j;
        let n;
        if (normal) n = normal(i / nu, j / nv);
        else {
          const du = sub(grid[i === nu ? k : k + stride], grid[i ? k - stride : k]);
          const dv = sub(grid[j === nv ? k : k + 1], grid[j ? k - 1 : k]);
          n = unit(cross(du, dv));
          if (!Math.hypot(...n)) n = [0, 1, 0];
        }
        point(grid[k], n, c);
        if (i === nu || j === nv) continue;
        const a = start + k,
          b = a + stride;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
  }
  function cylinder(a, b, r, color, count = 32) {
    const axis = unit(sub(b, a)),
      x = perpendicular(axis),
      y = cross(axis, x);
    const normal = u => radial(x, y, tau * u);
    surface(count, 1, (u, v) => add(v ? b : a, mul(normal(u), r)), color, normal);
    for (const center of [a, b]) {
      const n = center === a ? mul(axis, -1) : axis,
        c = rgb(color),
        base = vertices.length / 9;
      point(center, n, c);
      for (let i = 0; i < count; i++) {
        point(add(center, mul(normal(i / count), r)), n, c);
        indices.push(base, base + 1 + i, base + 1 + ((i + 1) % count));
      }
    }
  }
  function box(center, size, color, rotation = [0, 0, 0]) {
    const dirs = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1]
    ];
    rotation.forEach((angle, i) => {
      if (!angle) return;
      const a = (i + 1) % 3,
        b = (i + 2) % 3,
        c = Math.cos(angle),
        s = Math.sin(angle);
      for (const p of dirs) [p[a], p[b]] = [c * p[a] - s * p[b], s * p[a] + c * p[b]];
    });
    dirs.forEach((dir, i) => {
      const j = (i + 1) % 3,
        k = (i + 2) % 3;
      for (const sign of [-1, 1]) {
        const origin = add(center, mul(dir, (sign * size[i]) / 2));
        surface(
          1,
          1,
          (u, v) => add(origin, add(mul(dirs[j], (u - 0.5) * size[j]), mul(dirs[k], (v - 0.5) * size[k]))),
          color
        );
      }
    });
  }
  function sector(center, axis, inner, outer, length, from, to, color, count = 48) {
    const i = 'xyz'.indexOf(axis),
      j = (i + 1) % 3,
      k = (i + 2) % 3;
    const angle = u => from + (to - from) * u;
    function normal(u) {
      const n = [0, 0, 0];
      n[j] = Math.cos(angle(u));
      n[k] = Math.sin(angle(u));
      return n;
    }
    function pos(u, r, z) {
      const p = add(center, mul(normal(u), r));
      p[i] += length * (z - 0.5);
      return p;
    }
    for (const r of [inner, outer]) {
      if (r) surface(count, 1, (u, v) => pos(u, r, v), color, normal);
    }
    for (const end of [0, 1]) {
      surface(count, 1, (u, v) => pos(u, v ? outer : inner, end), color);
      if (Math.abs(to - from) < tau - 1e-6) surface(1, 1, (u, v) => pos(end, u ? outer : inner, v), color);
    }
  }
  function torus(center, axis, major, r, color, count = 64, sides = 12) {
    const z = unit(axis),
      x = perpendicular(z),
      y = cross(z, x);
    const ring = u => radial(x, y, u * tau);
    const normal = (u, v) => radial(ring(u), z, v * tau);
    surface(count, sides, (u, v) => add(center, add(mul(ring(u), major), mul(normal(u, v), r))), color, normal);
  }
  function tube(points, r, color, sides = 8, closed = false) {
    // Parallel transport prevents sudden flips as the tangent turns vertical.
    const last = points.length - 1;
    const frames = points.map((p, i) =>
      unit(sub(points[i === last ? (closed ? 0 : last) : i + 1], points[i ? i - 1 : closed ? last : 0]))
    );
    let x = perpendicular(frames[0]);
    const basis = frames.map(t => {
      let y = cross(t, x);
      if (Math.hypot(...y) < 1e-6) y = perpendicular(t);
      y = unit(y);
      x = cross(y, t);
      return [x, y];
    });
    const steps = closed ? points.length : last;
    const index = u => Math.round(u * steps) % points.length;
    const normal = (u, v) => radial(...basis[index(u)], v * tau);
    surface(steps, sides, (u, v) => add(points[index(u)], mul(normal(u, v), r)), color, normal);
  }
  const pose = build({ colors, tau, cylinder, box, sector, torus, tube, surface });
  const low = [Infinity, Infinity, Infinity],
    high = low.map(x => -x);
  for (let i = 0; i < vertices.length; i += 9) {
    for (let j = 0; j < 3; j++) {
      low[j] = Math.min(low[j], vertices[i + j]);
      high[j] = Math.max(high[j], vertices[i + j]);
    }
  }
  const center = mul(add(low, high), 0.5),
    scale = 6 / Math.hypot(...sub(high, low));
  for (let i = 0; i < vertices.length; i += 9) {
    for (let j = 0; j < 3; j++) vertices[i + j] = (vertices[i + j] - center[j]) * scale;
  }
  return { vertices: new Float32Array(vertices), indices: new Uint32Array(indices), pose };
}

if (typeof module !== 'undefined' && module.exports) module.exports = exhibitMesh;

// Without WebGL, project the same parts and resolve depth per pixel. A
// painter's sort would show internal pipes through long casing triangles.
function drawMiniature(ctx, shape, m, w, h) {
  const { width, height } = ctx.canvas;
  const image = ctx.createImageData(width, height);
  const depth = new Float32Array(width * height).fill(-Infinity);
  const data = shape.vertices,
    faces = shape.indices;
  const pts = new Float32Array(data.length / 3);
  const axis = (i, a) => data[i] * a[0] + data[i + 1] * a[1] + data[i + 2] * a[2];
  for (let i = 0, j = 0; i < data.length; i += 9, j += 3) {
    pts[j] = (((axis(i, m.x) - m.cx) * m.scale) / w + 0.5) * width;
    pts[j + 1] = (0.5 - ((axis(i, m.y) - m.cy) * m.scale) / h) * height;
    pts[j + 2] = axis(i, m.z);
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i] * 3,
      b = faces[i + 1] * 3,
      c = faces[i + 2] * 3;
    const x = pts[a],
      y = pts[a + 1],
      z = pts[a + 2];
    const ux = pts[b] - x,
      uy = pts[b + 1] - y,
      vx = pts[c] - x,
      vy = pts[c + 1] - y;
    const det = ux * vy - vx * uy;
    if (Math.abs(det) < 1e-5) continue;
    const left = Math.ceil(Math.min(x, pts[b], pts[c])),
      right = Math.max(x, pts[b], pts[c]);
    const top = Math.ceil(Math.min(y, pts[b + 1], pts[c + 1])),
      bottom = Math.max(y, pts[b + 1], pts[c + 1]);
    const n = a * 3 + 3;
    const key = -0.52 * axis(n, m.x) + 0.7 * axis(n, m.y) + 0.51 * axis(n, m.z);
    const light = 0.55 + 0.52 * Math.max(0, axis(n, m.z) < 0 ? -key : key);
    for (let row = top; row <= bottom; row++) {
      for (let col = left; col <= right; col++) {
        const u = ((col - x) * vy - (row - y) * vx) / det,
          v = ((row - y) * ux - (col - x) * uy) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const d = z + u * (pts[b + 2] - z) + v * (pts[c + 2] - z),
          offset = row * width + col;
        if (depth[offset] >= d) continue;
        depth[offset] = d;
        const k = 4 * offset;
        for (let ch = 0; ch < 3; ch++) image.data[k + ch] = data[n + 3 + ch] * light * 255;
        image.data[k + 3] = 255;
      }
    }
  }
  ctx.putImageData(image, 0, 0);
}
