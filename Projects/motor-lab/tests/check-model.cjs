// Independent physical invariants; run with node tests/check-model.cjs.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=path.join(__dirname,'..');
const node={textContent:'',innerHTML:'',setAttribute(){},classList:{toggle(){}},value:0};
const c=vm.createContext({console,Math,document:{querySelector:()=>node,querySelectorAll:()=>[]},matchMedia:()=>({matches:false}),window:{},THREE:require('../vendor/three.min.js')});
for(const f of ['core.js','courses.js','engine.js'])vm.runInContext(fs.readFileSync(path.join(root,'src',f),'utf8'),c);
const run=s=>vm.runInContext(s,c);
const near=(a,b,t=1e-8)=>assert.ok(Math.abs(a-b)<t,`${a} != ${b}`);
// Exact 60-degree steps from rest, including wraparound and both sides of
// each boundary. Sampling a point inside each sector misses a skipped step.
for (let i = -24; i <= 24; i++) {
  const at = i * Math.PI / 3, expected = (i % 6 + 6) % 6;
  assert.equal(run(`sector(${at})`), expected);
  assert.equal(run(`sector(${at - 1e-7})`), (expected + 5) % 6);
  assert.equal(run(`sector(${at + 1e-7})`), expected);
}
for (const id of ['brushed', 'shaded', 'capacitor', 'induction', 'pmsm', 'bldc']) {
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const r = run(`state.motor='${id}';state.theta=${angle};motorField(currents(state.theta))`);
    if (id === 'capacitor') {
      near(r.length * Math.cos(r.angle), Math.cos(angle));
      near(r.length * Math.sin(r.angle), 0.8 * Math.cos(angle - 70 * Math.PI / 180));
    } else if (id === 'shaded') near(r.length, 0);
    else if (id === 'brushed') near(r.angle, Math.PI);
    else if (id === 'bldc') near(r.angle, Math.floor(i / 2) * Math.PI / 3 - Math.PI / 6);
    else near(r.angle, angle);
  }
}
// Derive the field from three winding axes, rather than the animation's angle formula.
for(let sector=0;sector<6;sector++){
  const r=run(`state.motor='bldc';state.theta=${(sector+.3)*Math.PI/3};({i:currents(state.theta),a:phaseAngle()})`);
  near(r.i.reduce((a,b)=>a+b,0),0);assert.equal(r.i.filter(v=>v===0).length,1);
  let x=0,y=0;r.i.forEach((v,i)=>{x+=v*Math.cos(i*2*Math.PI/3);y+=v*Math.sin(i*2*Math.PI/3)});
  near(Math.sin(Math.atan2(y,x)-r.a),0);assert.ok(Math.cos(Math.atan2(y,x)-r.a)>.999);
}
for(let i=0;i<72;i++){
  const t=i*Math.PI/36,r=run(`state.motor='pmsm';currents(${t})`);
  near(r.reduce((a,b)=>a+b,0),0);let x=0,y=0;r.forEach((v,k)=>{x+=v*Math.cos(k*2*Math.PI/3);y+=v*Math.sin(k*2*Math.PI/3)});
  near(Math.hypot(x,y),1.5);near(Math.sin(Math.atan2(y,x)-t),0);
}
for(const motor of ['induction','capacitor','shaded'])for(const load of [0,40,100]){const r=run(`state.motor='${motor}';state.load=${load};values()`);assert.ok(r.nr>0&&r.nr<r.ns);near((r.ns-r.nr)/r.ns,r.s);}
for(let i=0;i<72;i++){const r=run(`state.motor='brushed';state.rot=${i*Math.PI/36};currents(0)[0]`);assert.ok(r*Math.cos(i*Math.PI/36)>=-1e-9,'Brushed torque must not reverse across commutation.');}
// Verify the actual annular-sector geometry puts the red N hemisphere on the +y magnetic axis.
const geometry=run(`(() => {const e=Object.create(MotorScene.prototype);e.geoCache=new Map();e.materials={red:new THREE.MeshStandardMaterial()};const g=new THREE.Group();const m=e.ring(.76,.89,1.58,'red',g,[0,0,0],-Math.PI/2+.02,Math.PI-.04);const p=m.geometry.attributes.position;let y=0,z=0;for(let i=0;i<p.count;i++){y+=p.getY(i);z+=p.getZ(i)}return {y:y/p.count,z:z/p.count}})()`);
assert.ok(geometry.y>.4);near(geometry.z,0,1e-6);
const lessons=run('Object.values(courses).map(c=>c.length)');assert.equal(lessons.length,6);assert.ok(lessons.every(n=>n===8));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(!/<script[^>]+src=|<link[^>]+rel=["']stylesheet/i.test(html),'Offline delivery must not need external scripts or styles.');
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const duplicate=[...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))];
// Runtime-generated HTML templates are in scripts; check only static document IDs.
const staticIds=[...html.split('<script>')[0].matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(staticIds).size,staticIds.length);
console.log('PASS: 6 BLDC vectors, 72 sinusoidal field states, 9 induction operating points, 72 brush torque signs, N-pole geometry, 48 lessons, offline packaging, unique static IDs.');

