/* Qualitative column-internals model. The lesson supplies the operating
 * regime. Fluid depth, bubble count, lift and packing geometry are schematic,
 * not hydraulic correlations and never feed back into the stage calculation. */
(function () {
  'use strict';
  const T = window.THREE, {view, corners} = window.CZLModel;
  const {PI, sin, cos} = Math, tau = 2 * PI;
  const steel = 0xb8c9d6, graphite = 0x3c5a70, gold = 0xe99c43;
  const liquid = 0x18b9aa, steam = 0xf49a39, drop = 0x3081dc;
  const R = 1.59, edge = 1.19;
  const holes = [];
  for (let i = -2; i <= 2; i++) {
    for (let j = -3; j <= 3; j++) {
      const x = 0.415 * i, z = 0.424 * j;
      if (Math.hypot(x, z) < 1.4) holes.push([x, z]);
    }
  }

  // The circular segment beyond the weir stays open to the tray below.
  function plate(perforated) {
    const shape = new T.Shape(), a = Math.acos(edge / R);
    shape.absarc(0, 0, R, a, tau - a, false);
    shape.closePath();
    if (perforated) for (const [x, z] of holes) {
      const hole = new T.Path();
      hole.absarc(x, -z, 0.092, 0, tau, true);
      shape.holes.push(hole);
    }
    return new T.ExtrudeGeometry(shape, {
      depth: perforated ? 0.072 : 1, curveSegments: 10, bevelEnabled: false
    }).rotateX(-PI / 2);
  }
  function shell(g, k) {
    const cover = k.group(g);
    const band = k.metal(steel);
    for (const [parent, start, arc] of [[g, 0.49 * PI, 1.02 * PI], [cover, -0.49 * PI, 0.98 * PI]]) {
      k.mesh(parent, new T.CylinderGeometry(1.64, 1.64, 4.58, 64, 1, true, start, arc), k.metal(0x526f84));
      for (const y of [-2.24, 2.24, -1.05, 0.99]) {
        const flange = Math.abs(y) > 2;
        const r = flange ? 1.744 : 1.672;
        k.mesh(parent, new T.CylinderGeometry(r, r, flange ? 0.127 : 0.067, 64, 1, true, start, arc), band, [0, y, 0]);
        if (flange) {
          const lip = new T.RingGeometry(1.586, r, 64, 1, start - PI / 2, arc);
          k.mesh(parent, lip, band, [0, y + Math.sign(y) * 0.063, 0]).rotation.x = -PI / 2;
          for (let j = 0; j < 10; j++) {
            const a = start + arc * (j + 0.5) / 10;
            k.cylinder(parent, [1.675 * sin(a), y + Math.sign(y) * 0.085, 1.675 * cos(a)], 0.054, 0.059, k.metal(graphite), 'y', 6);
          }
        }
      }
      k.instanceStatic(parent);
    }
    for (const sign of [-1, 1]) {
      k.box(g, [sign * 1.637, 0, 0.05], [0.081, 4.57, 0.081], band);
    }
    for (const y of [-1.48, 0, 1.48]) {
      k.cylinder(cover, [0, y, 1.66], 0.358, 0.185, band, 'z');
      k.ring(cover, [0, y, 1.764], 0.31, 0.043, k.metal(graphite), 'z');
      k.cylinder(cover, [0, y, 1.78], 0.28, 0.012, 0x1e5261, 'z');
      k.ring(cover, [0, y, 1.79], 0.196, 0.008, 0x88b3bc, 'z');
    }
    k.shadow(g, [0, -2.37, 0], 5.8, 5.8, 0.35);
    return cover;
  }

  function trays(parent, k) {
    const g = k.group(parent), decks = [], floor = plate(true), pool = plate(false);
    const plates = k.metal(steel);
    const valveSeats = k.batch(g, new T.CylinderGeometry(0.139, 0.139, 0.035, 20), k.metal(0xde8938), holes.length * 3);
    const stems = k.batch(g, new T.CylinderGeometry(0.023, 0.023, 1, 8), k.metal(graphite), holes.length * 3);
    const gas = k.beads(g, steam, holes.length * 12);
    const drops = k.beads(g, drop, holes.length * 6);
    const overflow = k.beads(g, k.ink(0x74e2d7), 45);
    for (let i = 0; i < 3; i++) {
      const level = k.group(g), sign = i === 1 ? -1 : 1;
      level.rotation.y = sign === 1 ? 0 : PI;
      k.mesh(level, floor, plates, [0, -0.072, 0]);
      const water = k.mesh(level, pool, k.glass(liquid, 0.34));
      const chute = k.box(level, [edge, -0.5, 0], [0.04, 1, 2.055], k.metal(0x758fa1));
      k.box(level, [edge, 0.075, 0], [0.045, 0.15, 2.05], gold);
      const film = k.box(level, [1.33, -0.5, 0], [0.21, 1, 1.2], k.glass(liquid, 0.52));
      const crossflow = k.arrow(level, [-0.74, 0, sign * 1.32], [0.74, 0, sign * 1.32], 0.029, k.ink(0x05a592));
      const down = k.arrow(level, [1.37, 0, sign * 0.82], [1.37, -0.72, sign * 0.82], 0.031, k.ink(0x12ab99));
      decks.push({level, sign, water, chute, film, crossflow, down});
    }
    // An independent visual cue for rise, entrainment or downward leakage
    // remains readable in reduced-motion mode and while animation is paused.
    const vapour = k.arrow(g, [-0.21, 0.28, 1.59], [-0.21, 0.94, 1.59], 0.036, k.ink(steam));
    const leak = k.arrow(g, [0.21, -0.14, 1.59], [0.21, -0.83, 1.59], 0.036, k.ink(drop));
    const carry = k.arrow(g, [0.21, 0.28, 1.59], [0.21, 0.98, 1.59], 0.036, k.ink(drop));

    function update(s, t) {
      const kind = s.rg.key, valve = s.type === 'valve';
      const pitch = 0.93 + (s.spacing - 0.3) * 0.95;
      const flood = kind === 'flood', backup = kind === 'dc', dumping = kind === 'dump';
      const leaking = dumping || kind === 'weep', carrying = kind === 'ent' || flood;
      const depth = flood ? 0.88 * pitch : backup ? 0.58 * pitch : dumping ? 0.038 : leaking ? 0.105 : 0.156 + s.liq * 0.0012;
      const lift = 0.015 + Math.min(1, s.vap / 86) * 0.203;
      let ng = 0, nd = 0, nf = 0, nv = 0;
      leak.visible = leaking; carry.visible = carrying;
      vapour.visible = !dumping;
      for (let i = 0; i < decks.length; i++) {
        const deck = decks[i], sign = deck.sign;
        const y = (1 - i) * pitch;
        deck.level.position.y = y;
        const gap = i === 2 ? 2.22 - pitch : pitch;
        const height = gap - 0.135;
        deck.chute.scale.y = height; deck.chute.position.y = -height / 2;
        deck.water.scale.y = i === 0 ? Math.min(depth, 2.2 - pitch) : depth;
        deck.film.visible = !leaking;
        deck.film.scale.y = gap - 0.03; deck.film.position.y = 0.12 - gap / 2;
        deck.film.scale.x = backup ? 0.34 : 0.145;
        deck.down.visible = deck.crossflow.visible = !(backup || leaking || flood);
        deck.down.scale.y = gap * 0.82;
        deck.crossflow.position.y = depth + 0.035;
        if (deck.down.visible) for (let j = 0; j < 15; j++) {
          const v = (t * 0.74 + 0.618 * j) % 1;
          overflow.place(nf++, sign * 1.341, y + 0.154 - gap * v, (j * 0.339 % 1 - 0.5) * 1.15, 0.023, 0.062, 0.024);
        }
        for (let j = 0; j < holes.length; j++) {
          const [x, z] = holes[j];
          if (valve) {
            valveSeats.place(nv, x, y + lift, z, 1);
            stems.place(nv++, x, y + lift / 2, z, 1, lift + 0.045, 1);
          }
          const seed = j * 0.631 + i * 0.281;
          const n = Math.min(3, Math.ceil(s.vap / 38));
          if (!dumping || j % 5 === 0) for (let b = 0; b < n; b++) {
            const v = (t * (0.39 + s.vap / 220) + seed + b / n) % 1;
            const r = 0.024 + v * 0.026;
            const spread = valve ? 0.155 : 0.035;
            const dy = (depth * 1.06 + (leaking ? 0.04 : 0.18)) * v;
            if (y + dy > 2.26 || dy > pitch - 0.105) continue;
            gas.place(ng++, x + spread * cos(j + b + v * 2), y + dy, z + spread * sin(j + b + v * 2), r);
          }
          if (leaking && (dumping || j % 3 === 1)) {
            for (let b = 0; b < 2; b++) {
              const v = (seed + 0.5 * b + t * 0.94) % 1;
              drops.place(nd++, x, y - 0.08 - (gap - 0.17) * v * v, z, 0.032, 0.066, 0.032);
            }
          } else if (carrying && i > 0) {
            const v = (t * 0.79 + seed) % 1;
            drops.place(nd++, x + 0.08 * sin(v * PI), y + 0.18 + v * (pitch - 0.27), z, 0.038, 0.055, 0.038);
          }
        }
      }
      valveSeats.commit(nv); stems.commit(nv);
      gas.commit(ng); drops.commit(nd); overflow.commit(nf);
    }
    return {g, update};
  }

  function packing(parent, k) {
    const g = k.group(parent);
    // Hollow short rings above a support grid. Use fixed, irregular poses so
    // changing the loading never randomises the bed being compared.
    const shape = new T.Shape(), hole = new T.Path();
    shape.absarc(0, 0, 0.202, 0, tau, false);
    hole.absarc(0, 0, 0.152, 0, tau, true);
    shape.holes.push(hole);
    const tube = new T.ExtrudeGeometry(shape, {depth: 0.334, curveSegments: 10, bevelEnabled: false})
      .translate(0, 0, -0.167).rotateX(-PI / 2);
    const rings = k.batch(g, tube, k.metal(0xc5d4dd), 264);
    let n = 0;
    for (let layer = 0; layer < 7; layer++) {
      const a = 2.47 * layer;
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
        const x = 0.478 * i + 0.24 * (j & 1), z = j * 0.416;
        if (Math.hypot(x, z) > 1.328) continue;
        const r = 1 + 0.03 * sin(1.92 * n);
        rings.place(n, x * cos(a) - z * sin(a), -1.367 + 0.446 * layer + 0.036 * sin(1.57 * n), x * sin(a) + z * cos(a),
          r, r, r, n * 2.61, n * 1.73, 1.31 * cos(5.32 * n));
        n++;
      }
    }
    rings.commit(n);
    const band = k.metal(graphite);
    for (let i = -5; i <= 5; i++) {
      const x = i * 0.28, z = Math.sqrt(R * R - x * x);
      k.box(g, [x, -1.614, 0], [0.082, 0.086, 2 * z], band);
    }
    for (let i = -2; i <= 2; i++) {
      const x = 0.513 * i, z = Math.sqrt(1.42 ** 2 - x * x);
      k.cylinder(g, [x, 1.894, 0], 0.064, z * 2, 0x258f90, 'z', 16);
      for (let j = -2; j <= 2; j++) k.cylinder(g, [x, 1.812, j * z * 0.4], 0.043, 0.13, band);
    }
    k.cylinder(g, [0, 1.98, 0], 0.117, 2.26, 0x258f90, 'x');
    k.cylinder(g, [0, 2.168, 0], 0.134, 0.327, band);
    k.ring(g, [0, -1.62, 0], 1.574, 0.067, k.metal(steel));
    k.instanceStatic(g);
    const gas = k.beads(g, steam, 170), wet = k.beads(g, k.ink(0x14b7b0), 234);
    const level = k.cylinder(g, [0, -1.6, 0], 1.576, 1, k.glass(liquid, 0.33), 'y', 48);
    const down = k.arrow(g, [0.58, 0.62, 1.49], [0.58, -0.61, 1.49], 0.055, k.ink(0x02aa9a));
    k.arrow(g, [-0.58, -0.63, 1.49], [-0.58, 0.64, 1.49], 0.055, k.ink(steam));
    function update(s, t) {
      const flood = s.rg.key === 'flood', load = s.rg.key === 'load', dry = s.rg.key === 'dry';
      level.visible = load || flood;
      level.scale.y = flood ? 3.01 : 0.58;
      level.position.y = -1.58 + level.scale.y / 2;
      down.visible = !flood;
      const count = dry ? 12 : Math.round(42 + s.liq * 1.91);
      const rise = Math.round(1.46 * s.vap);
      for (let i = 0; i < count; i++) {
        const u = (i * 0.618 + t * (flood ? 0.023 : load ? 0.084 : 0.174)) % 1;
        const a = i * 2.417 + 0.093 * sin(tau * (u * 4 + i));
        const r = 0.27 + 1.18 * Math.sqrt(i * 0.436 % 1);
        wet.place(i, r * cos(a), 1.84 - 3.94 * u, r * sin(a), 0.035, 0.112, 0.035);
      }
      wet.commit(count);
      for (let i = 0; i < rise; i++) {
        const u = (i * 0.415 + t * (0.133 + 0.0015 * s.vap)) % 1;
        const a = 2.398 * i, r = 0.19 + 1.34 * Math.sqrt(i * 0.611 % 1);
        gas.place(i, r * sin(a), -2.22 + u * 4.45, r * cos(a), 0.046);
      }
      gas.commit(rise);
    }
    return {g, update};
  }

  window.DL.internalsView = function (host, state) {
    let front, plates, bed;
    const outer = [];
    for (let j = 0; j < 32; j++) {
      for (const y of [-2.37, 2.37]) outer.push([1.75 * cos(j * tau / 32), y, 1.75 * sin(j * tau / 32)]);
    }
    return view(host, {
      title: '精馏塔内件与气液接触', state, bounds: outer, cutaway: true,
      presets: [
        {name: '塔内剖视', az: -0.37, el: 0.24},
        {name: '局部放大', az: 0.12, el: 0.31, bounds: corners([-1.54, -0.42, -0.5], [1.54, 0.79, 1.42])},
        {name: '自上观察', az: 0, el: 1.52},
        {name: '正面观察', az: 0, el: 0.02}
      ],
      legend: [['上升蒸汽', '#e3902c'], ['下行液体', '#0da89d'], ['漏液或夹带', '#3887d9']],
      build(g, k) {
        front = shell(g, k);
        plates = trays(g, k);
        bed = packing(g, k);
        const isTray = (s, cut) => cut && s.type !== 'packing';
        const isPack = (s, cut) => cut && s.type === 'packing';
        k.label('溢流堰', s => [edge, 1.08 + (s.spacing - 0.3) * 0.95, 0.8], 'top', isTray);
        k.label('筛孔', s => [-0.415, 0.93 + (s.spacing - 0.3) * 0.95, 0.848], 'top', (s, cut) => cut && s.type === 'sieve');
        k.label('浮阀', s => [-0.415, 1.055 + (s.spacing - 0.3) * 0.95, 0.848], 'top', (s, cut) => cut && s.type === 'valve');
        k.label('降液管', (s, pose) => pose === 2 ? [1.32, 0.93 + (s.spacing - 0.3) * 0.95, 0.38] : [-1.32, -0.51, 0.57], 'bottom', isTray);
        k.label('板上液层', [0.81, 0.14, 0.92], 'bottom', isTray);
        k.label('液体分布器', [-0.52, 1.899, 0.94], 'top', isPack);
        k.label('散堆填料', [0.91, 0.68, 0.98], 'top', isPack);
        k.label('支承格栅', [0, -1.63, 1.56], 'bottom', isPack);
        k.label('塔壳', [1.3, 1.68, 1], 'top', (s, cut) => !cut);
      },
      tick(g, s, t, cut) {
        front.visible = !cut;
        const packed = s.type === 'packing';
        plates.g.visible = !packed && cut;
        bed.g.visible = packed && cut;
        if (cut) (packed ? bed : plates).update(s, t);
      },
      describe(s) {
        const name = {valve: '浮阀板', sieve: '筛板', packing: '散堆填料'}[s.type];
        return name + ' · ' + s.rg.name + '　气 ' + s.vap + '% / 液 ' + s.liq + '%　·　定性示意';
      }
    });
  };
})();
