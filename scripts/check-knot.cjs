/* Test the mesh itself: seam closure, winding, normals and visible bounds. */
'use strict';
const assert = require('node:assert/strict');
const { knot, project, along, around } = require('../site/knot.js');
const template = require('node:fs').readFileSync(require.resolve('../site/index.template.html'), 'utf8');
const presets = [...template.matchAll(/data-knot="(\d+),(\d+)"/g)];
assert.ok(presets.length >= 3);
const dot = (a, b) => a.reduce((v, n, i) => v + n * b[i], 0);
const minus = (a, b) => a.map((n, i) => n - b[i]);
const cross = ([a,b,c],[u,v,w]) => [b*w-c*v,c*u-a*w,a*v-b*u];
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-5, actual + ' != ' + expected);
const gcd = (x, y) => y ? gcd(y, x % y) : x;
function turns(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const [a,b] = points[i-1], [x,y] = points[i];
    total += Math.atan2(a*y-b*x, a*x+b*y);
  }
  return total / (2*Math.PI);
}

for (const [, first, second] of presets) {
  const p = Number(first), q = Number(second);
  assert.equal(gcd(p, q), 1);
  const shape = knot(p, q);
  const { vertices, indices, path } = shape;
  const point = (i, d = 0) => Array.from(vertices.subarray(i * 8 + d, i * 8 + d + 3));
  near(turns(path), p);
  near(turns(path.map(([x,y,z]) => [Math.hypot(x,y)-1.82, z])), q);
  for (let i = 0; i <= along; i++) {
    const root = i * (around + 1);
    near(Math.hypot(...minus(point(root), point(root + around))), 0);
    for (let j = 0; j <= around; j++) {
      const radius = minus(point(root + j), path[i]);
      near(Math.hypot(...radius), shape.tube);
      near(dot(radius, point(root + j, 3)), shape.tube);
    }
  }
  for (let j = 0; j < around; j++) {
    near(Math.hypot(...minus(point(j), point(along * (around + 1) + j))), 0);
  }
  for (let t = 0; t < indices.length; t += 3) {
    const a = point(indices[t]), b = point(indices[t+1]), c = point(indices[t+2]);
    assert.ok(dot(cross(minus(b,a),minus(c,a)),point(indices[t],3)) > 0, 'inverted or empty triangle');
  }
  for (const [w, h] of [[748, 488], [360, 306], [286, 302]]) {
    for (const [yaw, pitch] of [[-0.23,0.66],[0,0],[1.57,0],[0.3,1.57],[3.3,-1.3]]) {
      const m = project(shape, yaw, pitch, w, h);
      for (let i = 0; i < vertices.length; i += 8) {
        const v = vertices.subarray(i, i+3);
        assert.ok(Math.abs(dot(v,m.x) - m.cx) * m.scale <= w/2 - 17.99);
        assert.ok(Math.abs(dot(v,m.y) - m.cy) * m.scale <= h/2 - 48.99);
        assert.ok(Math.abs(dot(v,m.z)) < 4);
      }
    }
  }
}
console.log('PASS: ' + presets.length + ' knots, actual winding counts, seams, outward triangles and 15 camera fits each.');

// Exercise the very same project factories the build puts into the catalog.
const mesh = require('../site/exhibit-mesh.js');
const projects = require('../site/projects.json');
const vm = require('node:vm');
for (const {slug} of projects) {
  const source = require.resolve('../site/exhibits/' + slug + '.js');
  const make = vm.runInNewContext(require('node:fs').readFileSync(source, 'utf8'), {}, {filename:source});
  const model = mesh(make);
  const {vertices, indices, pose} = model;
  assert.ok(vertices.length && !(vertices.length % 9) && vertices.every(Number.isFinite), slug);
  assert.ok(indices.length && !(indices.length % 3) && indices.every(i=>i < vertices.length/9), slug);
  const point = i => vertices.subarray(i*9,i*9+3);
  for (let i=0; i<vertices.length; i+=9) near(Math.hypot(...vertices.subarray(i+3,i+6)),1);
  for (let i=0; i<indices.length; i+=3) {
    const a=point(indices[i]), b=point(indices[i+1]), c=point(indices[i+2]);
    assert.ok(Math.hypot(...cross(minus(b,a),minus(c,a)))>1e-10,slug+' empty triangle');
  }
  for (const [yaw,pitch] of [[pose.yaw,pose.pitch],[0,0],[1.8,-.3],[0,Math.PI/2]]) {
    const w=290, h=300, m=project(model,yaw,pitch,w,h);
    assert.ok(Number.isFinite(m.scale) && m.scale>0,slug);
    for (let j=0; j<vertices.length/9; j++) {
      const v=point(j);
      assert.ok(Math.abs(dot(v,m.x)-m.cx)*m.scale<=w/2-17.99,slug);
      assert.ok(Math.abs(dot(v,m.y)-m.cy)*m.scale<=h/2-48.99,slug);
      assert.ok(Math.abs(dot(v,m.z))<4,slug);
    }
  }
  console.log('PASS',slug,indices.length/3,'exhibit triangles and camera fits');
}
