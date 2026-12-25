/* Run after python scripts/check_site.py. Exercise actual file:// artifacts and
 * user controls with reduced motion, at laptop and phone widths. */
'use strict';
const assert = require('node:assert/strict');
const projects = require('../site/projects.json');
const { withChrome } = require('./chrome.cjs');

async function checkChrome(page, theme) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    const themeButton = document.getElementById('themeToggle');
    const initial = root.dataset.theme;
    themeButton.click();
    const other = root.dataset.theme;
    document.querySelector('.czl-theme-system').click();
    return {
      initial, other, restored: root.dataset.theme,
      overflow: root.scrollWidth > innerWidth + 1,
      replayDisabled: document.querySelector('.czl-entry-replay').disabled,
      errors: document.querySelectorAll('.stage-error, .czl-entry').length
    };
  });
  assert.deepEqual(result, {
    initial: theme, other: theme === 'light' ? 'dark' : 'light', restored: theme,
    overflow: false, replayDisabled: true, errors: 0
  });
}

async function checkShowcase(page, fallback = false) {
  const result = await page.evaluate(async fallback => {
    const get = s => document.querySelector('.instrument ' + s);
    const buttons = [...document.querySelectorAll('.instrument button[data-exhibit]')];
    const current = () => buttons.filter(b => b.getAttribute('aria-current') === 'true')
      .map(b => b.dataset.exhibit).join();
    const view = get('#knotView');
    const press = key => view.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const playback = get('#showPlay').getAttribute('aria-label');
    const path = [current()];
    for (const step of ['#showPrev', '#showNext', 'PageDown', 'PageUp']) {
      if (step.startsWith('#')) get(step).click();
      else press(step);
      await frame();
      path.push(current());
    }
    const slides = [];
    const canvas = () => view.querySelector('canvas:not([hidden])');
    const images = new Set();
    // Start at the first project and return to the knot. Require a fresh draw on every switch.
    for (const button of [...buttons.slice(1), buttons[0]]) {
      delete canvas().dataset.drawn;
      button.click();
      await frame();
      const link = get('#showLink');
      if (fallback) images.add(canvas().toDataURL());
      slides.push({
        current: current(), caption: get('figcaption').innerText,
        href: link.checkVisibility() ? link.getAttribute('href') : null,
        params: get('.params').checkVisibility(),
        drawn: fallback ? window.hasInk(canvas()) : canvas().dataset.drawn === 'true'
      });
    }
    const axes = () => [...view.querySelectorAll('.axes line')].map(line => line.getAttribute('x2')).join();
    const initial = axes();
    press('ArrowRight');
    await frame();
    const rotated = axes() !== initial;
    press('Home');
    await frame();
    return { playback, path, slides, rotated, restored: axes() === initial, images: images.size };
  }, fallback);
  assert.equal(result.playback, '开始自动轮播', 'Reduced motion should start paused');
  if (fallback) assert.equal(result.images, projects.length + 1, 'Expected distinct fallback views');
  assert.deepEqual(result.path, ['knot', projects.at(-1).slug, 'knot', projects[0].slug, 'knot']);
  assert.ok(result.rotated && result.restored, 'Arrow rotation and Home reset');
  assert.deepEqual(result.slides.map(s => s.current), [...projects.map(p => p.slug), 'knot']);
  result.slides.forEach((slide, i) => {
    const p = projects[i];
    assert.ok(slide.caption.includes(p ? p.showcase.name : '环面结'), slide.current);
    assert.equal(slide.href, p ? p.slug + '/index.html#' + (p.showcase.anchor || p.highlight.anchor) : null);
    assert.equal(slide.params, !p);
    assert.ok(slide.drawn, 'Missing render for ' + slide.current);
  });
  console.log('PASS showcase', fallback ? 'without WebGL' : 'WebGL', result.slides.length, 'exhibits');
}

