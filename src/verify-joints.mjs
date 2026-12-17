import assert from 'node:assert/strict';
import * as T from 'three';
import {samples,testScene} from './joint-cases.mjs';
import {settings,strokes,loadDocument,isBuilding,local,defaults,world} from './layout.js';
import {terrain,gradeChanges,conform,flatLand} from './terrain.js';
import {stairways} from './stairs.js';
import {createTower} from './tower.js';
import {createCottage} from './cottage.js';
import {profile} from './roof-space.js';
import {release} from './parts.js';

// The road points at the middle of the tower. One side of a nearby
// house catches a door jamb. Check both sides and rotated arrangements.
for(const side of [-1,1])for(const angle of [0,.79,2.6,-1.28]){
  const tower={id:1,...defaults.tower,x:3,z:-2,kind:'tower',angle};
  const [x,z]=world(tower,side*2.41,.5);
  const wing={id:2,...defaults.house,w:3.6,x,z,angle,kind:'house'};
  const path={id:3,kind:'path',...defaults.path,points:[world(tower,0,1.43),world(tower,0,4)]};
  const items=[tower,wing,path],info=settings(tower,items,strokes(items));
  assert.ok(side*info.bearing<0&&Math.abs(info.bearing)<.25);
  const obj=createTower(tower,info),m=obj.getObjectByName('brick'),color=new T.Color();
  let handles=0;
  for(let j=0;j<m.count;j++){m.getColorAt(j,color);if(color.getHex()===0xffca66)handles++}
  assert.equal(handles,1);release(obj);
}
console.log('圆塔门框两侧避让与旋转共 8 组');
const town=samples.lane.items,roads=strokes(town);
for(const key of ['lane','grade']){
  const {items}=samples[key],lines=strokes(items);
  const land=terrain(items,lines);
  const stairs=stairways(lines.filter(o=>o.kind==='path'),land);
  let high=0,min=Infinity,checks=0,covered=0;
  for(const mesh of stairs.children){
    const steps=mesh.userData.steps,p=mesh.geometry.attributes.position;
    const path=lines.find(l=>l.id===mesh.userData.path),blocks=Math.ceil(path.w/.87);
    assert.equal(steps.length*blocks*60,p.count);
    for(const [i,step] of steps.entries()){
      high=Math.max(high,step.rise);
      if(i&&Math.abs(step.s-steps[i-1].t)<1e-5)high=Math.max(high,Math.abs(step.y-steps[i-1].y));
      min=Math.min(min,step.t-step.s);
      for(let k=0;k<blocks;k++){
        const j=(i*blocks+k)*60+30;
        const a=new T.Vector3().fromBufferAttribute(p,j),b=new T.Vector3().fromBufferAttribute(p,j+1);
        const c=new T.Vector3().fromBufferAttribute(p,j+2),d=new T.Vector3().fromBufferAttribute(p,j+5);
        for(const v of [a,b,c,d])assert.ok(Math.abs(v.y-step.y)<.00001);
        for(let u=0;u<=6;u++)for(let v=0;v<=4;v++){
          const q=a.clone().lerp(b,u/6).lerp(d.clone().lerp(c,u/6),v/4);
          if(land.at(q.x,q.z)+.012>q.y+.001)covered++;
          checks++;
        }
      }
    }
  }
  assert.ok(high<=.2&&min>.145);
  assert.equal(covered,0);
  if(key==='lane'){
    const approach=lines.find(l=>l.id===52);
    const heights=approach.line.xy.map(p=>land.at(...p));
    assert.ok(Math.max(...heights)-Math.min(...heights)<.12);
    assert.ok(!stairs.children.some(m=>m.userData.path===52));
  }
  console.log(key,'踏面',stairs.userData.steps,'最大级差',high.toFixed(4),'最短步深',min.toFixed(4),'被路面遮挡',covered,'/',checks);
  release(stairs);
}

