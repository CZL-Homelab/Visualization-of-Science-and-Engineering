/* Local geometry for the process engineering cutaways. Coordinates are
 * schematic. Structural parts, liquid volumes and flow paths are separate. */
(function () {
  'use strict';
  const T = window.THREE;
  const vec = p => new T.Vector3(...p);
  const up = [0, 1, 0], tau = 2 * Math.PI;

  function geometry() {
    const materials = new Map();
    const shapes = new Map();
    function shape(name, create) {
      if (!shapes.has(name)) shapes.set(name, create());
      return shapes.get(name);
    }
    function surface(color, kind = 'paint', opacity = 1) {
      if (color.isMaterial) return color;
      const key = [color, kind, opacity].join('.');
      if (!materials.has(key)) {
        const opts = {color, opacity, transparent: opacity < 1, depthWrite: opacity === 1, side: T.DoubleSide};
        const m = kind === 'ink' ? new T.MeshBasicMaterial(opts) : new T.MeshStandardMaterial({
          ...opts, roughness: kind === 'metal' ? 0.36 : 0.54, metalness: kind === 'metal' ? 0.55 : 0.09
        });
        materials.set(key, m);
      }
      return materials.get(key);
    }
    const metal = c => surface(c, 'metal');
    const glass = (c, a) => surface(c, 'glass', a);
    const ink = (c, a) => surface(c, 'ink', a);
    function add(parent, object, p = [0, 0, 0]) {
      parent.add(object);
      object.position.fromArray(p);
      return object;
    }
    const group = (g, p) => add(g, new T.Group(), p);
    const mesh = (g, geom, material, p) => add(g, new T.Mesh(geom, surface(material)), p);
    function box(g, p, dims, mat) {
      const object = mesh(g, shape('box', () => new T.BoxGeometry()), mat, p);
      object.scale.fromArray(dims);
      return object;
    }
    function orient(object, axis) {
      if (axis === 'x') object.rotation.z = -Math.PI / 2;
      if (axis === 'z') object.rotation.x = Math.PI / 2;
      return object;
    }
    function cylinder(g, p, r, h, mat, axis = 'y', sides = 32, open = false) {
      const geom = shape('c' + sides + open, () => new T.CylinderGeometry(1, 1, 1, sides, 1, open));
      const object = mesh(g, geom, mat, p);
      object.scale.set(r, h, r);
      return orient(object, axis);
    }
    function ring(g, p, r, tube, mat, axis = 'y', arc = tau) {
      const geom = shape('r' + [r, tube, arc].join(','), () => new T.TorusGeometry(r, tube, 8, 64, arc));
      const object = mesh(g, geom, mat, p);
      if (axis === 'y') object.rotation.x = -Math.PI / 2;
      if (axis === 'x') object.rotation.y = Math.PI / 2;
      return object;
    }
    function sphere(g, p, dims, mat) {
      const object = mesh(g, shape('sphere', () => new T.SphereGeometry(1, 24, 14)), mat, p);
      object.scale.fromArray(dims);
      return object;
    }
    function rod(g, start, end, radius, mat, sides = 12) {
      const a = vec(start), b = vec(end), d = b.clone().sub(a);
      const rod = cylinder(g, a.lerp(b, 0.5).toArray(), radius, d.length(), mat, 'y', sides);
      rod.quaternion.setFromUnitVectors(vec(up), d.normalize());
      return rod;
    }
    function arrow(g, start, end, radius, mat) {
      const a = vec(start), b = vec(end), d = b.clone().sub(a).normalize();
      const h = Math.min(0.45 * a.distanceTo(b), 6 * radius);
      const root = group(g);
      rod(root, start, b.clone().addScaledVector(d, -h).toArray(), radius, mat);
      const tip = mesh(root, shape('cone', () => new T.ConeGeometry(1, 1, 16)), mat, b.addScaledVector(d, -h / 2).toArray());
      tip.scale.set(2.5 * radius, h, 2.5 * radius);
      tip.quaternion.setFromUnitVectors(vec(up), d);
      return root;
    }

    // A single draw call per population. Never cull by a stale first frame.
    function batch(g, geom, mat, count) {
      const object = add(g, new T.InstancedMesh(geom, surface(mat), count));
      const dummy = new T.Object3D();
      object.frustumCulled = false;
      object.instanceMatrix.setUsage(T.DynamicDrawUsage);
      return {
        object,
        place(i, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
          dummy.position.set(x, y, z);
          dummy.scale.set(sx, sy, sz);
          dummy.rotation.set(rx, ry, rz);
          dummy.updateMatrix();
          object.setMatrixAt(i, dummy.matrix);
        },
        commit(n = count) {
          object.count = n;
          object.instanceMatrix.needsUpdate = true;
        }
      };
    }
    const beads = (g, mat, count) => batch(g, shape('bead', () => new T.SphereGeometry(1, 9, 6)), mat, count);

    // Round each elbow locally so a feed pipe never swings across an adjacent
    // outlet. The visible pipe and its particles use exactly the same curve.
    function route(path, bend = 0.12) {
      const points = path.map(vec);
      const curve = new T.CurvePath();
      let pos = points[0];
      for (let i = 1; i < points.length - 1; i++) {
        const a = points[i - 1], b = points[i], c = points[i + 1];
        const radius = Math.min(bend, a.distanceTo(b) * 0.45, b.distanceTo(c) * 0.45);
        const entry = b.clone().lerp(a, radius / b.distanceTo(a));
        const exit = b.clone().lerp(c, radius / b.distanceTo(c));
        curve.add(new T.LineCurve3(pos, entry));
        curve.add(new T.QuadraticBezierCurve3(entry, b, exit));
        pos = exit;
      }
      curve.add(new T.LineCurve3(pos, points.at(-1)));
      return curve;
    }
    function pipe(g, path, radius, mat, bend) {
      const curve = Array.isArray(path) ? route(path, bend) : path;
      mesh(g, new T.TubeGeometry(curve, Math.max(32, Math.round(curve.getLength() * 15)), radius, 12, false), mat);
      return curve;
    }
    function stream(g, curve, color, size, count) {
      const dots = beads(g, ink(color), count), pt = new T.Vector3();
      return function (phase, fraction = 1) {
        const n = Math.round(count * T.MathUtils.clamp(fraction, 0, 1));
        for (let i = 0; i < n; i++) {
          curve.getPointAt(T.MathUtils.euclideanModulo(phase + i / n, 1), pt);
          dots.place(i, pt.x, pt.y, pt.z, size);
        }
        dots.commit(n);
      };
    }
    // Compact repeated, stationary parts (rails, bolts, identical vessels).
    // Animated assemblies and transparent surfaces retain their own ordering.
    function instanceStatic(parent) {
      const groups = new Map();
      for (const part of parent.children) {
        if (!part.isMesh || part.isInstancedMesh || part.material.transparent) continue;
        const key = part.geometry.id + ':' + part.material.id;
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(part);
      }
      for (const parts of groups.values()) {
        if (parts.length < 4) continue;
        const copies = new T.InstancedMesh(parts[0].geometry, parts[0].material, parts.length);
        parts.forEach((part, index) => {
          part.updateMatrix();
          copies.setMatrixAt(index, part.matrix);
          parent.remove(part);
        });
        parent.add(copies);
      }
    }

    // A local soft contact patch grounds objects without WebGL shadow maps.
    function shadow(g, p, width, depth, opacity = 0.26) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const ctx = canvas.getContext('2d');
      const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
      grad.addColorStop(0, '#061829'); grad.addColorStop(0.48, '#0618299c'); grad.addColorStop(1, '#06182900');
      ctx.fillStyle = grad; ctx.fillRect(0, 0, 96, 96);
      const material = new T.MeshBasicMaterial({map: new T.CanvasTexture(canvas), depthWrite: false, transparent: true, opacity});
      const plane = mesh(g, new T.PlaneGeometry(width, depth), material, p);
      plane.rotation.x = -Math.PI / 2;
      plane.renderOrder = -10;
      return plane;
    }
    return {group, mesh, box, cylinder, ring, sphere, rod, arrow, batch, beads, route, pipe, stream, shadow, instanceStatic, metal, glass, ink};
  }
  window.CZLModelGeometry = geometry;
})();