async function checkAutoplay(page) {
  await page.send('Emulation.setEmulatedMedia', { features: [
    { name: 'prefers-reduced-motion', value: 'no-preference' }
  ] });
  await page.open('');
  const result = await page.evaluate(async () => {
    const track = document.querySelector('.show-track');
    const active = () => track.querySelector('[aria-current=true]').dataset.exhibit;
    const play = document.getElementById('showPlay');
    const first = active();
    const next = await new Promise(resolve => {
      const observer = new MutationObserver(() => {
        if (active() === first) return;
        clearTimeout(timeout);
        observer.disconnect();
        resolve(active());
      });
      const timeout = setTimeout(() => { observer.disconnect(); resolve(null); }, 10500);
      observer.observe(track, { attributes:true, subtree:true, attributeFilter:['aria-current'] });
    });
    const sliding = [...document.querySelectorAll('#knotView canvas')].filter(c => c.getAnimations().length).length;
    play.click();
    return { first, next, sliding, paused: play.getAttribute('aria-label') };
  });
  assert.deepEqual(result, { first:'knot', next:projects[0].slug, sliding:2, paused:'开始自动轮播' });
  console.log('PASS automatic showcase slide and pause');
}

async function checkCatalog(page) {
  await checkShowcase(page);
  const result = await page.evaluate(async () => {
    const cards = [...document.querySelectorAll('.project-card')];
    const input = document.getElementById('search');
    const visible = () => cards.filter(card => !card.hidden);
    function search(text) { input.value = text; input.dispatchEvent(new Event('input')); }
    const all = visible().length;
    search('  Ｋ 线   订单簿  ');
    const stock = visible().map(card => card.querySelector('.highlight').getAttribute('href'));
    search('RO');
    const ro = visible().map(card => card.querySelector('.highlight').getAttribute('href'));
    search('no-such-science-project');
    const empty = !document.getElementById('empty').hidden && visible().length === 0;
    document.getElementById('clearSearch').click();
    const reset = visible().length === all;
    const filters = [...document.querySelectorAll('.filters button')].slice(1);
    let filtered = 0;
    for (const button of filters) { button.click(); filtered += visible().length; }
    document.querySelector('.filters button').click();
    for (const button of document.querySelectorAll('[data-knot]')) button.click();
    const previews = cards.map(card => card.querySelector('img'));
    for (const img of previews) img.loading = 'eager';
    await Promise.all(previews.map(img => img.decode()));
    return { all, stock, ro, empty, reset, filtered,
      links: cards.map(card => card.querySelector('.highlight').getAttribute('href')),
      winding: document.getElementById('winding').textContent };
  });
  assert.equal(result.all, projects.length);
  assert.equal(result.filtered, projects.length);
  assert.ok(result.empty && result.reset);
  assert.deepEqual(result.stock, ['stock-market-lab/index.html#module-D']);
  assert.deepEqual(result.ro, ['desalination-lab/index.html#module-C']);
  assert.match(result.winding, /3 圈.*5 圈/);
  assert.deepEqual(result.links, projects.map(p => p.slug + '/index.html#' + p.highlight.anchor));
  await page.settle();
  const drew = await page.evaluate(() => document.querySelector('#knotView canvas:not([hidden])').dataset.drawn);
  assert.equal(drew, 'true', 'The catalog WebGL mesh never reached the screen');
}

async function checkImport(page, slug) {
  const result = await page.evaluate(async stock => {
    const byId = id => document.getElementById(id);
    const name = 'A&B <sample> 12.csv';
    const data = stock ? window.SM.datasets.templateCSV() : 'x,y\n0,0\n0.3,0.5\n0.6,0.8\n1,1\n';
    const files = new DataTransfer();
    files.items.add(new File([data], name, {type: 'text/csv'}));
    const input = byId('importFile'), status = byId('importStatus');
    input.files = files.files;
    const handled = new Promise(resolve => {
      const changed = new MutationObserver(() => { changed.disconnect(); resolve(); });
      changed.observe(status, {childList: true});
    });
    input.dispatchEvent(new Event('change', {bubbles: true}));
    await handled;
    const literal = status.textContent.includes(name) && !status.querySelector('sample');
    byId('useImport').click();
    const selected = document.querySelector('[data-mod][aria-current=true]').dataset.mod;
    byId('importClear').click();
    const cleared = !input.files.length && !byId('useImport') && !status.textContent.includes(name);
    byId('importText').value = 'single-column';
    byId('importPaste').click();
    return { literal, selected, cleared, invalid: status.classList.contains('err') };
  }, slug === 'stock-market-lab');
  assert.deepEqual(result, {
    literal: true, selected: slug === 'stock-market-lab' ? 'B' : 'C', cleared: true, invalid: true
  });
  await page.settle();
}

