(function spiralWound({ cylinder, torus, sector, surface, colors, tau }) {
  const { silver, steel, ink, dark, mint, teal, copper, gold } = colors;
  const point = (x, r, a) => [x, r * Math.cos(a), r * Math.sin(a)];
  const ring = (x, width, inside, outside, color) =>
    sector([x, 0, 0], 'x', inside, outside, width, 0, tau, color, 64);
  const cut = 2.42;

  // The two faces of the cut show the same winding at different radii.
  // Exaggerate the space between wraps to separate the channels at icon size.
  const turns = 4, step = 0.202;
  for (let wrap = 0; wrap < turns; wrap++) {
    const radius = a => 0.27 + step * (wrap + a / tau);
    const start = cut + 0.04 * wrap;
    const arc = (u, x, offset) => {
      const a = start + u * (tau - start);
      return point(x, radius(a) + offset, a);
    };
    for (const offset of [0, 0.15]) {
      surface(44, 1, (u, v) => arc(u, 4.28 * v - 2.14, offset), offset ? '#b5e3dd' : steel);
    }
    for (const [lo, hi, color] of [[0, 0.032, mint], [0.032, 0.112, teal], [0.112, 0.15, silver]]) {
      for (const edge of [0, 1]) {
        surface(1, 1, (u, v) => arc(edge, 4.28 * u - 2.14, lo + (hi - lo) * v), color);
      }
      // Trace the complete spiral on each intact end of the cartridge.
      for (const sign of [-1, 1]) {
        surface(72, 1, (u, v) =>
          point(sign * 2.14, radius(tau * u) + lo + (hi - lo) * v, tau * u), color);
      }
    }
  }

  // Hollow permeate collector. The radial perforations are shown as dark
  // insets so that they stay visible in the small catalog viewport.
  ring(0, 5.82, 0.172, 0.264, silver);
  ring(0, 5.914, 0.166, 0.175, teal);
  for (let row = 0; row < 8; row++) {
    const a = row * tau / 8 + 0.25;
    for (let i = 0; i < 10; i++) {
      const x = -1.84 + i * 0.396 + (row % 2) * 0.12;
      cylinder(point(x, 0.24, a), point(x, 0.266, a), 0.055, ink, 10);
    }
  }
  sector([0, 0, 0], 'x', 1.24, 1.31, 4.29, cut + 0.16, tau, dark, 48);
  for (const x of [-1.48, 1.48]) {
    sector([x, 0, 0], 'x', 1.3, 1.338, 0.105, cut + 0.19, tau - 0.03, steel, 48);
  }
  for (const a of [cut + 0.16, tau]) {
    cylinder(point(-2.15, 1.28, a), point(2.15, 1.28, a), 0.04, copper, 12);
  }

  // End restraints leave the wound cross-section visible between spokes.
  for (const sign of [-1, 1]) {
    ring(sign * 2.04, 0.18, 0.265, 1.245, ink);
    ring(sign * 2.15, 0.25, 1.228, 1.34, steel);
    ring(sign * 1.95, 0.074, 1.231, 1.326, teal);
    ring(sign * 2.23, 0.14, 0.261, 0.342, dark);
    ring(sign * 2.305, 0.038, 0.26, 0.321, silver);
    ring(sign * 2.81, 0.15, 0.26, 0.321, teal);
    ring(sign * 2.932, 0.065, 0.171, 0.289, silver);
    torus([sign * 2.28, 0, 0], [1, 0, 0], 1.23, 0.021, gold, 64, 8);
    for (let i = 0; i < 12; i++) {
      const a = tau * i / 12 + 0.21;
      cylinder(point(sign * 2.27, 1.286, a), point(sign * 2.32, 1.286, a), 0.036, dark, 6);
      if (i % 2 === 0) {
        cylinder(point(sign * 2.218, 0.324, a), point(sign * 2.218, 1.24, a), 0.041, steel, 10);
      }
    }
  }
  return { yaw: -0.72, pitch: 0.38 };
})
