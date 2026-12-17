import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {spire} from './spire.js';
import {createTower} from './tower.js';
import {settings,defaults,loadDocument,strokes} from './layout.js';
import {release} from './parts.js';
const tower=(x,z,r,f=3,roof=1.85,style=0)=>({kind:'tower',...defaults.tower,x,z,r,f,roof,style});
let rays=0,triangles=0,layouts=0;
const ray=new T.Raycaster();
function check(raw,exact=false){
 const os=raw.map((o,i)=>({...o,id:i+1})),group=new T.Group();
 for(const o of os){
   const model=createTower(o,settings(o,os,[]));
   model.position.set(o.x,0,o.z);model.rotation.y=o.angle;
   group.add(model);
   model.traverse(m=>{
     if(m.name!=='spire')return;
     const attr=m.geometry.attributes.position;
     assert.ok(attr.array.every(Number.isFinite));triangles+=attr.count/3;
   });
 }
 group.updateMatrixWorld(true);
 if(exact){
   assert.ok(group.children[0].getObjectByName('pennant'));
   assert.equal(group.children[1].children.length,0);
 }
 const roofs=os.map(o=>({...o,...spire(o)}));
 for(let i=0;i<185;i++){
   const ref=roofs[i%os.length],a=2.39996*i,r=.89*ref.r*Math.sqrt((i*57%185)/185);
   const x=ref.x+r*Math.sin(a),z=ref.z+r*Math.cos(a);
   let y=-Infinity;
   for(const b of roofs){
     const d=Math.hypot(b.x-x,b.z-z);
     if(d<b.r-.09)y=Math.max(y,b.style?b.eave+.09:b.top(d));
   }
   ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(group,true)[0];
   assert.ok(hit&&hit.point.y>y-.155,'塔顶缺口 '+[layouts,i,x,z,y,hit?.point.y]);rays++;
 }
 release(group);layouts++;
}
check([tower(0,0,1.6),tower(0,0,1.6)],true);
check([tower(0,0,1.6),tower(0,0,1.6,5)]);
for(const d of [.67,1.4,2.13,2.8,3.13]){
 check([tower(0,0,1.52),tower(d,0,1.52),tower(d*.5,d*.886,1.52)]);
 check([tower(0,0,1.79,4),tower(d,0,1.52,3,2.15),tower(-d*.55,d*.8,1.17,5,1.4),tower(-d*.6,-d*.7,1.25,3,1.2,1)]);
}
const doc=loadDocument(JSON.parse(readFileSync(new URL('风起溪湾.json',import.meta.url))));
// Construction order changes when the town is built through the browser.
// Identify the compact cluster by its footprint on the upper terrace.
const spires=doc.filter(o=>o.kind==='tower'&&Math.abs(o.x)<5&&o.z< -25);
assert.equal(spires.length,8);
assert.ok(spires.some(o=>o.f===6&&o.r>3));
assert.equal(doc.filter(o=>o.kind==='tower').length,16);
assert.equal(doc.filter(o=>o.kind==='house').length,31);
assert.equal(doc.filter(o=>o.kind==='hill').length,13);
check(spires);
console.log('密集圆塔',layouts,'组，屋面射线',rays,'条，锥顶三角形',triangles);
