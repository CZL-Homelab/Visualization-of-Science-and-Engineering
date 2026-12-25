/* Desalination teaching models. Distances and time are illustrative. The
 * field values and flow direction come from the same state as the 2D plots. */
(function () {
  'use strict';
  const DL = window.DL, T = window.THREE;
  const {view, corners} = window.CZLModel;
  const {PI, sin, cos} = Math, tau = PI * 2;
  const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const steel = 0xbacbd7, graphite = 0x334e62, enamel = 0xe6edf0;
  const blue = 0x479bdc, copper = 0xef9e49, aqua = 0x0dc4ae, red = 0xe95950;
  function osmosis(host, state) {
    let plate, saline, ions, water, net, pressure, pointer;
    const frame = corners([-2.54, -0.32, -1], [2.54, 1.85, 1]);
    frame.push(...corners([0.1, 1.85, -0.85], [2.27, 3.15, 0.85]));
    return view(host, {
      title: '半透膜与盐水侧加压装置', state, bounds: frame,
      presets: [
        {name: '立体视角', az: -0.42, el: 0.32},
        {name: '正面观察', az: 0, el: 0.02},
        {name: '膜面观察', az: -1.13, el: 0.46}
      ],
      legend: [['水分子', '#338dcc'], ['盐离子', '#eb9238'], ['半透膜', '#986acf'], ['净水流', '#0aaf99']],
      build(g, k) {
        const {group, box, cylinder, ring, rod, ink, metal, glass, beads, arrow, label} = k;
        const alloy = metal(steel), dark = metal(graphite);
        k.shadow(g, [0, -0.33, 0], 7.3, 3.3, 0.34);
        box(g, [0, -0.16, 0], [4.98, 0.21, 1.94], dark);
        box(g, [0, -0.035, 0], [4.83, 0.075, 1.89], alloy);
        // The piston and the load gauge are on the saline chamber only.
        for (const sign of [-1, 1]) {
          const x = 2.31 * sign;
          for (const z of [-0.82, 0.82]) {
            cylinder(g, [x, -0.28, z], 0.14, 0.09, dark);
            cylinder(g, [x, 0.89, z], 0.043, 1.8, alloy);
            cylinder(g, [x, 1.81, z], 0.083, 0.08, dark, 'y', 6);
            cylinder(g, [x, 0.05, z], 0.08, 0.1, dark, 'y', 6);
          }
          box(g, [x, 0.87, 0], [0.052, 1.72, 1.65], glass(0x90cce5, 0.22));
          box(g, [x, 1.75, 0], [0.12, 0.078, 1.72], alloy);
          const z = 0.82 * sign;
          box(g, [0, 0.87, z], [4.6, 1.74, 0.026], glass(0x9cd2e7, 0.085));
          box(g, [0, 1.75, z], [4.68, 0.06, 0.07], alloy);
          box(g, [0, 0.9, z], [0.105, 1.8, 0.09], 0x715896);
          for (let i = 1; i <= 12; i++) {
            box(g, [sign * 2.11, 0.12 * i, 0.838], [i % 4 ? 0.08 : 0.18, 0.015, 0.015], ink(0x486779));
          }
        }
        box(g, [-1.16, 0.654, 0], [2.245, 1.31, 1.58], glass(blue, 0.26));
        box(g, [-1.16, 1.31, 0], [2.245, 0.012, 1.58], glass(blue, 0.32));
        saline = box(g, [1.16, 0.655, 0], [2.245, 1.31, 1.58], glass(0xf3b86c, 0.25));
        // The mesh pattern identifies the selective barrier. Its apertures
        // are symbolic and do not specify a pore size or rejection mechanism.
        box(g, [0, 0.9, 0], [0.055, 1.81, 1.65], glass(0x9764c2, 0.49));
        for (let i = -5; i <= 5; i++) {
          box(g, [0, 0.9, i * 0.14], [0.064, 1.78, 0.009], 0x9565c3);
          box(g, [0, 0.9 + i * 0.15, 0], [0.064, 0.009, 1.6], 0x9565c3);
        }
        box(g, [0, 1.82, 0], [0.135, 0.08, 1.77], 0x8257ae);
        plate = group(g, [1.16, 1.31, 0]);
        box(plate, [0, 0.038, 0], [2.22, 0.075, 1.57], 0x233e52);
        box(plate, [0, 0.115, 0], [2.21, 0.1, 1.56], alloy);
        cylinder(plate, [0, 0.195, 0], 0.32, 0.08, dark);
        cylinder(plate, [0, 0.58, 0], 0.136, 0.76, metal(0xe0edf2));
        for (const dz of [-0.49, 0.49]) {
          for (const dx of [-0.83, 0.83]) {
            cylinder(plate, [dx, 0.18, dz], 0.062, 0.05, dark, 'y', 6);
          }
          rod(g, [0.22, 1.76, dz], [0.22, 2.62, dz], 0.035, alloy);
          rod(g, [2.1, 1.76, dz], [2.1, 2.62, dz], 0.035, alloy);
          box(g, [1.16, 2.61, dz], [2.05, 0.09, 0.12], alloy);
        }
        box(g, [1.16, 2.6, 0], [0.7, 0.12, 1.1], dark);
        cylinder(g, [1.16, 2.33, 0], 0.251, 0.64, 0xd5893b);
        for (const y of [2.04, 2.55, 2.69]) cylinder(g, [1.16, y, 0], 0.282, 0.08, dark);
        cylinder(g, [1.16, 2.68, 0.52], 0.414, 0.19, dark, 'z', 48);
        cylinder(g, [1.16, 2.68, 0.62], 0.362, 0.025, enamel, 'z', 48);
        ring(g, [1.16, 2.68, 0.635], 0.375, 0.035, alloy, 'z');
        for (let i = 0; i <= 10; i++) {
          const a = (i / 10 - 0.5) * 1.48 * PI;
          box(g, [1.16 + 0.29 * sin(a), 2.68 + 0.29 * cos(a), 0.641], [0.02, 0.059, 0.01], graphite).rotation.z = -a;
        }
        pointer = group(g, [1.16, 2.68, 0.665]);
        box(pointer, [0, 0.11, 0], [0.03, 0.27, 0.021], ink(0xc2472c));
        cylinder(pointer, [0, 0, 0.01], 0.044, 0.03, dark, 'z');
        pressure = group(g);
        for (const x of [0.56, 1.76]) arrow(pressure, [x, 2.36, 0.24], [x, 1.61, 0.24], 0.042, ink(0xd77926));
        water = beads(g, blue, 66);
        ions = beads(g, copper, 48);
        net = arrow(g, [-0.85, 0, 0], [0.85, 0, 0], 0.055, ink(0x059f8c));
        net.position.set(0, 0.67, 0.96);
        label('半透膜', [0, 1.84, -0.22]);
        label('盐水侧活塞', s => [1.92, 1.465 - s.appliedBar * 0.003, 0.58]);
        label('淡水', [-1.53, 0.36, 0.54], 'bottom');
        label('盐水与离子', [1.31, 0.4, 0.63], 'bottom');
      },
      tick(g, s, t) {
        const direction = s.direction === 'in' ? 1 : s.direction === 'out' ? -1 : 0;
        const level = 1.31 - s.appliedBar * 0.003;
        plate.position.y = saline.scale.y = level;
        saline.position.y = level / 2;
        pointer.rotation.z = (0.5 - clamp(s.appliedBar / 65, 0, 1)) * 1.48 * PI;
        pressure.visible = s.appliedBar > 0;
        net.visible = direction !== 0;
        net.rotation.y = direction === -1 ? PI : 0;
        for (let i = 0; i < 66; i++) {
          // Balanced: equal opposing crossings. Salt never crosses the film.
          const sign = direction || (i % 2 ? 1 : -1);
          const v = direction ? 0.036 + 0.1 * s.flux : 0.025;
          const x = sign * (((i * 0.618 + t * v) % 1) - 0.5) * 4.29;
          water.place(i, x, 0.13 + (i * 0.357 % 1) * (level - 0.26) + 0.02 * sin(i + t), (i * 0.787 % 1 - 0.5) * 1.38, 0.044);
        }
        water.commit();
        const count = Math.max(1, Math.round(48 * s.tds / 70000));
        for (let i = 0; i < count; i++) {
          ions.place(i, 0.16 + (i * 0.56984 % 1) * 2.0, 0.13 + (i * 0.21361 % 1) * (level - 0.26) + 0.028 * sin(i + t), (i * 0.743 % 1 - 0.5) * 1.36, 0.069);
        }
        ions.commit(count);
      },
      describe(s) {
        const net = s.direction === 'in' ? '渗透，淡水 → 盐水' : s.direction === 'out' ? '反渗透，盐水 → 淡水' : '动态平衡，净通量为零';
        return net + '　·　π ' + s.pi.toFixed(1) + ' bar　·　外压 ' + s.appliedBar.toFixed(1) + ' bar　·　压头与活塞行程为示意';
      }
    });
  }

  // X is the element axis. Angle zero is the top of the tube, positive
  // angles wind toward +Z. The cutaway removes a real longitudinal sector.
  const radial = (x, r, a) => [x, r * cos(a), r * sin(a)];
  function sleeve(x0, x1, inner, outer, a0, a1) {
    const shape = new T.Shape();
    shape.absarc(0, 0, outer, a0 + PI / 2, a1 + PI / 2, false);
    shape.absarc(0, 0, inner, a1 + PI / 2, a0 + PI / 2, true);
    shape.closePath();
    return new T.ExtrudeGeometry(shape, {depth: x1 - x0, bevelEnabled: false, curveSegments: 48})
      .rotateY(PI / 2).translate(x0, 0, 0);
  }
  const windRadius = a => 0.314 + 0.235 * a / tau;
  const turns = 4.25 * tau;
  function wrapGeometry(start, end, offset, removed) {
    const pos = [], indices = [];
    const n = 408;
    for (let i = 0; i <= n; i++) {
      const a = turns * i / n, r = windRadius(a) + offset;
      pos.push(...radial(start, r, a), ...radial(end, r, a));
      const phase = (a - 0.5 * turns / n + tau) % tau;
      if (i && (removed == null || removed === (phase < PI * 0.72 || phase > PI * 1.93))) {
        const j = 2 * i;
        indices.push(j - 2, j - 1, j, j - 1, j + 1, j);
      }
    }
    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geom.setIndex(indices); geom.computeVertexNormals();
    return geom;
  }

  function collector(g, k) {
    // Cut out real perforations in a flat repeat cell, then roll it onto the
    // pipe. The transparent channel and the solid inlet plug are independent.
    const r = 0.253, w = 0.45, n = 8, h = tau * r / n;
    const cell = new T.Shape();
    cell.moveTo(-w / 2, -h / 2);
    cell.lineTo(w / 2, -h / 2); cell.lineTo(w / 2, h / 2);
    cell.lineTo(-w / 2, h / 2); cell.closePath();
    const hole = new T.Path();
    hole.absarc(0, 0, 0.055, 0, tau, true);
    cell.holes.push(hole);
    const geom = new T.ExtrudeGeometry(cell, {depth: 0.026, bevelEnabled: false, curveSegments: 8});
    const points = geom.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const a = points.getY(i) / r, radius = r + points.getZ(i);
      points.setXYZ(i, points.getX(i), radius * cos(a), radius * sin(a));
    }
    geom.computeVertexNormals();
    const wall = k.batch(g, geom, k.metal(0xccdeea), 10 * n);
    for (let i = 0; i < 10 * n; i++) {
      wall.place(i, (Math.floor(i / n) - 4.5) * w, 0, 0, 1, 1, 1, i % n * tau / n);
    }
    wall.commit();
    k.cylinder(g, [-2.31, 0, 0], 0.286, 0.13, graphite, 'x');
    k.cylinder(g, [0, 0, 0], 0.212, 4.5, k.glass(aqua, 0.55), 'x');
  }

  function spiralRO(host, state) {
    let cover, drain, outlet, reject, outletArrow;
    const feed = [];
    const bounds = [];
    for (let i = 0; i < 32; i++) {
      for (const x of [-2.5, 2.5]) bounds.push(radial(x, 1.52, i * tau / 32));
    }
    bounds.push([-3.7, -0.23, 0.7], [4.25, 1.04, 0.91], [3.86, -0.3, -0.3]);
    return view(host, {
      title: '卷式反渗透膜元件与三条水路', state, bounds, cutaway: true,
      presets: [
        {name: '立体剖视', az: 0.64, el: 0.32},
        {name: '沿轴观察', az: PI / 2, el: 0},
        {name: '侧面流向', az: 0, el: 0.06}
      ],
      legend: [['进水 · 轴向流动', '#e29136'], ['产水 · 卷入中心管', '#09b59c'], ['浓水 · 端部排出', '#e35b52']],
      build(g, k) {
        const {group, mesh, cylinder, rod, pipe, stream, metal, glass, ink, label, arrow} = k;
        cover = group(g);
        k.shadow(g, [0, -1.61, 0], 7.8, 4.4, 0.32);
        const a0 = 0.72 * PI, a1 = 1.93 * PI;
        for (const [body, from, to] of [[g, a0, a1], [cover, a1, tau + a0]]) {
          mesh(body, sleeve(-2.27, 2.27, 1.344, 1.428, from, to), metal(0x5c778a));
          for (const sign of [-1, 1]) {
            for (const [x, w, r, material] of [
              [1.75, 0.055, 1.45, metal(steel)], [1.89, 0.035, 1.44, aqua],
              [2.15, 0.2, 1.49, metal(steel)], [2.31, 0.125, 1.445, graphite]
            ]) {
              mesh(body, sleeve(sign * x - w / 2, sign * x + w / 2, 1.336, r, from, to), material);
            }
          }
        }
        for (const angle of [a0, a1]) {
          rod(g, radial(-2.35, 1.379, angle), radial(2.35, 1.379, angle), 0.028, 0xeac398);
        }
        // Paired membrane faces and a textured permeate spacer form a leaf.
        // Retain an uncut strip at the outlet to expose the entire spiral.
        for (const [offset, material] of [[0, 0xa5bfd4], [0.026, 0x229889], [0.052, 0xe7f0ee]]) {
          mesh(g, wrapGeometry(-2.23, 1.94, offset, false), material);
          mesh(cover, wrapGeometry(-2.23, 1.94, offset, true), material);
          mesh(g, wrapGeometry(1.94, 2.28, offset, null), material);
        }
        for (let i = 0; i < 4; i++) {
          const edge = a0 + tau * i;
          for (const [dr, col] of [[0, 0x81a8c3], [0.028, 0x148a83], [0.052, 0xe2f0ed]]) {
            const r = windRadius(edge) + dr;
            rod(g, radial(-2.2, r, edge), radial(1.94, r, edge), 0.015, col);
          }
        }
        collector(g, k);
        for (let i = 0; i < 10; i++) {
          const a = i * tau / 10;
          for (const x of [-2.348, 2.348]) {
            cylinder(g, radial(x, 1.391, a), 0.052, 0.11, metal(steel), 'x', 6);
          }
        }
        for (const x of [-2.286, 2.316]) {
          mesh(g, sleeve(x, x + 0.063, 1.335, 1.452, 0, tau), metal(0xa5b6c3));
          for (let i = 0; i < 6; i++) {
            const a = tau * i / 6;
            rod(g, radial(x, 0.27, a), radial(x, 1.35, a), 0.029, metal(0xccdce0));
          }
        }
        // Feed and retentate share the axial spacer, outside the sealed
        // permeate tube. Only the permeate stream follows the winding inward.
        const theta = 0.585 * PI;
        for (let i = 0; i < 4; i++) {
          const r = windRadius(theta + i * tau) + 0.14;
          const path = pipe(g, [radial(-3.32, r, theta), radial(2.27, r, theta)], 0.027, glass(copper, 0.58));
          feed.push(stream(g, path, 0xe48222, 0.037, 16));
        }
        arrow(g, [-3.68, -0.2, 0.76], [-2.56, -0.2, 0.76], 0.047, ink(0xdd7c1b));
        const spiral = [];
        for (let i = 0; i <= 272; i++) {
          const a = turns * (1 - i / 272);
          spiral.push(new T.Vector3(...radial(0.225, windRadius(a) + 0.026, a)));
        }
        spiral.unshift(new T.Vector3(...radial(0.225, 1.432, turns)));
        spiral.push(new T.Vector3(0.225, 0, 0), new T.Vector3(2.3, 0, 0));
        const winding = new T.CatmullRomCurve3(spiral);
        pipe(g, winding, 0.018, glass(aqua, 0.68));
        drain = stream(g, winding, 0x00bc9d, 0.048, 84);
        const clean = pipe(g, [[2.23, 0, 0], [3.5, 0, 0]], 0.216, glass(0x0fb8a7, 0.37));
        for (const x of [2.36, 2.55, 3.43]) {
          mesh(g, sleeve(x, x + 0.075, 0.197, 0.292, 0, tau), metal(steel));
        }
        outlet = stream(g, clean, 0x05b59a, 0.07, 9);
        outletArrow = arrow(g, [3.48, 0, 0], [3.93, 0, 0], 0.066, ink(0x00ac93));
        const waste = pipe(g, [[2.23, -0.26, 0.95], [2.68, -0.26, 0.95], [2.68, 1.02, 0.95], [3.78, 1.02, 0.95]], 0.136, glass(red, 0.52), 0.22);
        reject = stream(g, waste, 0xdb4536, 0.058, 14);
        for (const [x, y] of [[2.43, -0.26], [3.66, 1.02]]) {
          mesh(g, sleeve(x, x + 0.092, 0.123, 0.182, 0, tau).translate(0, y, 0.95), metal(steel));
        }
        arrow(g, [3.73, 1.02, 0.95], [4.22, 1.02, 0.95], 0.058, ink(red));
        label('进水', [-3.2, -0.2, 0.76]);
        label('卷绕膜片', [0.05, 0.86, -0.18], 'top', (s, cut) => cut);
        label('浓水出口', [3.66, 1.02, 0.95]);
        label('带孔集水管', [-0.6, 0, 0.26], 'bottom', (s, cut) => cut);
        label('产水出口', [3.4, 0, 0], 'bottom');
      },
      tick(g, s, t, cut) {
        cover.visible = !cut;
        for (let i = 0; i < feed.length; i++) feed[i](t * 0.14 + i * 0.16);
        const fraction = s.feasible ? s.recovery : 0;
        drain(t * (0.036 + 0.0016 * clamp(s.flux, 0, 30)), fraction);
        outlet(t * 0.34, fraction);
        outletArrow.visible = s.feasible;
        reject(t * 0.2, 1 - fraction);
      },
      describe(s) {
        return '净驱动压 ' + s.netPressure.toFixed(1) + ' bar　·　通量 ' + s.flux.toFixed(1) + ' LMH　·　' +
          (s.feasible ? '产水 ' + s.outlet.P.toFixed(0) + ' m³/h' : '目标工况压力不足，停止产水') + '　·　流道放大示意';
      }
    });
  }

  // A coastal process train. The city connection and the offshore diffuser
  // have separate manifolds. Do not interpret the scale as a setback distance.
  function plant(host, state) {
    const feed = [], product = [], waste = [];
    const bounds = corners([-6.65, -0.62, -2.98], [6.65, 0.12, 3.58]);
    bounds.push(...corners([-5.1, 0, -2.45], [4.54, 2.03, 0.27]), [5.8, 2.92, -1.99]);
    return view(host, {
      title: '沿海反渗透淡化厂取水、处理、供水及回排', state, bounds,
      presets: [
        {name: '全厂鸟瞰', az: -0.47, el: 0.56},
        {name: '俯视管线', az: 0, el: 1.49},
        {name: '膜组近景', az: 0.46, el: 0.31, bounds: corners([-2.75, 0, -1.83], [2.1, 1.94, 0.6])},
        {name: '排放支线', az: 0.31, el: 0.68, bounds: corners([-2.35, -0.39, 0.35], [2.38, 0.9, 3.58])}
      ],
      legend: [['海水进口', '#df8820'], ['产水及配水', '#0ba892'], ['浓盐水支线', '#ea5d55']],
      build(g, k) {
        const {box, cylinder, ring, sphere, rod, metal, ink, glass, label} = k;
        const alloy = metal(steel), dark = metal(graphite), rail = 0xf3b964;
        const paths = {
          feed: [feed, 0xe79527, 0xffe493], clean: [product, 0x08a697, 0x91ffdc], waste: [waste, 0xda5147, 0xffc5ae]
        };
        function conduit(which, path, radius = 0.088, n = 16) {
          const [list, color, light] = paths[which];
          const curve = k.pipe(g, path, radius, glass(color, 0.66), 0.15);
          list.push(k.stream(g, curve, light, radius * 0.68, n));
        }
        function deck(p, size) {
          box(g, p, size, 0x718797);
          const [x, y, z] = p;
          box(g, [x, y + size[1] / 2, z], [size[0], 0.048, size[2]], 0xdde6e8);
          k.shadow(g, [x, 0.008, z], size[0] * 1.62, size[2] * 1.53, 0.36);
        }

        // Quay and sea. Water-line details sit below the two exposed pipes.
        k.shadow(g, [0, -0.66, 0], 18.6, 9.2, 0.42);
        box(g, [0, -0.475, 0.3], [13.3, 0.29, 6.56], dark);
        box(g, [0, -0.18, -0.93], [13.3, 0.34, 4.1], 0xb1c0c6);
        box(g, [0, -0.012, -0.93], [13.3, 0.024, 4.1], 0xd7e0e1);
        box(g, [0, -0.23, 2.35], [13.29, 0.27, 2.46], 0x418dab);
        box(g, [0, -0.071, 2.35], [13.29, 0.08, 2.46], glass(0x69cee2, 0.6)).renderOrder = -5;
        for (let i = 0; i < 42; i++) {
          const x = ((i * 0.619 + 0.17) % 1 - 0.5) * 12.45;
          const z = 1.23 + (i * 0.341 % 1) * 2.23;
          box(g, [x, -0.029, z], [0.19 + 0.27 * (i % 4) / 3, 0.006, 0.021], ink(0xbcebf3, 0.55));
        }
        for (let i = -6; i <= 6; i++) {
          box(g, [i, 0.02, 1.06], [0.96, 0.12, 0.14], 0x70858f);
          box(g, [i, 0.088, 1.06], [0.48, 0.014, 0.145], rail);
          box(g, [i, 0.01, -2.68], [0.54, 0.019, 0.054], enamel);
        }
        // Intake screen isolated from the red diffuser header.
        const ix = -5.86;
        cylinder(g, [ix, 0.1, 2.62], 0.4, 0.34, 0x315e75);
        for (let i = 0; i < 14; i++) {
          cylinder(g, [ix + 0.43 * cos(tau * i / 14), 0.16, 2.62 + 0.43 * sin(tau * i / 14)], 0.022, 0.37, alloy, 'y', 8);
        }
        for (const y of [0.025, 0.34]) ring(g, [ix, y, 2.62], 0.43, 0.041, alloy);
        cylinder(g, [ix, 0.34, 2.62], 0.39, 0.046, 0x86a4b7);
        conduit('feed', [[ix, 0.19, 2.62], [ix, 0.59, 2.62], [ix, 0.59, -1.91], [-4.73, 0.59, -1.91]], 0.115, 23);
        for (const z of [-1.41, 0.74, 1.28, 2.17]) cylinder(g, [ix, 0.59, z], 0.156, 0.09, dark, 'z');

        // Two open pretreatment cells with actual baffles, a shared bridge,
        // aluminium steps and guard rails.
        deck([-4.03, 0.07, -0.94], [2.38, 0.14, 3.12]);
        for (const x of [-4.56, -3.5]) {
          for (const dx of [-0.51, 0.51]) box(g, [x + dx, 0.49, -0.98], [0.074, 0.71, 2.75], 0x91aab8);
          for (const z of [-2.315, 0.355]) box(g, [x, 0.49, z], [1.07, 0.72, 0.08], enamel);
          box(g, [x, 0.49, -0.98], [0.962, 0.4, 2.57], x < -4 ? 0x66b4c6 : 0x75ccca);
          for (let i = 0; i < 6; i++) {
            box(g, [x + (i % 2 ? 0.09 : -0.09), 0.677, -2 + i * 0.41], [0.81, 0.11, 0.036], enamel);
          }
        }
        for (let i = 0; i < 9; i++) box(g, [-5.02 + i * 0.245, 0.88, -0.83], [0.225, 0.074, 0.46], alloy);
        for (const z of [-1.03, -0.63]) {
          for (const x of [-5.12, -4.03, -2.94]) cylinder(g, [x, 1.065, z], 0.022, 0.38, dark);
          rod(g, [-5.13, 1.25, z], [-2.93, 1.25, z], 0.03, rail);
        }
        for (let i = 0; i < 4; i++) box(g, [-4.02, 0.2 + i * 0.165, 0.86 - i * 0.15], [0.42, 0.07, 0.16], alloy);
        conduit('feed', [[-3.12, 0.54, 0.04], [-2.09, 0.54, 0.04]], 0.101, 7);

        // Pump casing, shaft coupling, motor fins and a pressure dial.
        deck([-2.09, 0.09, -0.89], [1.18, 0.18, 2.64]);
        box(g, [-2.09, 0.27, -1.09], [0.6, 0.16, 1.89], dark);
        cylinder(g, [-2.09, 0.63, -1.48], 0.364, 1.09, 0x257c85, 'z');
        for (let i = 0; i < 7; i++) cylinder(g, [-2.09, 0.63, -1.91 + i * 0.131], 0.401, 0.04, 0x52989f, 'z');
        cylinder(g, [-2.09, 0.63, -0.65], 0.156, 0.73, alloy, 'z');
        cylinder(g, [-2.09, 0.63, -0.17], 0.421, 0.41, 0x32667b, 'z');
        ring(g, [-2.09, 0.63, 0.053], 0.355, 0.043, alloy, 'z');
        cylinder(g, [-2.09, 0.63, 0.07], 0.14, 0.075, rail, 'z');
        rod(g, [-2.09, 0.89, -0.18], [-2.09, 1.25, -0.18], 0.036, alloy);
        cylinder(g, [-2.09, 1.31, -0.18], 0.179, 0.082, dark, 'z');
        cylinder(g, [-2.09, 1.31, -0.132], 0.143, 0.018, enamel, 'z');
        rod(g, [-2.09, 1.31, -0.115], [-2.01, 1.392, -0.115], 0.014, red);
        conduit('feed', [[-1.81, 0.67, -0.15], [-1.32, 0.67, -0.15], [-1.32, 0.67, -0.59], [-1.14, 0.67, -0.59]], 0.102, 7);

        // Six parallel pressure vessels. Centre ports collect permeate, while
        // the separate eccentric ports lead down to the reject manifold.
        deck([0.32, 0.075, -1.1], [3.25, 0.15, 2.29]);
        for (const x of [-0.59, 1.13]) {
          for (const z of [-2.14, -0.075]) box(g, [x, 1.04, z], [0.091, 1.83, 0.093], dark);
          for (const y of [0.28, 0.84, 1.4, 1.96]) box(g, [x, y, -1.1], [0.105, 0.072, 2.15], dark);
        }
        for (const z of [-1.63, -0.59]) {
          for (const y of [0.56, 1.12, 1.68]) {
            cylinder(g, [0.285, y, z], 0.23, 2.45, enamel, 'x', 40);
            for (const x of [-0.89, 1.46]) cylinder(g, [x, y, z], 0.24, 0.14, 0x1e7185, 'x');
            for (const x of [-0.59, 1.13]) cylinder(g, [x, y, z], 0.243, 0.067, alloy, 'x');
            cylinder(g, [-1.056, y, z], 0.085, 0.2, copper, 'x');
            cylinder(g, [1.72, y, z], 0.058, 0.42, aqua, 'x');
            rod(g, [1.48, y, z + 0.14], [1.64, y, z + 0.39], 0.051, red);
          }
          for (const [x, dz, color] of [[-1.14, 0, copper], [1.91, 0, aqua], [1.64, 0.39, red]]) {
            cylinder(g, [x, 1.108, z + dz], 0.077, 1.27, color);
          }
        }
        for (const [x, z, y, color] of [[-1.14, -1.11, 0.67, copper], [1.91, -1.11, 0.58, aqua], [1.64, -0.72, 0.55, red]]) {
          cylinder(g, [x, y, z], 0.081, 1.06, color, 'z');
        }
        conduit('clean', [[1.91, 0.58, -1.63], [2.28, 0.58, -1.63], [2.28, 1.55, -1.63], [2.83, 1.55, -1.63]], 0.086, 14);
        // Remineralisation and final conditioning. Each shell has a dished
        // crown, an inspection port and skirt. The product exits inland.
        deck([3.32, 0.079, -1.12], [2.48, 0.158, 2.78]);
        for (const [x, z, r, h] of [[2.89, -1.63, 0.51, 1.49], [3.82, -0.51, 0.607, 1.11]]) {
          const mat = x < 3 ? 0x329a99 : 0xd6e5e9;
          cylinder(g, [x, 0.21, z], r + 0.038, 0.136, dark);
          cylinder(g, [x, 0.27 + h / 2, z], r, h, mat, 'y', 48);
          sphere(g, [x, 0.27 + h, z], [r, r * 0.51, r], mat);
          for (const y of [0.4, h + 0.19]) ring(g, [x, y, z], r, 0.034, alloy);
          cylinder(g, [x, h + 0.56, z], 0.133, 0.142, dark);
          cylinder(g, [x, h * 0.61 + 0.2, z + r], 0.144, 0.097, alloy, 'z');
          cylinder(g, [x, h * 0.61 + 0.2, z + r + 0.05], 0.099, 0.015, 0x25465b, 'z');
        }
        conduit('clean', [[2.89, 0.55, -1.26], [2.89, 0.55, -0.51], [3.38, 0.55, -0.51]], 0.09, 9);
        conduit('clean', [[4.24, 0.69, -0.51], [4.83, 0.69, -0.51], [4.83, 0.69, -1.12], [5.46, 0.69, -1.12]], 0.098, 14);
        deck([5.61, 0.091, -1.09], [1.84, 0.182, 2.98]);
        for (const [x, z, h] of [[5.56, -1.11, 1.54], [6.05, -1.97, 2.46], [5.28, -2.06, 1.85], [6.09, -0.35, 1.05], [5.31, -0.27, 0.66]]) {
          box(g, [x, 0.19 + h / 2, z], [0.65, h, 0.7], 0xd6e1e3);
          box(g, [x, 0.19 + h, z], [0.69, 0.066, 0.74], 0x7491a0);
          box(g, [x + 0.098, 0.27 + h, z], [0.27, 0.15, 0.33], 0x9fb4ba);
          for (let y = 0.47; y < h + 0.08; y += 0.287) {
            box(g, [x, y, z + 0.352], [0.455, 0.103, 0.015], 0x406d86);
            box(g, [x - 0.329, y, z], [0.015, 0.103, 0.46], 0x53849a);
          }
        }
        conduit('waste', [[1.64, 0.55, -0.2], [1.64, 0.55, 0.644], [0, 0.55, 0.644], [0, 0.55, 2.02], [0, 0.108, 2.02], [0, 0.108, 2.67]], 0.103, 30);
        for (const sign of [-1, 1]) {
          conduit('waste', [[0, 0.108, 2.67], [sign * 1.64, 0.108, 2.67]], 0.093, 10);
          for (const dx of [0.41, 1.02, 1.64]) {
            const x = dx * sign;
            cylinder(g, [x, 0.108, 2.67], 0.126, 0.136, dark, 'x');
            conduit('waste', [[x, 0.108, 2.67], [x, 0.31, 2.67], [x + sign * 0.094, 0.42, 2.91]], 0.057, 6);
            ring(g, [x + sign * 0.094, 0.031, 3.03], 0.2, 0.012, ink(0xc0ecfc, 0.86));
          }
        }
        k.instanceStatic(g);
        label('01 取水', [ix, 0.43, 2.62], 'bottom');
        label('02 预处理', [-4.05, 1.22, -0.85]);
        label('03 高压泵', [-2.09, 1.31, -0.12]);
        label('04 膜组', [0.14, 1.91, -0.59]);
        label('05 再矿化与消毒', [3.69, 0.78, 0.054], 'bottom');
        label('06 配水', [5.88, 2.36, -1.92]);
        label('浓水扩散器', [0.4, 0.35, 2.72], 'bottom');
      },
      tick(g, s, t) {
        for (const run of feed) run(t * 0.21);
        for (const run of product) run(t * 0.31, s.recovery);
        for (const run of waste) run(t * 0.24, 1 - s.recovery);
      },
      describe(s) {
        return '产水 ' + Math.round(100 * s.recovery) + '%　·　浓水 ' + Math.round(100 * (1 - s.recovery)) +
          '% / ' + (s.brineTds / 1000).toFixed(1) + ' g/L　·　流程示意，不模拟排海扩散';
      }
    });
  }
  DL.gl = {osmosis, spiralRO, plant};
})();
