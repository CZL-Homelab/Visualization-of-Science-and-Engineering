(function sieveColumn({ cylinder, box, tube, sector, surface, colors, tau }) {
  const { silver, steel, dark, ink, teal, mint, copper, gold } = colors;
  const radius = 1.08, edge = 0.78, half = 0.65, thickness = 0.076;
  const span = Math.sqrt(radius * radius - edge * edge);
  const wall = (x, y, r, width, color) =>
    cylinder([x, y - width / 2, 0], [x, y + width / 2, 0], r, color, 48);

  // Each cell joins a round bore to a rectangular boundary. Sixteen samples
  // put vertices on the four corners, so neighbouring cells fit together.
  function tray(y, side) {
    const dx = 2 * edge / 5, dz = 2 * half / 4;
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 4; j++) {
        const x = (i - 2) * dx, z = (j - 1.5) * dz;
        function cell(u, depth, t) {
          const c = Math.cos(tau * u), s = Math.sin(tau * u);
          const k = t * 0.5 / Math.max(Math.abs(c), Math.abs(s));
          const hole = (1 - t) * 0.078;
          return [x + (hole + k * dx) * c, y - depth, z + (hole + k * dz) * s];
        }
        surface(16, 1, (u, v) => cell(u, 0, v), '#50c7c0');
        surface(16, 1, (u, v) => cell(u, thickness, v), steel);
        surface(16, 1, (u, v) => cell(u, thickness * v, 0), ink);
      }
    }
    // Rounded front and back edges meet the cylindrical shell.
    for (const sign of [-1, 1]) {
      function margin(u, depth, t) {
        const x = (2 * u - 1) * edge;
        return [x, y - depth, sign * (half + t * (Math.sqrt(radius * radius - x * x) - half))];
      }
      surface(32, 1, (u, v) => margin(u, 0, v), '#50c7c0');
      surface(32, 1, (u, v) => margin(u, thickness, v), steel);
      surface(32, 1, (u, v) => margin(u, thickness * v, 1), silver);
    }
    // Liquid arrives under the preceding downcomer and leaves across the
    // opposite weir. Leave a clearance above the next receiving plate.
    for (const depth of [0, thickness]) {
      surface(28, 1, (u, v) => {
        const z = (u * 2 - 1) * (span - 0.002);
        return [-side * (edge + v * (Math.sqrt(radius * radius - z * z) - edge)), y - depth, z];
      }, depth ? steel : teal);
    }
    const drop = y < 0 ? 0.46 : 0.85;
    box([side * edge, y - drop / 2, 0], [0.044, drop, 2 * span], teal);
    box([side * edge, y + 0.05, 0], [0.058, 0.1, 2 * span], copper);
    for (const z of [-0.42, 0, 0.42]) {
      cylinder([side * 0.92, y + 0.02, z], [side * 0.92, y - drop, z], 0.029, mint, 8);
    }
    for (let i = 0; i < 8; i++) {
      const x = side * ((i * 3) % 5 - 2) * dx, z = ((i * 3) % 4 - 1.5) * dz;
      const height = 0.13 + (i % 3) * 0.102;
      const r = 0.037 + (i % 2) * 0.015;
      // Keep the latitude rings just shy of the poles.
      surface(8, 6, (u, v) => {
        const a = (v - 0.5) * 3.08, w = r * Math.cos(a);
        return [x + w * Math.cos(u * tau), y + height + r * Math.sin(a), z + w * Math.sin(u * tau)];
      }, gold);
    }
  }

  sector([0, 0, 0], 'y', 1.083, 1.16, 3.32, 1.5, tau - 1.5, dark);
  for (const y of [-0.98, 0, 0.98]) {
    sector([0, y - 0.04, 0], 'y', 1.15, 1.187, 0.076, 1.54, tau - 1.54, steel);
  }
  // Access covers are on the uncut side of the shell.
  for (const y of [-0.52, 0.52]) {
    cylinder([0, y, -1.1], [0, y, -1.27], 0.235, steel);
    cylinder([0, y, -1.26], [0, y, -1.32], 0.19, ink);
    cylinder([0, y, -1.31], [0, y, -1.33], 0.143, teal);
  }
  for (const sign of [-1, 1]) {
    const x = sign * 1.12;
    box([x, 0, 0.085], [0.078, 3.3, 0.046], silver);
    // Elliptical heads close against the outlet nozzles.
    surface(48, 10, (u, v) => {
      const a = v * 1.48, r = 1.15 * Math.cos(a);
      return [r * Math.cos(tau * u), sign * (1.66 + 0.44 * Math.sin(a)), r * Math.sin(tau * u)];
    }, steel);
    wall(0, sign * 1.66, 1.218, 0.122, silver);
    wall(0, sign * 1.66, 1.224, 0.025, ink);
    wall(0, sign * 2.115, 0.198, 0.108, dark);
    for (let k = 0; k < 16; k++) {
      const a = tau * k / 16;
      const px = 1.166 * Math.cos(a), pz = 1.166 * Math.sin(a);
      cylinder([px, sign * 1.72, pz], [px, sign * 1.76, pz], 0.036, dark, 6);
    }
  }
  tray(0.98, 1);
  tray(0, -1);
  tray(-0.98, 1);
  wall(0, -1.53, 1.079, 0.19, '#16898b');

  // A small condenser at the top right and reboiler at the bottom left.
  // Copper traces vapour and teal traces liquid up to each exchanger.
  function branch(start, end, y, color) {
    cylinder([start, y, 0], [end, y, 0], 0.083, color, 16);
    const flange = end - Math.sign(end) * 0.13;
    cylinder([flange - 0.048, y, 0], [flange + 0.048, y, 0], 0.153, silver, 16);
  }
  for (const sign of [-1, 1]) {
    const outer = sign > 0 ? copper : teal, inner = sign > 0 ? teal : copper;
    const pt = (x, y) => [sign * x, sign * y, 0];
    const elbow = (x, y, start) => Array.from({ length: 7 }, (_, i) => {
      const a = start - i * tau / 24;
      return pt(x + 0.17 * Math.cos(a), y + 0.17 * Math.sin(a));
    });
    tube([pt(0, 2.15), ...elbow(0.17, 2.39, Math.PI),
      ...elbow(1.83, 2.39, Math.PI / 2), pt(2, 2.24)], 0.085, outer, 16);
    tube([pt(2, 1.55), ...elbow(1.83, 1.48, 0), pt(1.1, 1.31)], 0.085, inner, 16);
    wall(sign * 2, sign * 1.9, 0.274, 0.81, dark);
    for (const y of [1.57, 2.23]) wall(sign * 2, sign * y, 0.315, 0.09, silver);
    for (let j = 0; j < 5; j++) wall(sign * 2, sign * (1.7 + j * 0.1), 0.289, 0.071, steel);
    cylinder(pt(1.21, 1.31), pt(1.3, 1.31), 0.154, silver, 16);
  }
  branch(-1.1, -2.26, 0.42, teal);
  branch(1.83, 2.56, 1.31, teal);
  branch(-1.83, -2.56, -2.56, teal);
  return { yaw: -0.29, pitch: 0.31 };
})
