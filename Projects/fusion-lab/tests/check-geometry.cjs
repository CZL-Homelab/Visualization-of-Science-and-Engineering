// Standalone geometry checks against the local, pinned Three.js build.
// No GPU or emulated DOM. Exercise the same meshes as the offline page.
'use strict';
const assert = require('node:assert/strict');
const T = require('../vendor/three.min.js');
globalThis.THREE = T;
globalThis.window = globalThis;
require('../../../assets/model-geometry.js');
for (const script of ['core', 'geometry', 'engine', 'tokamak', 'effects', 'plant-detail', 'plant', 'micro']) {
  require('../src/' + script + '.js');
}
const { FL } = globalThis;
const vector = (x, y, z) => new T.Vector3(x, y, z);

// Test front-face winding independently of normals, on a bend as well as a
// straight line. Inward faces hide the luminous shell behind the carrier.
const path = FL.geo.roundedPath([vector(0, 0, 0), vector(3, 0, 0), vector(3, 2, 0)], 0.8);
const tube = FL.geo.tube(path, 0.17, 12, false);
const { position, normal } = tube.attributes;
for (let i = 0; i < tube.index.count; i += 3) {
  const ids = [0, 1, 2].map(k => tube.index.getX(i + k));
  const [a, b, c] = ids.map(id => new T.Vector3().fromBufferAttribute(position, id));
  const outward = new T.Vector3().fromBufferAttribute(normal, ids[0]);
  assert.ok(b.sub(a).cross(c.sub(a)).normalize().dot(outward) > 0.75, 'inward tube face');
}

const fake = {h: 600, dpr: 1, camera: new T.PerspectiveCamera(38, 1.5, 0.1, 600)};
const plant = new FL.Plant(fake);
const { pipes } = plant;
assert.equal(new T.Box3().setFromObject(plant.person).getSize(new T.Vector3()).y.toFixed(2), '1.80');
assert.equal(pipes.towerOut.kind, pipes.towerBack.kind);
assert.notEqual(pipes.towerOut.kind, pipes.hotA.kind);
assert.notEqual(pipes.towerBack.kind, pipes.feed.kind);
assert.notEqual(pipes.coldA.kind, pipes.feed.kind);
plant.show({power: 1});
plant.emphasise(['steamA', 'steamB', 'extraction']);
plant.update(2, 0, 1);
assert.ok(plant.sets.power.visible && !plant.sets.cycle.visible);
for (const [key, pipe] of Object.entries(pipes)) {
  const on = pipe.kind === 'steam';
  assert.equal(pipe.arrow.visible, on, key);
  assert.equal(pipe.mat.uniforms.uIntensity.value > 0.9, on, key);
  const tangent = new T.Vector3(0, 1, 0).applyQuaternion(pipe.arrow.quaternion);
  assert.ok(pipe.path.some((p, j) => {
    if (!j) return false;
    const seg = new T.Line3(pipe.path[j - 1], p);
    return seg.closestPointToPoint(pipe.arrow.position, true, new T.Vector3()).distanceTo(pipe.arrow.position) < 1e-6
      && seg.delta(new T.Vector3()).normalize().dot(tangent) > 0.999;
  }), key + ' arrow does not follow its own flow');
}

// Project using Three's camera, rather than repeating the frustum fit.
const points = [
  vector(-47, -11.6, -25), vector(-47, -11.6, 29), vector(67, -11.6, 28),
  vector(67, -11.6, -24), vector(0, 13.5, 0), ...Object.values(plant.anchors)
];
for (const aspect of [0.74, 1, 1.7, 2.66]) {
  for (const az of [-34, 6, 38]) {
    const camera = new T.PerspectiveCamera(38, aspect, 0.1, 600);
    const view = FL.framedView({t: [0, 0, 0], d: 140, az, pol: 58, bounds: points}, aspect);
    camera.position.setFromSphericalCoords(view.dist, view.pol, view.az).add(view.target);
    camera.lookAt(view.target);
    camera.updateMatrixWorld();
    for (const p of points) {
      const v = p.clone().project(camera);
      assert.ok(Math.max(Math.abs(v.x), Math.abs(v.y)) < 0.91 && Math.abs(v.z) < 1);
    }
  }
}
const reaction = new FL.Micro(fake);
reaction.group.visible = true;
for (const play of ['fuse', 'breed']) {
  reaction.setPlay(play, { restart: true, fuseChance: 1 });
  for (const [t, phase] of [[1.05, 'approach'], [3.08, 'compound'], [4.25, 'products']]) {
    reaction.t = t;
    reaction.update(0, 0);
    assert.equal(reaction.phase, phase);
    const visible = reaction.nucleons.filter(n => n.mesh.visible);
    assert.equal(visible.length, play === 'fuse' ? 5 : 7);
    if (phase === 'products') assert.ok(reaction.centers[2].distanceTo(reaction.centers[3]) > 4);
    assert.ok(visible.every(n => Math.abs(n.mesh.position.x) < 10.3));
  }
}
console.log('PASS: tube winding, scale reference, isolated fluids, ' + Object.keys(pipes).length +
  ' pipe arrows, 12 camera fits and 6 reaction stills.');
