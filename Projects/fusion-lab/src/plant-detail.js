/* Original, schematic details for the teaching model. No plant dimensions
 * or flows are calculated here. Repeated static pieces share draw calls. */
(function () {
  'use strict';
  const FL = globalThis.FL;
  const T = globalThis.THREE;
  const tau = Math.PI * 2;

  FL.detailPlant = function (plant, base) {
    const G = window.CZLModelGeometry();
    const {group, box, cylinder, sphere, rod, ring, metal, ink, instanceStatic} = G;
    const steel = metal(0x90a7bb), edge = metal(0xcedee4), dark = metal(0x35465a);
    const skirt = metal(0x586e83), safety = 0xe7ac4f, trim = 0x80bcbd;
    const f = plant.foundation = group(plant.group, [0, base, 0]);
    cylinder(f, [0, 0.03, 0], 15.2, 0.15, 0x233040, 'y', 96);
    cylinder(f, [0, 0.11, 0], 13.92, 0.18, 0x172331, 'y', 96);
    // Schematic support ring and shoes under the lower coil set. The outer
    // shell remains open to expose the plasma and divertor.
    cylinder(f, [0, 0.41, 0], 10.28, 0.48, skirt, 'y', 80);
    cylinder(f, [0, 0.86, 0], 9.61, 0.48, 0x263543, 'y', 80);
    ring(f, [0, 1.94, 0], 4.35, 0.48, dark);
    ring(f, [0, 1.04, 0], 9.29, 0.13, edge);
    for (let i = 0; i < 18; i++) {
      const a = tau * i / 18, x = Math.sin(a), z = Math.cos(a);
      box(f, [x * 6.72, 1.28, z * 6.72], [0.84, 0.39, 5.1], dark).rotation.y = a;
      if (z < 0.41) {
        box(f, [x * 8.34, 2.21, z * 8.34], [1.14, 1.68, 1.66], steel).rotation.y = a;
        box(f, [x * 8.34, 2.83, z * 8.34], [1.38, 0.28, 1.95], dark).rotation.y = a;
      }
      cylinder(f, [x * 9.82, 0.73, z * 9.82], 0.16, 0.17, edge, 'y', 6);
    }
    cylinder(f, [0, 2.94, 0], 2.32, 3.78, skirt, 'y', 40);
    for (const y of [1.15, 3.4, 4.84]) cylinder(f, [0, y, 0], 2.5, 0.18, dark);
    ring(f, [0, 0.23, 0], 13.62, 0.075, steel);
    ring(f, [0, 0.13, 0], 15.05, 0.04, ink(0x65a3ad));
    for (let i = 0; i < 72; i++) {
      const a = tau * i / 72;
      box(f, [14.53 * Math.sin(a), 0.14, 14.53 * Math.cos(a)], [0.065, 0.045, i % 6 ? 0.28 : 0.67],
        i % 6 ? steel : safety).rotation.y = a;
    }
    instanceStatic(f);

    // A standing 1.8 m person, with a lamp-coloured hard hat and jacket.
    const worker = plant.person = group(plant.group, [-10.7, base, 12.1]);
    const jacket = 0xf7ba44, boots = 0x425375;
    cylinder(worker, [0, 1.115, 0], 0.196, 0.56, jacket);
    sphere(worker, [0, 1.37, 0], [0.214, 0.12, 0.158], jacket);
    cylinder(worker, [0, 1.06, 0], 0.203, 0.058, 0xf2f9e1);
    sphere(worker, [0, 1.59, 0], [0.133, 0.155, 0.133], 0xe8ae84);
    sphere(worker, [0, 1.692, 0], [0.163, 0.108, 0.154], jacket);
    cylinder(worker, [0, 1.68, 0.03], 0.178, 0.03, jacket);
    for (const side of [-1, 1]) {
      rod(worker, [side * 0.08, 0.88, 0], [side * 0.14, 0.1, 0], 0.091, boots);
      box(worker, [side * 0.14, 0.068, 0.05], [0.19, 0.135, 0.31], dark);
      rod(worker, [side * 0.19, 1.36, 0], [side * 0.286, 0.81, 0.055], 0.067, jacket);
      sphere(worker, [side * 0.286, 0.78, 0.055], [0.07, 0.083, 0.07], dark);
    }
    plant.anchors.person = worker.position.clone().add(new T.Vector3(0, 1.96, 0));

    const cycle = group(plant.sets.cycle, [0, base, 0]);
    const power = group(plant.sets.power, [0, base, 0]);
    function railing(g, x, y, z, length, alongX) {
      const n = Math.ceil(length / 2.4);
      function at(offset, height) {
        return [x + (alongX ? offset : 0), y + height, z + (alongX ? 0 : offset)];
      }
      for (let i = 0; i <= n; i++) {
        const d = length * (i / n - 0.5);
        rod(g, at(d, 0), at(d, 0.92), 0.05, steel, 6);
      }
      for (const h of [0.44, 0.92]) rod(g, at(-length / 2, h), at(length / 2, h), 0.055, safety, 6);
    }
    function walkway(g, x, z, width, depth) {
      box(g, [x, 0.205, z], [width, 0.05, depth], 0x344456);
      for (const side of [-1, 1]) {
        box(g, [x + side * (width / 2 - 0.17), 0.24, z], [0.06, 0.018, depth], 0xa7b6c2);
      }
    }
    walkway(cycle, -29.65, 0, 1.95, 47);
    walkway(power, 32.4, 1, 2.1, 48);
    walkway(power, 47.5, 11, 1.9, 28);

    // Retaining bands, common headers, ladder rungs and service decks.
    const columns = [[-38.4, 3], [-36.4, 5.2], [-34.6, 2.8], [-33.4, 5.4]];
    columns.forEach(([x, z], i) => {
      const height = 12.5 - i * 1.3;
      for (let j = 0; j < 5; j++) cylinder(cycle, [x, 1.8 + height * j / 5, z], 0.692, 0.15, skirt);
      cylinder(cycle, [x, 1.4 + height, z], 0.69, 0.12, edge);
      cylinder(cycle, [x, 2.18 + height, z], 0.17, 0.58, steel);
      if (i === 1 || i === 2) return;
      for (let j = 0; j < height * 2.4; j++)
        box(cycle, [x, 1.6 + j * 0.406, z + 0.78], [0.56, 0.06, 0.06], edge);
      for (const dx of [-0.27, 0.27]) cylinder(cycle, [x + dx, 1.4 + height / 2, z + 0.78], 0.039, height, safety);
    });
    box(cycle, [-36, 6.9, 4.25], [7.64, 0.17, 5.65], skirt);
    for (const z of [1.55, 6.95]) railing(cycle, -36, 6.98, z, 7.4, true);
    for (const x of [-39.55, -32.45]) {
      for (const z of [1.66, 6.87]) cylinder(cycle, [x, 4.1, z], 0.105, 5.5, steel);
      railing(cycle, x, 6.98, 4.25, 5.35, false);
    }
    for (const x of [-28, -25, -22]) {
      for (const z of [15.6, 18.4]) {
        cylinder(cycle, [x, 1.56, z], 0.71, 0.31, steel);
        cylinder(cycle, [x, 3.28, z], 0.665, 0.12, edge);
        cylinder(cycle, [x, 5.6, z], 0.13, 0.63, edge);
      }
      rod(cycle, [x, 5.91, 15.6], [x, 5.91, 18.4], 0.112, steel);
      cylinder(cycle, [x, 5.92, 17], 0.19, 0.39, safety);
    }
    rod(cycle, [-28, 5.9, 17], [-22, 5.9, 17], 0.125, steel);
    for (const y of [0.42, 1, 3.1, 4.35]) cylinder(cycle, [-41, y, 19], 1.74, 0.112, edge);
    cylinder(cycle, [-41, 6.1, 19], 0.39, 0.38, dark);
    cylinder(cycle, [-41, 6.39, 19], 0.32, 0.24, safety);
    for (let i = 0; i < 6; i++) cylinder(cycle, [-39, 3.6 + 3 * i, -13], 0.61 - i * 0.023, 0.23, i % 2 ? safety : edge);
    for (const x of [-25.6, -24, -22.4]) {
      cylinder(cycle, [x, 6.56, -8], 0.61, 0.12, edge);
      cylinder(cycle, [x, 3.7, -8], 0.61, 0.17, dark);
    }
    for (const z of [-7, 7]) {
      for (const y of [0.55, 1.42, 3.42, 8.4, 10.8]) cylinder(power, [24, y, z], 2.21, 0.21, y === 0.55 ? dark : edge);
      cylinder(power, [24, 12.95, z], 0.69, 0.58, skirt);
      cylinder(power, [24, 13.25, z], 0.83, 0.12, steel);
      // Annular service platform with a guard rail, not a solid cap.
      ring(power, [24, 8.3, z], 2.54, 0.39, dark).scale.z = 0.22;
      ring(power, [24, 9.25, z], 2.83, 0.065, safety);
      for (let j = 0; j < 12; j++) {
        const a = tau * j / 12;
        cylinder(power, [24 + Math.cos(a) * 2.83, 8.8, z + Math.sin(a) * 2.83], 0.055, 0.94, edge, 'y', 8);
      }
    }
    instanceStatic(cycle);

    // The centre shaft continues from turbine to generator. The second LP
    // casing has a permanent cutaway to show the rotating blade rows.
    const shaftY = 6.2;
    cylinder(power, [40, shaftY, -0.12], 0.42, 27.8, edge, 'z');
    const openCasing = new T.CylinderGeometry(2.72, 2.72, 6, 56, 1, true, 3.62, tau - 2.4);
    const casing = G.mesh(power, openCasing, steel, [40, shaftY, 2.5]);
    casing.rotation.x = Math.PI / 2;
    for (const z of [-0.48, 5.49]) ring(power, [40, shaftY, z], 2.68, 0.12, edge, 'z');
    for (const z of [-13.5, -8.59, -7.46, -1.54, 7.29, 13.68]) {
      const lp = z > -8 && z < 0, gen = z > 0;
      const r = lp ? 2.71 : gen ? 2.02 : 1.74;
      const y = gen ? 5.9 : lp ? shaftY : 5.8;
      cylinder(power, [40, y, z], r, 0.17, skirt, 'z');
      ring(power, [40, y, z], r, 0.093, edge, 'z');
    }
    const wheel = group(power, [40, shaftY, 2.5]);
    wheel.rotation.x = Math.PI / 2;
    plant.spin.push(wheel);
    for (let row = 0; row < 6; row++) {
      const z = row - 2.5, r = 1.6 + row * 0.16;
      cylinder(wheel, [0, z, 0], 0.87, 0.53, row % 2 ? dark : skirt);
      for (let k = 0; k < 18; k++) {
        const a = tau * k / 18 + row * 0.05;
        const blade = box(wheel, [(r + 0.76) * 0.5 * Math.sin(a), z, (r + 0.76) * 0.5 * Math.cos(a)],
          [0.15, 0.48, r - 0.76], row % 2 ? edge : metal(0xc88e53));
        blade.rotation.set(0, a, 0.45, 'YXZ');
      }
    }
    instanceStatic(wheel);
    for (const sign of [-1, 1]) {
      const x = 40 + 4.22 * sign;
      railing(power, x, 3.4, 0, 29.5, false);
      for (let i = 0; i < 12; i++)
        box(power, [x + 0.33 * sign, 1.86, -13.2 + i * 2.4], [0.16, 2.38, 1.78], i % 3 ? skirt : dark);
      for (let i = 0; i < 10; i++)
        box(power, [40 + sign * 2.3, 2, 18.43 + i * 0.35], [0.53, 2.9, 0.13], steel);
    }
    for (const z of [-11, -7.97, -1, 6.49, 10.52]) {
      box(power, [40, 3.77, z], [3.1, 0.77, 1.5], skirt);
      box(power, [40, 4.54, z], [1.9, 1.06, 1.11], steel);
    }
    for (let i = 0; i < 18; i++) {
      const a = tau * i / 18;
      box(power, [40 + Math.sin(a) * 2.04, 5.9 + Math.cos(a) * 2.04, 10.5],
        [0.17, 0.2, 5.65], metal(0x365775)).rotation.z = -a;
    }
    for (const x of [38.7, 40, 41.3]) {
      for (let i = 0; i < 5; i++) cylinder(power, [x, 3.9 + 0.31 * i, 20], 0.288, 0.12, edge);
    }
    // Cooling tower, basin, inlet lattice, rim and access bands.
    const cx = 57, cz = -12;
    cylinder(power, [cx, 0.49, cz], 9.01, 0.68, skirt, 'y', 64);
    cylinder(power, [cx, 0.84, cz], 8.56, 0.1, 0x327688, 'y', 64);
    for (let j = 0; j < 28; j++) {
      const a = tau * j / 28;
      for (const sign of [-1, 1]) {
        const b = a + sign * Math.PI / 28;
        rod(power, [cx + 8.9 * Math.sin(a), 0.69, cz + 8.9 * Math.cos(a)],
          [cx + 8.68 * Math.sin(b), 2.45, cz + 8.68 * Math.cos(b)], 0.119, steel, 8);
      }
    }
    for (const u of [0, 0.08, 0.25, 0.54, 0.81, 0.94, 0.985, 1]) {
      const r = 4.6 + 4.2 * (1 - u * 1.25) ** 2;
      ring(power, [cx, 2.35 + u * 18.65, cz], r, u === 1 || !u ? 0.22 : 0.055, u < 0.9 ? skirt : edge);
    }
    // Insulators and gently sagging lines between the two towers.
    for (const xz of [[50, 27], [64, 34]]) cylinder(power, [xz[0], 0.43, xz[1]], 2.75, 0.64, skirt, 'y', 6);
    for (const side of [-1, 1]) {
      const dx = side * 4.2 * Math.cos(0.62), dz = side * 4.2 * Math.sin(0.62);
      for (const [x, z] of [[50, 27], [64, 34]]) {
        cylinder(power, [x + dx, 10.18, z + dz], 0.125, 1.32, trim);
      }
      const line = new T.QuadraticBezierCurve3(new T.Vector3(50 + dx, 9.52, 27 + dz),
        new T.Vector3(57 + dx, 7.25, 30.5 + dz), new T.Vector3(64 + dx, 9.52, 34 + dz));
      G.mesh(power, new T.TubeGeometry(line, 22, 0.047, 6, false), edge);
    }
    instanceStatic(power);

    // Direction markers are useful on a paused frame and on touch devices.
    const up = new T.Vector3(0, 1, 0);
    const cone = new T.ConeGeometry(1, 1, 10);
    for (const pipe of Object.values(plant.pipes)) {
      const {path, radius, kind} = pipe;
      let index = 1, span = 0;
      for (let i = 1; i < path.length; i++) {
        const length = path[i].distanceTo(path[i - 1]);
        if (length > span) { span = length; index = i; }
      }
      const a = path[index - 1], b = path[index];
      const marker = G.mesh(pipe.flow.parent, cone, ink(FL.Plant.COLORS[kind]), a.clone().lerp(b, 0.59).toArray());
      marker.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
      const size = Math.max(0.37, radius * 2.1);
      marker.scale.set(size, Math.min(span * 0.75, size * 2.8), size);
      pipe.arrow = marker;
    }
  };
})();
