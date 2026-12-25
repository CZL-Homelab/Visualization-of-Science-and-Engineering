/* Offline, procedural WebGL motor anatomy. All dimensions are pedagogical. */
class MotorScene {
  constructor(canvas, labelRoot) {
    this.labelRoot = labelRoot || document.querySelector('#modelLabels');
    this.canvas = canvas;
    this.parts = [];
    this.coils = [];
    this.labels = [];
    this.particles = [];
    this.cutObjects = [];
    this.cutFaces = [];
    this.nearTeeth = [];
    this.spin = [];
    this.mode = 'exploded';
    this.focus = null;
    this.isolated = false;
    this.explosion = 0;
    this.controlsTouched = false;
    const options = { antialias: true, alpha: true, powerPreference: 'high-performance' };
    const context = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
    if (!context) throw new Error('WebGL unavailable');
    this.renderer = new THREE.WebGLRenderer({ canvas, context, ...options });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    this.renderer.setClearColor(0, 0);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(33, 1, 0.1, 150);
    this.target = new THREE.Vector3();
    this.lookTarget = new THREE.Vector3();
    this.cam = { az: 0.79, el: 0.31, distance: 11 };
    this.desired = { ...this.cam };
    this.scene.add(new THREE.HemisphereLight(0xccefff, 0x24313c, 2.4));
    [
      [0xffefd9, 4.5, [-4, 7, 5]],
      [0xa3d8ff, 3, [5, 3, -5]],
      [0xaaffea, 2, [-5, 2, -4]],
    ].forEach(([c, i, p]) => {
      const l = new THREE.DirectionalLight(c, i);
      l.position.set(...p);
      this.scene.add(l);
    });
    this.buildEnvironment();
    this.createMaterials();
    const grid = new THREE.GridHelper(24, 40, 0x345261, 0x243d4a);
    grid.position.y = -2.12;
    grid.material.transparent = true;
    grid.material.opacity = 0.28;
    this.scene.add(grid);
    this.grid = grid;
    const sc = document.createElement('canvas');
    sc.width = sc.height = 128;
    const sx = sc.getContext('2d'),
      sg = sx.createRadialGradient(64, 64, 0, 64, 64, 64);
    sg.addColorStop(0, '#00000077');
    sg.addColorStop(0.4, '#00000038');
    sg.addColorStop(1, '#00000000');
    sx.fillStyle = sg;
    sx.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 7),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -2.1;
    this.scene.add(shadow);
    this.root = new THREE.Group();
    this.scene.add(this.root);
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.bindPointer();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
      this.labelRoot.hidden = true;
      this.status.hidden = false;
    });
    this.status = document.createElement('p');
    this.status.className = 'context-status';
    this.status.setAttribute('role', 'status');
    this.status.textContent = '三维显示暂时中断，正在等待显卡恢复。分步文字讲解仍可使用。';
    this.status.hidden = true;
    canvas.after(this.status);
    canvas.addEventListener('webglcontextrestored', () => {
      this.status.hidden = true;
      this.labelRoot.hidden = false;
      this.lost = false;
      this.buildEnvironment();
      this.stillFrame = null;
      this.resize();
    });
  }
  buildEnvironment() {
    this.envTarget?.dispose();
    const ec = document.createElement('canvas');
    ec.width = 1024;
    ec.height = 512;
    const e = ec.getContext('2d');
    const gr = e.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#899aa4');
    gr.addColorStop(0.47, '#2e3c48');
    gr.addColorStop(0.55, '#111923');
    gr.addColorStop(1, '#354858');
    e.fillStyle = gr;
    e.fillRect(0, 0, 1024, 512);
    e.fillStyle = '#c5d7dd';
    e.fillRect(140, 60, 230, 160);
    e.fillStyle = '#f6e4cc';
    e.fillRect(670, 110, 140, 130);
    e.fillStyle = '#b8dfee';
    e.fillRect(470, 130, 30, 180);
    const env = new THREE.CanvasTexture(ec);
    env.mapping = THREE.EquirectangularReflectionMapping;
    const pm = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pm.fromEquirectangular(env);
    this.scene.environment = this.envTarget.texture;
    env.dispose();
    pm.dispose();
  }
  createMaterials() {
    this.materials = {};
    this.geoCache = new Map();
    this.mat('steel', 0xa7bbc5, 0.8, 0.31);
    this.mat('darkSteel', 0x475963, 0.77, 0.37);
    this.mat('shell', 0x5a7580, 0.78, 0.3);
    this.mat('edge', 0xbed0d5, 0.85, 0.25);
    this.mat('copper', 0xdca06b, 0.78, 0.27);
    this.mat('gold', 0xe2b65b, 0.78, 0.25);
    this.mat('insulation', 0x333d46, 0.1, 0.6);
    this.mat('pcb', 0x197766, 0.35, 0.38);
    this.mat('chip', 0x242d35, 0.25, 0.46);
    this.mat('red', 0xb84450, 0.5, 0.34);
    this.mat('blue', 0x386eae, 0.5, 0.34);
    this.mat('ceramic', 0xdbc19a, 0.1, 0.55);
    this.mat('shaft', 0xb7cad1, 0.9, 0.2);
  }
  mat(id, color, metalness = 0.6, roughness = 0.35) {
    const m = new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 1 });
    this.materials[id] = m;
    return m;
  }
  geometry(key, create) {
    if (!this.geoCache.has(key)) this.geoCache.set(key, create());
    return this.geoCache.get(key);
  }
  mesh(g, m, parent, pos = [0, 0, 0]) {
    const o = new THREE.Mesh(g, typeof m === 'string' ? this.materials[m] : m);
    o.position.set(...pos);
    parent.add(o);
    return o;
  }
  box(w, h, d, m, p, pos = [0, 0, 0]) {
    return this.mesh(
      this.geometry(`box:${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)),
      m,
      p,
      pos,
    );
  }
  cylinder(r, h, m, p, pos = [0, 0, 0], n = 64) {
    const g = this.geometry(`cyl:${r},${h},${n}`, () => {
      const g = new THREE.CylinderGeometry(r, r, h, n);
      g.rotateZ(-Math.PI / 2);
      return g;
    });
    return this.mesh(g, m, p, pos);
  }
  ring(ri, ro, h, m, p, pos = [0, 0, 0], start = 0, length = TAU) {
    const key = `ring:${ri},${ro},${h},${start},${length}`;
    const g = this.geometry(key, () => {
      const pts = [
        new THREE.Vector2(ri, -h / 2),
        new THREE.Vector2(ro, -h / 2),
        new THREE.Vector2(ro, h / 2),
        new THREE.Vector2(ri, h / 2),
        new THREE.Vector2(ri, -h / 2),
      ];
      const g = new THREE.LatheGeometry(pts, 64, start, length);
      g.rotateZ(-Math.PI / 2);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    return this.mesh(g, m, p, pos);
  }
  ball(r, m, p, pos) {
    return this.mesh(
      this.geometry('ball:' + r, () => new THREE.SphereGeometry(r, 12, 8)),
      m,
      p,
      pos,
    );
  }
  tube(points, r, m, p, closed = false) {
    const curve = new THREE.CatmullRomCurve3(
      points.map((a) => new THREE.Vector3(...a)),
      closed,
      'centripetal',
    );
    const g = new THREE.TubeGeometry(curve, Math.max(24, points.length * 5), r, 5, closed);
    return { mesh: this.mesh(g, m, p), curve };
  }
  wire(points, m, p, r = 0.025) {
    return this.tube(points, r, m, p, false);
  }
  addPart(id, base, offset) {
    const g = new THREE.Group();
    g.position.set(...base);
    g.userData.part = id;
    this.root.add(g);
    const data = {
      id,
      g,
      base: new THREE.Vector3(...base),
      offset: new THREE.Vector3(...offset),
      number: this.parts.length + 1,
    };
    this.parts.push(data);
    return g;
  }
  // Each annular band has a removable sector and two physical cut faces.
  // Angles follow the y/z convention of the winding axes (+y is zero).
  sectionRing(inner, outer, width, material, parent, x = 0, cap = true) {
    const from = 0.21,
      to = 2.68;
    this.ring(inner, outer, width, material, parent, [x, 0, 0], to, TAU - to + from);
    this.cutObjects.push(this.ring(inner, outer, width, material, parent, [x, 0, 0], from, to - from));
    if (!cap) return;
    const r = (inner + outer) / 2;
    for (const a of [from, to]) {
      const face = this.box(width, outer - inner, 0.012, 'edge', parent, [x, r * Math.cos(a), r * Math.sin(a)]);
      face.rotation.x = a;
      this.cutFaces.push(face);
    }
  }
  makeLabels() {
    this.marks = window.CZLModelLabels(this.labelRoot);
    const anchors = {
      housing: [-0.62, 1.74, 0.12],
      stator: [0.79, 1.53, 0.19],
      windings: [0.64, 1.24, 0.28],
      rotor: [0.75, 0.42, 0.43],
      shaft: [1.86, 0.02, 0.11],
      cage: [0.76, -0.43, 0.66],
      front: [0.02, 1.54, 0.1],
      rear: [0.02, 1.54, -0.04],
      bearingFront: [0, -0.39, 0.05],
      bearingRear: [0, -0.39, 0.05],
      commutator: [0, 0.12, 0.26],
      brushes: [0, 0.48, 0.1],
      drive: [0, 1.07, 0.09],
      shading: [0.69, 1.02, 0.5],
      capacitor: [0, 0.26, 0],
      fan: [0, 0, 0.15],
    };
    if (state.motor === 'brushed') anchors.windings = [0.91, 0.47, 0.12];
    const lower = new Set(['shaft', 'rotor', 'bearingFront', 'bearingRear', 'cage', 'commutator', 'fan']);
    for (const part of this.parts) {
      const id = part.id,
        anchor = anchors[id];
      if (!anchor) continue;
      const point = () => part.g.localToWorld(new THREE.Vector3(...anchor)).toArray();
      const number = String(part.number).padStart(2, '0');
      const tag = this.marks.label(
        number + ' ' + this.info(id)[0],
        point,
        lower.has(id) ? 'bottom' : 'top',
        () => part.g.visible && this.showLabel(id),
      );
      tag.classList.add('model-label');
      this.labels.push({ id, el: tag });
    }
    this.markKey = '';
  }
  showLabel(id) {
    if (this.focus) return id === this.focus;
    const compact = this.width < 520;
    const special = {
      bldc: 'drive',
      pmsm: 'drive',
      brushed: 'brushes',
      induction: 'stator',
      capacitor: 'capacitor',
      shaded: 'shading',
    }[state.motor];
    if (this.mode === 'assembled') return ['housing', 'shaft', 'front', 'fan', 'capacitor'].includes(id);
    if (this.explosion > 0.2) {
      const main = ['windings', 'housing', 'shaft', isInd() ? 'cage' : 'rotor'];
      return (
        main.includes(id) || (!compact && ['front', 'rear', special, 'bearingFront', 'bearingRear'].includes(id))
      );
    }
    if (Math.cos(this.desired.az) > 0.94 && ['commutator', 'brushes', 'drive'].includes(id)) return false;
    const useful = [special, 'windings', isInd() ? 'cage' : 'rotor', 'shaft'];
    return useful.includes(id) || (!compact && ['stator', 'commutator'].includes(id));
  }
  info(id) {
    if (id === 'rotor' && state.motor === 'brushed')
      return ['转子电枢铁芯', '旋转件。叠片铁芯承载电枢绕组，与轴和换向器同步旋转；永久磁铁位于外侧固定定子。'];
    if (id === 'stator' && state.motor === 'brushed')
      return ['永磁定子', '固定件。两片弧形永磁体建立固定磁场，气隙中的磁场由 N 极指向 S 极。'];
    if (id === 'rotor' && isInd())
      return [
        '转子叠片铁芯',
        '旋转件。导条实际嵌在转子槽内，铁芯提供磁路。分解时将铁芯从笼架中移开，仅为教学透视。',
      ];
    if (id === 'windings' && state.motor === 'brushed')
      return ['旋转电枢绕组', '旋转件。铜线圈通过两片换向器连接到碳刷，经过中性面时电流反接。'];
    if (id === 'windings' && state.motor === 'shaded')
      return ['主绕组', '固定件。单相电流使主磁通交变，罩极铜环对其中一部分磁通产生滞后作用。'];
    if (id === 'windings' && state.motor === 'capacitor')
      return ['主、副绕组', '固定件。主副磁轴相隔 90°电角度；副绕组串联运行电容，使电流在时间上错相。'];
    return partDescriptions[id];
  }
  clear() {
    const geometries = new Set(),
      materials = new Set();
    this.root.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => materials.add(m));
    });
    this.root.clear();
    geometries.forEach((g) => {
      if (![...this.geoCache.values()].includes(g)) g.dispose();
    });
    materials.forEach((m) => {
      if (!Object.values(this.materials).includes(m)) {
        m.map?.dispose();
        m.dispose();
      }
    });
    this.parts = [];
    this.coils = [];
    this.particles = [];
    this.spin = [];
    this.cutObjects = [];
    this.cutFaces = [];
    this.nearTeeth = [];
    this.labels = [];
    this.shadeRegions = [];
    this.lastStyle = '';
    this.labelRoot.innerHTML = '';
  }
  build() {
    this.clear();
    this.focus = null;
    this.isolated = false;
    this.controlsTouched = false;
    const ind = isInd(),
      br = state.motor === 'brushed',
      sh = state.motor === 'shaded',
      cap = state.motor === 'capacitor';
    const shell = this.addPart('housing', [0, 0, 0], [4.8, 0, 0]);
    this.sectionRing(1.64, 1.78, 2.05, 'shell', shell);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU;
      const rib = this.box(1.86, 0.15, 0.045, 'shell', shell, [0, 1.79 * Math.cos(a), 1.79 * Math.sin(a)]);
      rib.rotation.x = a;
      if (a > 0.21 && a < 2.68) this.cutObjects.push(rib);
    }
    for (const x of [-0.94, 0.94]) this.sectionRing(1.64, 1.84, 0.09, 'edge', shell, x);
    [-0.65, 0.65].forEach((x) => {
      [-0.75, 0.75].forEach((z) => {
        this.box(0.38, 0.17, 0.45, 'darkSteel', shell, [x, -1.85, z]);
        this.cylinder(0.055, 0.15, 'edge', shell, [x, -1.86, z], 12);
      });
    });
    const stator = this.addPart('stator', [0, 0, 0], [2.5, 0, 0]);
    this.sectionRing(br ? 1.44 : 1.4, 1.61, 1.65, 'darkSteel', stator);
    for (let i = 0; i < 25; i++) {
      this.sectionRing(br ? 1.44 : 1.4, 1.616, 0.012, 'steel', stator, -0.8 + i * 0.066, false);
    }
    if (br) {
      [0, Math.PI].forEach((a, i) => {
        this.ring(0.78, 1.43, 1.62, i ? 'blue' : 'red', stator, [0, 0, 0], a - 0.84, 1.68);
        this.ring(0.754, 0.78, 1.63, 'steel', stator, [0, 0, 0], a - 0.88, 1.76);
        this.textSprite(i ? 'S' : 'N', i ? 0xc0d9ff : 0xffbbc0, stator, [0.86, (i ? -1 : 1) * 1.15, 0.34], 0.2);
      });
    } else if (sh) {
      for (let j = 0; j < 2; j++) {
        const pole = new THREE.Group();
        pole.rotation.x = j * Math.PI;
        stator.add(pole);
        this.box(1.66, 0.66, 0.93, 'darkSteel', pole, [0, 1.12, 0]);
        for (let k = 0; k < 21; k++) this.box(0.012, 0.67, 0.94, 'steel', pole, [-0.77 + k * 0.077, 1.12, 0]);
        this.box(1.7, 0.12, 1.05, 'steel', pole, [0, 0.87, 0]);
      }
    } else {
      const n = cap ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n;
        const tooth = this.box(1.6, 0.55, 0.3, 'darkSteel', stator, [0, 1.18 * Math.cos(a), 1.18 * Math.sin(a)]);
        tooth.rotation.x = a;
        const shoe = this.box(1.64, 0.12, 0.62, 'steel', stator, [0, 0.97 * Math.cos(a), 0.97 * Math.sin(a)]);
        shoe.rotation.x = a;
        if (a > 0.21 && a < 2.68) this.nearTeeth.push(tooth, shoe);
      }
    }
    const winding = this.addPart('windings', [0, 0, 0], br ? [-1.9, 0, 0] : [0.65, 0, 0]);
    if (br) {
      const wm = this.materials.copper.clone();
      const group = new THREE.Group();
      winding.add(group);
      this.spin.push(group);
      for (let k = 0; k < 11; k++) {
        const z = (k - 5) * 0.033;
        const pts = [
          [-0.78, -0.55, z],
          [-0.93, -0.42, z],
          [-0.93, 0.42, z],
          [-0.78, 0.55, z],
          [0.78, 0.55, z],
          [0.93, 0.42, z],
          [0.93, -0.42, z],
          [0.78, -0.55, z],
        ];
        const tr = this.tube(pts, 0.025, wm, group, true);
        if (k === 5) this.addFlow(tr.curve, group, 0, -1, 7);
      }
      this.coils.push({ mat: wm, phase: 0 });
      this.wire(
        [
          [-0.8, 0.55, 0],
          [-1.12, 0.3, 0],
          [-1.45, 0.24, 0],
        ],
        'copper',
        group,
      );
      this.wire(
        [
          [-0.8, -0.55, 0],
          [-1.12, -0.3, 0],
          [-1.45, -0.24, 0],
        ],
        'copper',
        group,
      );
    } else {
      const n = sh ? 2 : cap ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n,
          phase = sh ? 0 : cap ? i % 2 : [0, 2, 1, 0, 2, 1][i],
          sign = sh ? (i ? -1 : 1) : cap ? (i < 2 ? 1 : -1) : [1, -1, 1, -1, 1, -1][i];
        const cg = new THREE.Group();
        cg.rotation.x = a;
        cg.userData.frontCoil = a > 0.21 && a < 2.68;
        winding.add(cg);
        const radius = sh ? 1.36 : 1.22;
        this.box(1.77, 0.53, sh ? 0.73 : 0.45, 'insulation', cg, [0, radius, 0]);
        // Hollow rectangular wire turns wrap around the tooth; no solid block pretending to be a coil.
        const m = this.materials.copper.clone();
        this.coils.push({ mat: m, phase });
        let flowCurve;
        for (let k = 0; k < 12; k++) {
          const y = radius + (k - 5.5) * 0.041,
            w = sh ? 0.45 : 0.295;
          const pts = [
            [-0.84, y, -w],
            [-0.94, y, -w + 0.09],
            [-0.94, y, w - 0.09],
            [-0.84, y, w],
            [0.84, y, w],
            [0.94, y, w - 0.09],
            [0.94, y, -w + 0.09],
            [0.84, y, -w],
          ];
          const t = this.tube(pts, 0.024, m, cg, true);
          if (k === 7) flowCurve = t.curve;
        }
        this.addFlow(flowCurve, cg, phase, sign, 5);
        this.wire(
          [
            [0.78, radius, -0.32],
            [1.02, radius, -0.4],
            [1.12, 1.25, 0],
          ],
          'copper',
          cg,
          0.018,
        );
      }
    }
    const rotor = this.addPart('rotor', [0, 0, 0], ind ? [-0.15, 0, 0] : [-1.9, 0, 0]);
    const rotorSpin = new THREE.Group();
    rotor.add(rotorSpin);
    this.spin.push(rotorSpin);
    this.cylinder(br ? 0.56 : 0.76, 1.65, 'darkSteel', rotorSpin);
    for (let i = 0; i < 25; i++)
      this.ring(0.19, br ? 0.57 : 0.765, 0.009, 'steel', rotorSpin, [-0.79 + i * 0.066, 0, 0]);
    // End-face details leave the pole axis and commutation marker unobstructed.
    for (let k = 0; k < 6; k++) {
      const a = ((k + 0.5) * TAU) / 6,
        radius = br ? 0.41 : 0.55;
      const y = radius * Math.cos(a),
        z = radius * Math.sin(a);
      this.cylinder(0.052, 0.03, 'steel', rotorSpin, [0.83, y, z], 16);
      this.cylinder(0.034, 0.025, 'darkSteel', rotorSpin, [0.837, y, z], 6);
    }
    if (!ind && !br) {
      this.ring(0.76, 0.89, 1.58, 'red', rotorSpin, [0, 0, 0], -Math.PI / 2 + 0.02, Math.PI - 0.04);
      this.ring(0.76, 0.89, 1.58, 'blue', rotorSpin, [0, 0, 0], Math.PI / 2 + 0.02, Math.PI - 0.04);
      this.textSprite('N', 0xffbbc0, rotorSpin, [0.91, 0.53, 0], 0.22);
      this.textSprite('S', 0xc0d9ff, rotorSpin, [0.91, -0.53, 0], 0.22);
      this.box(0.027, 0.64, 0.028, new THREE.MeshBasicMaterial({ color: 0xf2f6ed }), rotorSpin, [0.855, 0.38, 0]);
    } else
      this.box(0.024, 0.65, 0.028, new THREE.MeshBasicMaterial({ color: 0xf5f1dd }), rotorSpin, [0.86, 0.36, 0]);
    if (ind) {
      const cage = this.addPart('cage', [0, 0, 0], [-1.9, 0, 0]);
      const cg = new THREE.Group();
      cage.add(cg);
      this.spin.push(cg);
      [-0.89, 0.89].forEach((x) => {
        this.ring(0.66, 0.89, 0.13, 'edge', cg, [x, 0, 0]);
        this.ring(0.67, 0.88, 0.03, 'steel', cg, [x + (x > 0 ? 0.08 : -0.08), 0, 0]);
      });
      for (let i = 0; i < 24; i++) {
        const a = (i * TAU) / 24;
        const pts = Array.from({ length: 5 }, (_, j) => {
          const t = j / 4;
          return [-0.89 + t * 1.78, 0.803 * Math.cos(a + t * 0.16), 0.803 * Math.sin(a + t * 0.16)];
        });
        const tr = this.tube(pts, 0.039, 'edge', cg);
        const end = pts.at(-1);
        this.cylinder(0.042, 0.012, 'steel', cg, [0.989, end[1], end[2]], 12);
        this.addFlow(tr.curve, cg, 0, 1, 2, 'cage', a);
      }
    }
    const shaft = this.addPart('shaft', [0, 0, 0], [-1.9, 0, 0]);
    const ss = new THREE.Group();
    shaft.add(ss);
    this.spin.push(ss);
    this.cylinder(0.17, 4.35, 'shaft', ss);
    this.cylinder(0.21, 1.6, 'steel', ss);
    this.box(0.64, 0.032, 0.085, 'darkSteel', ss, [2.0, 0.16, 0]);
    [-1.04, 1.04].forEach((x) => this.ring(0.17, 0.25, 0.08, 'edge', ss, [x, 0, 0]));
    this.makeBearing('bearingFront', 1.08, 5.8);
    this.makeBearing('bearingRear', -1.08, -3.3);
    this.makeCover('front', 1.29, 7.5);
    this.makeCover('rear', -1.29, -4.7);
    const bolts = this.addPart('bolts', [0, 0, 0], [0, 0, 0]);
    [1, -1].forEach((s) => {
      for (let i = 0; i < 4; i++) {
        const a = (i * TAU) / 4 + Math.PI / 4;
        const bg = new THREE.Group();
        bg.position.set(s * 1.49, 1.47 * Math.cos(a), 1.47 * Math.sin(a));
        bg.userData.explodeSide = s;
        bolts.add(bg);
        this.cylinder(0.065, 0.38, 'steel', bg, [0, 0, 0], 12);
        this.cylinder(0.105, 0.1, 'edge', bg, [s * 0.21, 0, 0], 6);
        this.ring(0.065, 0.14, 0.025, 'darkSteel', bg, [s * 0.15, 0, 0]);
      }
    });
    if (br) {
      const cm = this.addPart('commutator', [-1.48, 0, 0], [-1.9, 0, 0]);
      const cr = new THREE.Group();
      cm.add(cr);
      this.spin.push(cr);
      this.cylinder(0.25, 0.48, 'insulation', cr);
      this.ring(0.25, 0.31, 0.46, 'copper', cr, [0, 0, 0], -Math.PI / 2 + 0.025, Math.PI - 0.05);
      this.ring(0.25, 0.31, 0.46, 'copper', cr, [0, 0, 0], Math.PI / 2 + 0.025, Math.PI - 0.05);
      const brushes = this.addPart('brushes', [-1.48, 0, 0], [-3.5, 0, 0]);
      [-1, 1].forEach((s) => {
        this.box(0.3, 0.29, 0.26, 'chip', brushes, [0, s * 0.45, 0]);
        this.box(0.42, 0.22, 0.34, 'ceramic', brushes, [0, s * 0.72, 0]);
        const spring = Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * TAU * 6;
          return [0.085 * Math.cos(a), s * (0.65 + (i / 64) * 0.34), 0.085 * Math.sin(a)];
        });
        this.tube(spring, 0.012, 'steel', brushes);
        this.wire(
          [
            [0, s * 0.96, 0],
            [0, s * 1.15, 0.1],
            [-0.3, s * 1.2, 0.3],
          ],
          s > 0 ? 'red' : 'blue',
          brushes,
          0.025,
        );
      });
    }
    if (state.motor === 'bldc' || state.motor === 'pmsm') {
      const drive = this.addPart('drive', [-1.9, 0, 0], [-5.5, 0, 0]);
      this.ring(0.26, 1.21, 0.065, 'pcb', drive);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6;
        const device = new THREE.Group();
        device.rotation.x = a;
        drive.add(device);
        this.box(0.13, 0.28, 0.24, 'chip', device, [0.1, 0.82, 0]);
        this.box(0.06, 0.18, 0.32, 'steel', device, [0.06, 0.84, 0]);
        for (const z of [-0.075, 0, 0.075]) {
          this.box(0.025, 0.14, 0.026, 'edge', device, [0.054, 0.63, z]);
          this.box(0.008, 0.12, 0.018, 'gold', device, [0.036, 0.52, z]);
        }
        this.cylinder(0.035, 0.009, 'gold', device, [0.034, 0.92, 0.32], 10);
        this.ring(0.966, 0.982, 0.009, 'gold', device, [0.035, 0, 0], 0.05, 0.91);
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        this.box(0.07, 0.08, 0.1, 'ceramic', drive, [0.05, 1.08 * Math.cos(a), 1.08 * Math.sin(a)]);
      }
      this.box(0.1, 0.34, 0.34, 'chip', drive, [0.08, 0, 0.5]);
      this.cylinder(0.12, 0.32, 'darkSteel', drive, [0.18, -0.65, 0.25], 24);
      this.cylinder(0.12, 0.32, 'darkSteel', drive, [0.18, -0.65, -0.15], 24);
      for (let i = 0; i < 3; i++)
        this.wire(
          [
            [0.05, 0.4 + i * 0.13, 0.1],
            [0.32, 0.4 + i * 0.13, 0.3],
            [0.6, 0.35 + i * 0.15, 0.45],
          ],
          ['red', 'blue', 'gold'][i],
          drive,
          0.022,
        );
    }
    if (cap) {
      const cp = this.addPart('capacitor', [0.2, 2.22, 0], [1.3, 0.45, 0.2]);
      this.cylinder(0.28, 0.86, 'pcb', cp);
      for (const x of [-0.28, 0.28]) {
        this.ring(0.275, 0.296, 0.07, 'edge', cp, [x, 0, 0]);
        this.box(0.08, 0.19, 0.2, 'darkSteel', cp, [x, -0.34, 0]);
        this.box(0.16, 0.055, 0.4, 'steel', cp, [x, -0.42, 0]);
      }
      this.cylinder(0.285, 0.055, 'edge', cp, [0.43, 0, 0]);
      [-0.12, 0.12].forEach((z, i) => {
        this.cylinder(0.035, 0.14, 'edge', cp, [0.52, 0, z]);
        this.wire(
          [
            [0.58, 0, z],
            [0.85, -0.25, z],
            [0.8, -0.68, 0.3 + i * 0.18],
          ],
          i ? 'blue' : 'red',
          cp,
        );
      });
      this.box(0.4, 0.025, 0.26, 'ceramic', cp, [0, 0.278, 0]);
    }
    if (sh) {
      const shade = this.addPart('shading', [0, 0, 0], [0.65, 0.65, 0]);
      for (let i = 0; i < 2; i++) {
        const g = new THREE.Group();
        g.rotation.x = i * Math.PI;
        shade.add(g);
        const pts = [
          [-0.83, 1.02, 0.12],
          [-0.96, 1.02, 0.22],
          [-0.96, 1.02, 0.48],
          [-0.83, 1.02, 0.56],
          [0.83, 1.02, 0.56],
          [0.96, 1.02, 0.48],
          [0.96, 1.02, 0.22],
          [0.83, 1.02, 0.12],
        ];
        const mat = this.materials.gold.clone();
        const t = this.tube(pts, 0.05, mat, g, true);
        this.addFlow(t.curve, g, 1, i ? -1 : 1, 5, 'shading');
      }
    }
    const fan = this.addPart('fan', [2.25, 0, 0], [2.1, 0, 0]);
    this.spin.push(fan);
    this.cylinder(0.29, 0.25, 'shell', fan);
    for (let i = 0; i < 5; i++) {
      const shape = new THREE.Shape();
      shape.moveTo(0.2, -0.12);
      shape.quadraticCurveTo(1.15, -0.45, 1.35, -0.03);
      shape.quadraticCurveTo(1.48, 0.34, 0.7, 0.48);
      shape.lineTo(0.22, 0.15);
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelSegments: 2,
        steps: 1,
        bevelSize: 0.035,
        bevelThickness: 0.035,
      });
      geo.rotateY(Math.PI / 2);
      const blade = this.mesh(geo, 'shell', fan);
      blade.rotation.x = (i * TAU) / 5;
    }
    if (!br) {
      const n = sh ? 2 : cap ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const a = (i * TAU) / n;
        this.textSprite(
          sh ? '主' : cap ? (i % 2 ? '副' : '主') : ['A', 'C', 'B', 'A', 'C', 'B'][i],
          sh
            ? 0xe7ae78
            : cap
              ? [0xffaa8c, 0x8bbdff][i % 2]
              : [0xffaa8c, 0x8dd7ad, 0x8bbdff, 0xffaa8c, 0x8dd7ad, 0x8bbdff][i],
          winding,
          [1.04, 1.43 * Math.cos(a), 1.43 * Math.sin(a)],
          0.2,
        ).userData.frontCoil = a > 0.21 && a < 2.68;
      }
    }
    this.makeField();
    this.makeLabels();
    this.firstFrame = true;
    this.setTheme(document.documentElement.dataset.theme);
    // Share a material within one selectable part and opacity group. Coils
    // already own phase-specific materials. Current dots never receive a pick id.
    const templates = new Set(Object.values(this.materials));
    for (const p of this.parts) {
      const clones = [new Map(), new Map()];
      p.surfaces = new Map();
      p.sprites = [];
      p.g.traverse((o) => {
        if (o.userData.label) p.sprites.push(o);
        if (!o.isMesh || o.userData.overlay || o.parent.userData.flow) return;
        o.userData.part = p.id;
        const near = !!o.parent.userData.frontCoil;
        const cache = clones[Number(near)];
        if (templates.has(o.material)) {
          if (!cache.has(o.material)) cache.set(o.material, o.material.clone());
          o.material = cache.get(o.material);
        }
        p.surfaces.set(o.material, near);
      });
    }
    this.mode = 'exploded';
    this.explosion = state.explode;
    this.setView('orbit');
  }
  makeBearing(id, x, dx) {
    const g = this.addPart(id, [x, 0, 0], [dx, 0, 0]);
    this.ring(0.405, 0.51, 0.22, 'steel', g);
    this.ring(0.17, 0.285, 0.23, 'edge', g);
    this.ring(0.295, 0.395, 0.03, 'gold', g, [0.12, 0, 0]);
    for (let i = 0; i < 10; i++) {
      const a = (i * TAU) / 10;
      this.ball(0.067, 'edge', g, [0, 0.346 * Math.cos(a), 0.346 * Math.sin(a)]);
    }
    this.ring(0.415, 0.48, 0.015, 'edge', g, [0.12, 0, 0]);
  }
  textSprite(text, color, parent, pos, size) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#132636dd';
    x.beginPath();
    x.roundRect(10, 10, 108, 108, 24);
    x.fill();
    x.fillStyle = '#' + color.toString(16).padStart(6, '0');
    x.font = 'bold 72px system-ui';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 64, 68);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.scale.set(size, size, 1);
    s.position.set(...pos);
    s.userData.label = true;
    s.renderOrder = 8;
    parent.add(s);
    return s;
  }
  makeCover(id, x, dx) {
    const g = this.addPart(id, [x, 0, 0], [dx, 0, 0]);
    this.ring(1.42, 1.77, 0.18, 'shell', g);
    this.ring(0.23, 0.58, 0.24, 'shell', g);
    for (let i = 0; i < 8; i++) {
      const a = (i * TAU) / 8;
      const spoke = this.box(0.14, 0.9, 0.16, 'shell', g, [0, 0.97 * Math.cos(a), 0.97 * Math.sin(a)]);
      spoke.rotation.x = a;
    }
    this.ring(1.55, 1.78, 0.035, 'edge', g, [x > 0 ? 0.11 : -0.11, 0, 0]);
  }
  addFlow(curve, parent, phase, sign, count, kind = 'coil', angle = 0) {
    const group = new THREE.Group();
    group.userData.flow = true;
    parent.add(group);
    const dots = [];
    const mat = new THREE.MeshBasicMaterial({ color: 0xffecbb });
    for (let i = 0; i < count; i++) dots.push(this.ball(kind === 'cage' ? 0.032 : 0.037, mat, group, [0, 0, 0]));
    this.particles.push({ curve, group, dots, phase, sign, kind, angle, offset: 0 });
  }
  arrow(color, len = 1.1, origin = [0, 0, 0], width = 0.025) {
    const g = new THREE.Group();
    g.position.set(...origin);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthTest: false });
    const stem = this.mesh(new THREE.CylinderGeometry(width, width, Math.max(0.01, len - 0.14), 8), mat, g, [
      0,
      (len - 0.14) / 2,
      0,
    ]);
    const tip = this.mesh(new THREE.ConeGeometry(width * 3, 0.18, 12), mat, g, [0, len - 0.09, 0]);
    g.traverse((o) => {
      o.userData.overlay = true;
      o.renderOrder = 5;
    });
    return g;
  }
  makeField() {
    this.field = new THREE.Group();
    this.field.userData.overlay = true;
    this.root.add(this.field);
    this.field.position.x = 1.1;
    this.fieldArrow = this.arrow(0xf5d179, 1.3);
    this.field.add(this.fieldArrow);
    // Two illustrative closed paths along the resultant axis. This is a
    // direction diagram, never a finite-element field or a density plot.
    this.fluxLoops = new THREE.Group();
    this.field.add(this.fluxLoops);
    for (const sign of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3(
        [
          [0, 0.18],
          [1.15, 0.18],
          [1.37, 0.55],
          [0.87, 1.23],
          [0, 1.5],
          [-0.87, 1.23],
          [-1.37, 0.55],
          [-1.15, 0.18],
        ].map(([y, z]) => new THREE.Vector3(0, y, sign * z)),
        true,
      );
      const loop = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(curve.getPoints(120)),
        new THREE.LineDashedMaterial({
          color: 0xffda7c,
          dashSize: 0.087,
          gapSize: 0.05,
          transparent: true,
          opacity: 0.83,
          depthWrite: false,
          depthTest: false,
        }),
      );
      loop.computeLineDistances();
      loop.renderOrder = 4;
      this.fluxLoops.add(loop);
      const marker = this.arrow(0xffda7c, 0.18, [0, 0.1, sign * 1.5], 0.018);
      marker.rotation.x = Math.PI;
      this.fluxLoops.add(marker);
    }
    this.rotArrow = this.arrow(0xe5f0ed, 0.86, [0.02, 0, 0], 0.012);
    this.field.add(this.rotArrow);
    this.phaseArrows = [];
    for (let i = 0; i < 3; i++) {
      const a = this.arrow([0xf99780, 0x85b6ff, 0x8bd5b1][i], 0.85, [0.04, 0, 0], 0.01);
      this.phaseArrows.push(a);
      this.field.add(a);
    }
    this.fieldTrail = new THREE.Group();
    this.field.add(this.fieldTrail);
    const points = [];
    for (let i = 0; i <= 100; i++) {
      const a = (i / 100) * TAU;
      const v =
        state.motor === 'capacitor'
          ? [Math.cos(a), 0.8 * Math.cos(a - (70 * Math.PI) / 180)]
          : [Math.cos(a), Math.sin(a)];
      points.push(new THREE.Vector3(0.02, v[0] * 1.32, v[1] * 1.32));
    }
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: 0xe4ce87, transparent: true, opacity: 0.25, depthTest: false }),
    );
    line.userData.overlay = true;
    line.renderOrder = 4;
    this.fieldTrail.add(line);
    this.localFlux = new THREE.Group();
    this.field.add(this.localFlux);
    this.forceArrows = [
      this.arrow(0xd6a2ff, 0.43, [0, 0, 0], 0.018),
      this.arrow(0xd6a2ff, 0.43, [0, 0, 0], 0.018),
    ];
    this.forceArrows.forEach((a) => this.field.add(a));
    if (state.motor === 'shaded')
      for (let j = 0; j < 2; j++) {
        const g = new THREE.Group();
        g.rotation.x = j * Math.PI;
        this.localFlux.add(g);
        for (let k = 0; k < 2; k++) {
          const mat = new THREE.MeshBasicMaterial({
            color: k ? 0x8dddb8 : 0xf5d179,
            transparent: true,
            opacity: 0.35,
            depthTest: false,
          });
          const patch = this.box(0.02, 0.16, k ? 0.3 : 0.57, mat, g, [0, 0.94, k ? 0.35 : -0.15]);
          patch.renderOrder = 5;
          patch.userData.overlay = true;
          this.shadeRegions.push({ mat, k });
        }
        const arr = this.arrow(0x9ee4c6, 0.45, [0, 0.89, -0.21], 0.012);
        arr.rotation.x = Math.PI / 2;
        g.add(arr);
      }
    this.axisLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-9, 0, 0), new THREE.Vector3(9, 0, 0)]),
      new THREE.LineDashedMaterial({
        color: 0x7097a5,
        dashSize: 0.12,
        gapSize: 0.09,
        transparent: true,
        opacity: 0.32,
      }),
    );
    this.axisLine.computeLineDistances();
    this.axisLine.userData.overlay = true;
    this.root.add(this.axisLine);
  }
  partOf(o) {
    while (o && o !== this.root) {
      if (o.userData.part) return this.parts.find((p) => p.id === o.userData.part);
      o = o.parent;
    }
    return null;
  }
  setView(v) {
    this.controlsTouched = false;
    const presets = {
      orbit: this.mode === 'exploded' ? [1.17, 0.23] : [0.79, 0.31],
      front: [0.015, 0.015],
      side: [Math.PI / 2, 0.12],
      back: [Math.PI - 0.01, 0.08],
    };
    [this.desired.az, this.desired.el] = presets[v] || presets.orbit;
    this.fit();
  }
  setMode(mode) {
    this.mode = mode;
    this.isolated = false;
    this.controlsTouched = false;
    state.section = mode === 'cutaway' || mode === 'exploded';
    state.explode = mode === 'exploded' ? 0.88 : 0;
    this.fit();
  }
  select(id, isolate = false) {
    this.focus = id;
    this.isolated = isolate;
    this.controlsTouched = false;
    this.fit();
  }
  fit() {
    this.needsFit = true;
    this.controlsTouched = false;
  }
  setTheme(theme) {
    this.stillFrame = null;
    const light = theme === 'light';
    if (this.grid) {
      this.grid.material.opacity = light ? 0.08 : 0.28;
    }
    if (this.axisLine) this.axisLine.material.opacity = light ? 0.48 : 0.32;
  }
  resize() {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.stillFrame = null;
    this.renderer.setSize(r.width, r.height, false);
    this.camera.aspect = r.width / r.height;
    this.camera.updateProjectionMatrix();
    this.width = r.width;
    this.height = r.height;
    if (!this.controlsTouched) this.needsFit = true;
  }
  renderKey() {
    return state.playing
      ? null
      : [
          state.motor,
          state.theta,
          state.rot,
          state.explode,
          state.labels,
          state.field,
          state.section,
          state.fan,
          state.particles,
          this.mode,
          this.focus,
          this.isolated,
          this.desired.az,
          this.desired.el,
          this.desired.distance,
        ].join('/');
  }
  update(dt) {
    if (!this.parts.length || this.lost || !this.width || !this.height) return;
    const key = this.renderKey();
    if (key && key === this.stillFrame && !this.needsFit && !this.firstFrame) return;
    const axial = Math.abs(Math.sin(this.desired.az)) < 0.34 && Math.abs(this.desired.el) < 0.4;
    const cut = state.section && !this.isolated && !axial && this.focus !== 'stator';
    const reveal = cut && this.mode === 'cutaway' && this.focus !== 'windings';
    const ease = reducedMotion || this.firstFrame ? 1 : 1 - Math.exp(-dt * 8);
    this.explosion += (state.explode - this.explosion) * ease;
    if (Math.abs(state.explode - this.explosion) < 0.001) this.explosion = state.explode;
    this.parts.forEach((p) => {
      p.g.position.copy(p.base).addScaledVector(p.offset, this.explosion);
      const opening =
        this.mode === 'cutaway' &&
        ['front', 'rear', 'bearingFront', 'bearingRear', 'bolts'].includes(p.id) &&
        this.focus !== p.id;
      p.g.visible = (p.id !== 'fan' || state.fan) && (!this.isolated || this.focus === p.id) && !opening;
      if (p.id === 'bolts')
        p.g.children.forEach(
          (bg) =>
            (bg.position.x =
              bg.userData.explodeSide * (1.49 + (bg.userData.explodeSide > 0 ? 7.5 : 4.7) * this.explosion)),
        );
      for (const sprite of p.sprites) {
        sprite.visible =
          state.labels &&
          (!this.focus || this.focus === p.id) &&
          !(reveal && sprite.userData.frontCoil) &&
          this.mode !== 'assembled';
      }
    });
    this.spin.forEach((g) => (g.rotation.x = state.rot));
    this.cutObjects.forEach((o) => {
      o.visible = !cut;
    });
    this.cutFaces.forEach((o) => {
      o.visible = cut;
    });
    this.nearTeeth.forEach((o) => {
      o.visible = !cut;
    });
    // Material state is applied per mesh while materials stay shared where possible.
    const dim = this.focus && !this.isolated;
    const changed = this.lastStyle !== [this.mode, this.focus, this.isolated, reveal].join('/');
    if (changed) {
      this.parts.forEach((p) =>
        p.surfaces.forEach((near, m) => {
          const ghost = this.mode === 'xray' && ['housing', 'front', 'rear', 'stator'].includes(p.id);
          const fade = dim && p.id !== this.focus;
          // Keep the near winding as a faint, continuous loop. It remains a
          // full coil with the original phase, polarity and current path.
          const coil = reveal && near;
          const opacity = coil ? 0.105 : ghost ? 0.11 : fade ? 0.19 : 1;
          if (m.transparent !== opacity < 1) m.needsUpdate = true;
          m.transparent = opacity < 1;
          m.opacity = opacity;
          m.depthWrite = opacity === 1;
          if (m.emissive) {
            m.emissive.setHex(p.id === this.focus ? 0x3b6a5b : 0);
            m.emissiveIntensity = p.id === this.focus ? 0.22 : 0;
          }
        }),
      );
      this.lastStyle = [this.mode, this.focus, this.isolated, reveal].join('/');
    }
    const cur = currents(state.theta);
    // The three phases keep the same hue when their current changes sign.
    const palette = state.motor === 'pmsm' ? [0xf09b80, 0x75aaff, 0x80d6ad] : [0xe6a16e, 0x80b3ee, 0x8bd4ac];
    for (const { mat, phase } of this.coils) {
      const magnitude = Math.abs(cur[phase]);
      mat.emissive.setHex(palette[phase]);
      mat.color.copy(mat.emissive).multiplyScalar(0.22 + 0.78 * magnitude);
      mat.emissiveIntensity = 0.24 * magnitude;
    }
    this.particles.forEach((p) => {
      let value = cur[p.phase] * p.sign;
      if (p.kind === 'cage')
        value = Math.sin(state.theta - state.rot - p.angle) * (state.motor === 'shaded' ? 0.55 : 1);
      if (p.kind === 'shading') value = -Math.sin(state.theta - 0.3) * p.sign;
      p.group.visible =
        state.particles && !(reveal && p.group.parent.userData.frontCoil) && Math.abs(value) > 0.08;
      if (state.playing) p.offset = (p.offset + dt * 0.23 * value + 1) % 1;
      if (!p.group.visible) return;
      p.dots.forEach((d, i) => {
        const t = (p.offset + i / p.dots.length) % 1;
        d.position.copy(p.curve.getPointAt(t));
        d.material.color.set(value > 0 ? 0xffe2a6 : 0x9dceff);
      });
    });
    this.field.visible = state.field && !this.isolated;
    this.field.position.x = 1.08 + this.explosion * (state.motor === 'brushed' ? -1.9 : 0.65);
    this.fieldArrow.visible = state.motor !== 'shaded';
    this.localFlux.visible = state.motor === 'shaded';
    this.fieldTrail.visible = !['brushed', 'shaded'].includes(state.motor);
    let angle =
      state.motor === 'brushed'
        ? Math.PI
        : state.motor === 'capacitor'
          ? Math.atan2(cur[1], cur[0])
          : phaseAngle();
    this.fieldArrow.rotation.x = angle;
    this.fluxLoops.visible =
      axial && this.mode === 'cutaway' && !this.focus && state.motor !== 'shaded' && this.explosion < 0.01;
    this.fluxLoops.rotation.x = angle;
    this.fieldArrow.scale.setScalar(state.motor === 'capacitor' ? Math.max(0.1, Math.hypot(cur[0], cur[1])) : 1);
    this.rotArrow.position.x = 0.02 - (state.motor === 'brushed' ? 0 : this.explosion * 2.55);
    this.rotArrow.rotation.x = state.rot;
    this.rotArrow.visible = state.motor !== 'shaded';
    this.phaseArrows.forEach((a, i) => {
      a.visible =
        state.motor !== 'shaded' &&
        state.motor !== 'brushed' &&
        (state.motor !== 'capacitor' || i < 2) &&
        this.focus === 'windings';
      const val = cur[i];
      a.rotation.x = (state.motor === 'capacitor' ? (i * Math.PI) / 2 : (i * TAU) / 3) + (val < 0 ? Math.PI : 0);
      a.scale.setScalar(Math.max(0.01, Math.abs(val)));
    });
    this.shadeRegions.forEach(({ mat, k }) => (mat.opacity = 0.16 + 0.6 * Math.abs(cur[k])));
    const shadePart = this.parts.find((p) => p.id === 'shading');
    if (shadePart)
      shadePart.g.traverse((o) => {
        if (o.isMesh && o.geometry.type === 'TubeGeometry' && o.material.emissive) {
          o.material.emissive.setHex(0xd89535);
          o.material.emissiveIntensity = 0.3 * Math.abs(Math.sin(state.theta - 0.3));
        }
      });
    this.axisLine.visible = this.explosion > 0.15 && !this.isolated;
    this.forceArrows.forEach((a, i) => {
      a.visible = state.motor === 'brushed';
      const s = i ? -1 : 1;
      a.position.set(0.07, 0.62 * Math.cos(state.rot) * s, 0.62 * Math.sin(state.rot) * s);
      a.rotation.x = (Math.PI / 2) * s * (cur[0] >= 0 ? 1 : -1);
    });
    this.root.updateMatrixWorld(true);
    if (!this.controlsTouched && (this.needsFit || this.fittedExplosion !== this.explosion)) {
      this.frameParts();
    }
    this.lookTarget.lerp(this.target, ease);
    this.cam.az += (this.desired.az - this.cam.az) * ease;
    this.cam.el += (this.desired.el - this.cam.el) * ease;
    this.cam.distance += (this.desired.distance - this.cam.distance) * ease;
    const d = this.cam.distance;
    this.camera.position.set(
      this.lookTarget.x + d * Math.cos(this.cam.el) * Math.cos(this.cam.az),
      this.lookTarget.y + d * Math.sin(this.cam.el),
      this.lookTarget.z + d * Math.cos(this.cam.el) * Math.sin(this.cam.az),
    );
    this.camera.lookAt(this.lookTarget);
    this.camera.updateMatrixWorld();
    this.firstFrame = false;
    const settled =
      this.explosion === state.explode &&
      this.lookTarget.distanceToSquared(this.target) < 1e-9 &&
      ['az', 'el', 'distance'].every((k) => Math.abs(this.cam[k] - this.desired[k]) < 0.00003);
    this.stillFrame = settled ? this.renderKey() : null;
    this.renderer.render(this.scene, this.camera);
    this.updateLabels();
  }
  frameParts() {
    if (!this.width || !this.height) return;
    this.needsFit = false;
    this.fittedExplosion = this.explosion;
    const { az, el } = this.desired;
    const eye = new THREE.Vector3(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    const basis = new THREE.Matrix4().lookAt(eye, new THREE.Vector3(), new THREE.Vector3(0, 1, 0));
    const inverse = basis.clone().transpose();
    const tan = Math.tan((this.camera.fov * Math.PI) / 360);
    const tx = tan * this.camera.aspect * 0.9;
    const ty = tan * (state.labels ? Math.max(0.55, 1 - 82 / this.height) : 0.92);
    // Fit the perspective frustum to visible geometry, not the corners of
    // one large world box. This matters most in the long exploded assembly.
    let left = Infinity,
      right = -Infinity,
      top = -Infinity,
      bottom = Infinity;
    let near = -Infinity,
      far = Infinity;
    const point = new THREE.Vector3(),
      transform = new THREE.Matrix4();
    this.root.traverseVisible((o) => {
      if (!o.isMesh || !o.userData.part || o.userData.overlay || o.parent.userData.flow) return;
      const pos = o.geometry.attributes.position;
      transform.multiplyMatrices(inverse, o.matrixWorld);
      const stride = Math.max(1, Math.floor(pos.count / 88));
      for (let i = 0; i < pos.count; i += stride) {
        const { x, y, z } = point.fromBufferAttribute(pos, i).applyMatrix4(transform);
        left = Math.min(left, x - tx * z);
        right = Math.max(right, x + tx * z);
        bottom = Math.min(bottom, y - ty * z);
        top = Math.max(top, y + ty * z);
        near = Math.max(near, z);
        far = Math.min(far, z);
      }
    });
    if (!Number.isFinite(left)) return;
    const center = (near + far) / 2;
    this.target.set((left + right) / 2, (top + bottom) / 2, center).applyMatrix4(basis);
    this.desired.distance = Math.max(2, (right - left) / (2 * tx) - center, (top - bottom) / (2 * ty) - center);
  }
  updateLabels() {
    this.marks.layer.hidden = !state.labels;
    if (!state.labels) {
      this.markKey = '';
      return;
    }
    const values = [this.cam.az, this.cam.el, this.cam.distance, this.explosion, ...this.lookTarget.toArray()];
    const key = [
      this.width,
      this.height,
      this.focus,
      this.mode,
      this.isolated,
      state.fan,
      ...values.map((n) => n.toFixed(3)),
    ].join('/');
    if (this.markKey === key) return;
    this.markKey = key;
    this.labels.forEach((l) => l.el.classList.toggle('selected', this.focus === l.id));
    this.marks.layout(this.camera, state);
  }
  zoomBy(factor) {
    this.controlsTouched = true;
    this.desired.distance = Math.max(1.7, Math.min(62, this.desired.distance * factor));
    this.onInspect?.(factor);
  }
  bindPointer() {
    const points = new Map();
    let start = null,
      moved = false,
      lastPinch = 0;
    this.canvas.addEventListener('pointerdown', (e) => {
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      start = { x: e.clientX, y: e.clientY };
      moved = points.size > 1;
      this.canvas.setPointerCapture(e.pointerId);
      if (points.size === 2) {
        const p = [...points.values()];
        lastPinch = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      }
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!points.has(e.pointerId)) return;
      const prev = points.get(e.pointerId);
      points.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) moved = true;
      this.controlsTouched = true;
      if (points.size === 2) {
        const p = [...points.values()],
          dist = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
        if (dist > 2 && lastPinch > 2) this.zoomBy(lastPinch / dist);
        lastPinch = dist;
      } else {
        this.desired.az -= (e.clientX - prev.x) * 0.007;
        this.desired.el = Math.max(-1.25, Math.min(1.25, this.desired.el + (e.clientY - prev.y) * 0.007));
        if (moved) this.onInspect?.();
      }
    });
    this.canvas.addEventListener('pointerup', (e) => {
      const click = !moved && points.size === 1;
      points.delete(e.pointerId);
      if (click) {
        const r = this.canvas.getBoundingClientRect();
        this.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
        this.raycaster.setFromCamera(this.pointer, this.camera);
        const visible = [];
        for (const part of this.parts)
          part.g.traverseVisible((o) => {
            if (o.isMesh && !o.userData.overlay && !o.parent?.userData.flow) visible.push(o);
          });
        const hits = this.raycaster
          .intersectObjects(visible, false)
          .filter((h) => h.object.visible && !h.object.userData.overlay && h.object.material?.opacity > 0.3);
        if (hits.length) {
          const part = this.partOf(hits[0].object);
          if (part) this.onSelect?.(part.id);
        }
      }
    });
    this.canvas.addEventListener('pointercancel', (e) => points.delete(e.pointerId));
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (document.activeElement !== this.canvas && !e.ctrlKey) return;
        e.preventDefault();
        this.zoomBy(Math.exp(THREE.MathUtils.clamp(e.deltaY, -120, 120) * 0.0015));
      },
      { passive: false },
    );
    this.canvas.addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (['+', '=', '-'].includes(e.key)) {
        e.preventDefault();
        this.zoomBy(e.key === '-' ? 1.15 : 1 / 1.15);
      }
      if (e.key === 'Home') {
        e.preventDefault();
        this.setView('orbit');
        this.onInspect?.(1, true);
      }
      if (e.key.startsWith('Arrow')) {
        e.preventDefault();
        this.controlsTouched = true;
        if (e.key === 'ArrowLeft') this.desired.az -= 0.12;
        if (e.key === 'ArrowRight') this.desired.az += 0.12;
        if (e.key === 'ArrowUp') this.desired.el = Math.min(1.25, this.desired.el + 0.1);
        if (e.key === 'ArrowDown') this.desired.el = Math.max(-1.25, this.desired.el - 0.1);
        this.onInspect?.();
      }
    });
  }
}
