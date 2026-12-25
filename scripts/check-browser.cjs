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

async function checkCatalog(page) {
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
  if (slug !== 'stock-market-lab') assert.ok(result.drawn, slug + ' did not render 3D geometry');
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
  } else if (slug === 'fusion-lab') {
    assert.equal(result.scene, anchor);
    assert.equal(result.expanded, 'true');
  }
  await page.settle();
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
      console.log('PASS', width, theme, project.slug);
    }
  }
}).catch(err => { console.error(err); process.exitCode = 1; });
