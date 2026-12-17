import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Raycaster,Matrix4,Ray} from 'three';
import {defaults,loadDocument,strokes,isBuilding,world,local,settings} from './layout.js';
import {terrain,foundation,terrainHit,flatLand} from './terrain.js';
import {stairways} from './stairs.js';
import {createCottage} from './cottage.js';
import {profile,stopsAt} from './roof-space.js';
import {release} from './parts.js';
const doc=JSON.parse(readFileSync(new URL('溪湾山城.json',import.meta.url)));
const items=loadDocument(doc),lines=strokes(items),land=terrain(items,lines);
assert.deepEqual(loadDocument(JSON.parse(JSON.stringify({version:1,items}))),items);
assert.equal(land.hills.length,13);
assert.ok(land.high>7);
assert.ok(land.grid.every(Number.isFinite));
const fieldChecks=[{...defaults.hill,kind:'hill',id:1,x:0,z:0,h:4},
  {...defaults.hill,kind:'hill',id:2,x:25,z:0,h:-2,style:1}];
const h=terrain(fieldChecks,[]);
assert.ok(Math.abs(h.at(0,0)-4)<1e-4);assert.equal(h.at(25,0),-2);
const level={...fieldChecks[0],id:3,style:2,h:1};
assert.equal(terrain([...fieldChecks,level],[]).at(0,0),1);
assert.throws(()=>loadDocument({version:1,items:[{...level,h:39}]}));
assert.throws(()=>loadDocument({version:1,items:[{...items.find(b=>b.kind==='house'),form:1.5}]}));
for(const s of lines.filter(o=>o.kind==='water'))for(const p of s.line.xy)assert.ok(Math.abs(land.at(...p))<.0001);
for(const f of [land,h,flatLand])for(let i=0;i<36;i++){
  const pos=new Vector3(18*Math.cos(i),25,11*Math.sin(i)-8),dir=new Vector3(.21*Math.sin(i),-1,.31*Math.cos(i)).normalize();
  const xz=terrainHit(new Ray(pos,dir),f);
  const p=pos.clone().addScaledVector(dir,(f.at(...xz)-pos.y)/dir.y);
  assert.ok(Math.hypot(p.x-xz[0],p.z-xz[1])<.0001);
}
let support=0,worst=0,maxDrop=0,tested=0;
for(const b of items.filter(isBuilding)){
  const base=land.base(b),plinth=foundation(b,land);
  if(plinth){support++;plinth.updateMatrixWorld(true)}
  for(let i=0;i<360;i++){
    const a=i*Math.PI/180;
    const r=b.r||Math.min(b.w/2/Math.abs(Math.cos(a)),b.d/2/Math.abs(Math.sin(a)));
    const x=r*Math.cos(a),z=r*Math.sin(a);
    const gap=land.at(...world(b,x,z))-base;
    worst=Math.max(worst,gap);maxDrop=Math.max(maxDrop,-gap);
    assert.ok(gap<.06,'地面侵入 '+b.id+' '+gap);
    if(gap<-.076){
      assert.ok(plinth,'墙脚悬空 '+b.id+' '+gap);
      const ray=new Raycaster(new Vector3(x,.15,z),new Vector3(0,-1,0),0,3);
      const hit=ray.intersectObject(plinth,true);
      assert.ok(hit.length,'石基未覆盖 '+b.id+' '+i);
    }
    tested++;
  }
  if(plinth)release(plinth);
}
console.log('场地高点',land.high.toFixed(2),'北堡地坪',land.base(items.find(b=>b.id===26)).toFixed(2),
  '墙脚采样',tested,'外露基础',support,'最大入地',worst.toFixed(3),'最大地基落差',maxDrop.toFixed(3));