// Exercise actual meshes and perspective frusta without a GPU. Only the DOM
// labels, sprite textures and final rasterization are replaced for Node.
c.document.documentElement = {dataset:{theme:'light'}};
const stage = run(`
  const reducedMotion = true;
  const testScene = Object.assign(Object.create(MotorScene.prototype), {
    scene:new THREE.Scene(), camera:new THREE.PerspectiveCamera(33,1,.1,150),
    root:new THREE.Group(), target:new THREE.Vector3(), lookTarget:new THREE.Vector3(),
    cam:{az:0,el:0,distance:10}, desired:{az:0,el:0,distance:10},
    labelRoot:{}, renderer:{frames:0,render(){this.frames++}},
    makeLabels(){}, updateLabels(){}, textSprite(){return new THREE.Object3D()}
  });
  testScene.createMaterials();
  testScene.scene.add(testScene.root);
  testScene;
`);
const T = c.THREE;
const projected = new T.Vector3(), transform = new T.Matrix4();
let frames = 0;
for (const id of run('motors.map(m=>m.id)')) {
  run(`state.motor='${id}';state.playing=false;state.rot=.52;state.theta=.98;testScene.build()`);
  for (const [width,height] of [[820,445],[342,380]]) {
    Object.assign(stage,{width,height});
    stage.camera.aspect=width/height;
    stage.camera.updateProjectionMatrix();
    for (const [mode,view] of [['cutaway','orbit'], ['cutaway','front'], ['exploded','orbit'], ['assembled','side']]) {
      stage.setMode(mode);
      stage.setView(view);
      stage.update(1/60);
      const count=stage.renderer.frames;
      stage.update(1/60);
      assert.equal(stage.renderer.frames,count,'A paused and settled model redrew an identical frame');
      if (mode==='cutaway' && view==='front') {
        assert.ok(stage.nearTeeth.every(o=>o.visible) && stage.cutObjects.every(o=>o.visible),'Missing axial ring');
        assert.equal(stage.fluxLoops.visible, id!=='shaded');
      }
      // Check every vertex using the final projection matrix, independently
      // of the camera's sampling strategy. Markers and ground are excluded.
      const vp = new T.Matrix4().multiplyMatrices(stage.camera.projectionMatrix, stage.camera.matrixWorldInverse);
      let maxX=0, maxY=0, maxZ=0, vertices=0;
      for (const part of stage.parts) part.g.traverseVisible(o=>{
        if (!o.isMesh || o.parent.userData.flow) return;
        transform.multiplyMatrices(vp,o.matrixWorld);
        const attr=o.geometry.attributes.position;
        for(let i=0;i<attr.count;i++){
          projected.fromBufferAttribute(attr,i).applyMatrix4(transform);
          maxX=Math.max(maxX,Math.abs(projected.x));
          maxY=Math.max(maxY,Math.abs(projected.y));
          maxZ=Math.max(maxZ,Math.abs(projected.z));
          vertices++;
        }
      });
      assert.ok(vertices>1000 && maxX<1 && maxY<1 && maxZ<1,
        `${id} ${mode}/${view} ${width} clipped at ${maxX},${maxY},${maxZ}`);
      frames++;
    }
  }
}
stage.clear();
console.log('PASS:', frames, 'motor views fit desktop and narrow frusta, with no idle renders.');
