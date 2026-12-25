(function tokamak({ box, tube, sector, surface, torus, colors, tau }) {
  // The vessel and coils share a D-shaped section. Angles increase from +Z
  // towards +X around the vertical solenoid. A window exposes the plasma in front.
  const { steel, dark, ink, silver, copper, gold, teal, mint } = colors;
  const opening = tau * 3 / 18;
  const polar = (theta, r, y) => [r * Math.sin(theta), y, r * Math.cos(theta)];
  function section(theta, angle, width, height) {
    const r = 2.05 + width * Math.cos(angle + .32 * Math.sin(angle));
    return polar(theta, r, height * Math.sin(angle));
  }
  const ring = (r0, r1, y, h, color, gap = 0) =>
    sector([0, y, 0], 'y', r0, r1, h, gap, tau - gap, color, 64);

  // Continuous plasma with illustrative helical threads in the cutaway.
  surface(80, 32, (u, v) => section(u * tau, v * tau, .61, .87), '#e868cb');
  for (let i = 0; i < 10; i++) {
    const points = [];
    for (let j = 0; j <= 40; j++) {
      const theta = (j / 20 - 1) * (opening + .07);
      points.push(section(theta, i * tau / 10 + .72 * theta, .622, .885));
    }
    tube(points, i % 2 ? .016 : .025, i % 2 ? '#ffb8f8' : '#fff1fa', 6);
  }

  // Inner liner, outer vessel and the annular section faces at the window.
  for (const [width, height, color] of [[.79, 1.12, ink], [.89, 1.23, steel]]) {
    surface(56, 32, (u, v) =>
      section(opening + u * (tau - 2 * opening), v * tau, width, height), color);
  }
  for (const side of [-1, 1]) {
    const theta = side * opening;
    surface(1, 32, (u, v) => section(theta, v * tau, .79 + .1 * u, 1.12 + .11 * u), silver);
    const rim = Array.from({ length: 32 }, (_, i) => section(theta, i * tau / 32, .89, 1.23));
    tube(rim, .031, teal, 8, true);
  }

  // Rectangular magnet packs encircle the chamber. Each winding has a
  // copper face between steel cheeks and a thin insulated outer band.
  for (let i = 3; i < 15; i++) {
    const a = (i + .5) * tau / 18;
    function coilPoint(u, layer, offset) {
      const p = section(a, u * tau, .955 + .204 * layer, 1.31 + .25 * layer);
      p[0] += offset * Math.cos(a);
      p[2] -= offset * Math.sin(a);
      return p;
    }
    for (const side of [-.13, .13]) {
      surface(32, 1, (u, v) => coilPoint(u, v, side), steel);
    }
    surface(32, 1, (u, v) => coilPoint(u, 0, (v - .5) * .26), dark);
    surface(32, 1, (u, v) => coilPoint(u, 1, (v - .5) * .26), copper);
    surface(32, 1, (u, v) => coilPoint(u, 1.025, (v - .5) * .055), gold);

    // Clamps join the outer field coils to the magnet cases.
    for (const side of [-1, 1]) {
      box(polar(a, 2.79, side * 1.17), [.2, .21, .55], dark, [0, a, 0]);
      box(polar(a, 3.04, side * 1.25), [.21, .235, .384], steel, [0, a, 0]);
    }

    // Diagnostic ports sit between the outboard legs of successive coils.
    if (i > 3) {
      const b = i * tau / 18;
      box(polar(b, 3.25, 0), [.51, .46, .79], dark, [0, b, 0]);
      box(polar(b, 3.68, 0), [.58, .54, .11], steel, [0, b, 0]);
      box(polar(b, 3.74, 0), [.43, .39, .055], ink, [0, b, 0]);
      box(polar(b, 3.77, 0), [.29, .08, .032], mint, [0, b, 0]);
    }
  }

  // Six central solenoid modules, then the upper and lower field coils.
  ring(.32, .665, 0, 4.12, dark);
  for (let i = 0; i < 6; i++) {
    const y = (i - 2.5) * .64;
    ring(.657, .76, y, .58, copper);
    ring(.75, .774, y, .043, gold);
  }
  for (const side of [-1, 1]) {
    ring(.29, .825, side * 2, .15, steel);
    ring(.295, .515, side * 2.082, .038, silver);
    ring(1.43, 1.94, side * 1.68, .21, dark);
    ring(1.93, 1.97, side * 1.69, .13, copper);
    torus([0, side * 1.80, 0], [0, 1, 0], 1.70, .057, gold, 64, 8);
    ring(2.86, 3.20, side * 1.25, .21, teal, opening);
    ring(3.19, 3.24, side * 1.25, .107, mint, opening + .012);
  }

  // Radially spaced supports leave the centre bore open.
  ring(.31, 3.35, -2.25, .17, ink);
  ring(3.30, 3.40, -2.23, .12, steel);
  for (let i = 0; i < 18; i++) {
    const a = i * tau / 18;
    box(polar(a, 1.93, -2.11), [.21, .16, 2.55], dark, [0, a, 0]);
    box(polar(a, 1.67, -1.96), [.28, .4, .39], steel, [0, a, 0]);
  }
  return { yaw: -.46, pitch: .49 };
})
