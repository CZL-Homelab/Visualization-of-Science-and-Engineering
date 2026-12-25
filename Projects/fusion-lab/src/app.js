/* Fusion Lab — application controller.
 *
 * Owns the theme, the tour (chapters, scenes, auto-play), the mapping from a
 * scene description to the 3D world, and the side-panel instruments.
 * Explicit pause and any manual input always win over the auto-director.
 */
(function () {
  'use strict';
  var FL = globalThis.FL = globalThis.FL || {};
  var THREE = globalThis.THREE;
  var C = FL.content, ref = FL.ref, ui = FL.ui;
  var $ = function (id) { return document.getElementById(id); };
  var DEG = Math.PI / 180;

  var LEGEND = {
    proton: ['质子', '#ff5b4a'], neutron: ['中子', '#8ea3c2'], coulomb: ['库仑斥力', '#6aa8ff'],
    d: ['氘核', '#58c8f0'], t: ['氚核', '#f0a04a'], e: ['电子', '#e8ecf5'], he: ['α 粒子（氦核）', '#c9e265'], n: ['中子', '#cfe0ff'],
    plasma: ['等离子体', '#ff7fdc'], strike: ['打击点', '#ff8a3c'], heat: ['被加热的包层', '#ff6a3d'],
    field: ['磁力线', '#58d8ff', 1], current: ['电流', '#ffd27a', 1], nbi: ['中性束', '#8fd2ff', 1], ec: ['电子回旋波', '#7dffa0', 1], ic: ['离子回旋波', '#ffa24a', 1],
    dPipe: ['氘', '#58d8ff', 1], tPipe: ['氚', '#ffa64a', 1], dtPipe: ['氘氚混合气', '#c78bff', 1], hePipe: ['氦', '#c9e265', 1],
    npCoil: ['非平面线圈', '#c98a4b', 1], plCoil: ['平面线圈', '#7f93b4', 1],
    hot: ['热段', '#ff6a3d', 1], cold: ['冷段', '#4f8dff', 1], feed: ['给水', '#57c9ff', 1], cooling: ['冷却水', '#50e2c4', 1], steam: ['蒸汽', '#e8f0ff', 1], power: ['电力', '#ffe45c', 1]
  };
  var ALL_LAYERS = ['cs', 'tf', 'pf', 'vessel', 'blanket', 'divertor', 'cryostat'];
  var INTRO = {
    id: 'intro', title: '七章，从一次反应到一座电站', cap: '', set: 'machine', layers: ALL_LAYERS, cut: 'onion',
    fx: { plasma: 1, heat: 0.75, particles: 0.8, strike: 0.9, neutrons: 0.6, alphas: 0.6, blanketHeat: 0.5 },
    shot: { t: [0, 0, 0], az: 26, pol: 66, d: 55 }, spin: 0.034, labels: [],
    body: ['按章浏览，或跟随自动讲解。拖动模型改变视角，调节仪器观察变化。ITER 用于聚变研究，发电环节来自概念电站。'],
    panel: { type: 'toc' }
  };

  var app = FL.app = {
    index: -1, scene: INTRO, playing: false, elapsed: 0, speed: 1, part: null,
    world: 'machine', pulseT: 0, pulseManual: false, pulseAnim: null, instrument: null, started: false, seen: {}
  };

  /* ---------- theme (repository-wide convention) ---------- */
  function initTheme() { window.CZLLabTheme.mount(); }

  /* ---------- 3D world ---------- */
  function initWorld() {
    var engine = app.engine = new FL.Engine($('view'), $('hud'));
    if (!engine.ok) { $('fallback').hidden = false; $('stage').classList.add('no-gl'); }
    else engine.buildEnvironment();
    var key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(22, 40, 30);
    var rim = new THREE.DirectionalLight(0x8fb4ff, 0.9); rim.position.set(-30, 12, -24);
    engine.scene.add(key, rim, new THREE.HemisphereLight(0x9bb4ff, 0x1c2028, 0.55));
    app.tokamak = new FL.Tokamak(engine);
    app.effects = new FL.Effects(engine, app.tokamak);
    app.plant = new FL.Plant(engine);
    app.micro = new FL.Micro(engine);
    app.stell = new FL.Stellarator(engine);
    engine.scene.add(app.tokamak.group, app.effects.group, app.plant.group, app.micro.group, app.stell.group);
    app.micro.onPhase = function () { if (app.scene.labels === 'micro') engine.setLabels(app.micro.labels()); };
    engine.addUpdater(update);
    engine.on('interact', function () { takeover(); });
    engine.on('pick', function (part) { if (part) app.selectPart(part === app.part ? null : part, true); });
    engine.on('reduce', function () { setMotion(false); });
    engine.on('reset', resetView);
    engine.on('lost', function (lost) {
      if (lost) setMotion(false);
      $('fallback').hidden = !lost;
      $('fallback').querySelector('b').textContent = '三维显示中断，正在等待显卡恢复。';
      $('stage').classList.toggle('no-gl', lost);
    });
    if (FL.reducedMotion() || !engine.ok) setMotion(false);
  }

  function anchor(a) {
    if (a[0] === 'tk') return app.tokamak.anchor(a[1], a[2], a[3], a[4]);
    if (a[0] === 'fx') return app.effects.anchors[a[1]];
    if (a[0] === 'pl') { var p = app.plant.anchors[a[1]]; return p; }
    if (a[0] === 'st') return app.stell.anchors[a[1]];
    if (a[0] === 'torus') return FL.fx.pos3(app.tokamak.shape, a[1], a[2] * DEG, a[3] * DEG);
    return new THREE.Vector3(a[1], a[2], a[3]);
  }
  function setLabels(list) {
    app.engine.setLabels((list || []).map(function (l) { return { id: l.id, text: l.text, sub: l.sub, tone: l.tone, side: l.side, at: anchor(l.at) }; }));
  }

  /* the per-frame hook: tour clock, pulse clock, all 3D updaters */
  function update(time, dt, raw) {
    var s = app.scene;
    if (app.playing && app.engine.clock.running) {
      app.elapsed += raw * app.speed;
      var dur = app.duration;
      $('directorBar').style.width = Math.min(100, app.elapsed / dur * 100) + '%';
      if (app.elapsed >= dur) {
        if (app.index < C.SCENES.length - 1) goScene(app.index + 1, false);
        else setPlaying(false, '讲解结束');
      }
    }
    s = app.scene;
    if (s.pulse && app.pulseAnim && !app.pulseManual && app.engine.clock.running) {
      var a = app.pulseAnim;
      a.t = Math.min(1, a.t + raw * app.speed / a.dur);
      app.pulseT = a.from + (a.to - a.from) * a.t;
    }
    if (s.pulse) app.effects.set(C.pulse(app.pulseT).fx);
    if (app.fadeDir) {
      app.engine.fade = Math.min(1, Math.max(0, app.engine.fade + app.fadeDir * raw * 5));
      if (app.fadeDir < 0 && app.engine.fade <= 0) { var fn = app.fadeThen; app.fadeThen = null; app.fadeDir = 1; if (fn) fn(); }
      else if (app.fadeDir > 0 && app.engine.fade >= 1) app.fadeDir = 0;
    }
    // When paused, controls apply immediately without advancing the clock.
    var step = app.engine.clock.running && !app.engine.motion.matches ? raw : 1;
    if (app.world === 'machine') {
      app.effects.update(time, dt, step);
      app.tokamak.update(time, dt, step);
      app.plant.foundation.visible = !app.tokamak.explodeGoal && (!!s.plant || app.plant.person.visible || s.id === 'intro');
      app.plant.update(time, dt, step);
    } else if (app.world === 'micro') app.micro.update(time, dt);
    else app.stell.update(time);
    if (app.instrument && app.instrument.tick) app.instrument.tick(time);
  }
  function mountScene(s, instant) {
    // Count the visible reading once per scene, before setting pulse timing.
    var body = $('sceneBody');
    body.innerHTML = (s.body || []).map(function (p) { return '<p>' + p + '</p>'; }).join('');
    app.duration = Math.min(34, Math.max(15, 9 + body.textContent.length * 0.085));
    applyWorld(s, instant);
    mountPanel(s);
    refreshNav();
  }

  function shotFor(s, exploded) {
    var shot = Object.assign({}, s.shot);
    if (s.set === 'micro') { shot.minAspect = 1.48; return shot; }
    if (s.cut === 'targets' && !exploded) shot.minAspect = 1.34;
    var overview = /^(intro|b[2-6]|c[18]|e4|g[15])$/.test(s.id);
    if (!overview && !exploded && (!s.plant || s.id === 'f1')) return shot;
    var bounds = shot.bounds = [];
    function cylinder(x, z, radius, low, high) {
      for (var i = 0; i < 32; i++) {
        var r = Math.PI * i / 16, px = x + radius * Math.cos(r), pz = z + radius * Math.sin(r);
        bounds.push(new THREE.Vector3(px, low, pz), new THREE.Vector3(px, high, pz));
      }
    }
    if (s.set === 'stellarator') {
      cylinder(0, 0, 8, -2, 2);
      return shot;
    }
    if (exploded) { shot.az = app.engine.view.az * 180 / Math.PI; shot.pol = 65; }
    var tk = app.tokamak;
    tk.order.forEach(function (id) {
      var layer = tk.layers[id];
      if (!layer.shown || (id === 'cryostat' && exploded > 0.34)) return;
      layer.meshes.forEach(function (ms) {
        if (ms.userData.cutAway) return;
        if (!ms.geometry.boundingBox) ms.geometry.computeBoundingBox();
        var b = ms.geometry.boundingBox;
        for (var i = 0; i < 8; i++) {
          var corner = new THREE.Vector3(i & 1 ? b.min.x : b.max.x, i & 2 ? b.min.y : b.max.y, i & 4 ? b.min.z : b.max.z);
          bounds.push(corner.addScaledVector(ms.userData.dir, (exploded || 0) * ms.userData.dist));
        }
      });
    });
    if (!exploded && (s.plant || app.plant.person.visible || s.id === 'intro')) cylinder(0, 0, 15.2, FL.Plant.FLOOR, FL.Plant.FLOOR + 0.3);
    if (app.plant.person.visible) bounds.push(app.plant.person.position.clone());
    if (app.plant.person.visible && app.engine.w < 620) shot.fill = 0.76;
    if (s.id === 'intro') shot.fill = 0.86;
    if (s.plant) {
      // Include both yards, without treating the off-site wire or the
      // translucent vapour above the cooling tower as buildings.
      function pad(left, right, back, front) {
        [left, right].forEach(function (x) {
          bounds.push(new THREE.Vector3(x, FL.Plant.FLOOR, back), new THREE.Vector3(x, FL.Plant.FLOOR, front));
        });
      }
      if (s.plant.cycle) {
        pad(-47, -13, -25, 29);
        bounds.push(app.plant.anchors.stack, app.plant.anchors.iss);
      }
      if (s.plant.power) {
        pad(14, 67, -24, 28);
        cylinder(57, -12, 8.8, FL.Plant.FLOOR, 12.6);
        pad(48, 67, 25, 37);
        bounds.push(app.plant.anchors.grid);
      }
    }
    return shot;
  }

  app.frameAssembly = function (seconds) {
    app.engine.flyTo(shotFor(app.scene, app.tokamak.explodeGoal), seconds);
  };
  function resetView() { takeover(); app.frameAssembly(0.8); }

  /* Independent worlds share the stage. Skip the fade in still mode. */
  function worldOf(s) { return s.set === 'micro' ? 'micro' : s.set === 'stellarator' ? 'stellarator' : 'machine'; }
  function applyWorld(s, instant) {
    var world = worldOf(s), micro = world === 'micro', stell = world === 'stellarator', changed = world !== app.world;
    // A rapid new selection supersedes any earlier queued world swap.
    app.fadeThen = null;
    app.fadeDir = 0;
    app.engine.fade = 1;
    app.engine.invalidate();
    var swap = function () {
      app.world = world;
      app.micro.group.visible = micro;
      app.stell.group.visible = stell;
      app.tokamak.group.visible = app.effects.group.visible = app.plant.group.visible = world === 'machine';
      app.engine.params.vignette = micro ? 0.75 : 0.55;
      configure();
      app.engine.flyTo(shotFor(s), 0);
    };
    var configure = function () {
      app.engine.params.bloom = micro ? 0.62 : s.cut === 'targets' ? 0.35 : s.plant ? 0.47 : 0.72;
      if (micro) {
        app.micro.setPlay(s.micro.play, { fuseChance: s.micro.fuseChance == null ? 1 : s.micro.fuseChance, hot: s.micro.hot, restart: true });
        if (!app.engine.clock.running) app.micro.t = 3.88;          // a paused stage still shows the outcome
      } else if (stell) {
        app.stell.configure(s.stell);
      } else {
        app.tokamak.setCut(s.cut || 'onion');
        app.tokamak.setLayers(s.layers || ALL_LAYERS, s.focus || null);
        app.tokamak.setExplode(s.explode || 0);
        app.effects.reset();
        app.effects.setQ(s.q || 3, !!s.toroidalOnly);
        if (s.pulse) {
          app.pulseManual = false;
          app.pulseAnim = { from: s.pulse[0], to: s.pulse[1], t: 0, dur: Math.max(8, app.duration * 0.8) };
          app.pulseT = app.engine.clock.running ? s.pulse[0] : s.pulse[1];
          app.effects.set(C.pulse(app.pulseT).fx);
        } else app.effects.set(s.fx || {});
        app.plant.person.visible = (s.labels || []).some(function (item) { return item.id === 'person'; });
        app.plant.show(s.plant || {});
        app.plant.emphasise(s.pipes || null);
      }
      if (s.labels === 'micro') app.engine.setLabels(app.micro.labels()); else setLabels(s.labels);
      app.engine.autoRotate = s.plant ? 0 : (s.spin == null ? 0.03 : s.spin);
      app.engine.pickEnabled = !!(s.panel && s.panel.type === 'anatomy');
    };
    if (changed && !instant && app.engine.ok && app.engine.clock.running && !app.engine.motion.matches) { app.engine.setLabels([]); app.fadeThen = swap; app.fadeDir = -1; }
    else if (changed) swap();
    else { configure(); app.engine.flyTo(shotFor(s), instant ? 0 : 1.4); }
  }

  var ROUTES = {
    hot: '包层出口 → 蒸汽发生器',
    cold: '蒸汽发生器 → 包层入口',
    steam: '蒸汽发生器 → 汽轮机 → 凝汽器',
    feed: '凝汽器 → 给水管路 → 蒸汽发生器',
    cooling: '冷却塔 ↔ 凝汽器，独立于蒸汽回路',
    power: '发电机 → 变压器 → 电网，部分电力返回厂内',
    d: '氘气储罐或分离系统 → 储存与配送',
    t: '包层 → 氚提取 → 同位素分离 → 储存与配送',
    dt: '配送 → 加料 → 装置 → 排气处理 → 同位素分离',
    he: '排气处理 → 氦气排放系统'
  };
  function showRoute(kind) {
    if (!app.scene.plant) return;
    takeover();
    app.route = !kind || kind === app.route ? null : kind;
    var pipes = app.plant.pipes;
    var active = app.route ? Object.keys(pipes).filter(function (name) {
      return pipes[name].kind === app.route;
    }) : app.scene.pipes;
    app.plant.emphasise(active || null);
    $('caption').textContent = app.route ? ROUTES[app.route] : app.scene.cap;
    $('legend').querySelectorAll('button').forEach(function (el) {
      el.setAttribute('aria-pressed', String(el.dataset.route === (app.route || '')));
    });
  }
  function drawLegend(s) {
    var legend = $('legend');
    legend.replaceChildren();
    app.route = null;
    function routeButton(kind, name) {
      var b = ui.h('button', '', name);
      b.type = 'button';
      b.dataset.route = kind;
      b.setAttribute('aria-pressed', String(!kind));
      b.addEventListener('click', function () { showRoute(kind); });
      legend.appendChild(b);
    }
    if (s.plant) routeButton('', '本幕默认');
    (s.legend || []).forEach(function (k) {
      var L = LEGEND[k], html = '<i class="' + (L[2] ? 'bar' : '') + '" style="--k:' + L[1] + '"></i>' + L[0];
      if (s.plant) routeButton(k.replace(/Pipe$/, ''), html);
      else legend.appendChild(ui.h('span', '', html));
    });
  }

  /* ---------- panel ---------- */
  function mountPanel(s) {
    var chapter = C.CHAPTERS[s.chapter];
    $('sceneChapter').textContent = chapter ? chapter.n + ' · ' + chapter.title : 'FUSION LAB';
    $('sceneCount').textContent = chapter ? '第 ' + (chapter.scenes.indexOf(s.index) + 1) + ' / ' + chapter.scenes.length + ' 幕' : '导览';
    $('sceneTitle').textContent = s.title;
    var n = $('sceneNote'); n.hidden = !s.note; n.textContent = s.note || '';
    $('hudKicker').textContent = chapter ? chapter.n + ' / ' + chapter.en : 'ITER · TOKAMAK';
    $('hudTitle').textContent = chapter ? s.title : '';
    $('caption').textContent = s.cap || '';
    $('microSteps').hidden = s.set !== 'micro';
    markStill(null);
    drawLegend(s);
    $('modelBadge').textContent = s.plant && s.plant.power ? '概念电站 · ITER 不发电' : s.set === 'micro' ? '比喻式动画 · 非物理仿真' : s.set === 'stellarator' ? '示意几何 · 非真实线圈' : '教学示意 · 非工程仿真';
    if (app.instrument && app.instrument.dispose) app.instrument.dispose();
    var mount = $('inst'); mount.innerHTML = ''; mount.scrollTop = 0;
    app.part = null;
    var type = s.panel && s.panel.type;
    app.instrument = (type === 'toc' ? toc : FL.instruments[type])(mount, app, s.panel || {}) || null;
    if (s.panel && s.panel.part) app.selectPart(s.panel.part, false);
    $('panel').scrollTop = 0;
  }
  function toc(mount) {
    var list = ui.h('div', 'toc');
    C.CHAPTERS.forEach(function (c) {
      var b = ui.h('button', '', '<em>' + c.n + '</em><span><b>' + c.title + '</b><small>' + c.blurb + '</small></span><i>' + c.scenes.length + ' 幕</i>');
      b.type = 'button';
      b.addEventListener('click', function () { goScene(c.scenes[0], true); });
      list.appendChild(b);
    });
    mount.appendChild(list);
    var p = ui.h('p', 'inst-note', '<b>操作：</b>拖动旋转 · 双指或点击后滚轮缩放 · Shift + 拖动平移。← → 键切换上一幕 / 下一幕。');
    mount.appendChild(p);
  }

  /* ---------- navigation ---------- */
  function buildNav() {
    var nav = $('chapterNav');
    C.CHAPTERS.forEach(function (c, i) {
      var b = ui.h('button', 'chapter-tab', '<em>' + c.n + '</em><b>' + c.title + '</b><small>' + c.en + '</small><i></i>');
      b.type = 'button'; b.dataset.ch = i;
      b.setAttribute('aria-label', '第 ' + (i + 1) + ' 章：' + c.title);
      b.addEventListener('click', function () { goScene(c.scenes[0], true); });
      nav.appendChild(b);
    });
  }
  function refreshNav() {
    var s = app.scene, ch = s.chapter;
    Array.prototype.forEach.call($('chapterNav').children, function (b, i) {
      var c = C.CHAPTERS[i], done = c.scenes.filter(function (k) { return app.seen[C.SCENES[k].id]; }).length;
      if (i === ch) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      b.querySelector('i').style.width = (done / c.scenes.length * 100) + '%';
      if (i === ch && b.scrollIntoView && b.parentElement.scrollWidth > b.parentElement.clientWidth) b.parentElement.scrollTo({ left: b.offsetLeft - 40, behavior: FL.reducedMotion() ? 'auto' : 'smooth' });
    });
    var dots = $('sceneDots'), restoreFocus = dots.contains(document.activeElement);
    dots.replaceChildren();
    if (ch != null && ch >= 0) C.CHAPTERS[ch].scenes.forEach(function (k, n) {
      var sc = C.SCENES[k], d = ui.h('button', app.seen[sc.id] ? 'seen' : '');
      d.type = 'button'; d.setAttribute('role', 'tab'); d.setAttribute('aria-selected', String(k === app.index));
      d.setAttribute('aria-label', '第 ' + (n + 1) + ' 幕：' + sc.title); d.title = sc.title;
      d.addEventListener('click', function () { goScene(k, true); });
      dots.appendChild(d);
    });
    if (restoreFocus) dots.querySelector('[aria-selected=true]')?.focus({preventScroll: true});
    $('prevScene').disabled = app.index <= 0;
    $('nextScene').disabled = app.index >= C.SCENES.length - 1;
  }
  function goScene(which, manual, instant) {
    var idx = typeof which === 'string' ? C.SCENES.findIndex(function (s) { return s.id === which; }) : which;
    if (idx < 0 || idx >= C.SCENES.length) return;
    if (!app.started) { dismissIntro(); instant = true; }
    if (manual && app.playing) setPlaying(false);
    app.index = idx; app.scene = C.SCENES[idx]; app.elapsed = 0;
    app.seen[app.scene.id] = 1;
    try { localStorage.setItem('fusion-lab-seen', Object.keys(app.seen).join(',')); } catch (e) { /* ignore */ }
    $('directorBar').style.width = '0%';
    mountScene(app.scene, instant);
    try { history.replaceState(null, '', '#' + app.scene.id); } catch (e) { /* file:// in some browsers */ }
  }
  app.goScene = function (which, manual) {
    goScene(which, manual);
    var top = $('lab').getBoundingClientRect().top;
    if (Math.abs(top) > 160) $('lab').scrollIntoView({ behavior: FL.reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  function setPlaying(on, status) {
    app.playing = on;
    var b = $('playScenes');
    b.textContent = on ? '❙❙ 暂停讲解' : (app.index >= 0 && app.elapsed > 0.5 ? '▶ 继续讲解' : '▶ 自动讲解');
    b.setAttribute('aria-pressed', String(on));
    var st = $('directorStatus');
    st.textContent = status || (on ? '自动讲解中' : '手动模式');
    st.classList.toggle('on', on);
    if (on && !app.engine.clock.running) setMotion(true);
  }
  /* any manual input hands control back to the user */
  function takeover() { app.engine.invalidate(); if (app.playing) setPlaying(false, '已暂停 · 你在操作'); }
  app.takeover = takeover;

  function markStill(button) {
    $('microSteps').querySelectorAll('button').forEach(function (el) {
      el.setAttribute('aria-pressed', String(el === button));
    });
  }
  function setMotion(on) {
    if (on) markStill(null);
    app.engine.clock.running = on;
    if (!on) {
      if (app.fadeThen) app.fadeThen();
      app.fadeThen = null;
      app.fadeDir = 0;
      app.engine.fade = 1;
      if (app.engine.tween) app.engine.view = app.engine.tween.to;
      app.engine.tween = null;
    }
    app.engine.invalidate();
    var b = $('btnMotion');
    b.setAttribute('aria-pressed', String(on));
    b.querySelector('span[aria-hidden]').textContent = on ? '❙❙' : '▶';
    b.title = on ? '暂停全部动效' : '恢复动效';
    if (!on && app.playing) setPlaying(false, '动效已暂停');
  }

  app.setPulse = function (t, manual) {
    app.pulseT = t;
    if (manual) { app.pulseManual = true; takeover(); }
  };
  app.selectPart = function (id, manual) {
    if (!app.scene.panel || app.scene.panel.type !== 'anatomy') return;
    app.part = id;
    var layers = app.scene.layers || ALL_LAYERS;
    app.tokamak.setLayers(layers, id ? [id] : null);
    if (manual) {
      takeover();
      app.effects.set({ csGlow: 0, tfGlow: 0, pfGlow: 0 });
      var P = ref.ITER.parts[id];
      if (P) {
        var at = { cs: ['tk', 'cs', 2.05, 5.2, 96], tf: ['tk', 'tf', 11.25, 3.4, 180], pf: ['tk', 'pf', 12.2, 3.25, 356], vessel: ['tk', 'vessel', 9.6, 2.4, 161], blanket: ['tk', 'blanket', 8.6, 2.2, 39], divertor: ['tk', 'divertor', 6.0, -4.05, 38], cryostat: ['tk', 'cryostat', 14.4, 8.5, 2] }[id];
        setLabels([{ id: 'sel', text: P.name, sub: P.en, at: at, side: id === 'tf' || id === 'vessel' ? 'l' : 'r' }]);
      } else setLabels(app.scene.labels === 'micro' ? [] : app.scene.labels);
    }
    if (app.instrument && app.instrument.refresh) app.instrument.refresh();
  };

  function dismissIntro() {
    app.started = true;
    $('intro').classList.add('gone');
    $('stage').classList.remove('intro-on');
    app.engine.resize();
  }

  /* ---------- static sections ---------- */
  function buildReference() {
    var wrap = $('rulesTable'), keys = Object.keys(ref.SOURCES);
    wrap.innerHTML = '<div class="rule head"><span>项目</span><span>数值</span><span>口径与来源</span></div>' + ref.RULES.map(function (r) {
      return '<div class="rule"><b>' + r.item + '</b><span class="val">' + r.value + '</span><span class="basis">' + r.basis +
        r.src.map(function (k) { return '<sup>[' + (keys.indexOf(k) + 1) + ']</sup>'; }).join('') + '</span></div>';
    }).join('');
    $('ruleSources').innerHTML = '<span class="stamp">核对日期 ' + ref.CHECKED + ' · 外部链接需要联网</span>' + keys.map(function (k, i) {
      var s = ref.SOURCES[k]; return '<a href="' + s.url + '" target="_blank" rel="noopener"><sup>[' + (i + 1) + ']</sup>' + s.label + '</a>';
    }).join('');
    var list = $('mythList');
    ref.MYTHS.forEach(function (m) {
      var d = ui.h('details', 'myth');
      d.innerHTML = '<summary>' + m.q + '</summary><div class="ans"><p>' + m.a + '</p></div>';
      var b = ui.h('button', '', '去看这一幕 →'); b.type = 'button';
      b.addEventListener('click', function () { app.goScene(m.go, true); });
      d.querySelector('.ans').appendChild(b);
      list.appendChild(d);
    });
  }

  function init() {
    initTheme();
    try { (localStorage.getItem('fusion-lab-seen') || '').split(',').forEach(function (k) { if (k) app.seen[k] = 1; }); } catch (e) { /* ignore */ }
    buildNav(); buildReference();
    initWorld();
    $('prevScene').addEventListener('click', function () { goScene(app.index - 1, true); });
    $('nextScene').addEventListener('click', function () { goScene(Math.max(0, app.index + 1), true); });
    $('playScenes').addEventListener('click', function () {
      if (app.index < 0) { goScene(0, false); setPlaying(true); return; }
      if (!app.playing && app.index >= C.SCENES.length - 1 && app.elapsed >= app.duration) goScene(0, false);
      setPlaying(!app.playing);
    });
    $('microSteps').addEventListener('click', function (event) {
      var button = event.target.closest('button[data-at]');
      if (!button) return;
      setMotion(false);
      app.micro.t = Number(button.dataset.at);
      markStill(button);
    });
    $('dirSpeed').addEventListener('change', function (e) { app.speed = +e.target.value; });
    $('btnMotion').addEventListener('click', function () { setMotion(!app.engine.clock.running); });
    $('btnReset').addEventListener('click', resetView);
    $('btnLabels').addEventListener('click', function () {
      var layer = app.engine.labelLayer;
      layer.hidden = !layer.hidden;
      this.setAttribute('aria-pressed', String(!layer.hidden));
      app.engine.invalidate();
    });
    var expand = $('btnExpand');
    expand.addEventListener('click', function () {
      var on = $('stage').classList.toggle('expanded');
      document.body.classList.toggle('fusion-expanded', on);
      this.setAttribute('aria-pressed', String(on));
      this.title = on ? '收起实验台' : '放大实验台';
      this.setAttribute('aria-label', this.title);
      document.querySelectorAll('.lab-bar, main > :not(.lab), #chapterNav, #panel, .transport, .lab-directory, .site-foot, .to-top, .skip')
        .forEach(function (el) { el.inert = on; });
      this.focus({preventScroll:true});
      app.engine.resize();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && $('stage').classList.contains('expanded')) expand.click();
    });
    $('inst').addEventListener('input', function () { app.engine.invalidate(); });
    $('inst').addEventListener('click', function () { app.engine.invalidate(); });
    $('btnZoomIn').addEventListener('click', function () { app.engine.zoom(0.82); });
    $('btnZoomOut').addEventListener('click', function () { app.engine.zoom(1.22); });
    $('startTour').addEventListener('click', function () { setPlaying(true); goScene(0, false); $('btnMotion').focus({preventScroll:true}); });
    $('startFree').addEventListener('click', function () { goScene('c1', true); $('view').focus({preventScroll:true}); });
    document.addEventListener('keydown', function (e) {
      if (e.target !== document.body || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') goScene(Math.max(0, app.index + 1), true);
      else if (e.key === 'ArrowLeft' && app.index > 0) goScene(app.index - 1, true);
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden && app.playing) setPlaying(false, '已暂停 · 页面在后台'); });

    var hash = (location.hash || '').slice(1);
    if (C.SCENES.some(function (s) { return s.id === hash; })) goScene(hash, true, true);
    else {
      $('stage').classList.add('intro-on');
      mountScene(INTRO, true);
    }
    setPlaying(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
