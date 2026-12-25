/* Rebuild the five catalog illustrations from the local rendering engines.
 * Run after scripts/build_site.py. Rendering is opt-in, separate from builds:
 * graphics drivers, browser versions and font metrics affect the output. */
'use strict';
const { withChrome } = require('./chrome.cjs');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const views = [
  ['motor-lab', '#lab', '#scene', '[data-mode=cutaway]'],
  ['stock-market-lab', '#top', '#heroChart canvas'],
  ['desalination-lab', '#module-C', '.gl-viewport canvas'],
  ['fusion-lab', '#c1', '#view'],
  ['distillation-lab', '#module-H', '.gl-viewport canvas']
];

withChrome(async page => {
  await page.viewport(1440, 900);
  await page.send('Page.addScriptToEvaluateOnNewDocument', { source: '(' + function () {
    // Only the isolated artist profile needs to retain the frame for export.
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, options) {
      if (kind.startsWith('webgl')) options = { ...options, preserveDrawingBuffer: true };
      return get.call(this, kind, options);
    };
  } + ')()' });
  const renders = [];
  for (const [slug, hash, selector, action] of views) {
    await page.open(slug, hash);
    await page.evaluate((selector, action) => {
      if (action) document.querySelector(action).click();
      const canvas = document.querySelector(selector);
      const panel = canvas.parentElement;
      panel.style.cssText += ';position:fixed!important;inset:10px auto auto 10px!important;width:930px!important;height:570px!important;' +
        'min-height:0!important;max-height:none!important;border:0!important;z-index:9999!important';
      document.querySelector('.gl-toolbar button[title="标注"]')?.click();
      window.dispatchEvent(new Event('resize'));
    }, selector, action);
    await page.settle();
    const [width, height, url] = await page.evaluate(selector => {
      const canvas = document.querySelector(selector);
      return [canvas.width, canvas.height, canvas.toDataURL('image/webp', 0.91)];
    }, selector);
    assert.equal(width, 930, slug + ' width');
    assert.equal(height, 570, slug + ' height');
    assert.ok(url.startsWith('data:image/webp;base64,'), slug);
    const data = Buffer.from(url.split(',')[1], 'base64');
    assert.ok(data.length > 5000, slug + ' returned an empty frame');
    renders.push([slug, data]);
  }
  for (const [slug, data] of renders) {
    fs.writeFileSync(path.resolve(__dirname, '../assets/', slug + '.webp'), data);
    console.log('Exported', slug, data.length, 'bytes');
  }
}).catch(err => { console.error(err); process.exitCode = 1; });
