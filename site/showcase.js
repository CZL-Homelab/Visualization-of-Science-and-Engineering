/* One viewport, one mesh per visited project. The order and the destinations
   come from the project registry at build time, including for file://. */
function mountShowcase(models) {
  const get = id => document.getElementById(id);
  const view = get('knotView'),
    figure = view.closest('.instrument');
  const stage = createStage(view);
  const entries = [...figure.querySelectorAll('[data-exhibit]')];
  const params = figure.querySelector('.params'),
    track = figure.querySelector('.show-track');
  const title = get('knotName'),
    link = get('showLink'),
    play = get('showPlay');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const interval = 5500;
  const meshes = new Map([['knot', geometry.knot(2, 3)]]);
  let index = 0,
    playing = !motion.matches,
    visible = false,
    timer,
    progress;
  let pointer;

  function schedule() {
    clearTimeout(timer);
    progress?.cancel();
    const label = playing ? '暂停自动轮播' : '开始自动轮播';
    play.setAttribute('aria-label', label);
    play.title = label;
    play.classList.toggle('playing', playing);
    title.setAttribute('aria-live', playing ? 'off' : 'polite');
    if (!playing || !visible || document.hidden || pointer) return;
    const bar = entries[index].firstElementChild;
    if (!motion.matches) {
      progress = bar.animate?.({ transform: ['scaleX(0)', 'scaleX(1)'] }, interval);
    }
    timer = setTimeout(() => select(index + 1, 1), interval);
  }
  function pause() {
    if (!playing) return;
    playing = false;
    schedule();
  }
  function revealSelection() {
    const current = entries[index];
    // The selector is horizontally scrollable as the catalog grows.
    if (track.scrollWidth > track.clientWidth) {
      const a = current.getBoundingClientRect(),
        b = track.getBoundingClientRect();
      if (a.left < b.left || a.right > b.right) track.scrollLeft += (a.left + a.right - b.left - b.right) / 2;
    }
  }
  new ResizeObserver(revealSelection).observe(track);

  function select(next, direction) {
    index = (next + entries.length) % entries.length;
    const current = entries[index];
    const { exhibit, name, en, href, labTitle } = current.dataset;
    const knot = exhibit === 'knot';
    for (const entry of entries) {
      if (entry === current) entry.setAttribute('aria-current', 'true');
      else entry.removeAttribute('aria-current');
    }
    title.querySelector('strong').textContent = name;
    title.querySelector('span').textContent = en;
    get('showIndex').textContent = String(index + 1).padStart(2, '0');
    link.hidden = knot;
    params.hidden = get('winding').hidden = !knot;
    if (knot) {
      link.removeAttribute('href');
      view.setAttribute('aria-describedby', 'winding');
    } else {
      link.href = href;
      link.querySelector('span').textContent = labTitle;
      view.removeAttribute('aria-describedby');
    }
    revealSelection();
    view.setAttribute(
      'aria-label',
      '旋转' + name + '，使用方向键或拖动，Home 复位，Page Up 和 Page Down 切换展品'
    );
    if (!meshes.has(exhibit)) meshes.set(exhibit, exhibitMesh(models[exhibit]));
    stage.show(meshes.get(exhibit), motion.matches ? 0 : direction);
    schedule();
  }
  function move(step) {
    pause();
    if (step) select(index + step, Math.sign(step));
  }
  play.addEventListener('click', () => {
    playing = !playing;
    schedule();
  });
  get('showPrev').addEventListener('click', () => move(-1));
  get('showNext').addEventListener('click', () => move(1));
  entries.forEach((entry, i) => {
    entry.addEventListener('click', () => move(i - index));
    entry.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      move(e.key === 'ArrowRight' ? 1 : -1);
      entries[index].focus({ preventScroll: true });
    });
  });
  // Do not move a destination out from under someone following a link.
  link.addEventListener('pointermove', pause);
  link.addEventListener('pointerdown', pause);
  figure.addEventListener('focusin', e => {
    if (e.target !== play && e.target.matches(':focus-visible')) pause();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      pause();
      stage.settle();
    }
  });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      schedule();
    },
    { threshold: 0.25 }
  ).observe(figure);

  const options = params.querySelectorAll('[data-knot]');
  for (const option of options) {
    option.addEventListener('click', () => {
      pause();
      const [p, q] = option.dataset.knot.split(',').map(Number);
      const shape = geometry.knot(p, q);
      meshes.set('knot', shape);
      stage.preset(shape);
      get('winding').textContent = '沿大环 ' + p + ' 圈，绕截面 ' + q + ' 圈';
      for (const button of options) button.setAttribute('aria-pressed', String(option === button));
    });
  }
  get('knotReset').addEventListener('click', () => {
    pause();
    stage.reset();
  });
  view.addEventListener('pointerdown', e => {
    if (pointer || e.button !== 0) return;
    view.setPointerCapture(e.pointerId);
    const [yaw, pitch] = stage.angles();
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, drag: false };
    schedule();
  });
  view.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return;
    const dx = e.clientX - pointer.x,
      dy = e.clientY - pointer.y;
    if (!pointer.drag) {
      if (Math.hypot(dx, dy) < 4) return;
      if (e.pointerType === 'touch' && Math.abs(dx) < Math.abs(dy)) return;
      pointer.drag = true;
      stage.settle();
    }
    stage.orient(pointer.yaw + dx * 0.012, pointer.pitch + dy * 0.012);
  });
  // A vertical page scroll can start over this large canvas on a phone.
  // Only a completed rotation takes over playback.
  view.addEventListener('pointercancel', e => {
    if (pointer?.id !== e.pointerId) return;
    if (pointer.drag) stage.orient(pointer.yaw, pointer.pitch);
    pointer.drag = false;
  });
  view.addEventListener('lostpointercapture', e => {
    if (pointer?.id !== e.pointerId) return;
    if (pointer.drag) playing = false;
    pointer = null;
    schedule();
  });
  view.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const [yaw, pitch] = stage.angles(),
      step = Math.PI / 12;
    switch (e.key) {
      case 'PageUp':
        move(-1);
        break;
      case 'PageDown':
        move(1);
        break;
      case 'Home':
        stage.reset();
        break;
      case 'ArrowLeft':
        stage.orient(yaw - step, pitch);
        break;
      case 'ArrowRight':
        stage.orient(yaw + step, pitch);
        break;
      case 'ArrowUp':
        stage.orient(yaw, pitch - step);
        break;
      case 'ArrowDown':
        stage.orient(yaw, pitch + step);
        break;
      default:
        return;
    }
    e.preventDefault();
    pause();
  });
  select(0, 0);
}