async function checkLab(page, project) {
  const { slug, highlight: { anchor } } = project;
  await page.open(slug, '#' + anchor);
  const result = await page.evaluate(anchor => {
    const get = s => document.querySelector(s);
    const visible = s => [...document.querySelectorAll(s)].find(el => el.clientWidth && el.clientHeight);
    const state = {
      directory: document.querySelectorAll('.dir-card').length,
      current: get('.dir-card.current h3').textContent,
      drawn: !!visible('#lab canvas[data-drawn=true]'),
      uuid: window.THREE?.MathUtils.generateUUID(),
      menu: get('.backlink').getAttribute('href')
    };
    if (anchor.startsWith('module-')) {
      state.selected = get('.mod[aria-current=true]').dataset.mod;
      if (state.selected === 'D') {
        const slider = get('.d-book [role=slider]');
        slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
        state.depth = slider.getAttribute('aria-valuetext');
        state.quote = get('.d-book [data-price][aria-pressed=true] .n').textContent;
        get('.d-book button[data-value=qty]').click();
        state.mode = get('.d-book [data-value][aria-pressed=true]').dataset.value;
      } else {
        state.tab = get('.viewtabs button.on').textContent;
        get('.viewtabs button:first-child').click();
        state.flat = !visible('.gl-viewport canvas');
        get('.viewtabs button:last-child').click();
        state.restored = !!visible('.gl-viewport canvas');
      }
      get('#playScenes').click();
      state.started = get('#playScenes').getAttribute('aria-pressed');
      get('#sceneDots button:nth-child(2)').click();
      state.playing = get('#playScenes').getAttribute('aria-pressed');
    } else if (get('#scene')) {
      get('[data-mode=cutaway]').click();
      state.cut = get('[data-mode=cutaway]').getAttribute('aria-pressed');
      state.motors = document.querySelectorAll('[data-motor]').length;
      state.sequence = Array.from({length: 7}, () => {
        const phase = get('#phaseLabel').textContent;
        get('#step').click();
        return phase;
      });
    } else if (get('#btnLabels')) {
      state.scene = window.FL.app.scene.id;
      get('#btnExpand').click();
      state.expanded = get('#btnExpand').getAttribute('aria-pressed');
      get('#btnExpand').click();
    }
    return state;
  }, anchor);
  assert.equal(result.directory, projects.length);
  assert.equal(result.current, project.title.split(' · ')[0]);
  assert.equal(result.menu, '../index.html#projects');
  if (slug !== 'stock-market-lab') {
    assert.ok(result.drawn, slug + ' did not render 3D geometry');
    assert.match(result.uuid, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  }
  if (anchor.startsWith('module-')) {
    assert.equal(result.selected, anchor.slice(7));
    assert.equal(result.started, 'true');
    assert.equal(result.playing, 'false');
    if (slug === 'stock-market-lab') {
      assert.equal(result.quote, '卖五');
      assert.match(result.depth, /^卖五.*累计 9200 股/);
      assert.equal(result.mode, 'qty');
      const stock = await page.evaluate(() => {
        const el = s => document.querySelector(s);
        el('[data-mod=A]').click();
        el('#sceneDots button:nth-child(5)').click();
        const transfer = el('.flow').offsetHeight > 0 && el('.flow').textContent.includes('投资者 B');
        el('#sceneDots button:nth-child(6)').click();
        const dilution = el('#lab').textContent.includes('37.50%');
        el('[data-mod=B]').click();
        el('#sceneDots button:nth-child(2)').click();
        const open = el('.ed-handle[data-key=o]');
        open.focus();
        open.dispatchEvent(new KeyboardEvent('keydown', {key:'ArrowUp', bubbles:true, cancelable:true}));
        return { transfer, dilution, focus: open === document.activeElement,
          value: open.getAttribute('aria-valuenow'), total: el('#sceneTotal').textContent };
      });
      assert.deepEqual(stock, { transfer: true, dilution: true, focus: true, value: '102.1', total: '66' });
    } else {
      assert.match(result.tab, /^3D/);
      assert.ok(result.flat && result.restored);
    }
  } else if (slug === 'motor-lab') {
    assert.equal(result.cut, 'true');
    assert.equal(result.motors, 6);
    assert.deepEqual(result.sequence, ['A+ B−', 'A+ C−', 'B+ C−', 'B+ A−', 'C+ A−', 'C+ B−', 'A+ B−']);
  } else if (slug === 'fusion-lab') {
    assert.equal(result.scene, anchor);
    assert.equal(result.expanded, 'true');
  }
  await page.settle();
}

// Exercise unavailable contexts independently from the WebGL draw probes.
async function checkFallbacks(page) {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
    window.hasInk = canvas => {
      const context = canvas.getContext('2d');
      if (!context || !canvas.clientWidth || !canvas.clientHeight) return false;
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 3; i < pixels.length; i += 4) if (pixels[i] > 32) return true;
      return false;
    };
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, options) {
      return type.includes('webgl') ? null : get.call(this, type, options);
    };
  } + ')()' });
  await page.open('');
  assert.ok(await page.evaluate(() => {
    const wire = document.querySelector('#knotView canvas:not([hidden])');
    return window.hasInk(wire);
  }), 'Missing wireframe');
  console.log('PASS catalog wireframe');
  await checkShowcase(page, true);
  await page.open('motor-lab', '#lab');
  const steps = await page.evaluate(async () => {
    const el = s => document.querySelector(s);
    const frame = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const results = [];
    for (const button of document.querySelectorAll('[data-motor]')) {
      button.click();
      await frame();
      const canvas = el('#scene.motor-section');
      const before = canvas.toDataURL();
      el('#step').click();
      await frame();
      results.push(window.hasInk(canvas) && canvas.toDataURL() !== before);
    }
    el('#comparisonStudio').scrollIntoView({behavior:'instant'});
    return results;
  });
  assert.deepEqual(steps, Array(6).fill(true), 'Expected a moving axial diagram for each motor');
  await page.settle();
  const compare = await page.evaluate(() => {
    document.querySelector('[data-pair="1"]').click();
    for (let i = 0; i < 4; i++) document.getElementById('compareNext').click();
    return [...document.querySelectorAll('.compare-meter dd')].map(node => node.textContent);
  });
  assert.deepEqual(compare, ['80%', '1500 rpm', '41°', '80%', '1370 rpm', '8.7%']);
  await page.settle();
  assert.ok(await page.evaluate(() => {
    const diagrams = [...document.querySelectorAll('.compare-viewport .motor-section')];
    return diagrams.length === 2 && diagrams.every(window.hasInk);
  }), 'Both comparison diagrams should remain available');
  console.log('PASS axial motor diagrams and comparison meters');
  for (const [slug, ids] of [['desalination-lab', 'BCG'], ['distillation-lab', 'H']]) {
    await page.open(slug, '#module-' + ids[0]);
    for (const id of ids) {
      if (id !== ids[0]) {
        await page.evaluate(id => document.querySelector('[data-mod=' + id + ']').click(), id);
        await page.settle();
      }
      const displayed = await page.evaluate(id =>
        document.querySelector('[data-mod][aria-current=true]').dataset.mod === id &&
        document.querySelector('.viewtabs button.on').textContent.startsWith('2D') &&
        document.querySelector('.viewtabs button:disabled') &&
        [...document.querySelectorAll('#stageBody canvas')].some(window.hasInk), id);
      assert.ok(displayed, slug + ' ' + id + ' 2D fallback');
    }
  }
  console.log('PASS 2D desalination and distillation views');
  await page.open('fusion-lab', '#c1');
  assert.ok(await page.evaluate(() => !document.getElementById('fallback').hidden &&
    document.getElementById('caption').textContent.trim().length > 20 && window.FL.app.scene.id === 'c1'
  ), 'Fusion lessons should survive a missing WebGL context');
  console.log('PASS catalog and four labs without WebGL');
}

withChrome(async page => {
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
    for (const api of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
      if (!api) continue;
      for (const method of ['drawElements', 'drawArrays']) {
        const draw = api.prototype[method];
        api.prototype[method] = function (...args) {
          if (this.canvas.dataset && !this.canvas.dataset.drawn) this.canvas.dataset.drawn = 'true';
          return draw.apply(this, args);
        };
      }
    }
  } + ')()' });
  for (const [width, height, theme] of [[1366, 768, 'dark'], [390, 844, 'light']]) {
    await page.viewport(width, height, theme);
    await page.open('');
    await checkChrome(page, theme);
    await checkCatalog(page);
    for (const project of projects) {
      await checkLab(page, project);
      await checkChrome(page, theme);
      if (['stock-market-lab', 'distillation-lab'].includes(project.slug)) await checkImport(page, project.slug);
      console.log('PASS', width, theme, project.slug);
    }
  }
  await checkAutoplay(page);
  await page.viewport(390, 844, 'light');
  await checkFallbacks(page);
}).catch(err => { console.error(err); process.exitCode = 1; });
