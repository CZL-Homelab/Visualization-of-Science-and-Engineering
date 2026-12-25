(function motor({ cylinder, box, tube, sector, torus, colors, tau }) {
  // A two-pole inner rotor. The output shaft points along +Z. Remove the
  // two near-side teeth of a six-slot stator to expose the magnet segments.
  const { steel, silver, dark, ink, copper, gold, teal, mint, blue, red } = colors;
  const at = (a, r, z, t = 0) => [
    r * Math.cos(a) - t * Math.sin(a), r * Math.sin(a) + t * Math.cos(a), z
  ];
  function disk(r, start, end, color) {
    cylinder([0, 0, start], [0, 0, end], r, color, 64);
  }
  function bolt(a, r, z, direction = 1) {
    cylinder(at(a, r, z), at(a, r, z + direction * .064), .082, silver, 12);
    cylinder(at(a, r, z + direction * .058), at(a, r, z + direction * .068), .043, ink, 6);
  }

  // Flanged jacket, axial cooling fins and the stacked back iron.
  const arc = (inner, outer, length, z, color, end = 1.98) =>
    sector([0, 0, z], 'z', inner, outer, length, -end, end, color, 48);
  arc(2.08, 2.28, 2.54, 0, steel);
  arc(2.25, 2.40, 3.16, 0, '#21677c', 1.972);
  for (const side of [-1, 1]) {
    arc(2.19, 2.54, .17, side * 1.51, dark);
    arc(2.22, 2.50, .09, side * 1.62, steel);
    arc(2.38, 2.44, .08, side * 1.36, teal, 1.968);
    for (let i = -3; i <= 3; i++) bolt(i * .60, 2.35, side * 1.66, side);
  }
  for (let i = -10; i <= 10; i++) {
    const a = i * .19;
    box(at(a, 2.46, 0), [.18, .062, 2.50], '#52899e', [0, 0, a]);
  }
  for (let i = -6; i <= 6; i++) arc(2.074, 2.26, .034, i * .19, dark, 1.989);

  // Each turn follows a rounded rectangular loop in the axial/tangential
  // plane around its tooth. End turns project beyond the laminated core.
  for (const a of [-tau / 4, -tau / 12, tau / 12, tau / 4]) {
    box(at(a, 1.76, 0), [.70, .58, 2.42], steel, [0, 0, a]);
    sector([0, 0, 0], 'z', 1.37, 1.50, 2.48, a - .446, a + .446, silver, 14);
    for (const r of [1.52, 2.04]) {
      box(at(a, r, 0), [.055, 1.02, 2.84], ink, [0, 0, a]);
    }
    for (let turn = 0; turn < 6; turn++) {
      const r = 1.58 + .08 * turn;
      const points = [];
      for (let corner = 0; corner < 4; corner++) {
        const x = corner === 0 || corner === 3 ? .305 : -.305;
        const z = corner < 2 ? 1.245 : -1.245;
        for (let j = 0; j <= 4; j++) {
          const t = (corner + j / 4) * tau / 4;
          points.push(at(a, r, z + .17 * Math.sin(t), x + .17 * Math.cos(t)));
        }
      }
      tube(points, .039, turn % 3 === 0 ? gold : copper, 8, true);
    }
  }

  // Alternating permanent magnet arcs and a recessed front retaining plate.
  disk(1.078, -1.21, 1.21, dark);
  for (let i = 0; i < 2; i++) {
    const start = .03 + i * Math.PI;
    sector([0, 0, 0], 'z', 1.07, 1.263, 2.35, start, start + 3.065, i ? blue : red, 40);
  }
  disk(.99, 1.20, 1.26, ink);
  torus([0, 0, 1.25], [0, 0, 1], .94, .034, steel, 48, 8);
  for (let i = 0; i < 6; i++) bolt(i * tau / 6, .733, 1.253);
  disk(.46, 1.25, 1.39, steel);
  disk(.36, 1.37, 1.45, dark);
  disk(.235, 1.42, 3.16, silver);
  disk(.116, 3.15, 3.17, dark);
  box([-.13, .19, 2.58], [.115, .095, .94], steel, [0, 0, .6]);

  // The exposed back plate carries a schematic six-switch bridge.
  disk(2.34, -1.98, -1.82, dark);
  disk(2.17, -1.84, -1.745, '#08867f');
  disk(.52, -1.76, -1.61, steel);
  torus([0, 0, -1.743], [0, 0, 1], 1.94, .021, mint, 56, 6);
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + (i - 2.5) * .39;
    box(at(a, 1.57, -1.67), [.36, .31, .16], ink, [0, 0, a]);
    box(at(a, 1.57, -1.58), [.21, .22, .025], dark, [0, 0, a]);
    for (const offset of [-.105, 0, .105]) {
      box(at(a, 1.81, -1.717, offset), [.167, .048, .06], gold, [0, 0, a]);
    }
  }
  disk(.85, -2.12, -1.96, steel);
  disk(.44, -2.17, -2.11, ink);
  for (let i = 0; i < 12; i++) {
    const a = i * tau / 12;
    box(at(a, 1.42, -2.01), [1.25, .08, .095], steel, [0, 0, a]);
    if (i % 2 === 0) bolt(a, 2.15, -1.976, -1);
  }
  return { yaw: .91, pitch: .27 };
})