// Same hill edit via incremental updates, a fresh build, undo and reset.
const surface=()=>new T.PlaneGeometry(32,32,64,64).rotateX(-Math.PI/2);
const original=terrain(town,roads);
const edited=town.map(o=>o.id===459?{...o,h:o.h-.9}:o);
const changed=terrain(edited,roads);
const tiles=Array.from({length:64},(_,k)=>({x:(k%8-3.5)*32,z:((k>>3)-3.5)*32,geometry:surface()}));
let prior=flatLand;
for(const f of [original,changed,original,flatLand]){
  const dirty=gradeChanges(prior,f);
  const ref=surface();
  let count=0;
  for(const {x,z,geometry:g} of tiles){
    if(dirty(x,z)){conform(g,x,z,f);count++}
    conform(ref,x,z,f);
    for(const key of ['position','normal'])assert.deepEqual(g.attributes[key].array,ref.attributes[key].array);
  }
  if(prior.active&&f.active)assert.ok(count>0&&count<64);
  console.log('地块重算',count,'/64，位置和法线与整场重建相同');
  ref.dispose();prior=f;
}
tiles.forEach(t=>t.geometry.dispose());

// These are the actual camera rays that previously reached exposed end
// grain or an uncovered wall cap. Also fire straight down, independent
// of the perspective in the reference frames.
function models(items){
  const lines=strokes(items),field=terrain(items,lines);
  const group=new T.Group();
  for(const o of items.filter(isBuilding))o.base=field.base(o);
  for(const b of items.filter(isBuilding)){
    const info=settings(b,items,lines),g=(b.kind==='house'?createCottage:createTower)(b,info);
    g.rotation.y=b.angle;g.position.set(b.x,b.base,b.z);
    g.traverse(m=>{
      if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
    });
    group.add(g);
  }
  group.updateMatrixWorld(true);
  return {group,field};
}
let rays=0;
for(const name of ['peer','spire','twin']){
  const doc=testScene(name),items=loadDocument(doc),{group,field}=models(items);
  const {x,z,alt,az,h}=doc.view;
  const camera=new T.PerspectiveCamera(36,1392/864,.1,1000);
  const focus=new T.Vector3(x,field.at(x,z),z),dir=new T.Vector3(Math.cos(alt)*Math.sin(az),Math.sin(alt),Math.cos(alt)*Math.cos(az));
  camera.position.copy(focus).addScaledVector(dir,h/(2*Math.tan(Math.PI*.1)));camera.lookAt(focus);camera.updateMatrixWorld(true);
  const ray=new T.Raycaster();
  const coords=name==='peer'?[[1088,432],[1070,397],[1060,420],[1074,407],[1102,438]]:name==='spire'?[[287,792],[305,797],[479,540],[751,610]]:[[903,230],[403,211]];
  for(const [u,v] of coords){
    ray.setFromCamera({x:u/696-1,y:1-v/432},camera);
    const first=ray.intersectObject(group,true)[0];
    assert.ok(first);
    if(name==='peer')assert.equal(first.object.name,'tile');
    if(name==='spire')assert.equal(first.object.name,'spire');
    rays++;
  }
  release(group);
}
for(const name of ['peer','twin']){
  for(let f=0;f<4;f++){
    const items=loadDocument(testScene(name)).filter(isBuilding);
    for(const b of items)if(b.kind==='house'){b.form=(b.form+f)%4;b.dormer=0;b.chimney=0}
    const {group}=models(items),ray=new T.Raycaster();
    const roofs=items.filter(o=>o.kind==='house').map(o=>[o,profile(o)]);
    for(let j=0;j<54;j++){
      const x=name==='peer'?1.78+1.32*Math.cos(4.12*j):3.33+1.31*Math.sin(3.77*j),z=.5+1.29*Math.sin(j*5.123);
      const [host,cover]=roofs[0],p=local(host,[x,z]);
      if(Math.abs(p[1])>=host.d/2-.1||Math.abs(p[0])>=host.w/2-.1)continue;
      ray.set(new T.Vector3(x,25,z),new T.Vector3(0,-1,0));
      const hit=ray.intersectObject(group,true)[0];
      assert.ok(hit&&hit.point.y>=host.base+cover.at(...p)-.14,'屋面低于主楼 '+[name,f,j,x,z,hit?.point.y]);
      rays++;
    }
    release(group);
  }
}
console.log('圆塔和四栋斜交的屋面射线',rays);
