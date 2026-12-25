/* Exercise actual module mounts and UI setters without a GPU. Rendering is
 * stubbed; model state passed into the 3D layer must follow lesson patches. */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
function node() {
  return { style: {}, children: [], classList: { add() {}, remove() {}, toggle() {} },
    appendChild(child) { this.children.push(child); return child; },
    addEventListener() {}, setAttribute() {}, querySelector() { return this.valueNode ||= {}; } };
}
const states = {};
const chart = () => ({ update() {}, redraw() {}, destroy() {} });
const context = { console, document: { createElement: node } };
context.window = context;
context.DL = { charts: { base: chart, gauge: chart, bars: chart },
  registerModule(def) { this.modules[def.id] = def; }, modules: {},
  gl: Object.fromEntries(['osmosis', 'spiralRO', 'plant'].map(name => [name, (host, state) => { states[name] = state; return { update() {}, destroy() {} }; }])) };
vm.createContext(context);
for (const file of ['../../../assets/model-view.js', 'core.js', 'reference.js', 'simulations.js', 'ui.js', 'modules/b-osmosis.js', 'modules/c-ro.js', 'modules/g-plant.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../src', file), 'utf8'), context, { filename: file });
}
const mounted = {};
for (const id of ['B', 'C', 'G']) mounted[id] = context.DL.modules[id].mount({ stage: node(), panel: node() });
mounted.B.apply({ headToPi: true });
assert.equal(states.osmosis().direction, 'balance');
mounted.B.apply({ headOverPi: true });
assert.equal(states.osmosis().direction, 'out');
mounted.B.apply({ tds: 70000, temp: 45, headOverPi: true });
assert.equal(states.osmosis().direction, 'out');
mounted.B.apply({ head: 0 });
assert.equal(states.osmosis().direction, 'in');
mounted.C.apply({ pressure: 40 });
assert.equal(states.spiralRO().feasible, false);
assert.equal(states.spiralRO().flux, 0);
mounted.C.apply({ pressure: 85, recovery: 50 });
assert.equal(states.spiralRO().feasible, true);
assert.equal(states.spiralRO().recovery, 0.5);
const before = states.plant().brineTds;
mounted.G.apply({ recovery: 55 });
assert.equal(states.plant().recovery, 0.55);
assert.ok(states.plant().brineTds > before);
Object.values(mounted).forEach(instance => instance.destroy());
console.log('PASS: B equilibrium/reversal, C pressure/flux, G recovery/brine follow lesson patches.');

/* A resize after first paint used to erase the static salinity ladder.
 * Exercise actual canvas draw calls, value changes and frame cancellation. */
{
  const frames = new Map();
  let nextId = 0, reduced = false, resize;
  const printed = [];
  const ctx = new Proxy({
    fillText(text) { printed.push(String(text)); },
    measureText(text) { return { width: text.length * 7 }; }
  }, { get(target, key) { return target[key] || (() => {}); } });
  const sandbox = {
    console, document: { addEventListener() {}, createElement: () => ({ style: {}, getContext: () => ctx }) },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    matchMedia: () => ({ matches: reduced }),
    addEventListener() {},
    ResizeObserver: class { constructor(render) { resize = render; } observe() {} disconnect() {} },
    requestAnimationFrame(fn) { frames.set(++nextId, fn); return nextId; },
    cancelAnimationFrame(id) { frames.delete(id); }
  };
  sandbox.window = sandbox;
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/charts.js'), 'utf8'), sandbox);
  const values = [30, 200, 35000];
  const chart = sandbox.DL.charts.bars(Object.assign(node(), { clientWidth: 330, clientHeight: 220 }), {
    labels: ['Rain', 'River', 'Sea'], values, log: true, threshold: 500
  });
  assert.ok(printed.includes('Sea'));
  printed.length = 0;
  resize();
  assert.ok(printed.includes('35000'));
  assert.equal(frames.size, 0, 'unchanged chart should not require continuous redraw');
  chart.update({ values: [50, 220, 51000] });
  for (let i = 0; i < 150 && frames.size; i++) {
    const [id, tick] = frames.entries().next().value;
    frames.delete(id);
    tick(33 * (i + 1));
  }
  assert.equal(frames.size, 0);
  assert.deepEqual(values, [30, 200, 35000], 'easing must never mutate inputs');
  reduced = true;
  chart.update({ labels: ['Sample'], values: [1234] });
  assert.ok(printed.includes('1234'));
  assert.equal(frames.size, 0);
  reduced = false;
  chart.update({ values: [500] });
  assert.equal(frames.size, 1);
  chart.destroy();
  assert.equal(frames.size, 0);
  console.log('PASS: stable salinity chart, immutable input, reduced motion, idle frame and cleanup.');
}