const stairs=stairways(lines.filter(o=>o.kind==='path'),land);
assert.ok(stairs.userData.steps>15);
for(const m of stairs.children){
  const p=m.geometry.attributes.position;
  assert.ok(p.array.every(Number.isFinite));
  for(let i=0;i<p.count;i+=30)for(let j=1;j<6;j++)assert.ok(Math.abs(p.getY(i+j)-p.getY(i))<1e-6,'扭曲的踏面');
}
console.log('水平踏面',stairs.userData.steps);release(stairs);
const make=(id,form,x,z,degrees,w,d,slope)=>({...defaults.house,kind:'house',id,form,x,z,angle:degrees*Math.PI/180,w,d,f:2,roof:slope,chimney:0,ivy:0,dormer:0,planter:0});
let cases=0,samples=0,hidden=0;
function verify(roofs){
  const models=roofs.map(b=>{
    const info=settings(b,roofs,[]),g=createCottage(b,info);
    g.position.set(b.x,0,b.z);g.rotation.y=b.angle;g.updateMatrixWorld(true);
    return g;
  });
  const m=new Matrix4(),v=new Vector3(),p2=new Vector3();
  for(const [i,g] of models.entries()){
    const o=roofs[i],space=profile(o);
    const neighbours=roofs.filter(q=>q!==o).map(b=>[b,profile(b),stopsAt(o,b),stopsAt(b,o)]);
    for(const mesh of g.children){
      if(!mesh.isMesh)continue;
      const p=mesh.geometry.attributes.position;
      assert.ok(p.array.every(Number.isFinite),'网格坐标溢出');
      if(mesh.name!=='tile')continue;
      for(let j=0;j<(mesh.isInstancedMesh?mesh.count:1);j++){
        if(mesh.isInstancedMesh)mesh.getMatrixAt(j,m);else m.identity();
        // Sample both a corner and the centroid of each triangle at cut seams.
        const check=(k,mid)=>{
          v.fromBufferAttribute(p,k);
          if(mid)v.add(p2.fromBufferAttribute(p,k+1)).add(p2.fromBufferAttribute(p,k+2)).multiplyScalar(1/3);
          v.applyMatrix4(m);samples++;
          const w=world(o,v.x,v.z),y=space.at(v.x,v.z);
          for(const [b,other,stop,peer] of neighbours){
            const [x,z]=local(b,w);
            if(Math.abs(x)>b.w/2+.18||Math.abs(z)>b.d/2+.18)continue;
            if(peer&&peer*(v.z-space.offset)>.0001)continue;
            if(stop&&stop*(z-other.offset)>.001)throw Error('屋翼越过主脊 '+o.id+' '+b.id);
            if(other.at(x,z)>y+.091)hidden++;
          }
        };
        for(let k=0;k<p.count;k+=mesh.isInstancedMesh?7:3){
          check(k,false);
          if(!mesh.isInstancedMesh)check(k,true);
        }
      }
    }
  }
  // Check for actual holes in the roof using independent vertical rays.
  for(let i=0;i<52;i++){
    const b=roofs[i%roofs.length],x=b.w*.43*Math.cos(7.7*i),z=b.d*.41*Math.sin(6.7*i);
    const q=world(b,x,z),r=new Raycaster(new Vector3(q[0],19,q[1]),new Vector3(0,-1,0),0,22);
    const hit=r.intersectObjects(models,true)[0];
    assert.ok(hit&&hit.point.y>=b.f*2.52-.01,'屋面破洞 '+i);
  }
  models.forEach(release);cases++;
}
for(const angle of [9,23,39,58,74,91,109,136,157,-62,-33]){
  for(let f=0;f<4;f++)for(let g=0;g<4;g++){
    const a=make(1,f,0,0,0,8.4,4.42,1.14),b=make(2,g,1.17,1.58,angle,6.63,3.38,.99);
    verify([a,b]);
  }
}
const triple=items.filter(o=>[451,452,453].includes(o.id));
verify(triple);
assert.ok(stopsAt(triple[1],triple[0])&&stopsAt(triple[2],triple[0]));
assert.equal(stopsAt(make(8,0,0,0,65,10,3,.86),make(9,0,0,0,0,7,4,1.08)),0);
console.log('屋面组合',cases,'瓦片采样',samples,'残余被盖点',hidden);
assert.equal(hidden,0);

// Inspect the trim at both ends of a gable. A shifted ridge has opposite
// offsets when seen from the two facades. Roof boards themselves lie within
// the eaves, while the dormer, chimney and ivy are disabled by make().
let trimPoints=0;
for(const form of [0,2,3])for(const front of [1,2,4])for(const [d,s] of [[2.3,.28],[3.42,.97],[4.03,1.14],[6.34,1.55]]){
  const o={...make(10,form,0,0,0,6.23,d,s),front},cap=profile(o);
  const house=createCottage(o,settings(o,[o],[]));
  const m=new Matrix4(),p=new Vector3();
  for(const mesh of house.children){
    if(!mesh.isInstancedMesh||!['block','hoop','disk'].includes(mesh.name))continue;
    const pos=mesh.geometry.attributes.position;
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m);
      const x=Math.abs(m.elements[12]);
      if(x<o.w/2||x>o.w/2+.17||m.elements[13]<o.f*2.52)continue;
      for(let i=0;i<pos.count;i++){
        p.fromBufferAttribute(pos,i).applyMatrix4(m);
        assert.ok(p.y<cap.at(p.x,p.z)+.002,'山墙装饰穿瓦 '+[form,front,d,s,mesh.name,p.x,p.y,p.z].join(' '));
        trimPoints++;
      }
    }
  }
  release(house);
}
assert.ok(trimPoints>1000);
console.log('双向山墙装饰顶点',trimPoints);
