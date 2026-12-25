/* Offline visual checks and catalog art. Node 22+ and a local Chrome/Chromium.
 * DevTools uses private child pipes. No debug port, reused profile or npm install. */
'use strict';
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const site = path.resolve(__dirname, '../_site');
async function withChrome(run) {
  const profile = fs.mkdtempSync(path.join(tmpdir(), 'visual-labs-'));
  const proc = spawn(process.env.CHROME || 'google-chrome', [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--disable-component-update', '--disable-sync', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--user-data-dir=' + profile, '--remote-debugging-pipe', 'about:blank'
  ], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pending = new Map(), errors = [];
  let id = 0, buffer = '', sessionId, loaded;
  const fail = err => {
    for (const listener of pending.values()) listener.reject(err);
    pending.clear();
  };
  const closed = new Promise(resolve => proc.once('close', resolve));
  proc.on('error', fail);
  proc.once('exit', () => fail(Error('Browser closed unexpectedly')));
  const input = proc.stdio[3], output = proc.stdio[4];
  input.on('error', fail);
  output.on('error', fail);
  output.setEncoding('utf8');
  output.on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) !== -1) {
      const msg = JSON.parse(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      const listener = pending.get(msg.id);
      if (listener) {
        pending.delete(msg.id);
        if (msg.error) listener.reject(Error(msg.error.message));
        else listener.resolve(msg.result);
      } else if (msg.method === 'Page.loadEventFired') {
        loaded?.();
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const detail = msg.params.exceptionDetails;
        errors.push(detail.exception?.description || detail.text);
      } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        errors.push(msg.params.args.map(v => v.description || v.value).join(' '));
      }
    }
  });
  function send(method, params = {}, target = sessionId) {
    return new Promise((resolve, reject) => {
      const message = { id: ++id, method, params, sessionId: target };
      const timeout = setTimeout(() => {
        pending.delete(message.id);
        reject(Error('Timed out: ' + method));
      }, 45000);
      pending.set(id, {
        resolve: value => { clearTimeout(timeout); resolve(value); },
        reject: err => { clearTimeout(timeout); reject(err); }
      });
      input.write(JSON.stringify(message) + '\0');
    });
  }
  async function evaluate(fn, ...args) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', {
      expression: '(' + fn + ')(...' + JSON.stringify(args) + ')',
      awaitPromise: true, returnByValue: true
    });
    if (exceptionDetails) throw Error(exceptionDetails.exception?.description || exceptionDetails.text);
    if (errors.length) throw Error(errors.join('\n'));
    return result.value;
  }
  async function viewport(width, height, theme = 'dark') {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: width < 500 });
    await send('Emulation.setEmulatedMedia', { features: [
      { name: 'prefers-reduced-motion', value: 'reduce' }, { name: 'prefers-color-scheme', value: theme }
    ] });
  }
  function settle() {
    return evaluate(async () => {
      await document.fonts.ready;
      for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    });
  }
  async function open(slug, hash = '') {
    const url = pathToFileURL(path.join(site, slug, 'index.html')).href + hash;
    let timeout;
    const ready = new Promise((resolve, reject) => {
      loaded = resolve;
      timeout = setTimeout(() => reject(Error('Loading ' + url)), 45000);
    });
    try {
      const [nav] = await Promise.all([send('Page.navigate', { url }), ready]);
      if (nav.errorText) throw Error(nav.errorText);
      await settle();
    } finally {
      clearTimeout(timeout);
      loaded = null;
    }
  }
  try {
    const { targetInfos } = await send('Target.getTargets');
    const { targetId } = targetInfos.find(info => info.type === 'page');
    ({ sessionId } = await send('Target.attachToTarget', { targetId, flatten: true }));
    await send('Page.enable');
    await send('Runtime.enable');
    await run({ evaluate, send, open, settle, viewport });
  } finally {
    if (proc.pid && proc.exitCode == null && !proc.signalCode) proc.kill();
    await closed;
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 4 });
  }
}
module.exports = { withChrome };
