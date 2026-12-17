import assert from 'node:assert/strict';
import {Raycaster,Vector3} from 'three';
import {defaults,strokes,settings,curve,loadDocument,local,world,edge,bounded,dist,simplify} from './layout.js';
import {createWall} from './wall.js';
import {createCottage} from './cottage.js';
import {createTower} from './tower.js';
import {preset} from './presets.js';
import {spans,crossing} from './bridge.js';
import {snapHouse} from './joins.js';
import {release} from './parts.js';

assert.equal((edge*2)**2,65536);
assert.deepEqual(bounded([139,-244]),[128,-128]);
const near=(v,x,t=.0004)=>assert.ok(Math.abs(v-x)<t,v+' 应接近 '+x);
const info=(o,items=[])=>settings(o,[o,...items],strokes([o,...items]));
const wall={id:1,kind:'wall',points:[[-12,0],[12,0]],h:2.22};
const road=(x,w=1.5,slope=0,id=2)=>({id,kind:'path',points:[[x-slope*8,-8],[x+slope*8,8]],w});
const gates=plan=>plan.flatMap(a=>a.arches);
let count=0;
for(const width of [.46,1.3,1.9,2.43,2.46,3,4,5.5]){
  for(const angle of [0,.15,-.31,.52,.8,-.92])for(let i=-34;i<=34;i++){
    // For a straight wall and road, intersection width can be solved independently.
    const x=i/5,slope=Math.tan(angle),span=(width+.07)/Math.cos(angle);
    const plan=info(wall,[road(x,width,slope)]),arches=gates(plan);
    assert.equal(arches.length,span>8.35?0:Math.ceil(span/2.52));
    if(arches.length){
      near(arches[0][0],12+x-span/2);
      near(arches.at(-1)[1],12+x+span/2);
      for(let j=1;j<arches.length;j++)near(arches[j][0]-arches[j-1][1],.32);
    }
    count++;
  }
}
const winding={...wall,points:[[-11,2],[-7.3,0],[-2,.7],[4,-.7],[7.3,0],[11,2]]};
assert.equal(gates(info(winding,[road(-7),road(0,1.18,0,3),road(7,1.43,0,4)])).length,3);
assert.equal(gates(info(wall,[road(0),road(.24,1.5,0,3)])).length,1);
assert.equal(gates(info(wall,[road(-11.65)])).length,0);
assert.equal(gates(info({...wall,h:1},[road(0)])).length,0);
assert.equal(info({...wall,h:1},[road(0)]).length,2);
const p=curve([[0,0],[7,0],[7,7],[0,7],[0,0]]);
assert.equal(p.closed,true);near(dist(p.at(0),p.at(p.len)),0);
assert.equal(simplify([[0,0],[2,0],[3,0],[4,0]]).length,2);

function through(passages) {
  const g=createWall({...wall,line:curve(wall.points)},info(wall,passages));
  g.updateMatrixWorld(true);
  const ray=x=>new Raycaster(new Vector3(x,.74,1),new Vector3(0,0,-1),0,2).intersectObject(g).length>0;
  const hits=[-4,0,4].map(ray);release(g);return hits;
}
assert.deepEqual(through([]),[true,true,true]);
assert.deepEqual(through([road(0)]),[true,false,true]);
assert.deepEqual(through([road(-4),road(4,1.51,0,3)]),[false,true,false]);
assert.deepEqual(through([]),[true,true,true]);
const house={id:5,kind:'house',x:-4,z:0,...defaults.house};
const tower={id:6,kind:'tower',x:-1.4,z:0,...defaults.tower};
assert.equal(info(wall,[house,tower]).length,2);
for(let n=0;n<32;n++){
  const h={...house,angle:n*Math.PI/16};
  const a=[4.1,3.81],b=local(h,world(h,...a));
  near(dist(a,b),0);
  for(const [i,v] of [[0,[0,h.d/2]],[1,[h.w/2,0]],[2,[0,-h.d/2]],[3,[-h.w/2,0]]]){
    const path={...road(0),points:[world(h,...v)]};
    assert.deepEqual(info(h,[path]).entrances,[i]);
  }
}
// Drawing a front walk should win over a side street in either order.
const parallel=road(house.x+house.w/2+.53,1.3,0,900);
const walk={...road(0,1.11,0,901),points:[world(house,.51,house.d/2+.14),world(house,.51,5)]};
for(const paths of [[parallel,walk],[walk,parallel]]){
  const entry=info(house,paths);
  assert.deepEqual(entry.entrances,[0]);near(entry.ports[0][0],.51);
}
assert.equal(loadDocument({version:1,items:[parallel]})[0].style,0);
assert.equal(loadDocument({version:1,items:[{...parallel,style:1}]})[0].style,1);
assert.ok(info(house,[tower]).blocked(house.w/2,0));
assert.ok(!info(house,[tower]).blocked(-house.w/2,0));
// Introduce an offset driveway on either side of a wide, rotated facade.
for(const angle of [0,.51,Math.PI/-2,Math.PI]){
  const b={...house,angle,w:7.4};
  const tracks=[-2.41,2.08].map((x,i)=>({...road(0,1.19,0,i+11),points:[world(b,x,1.78),world(b,x,5)]}));
  const directions=info(b,tracks);
  assert.equal(directions.ports[0].length,2);
  near(directions.ports[0][0],-2.41);near(directions.ports[0][1],2.08);
  const group=createCottage(b,directions);
  for(const [x] of group.userData.doorSpots)assert.ok(tracks.some(t=>Math.abs(x-local(b,t.points[0])[0])<.001));
  assert.equal(group.userData.doorSpots.length,2);
  assert.ok(group.userData.smokestacks.length>0);release(group);
  const t={...tower,angle};
  const route={...road(0),points:[world(t,t.r,0),world(t,6,0)]};
  near(info(t,[route]).bearing,Math.PI/2);
  const [x,z]=world(b,5.99,.095);
  const other={...b,id:9,x,z,w:4.6,d:b.d+.07,angle:b.angle+.016};
  assert.equal(snapHouse(other,[b,other],.15),'两屋对齐');
  near(local(b,[other.x,other.z])[0],6);near(local(b,[other.x,other.z])[1],0);near(other.d,b.d);
  const l=info(b,[other]).plan,r=info(other,[b]).plan;
  assert.ok(l.east&&r.west);near(l.width+r.width,12);near(l.roofEnds[1]-r.roofEnds[0],6);
  assert.equal(snapHouse({...other,d:4.8},[b],.15),'');
}
// The diagonal plane on a return must have opposite sign in the two local
// frames. Verify both clockwise and counterclockwise elbow roofs.
for(const sign of [-1,1])for(const dir of [-1,1])for(const end of [-1,1]){
  const b={...house,x:0,z:0,w:6.5};
  const wing={...house,id:19,angle:sign*Math.PI/2,w:5.6,x:dir*2.58,z:end*1.18};
  const cuts=[b,wing].map((o,i)=>{
    const design=info(o,[i?b:wing]);
    assert.equal(design.plan.mitres.length,1);
    const {x,dir,sz}=design.plan.mitres[0];
    const block=createCottage(o,design);
    const tile=block.children.find(m=>m.name==='tile'&&!m.isInstancedMesh);
    assert.ok(tile);
    const pos=tile.geometry.attributes.position;
    for(let k=0;k<pos.count;k++)assert.ok(dir*(pos.getX(k)-x)+sz*pos.getZ(k)<.0001);
    release(block);
    return p=>{const [u,v]=local(o,p);return dir*(u-x)+sz*v};
  });
  for(const p of [[0,1],[-2,2],[.17,2.9]])near(cuts[0](p),-cuts[1](p));
}
const water={kind:'water',id:40,w:2.9,points:[[-6,0],[6,0]]};
const crossingRoad=(z)=>({...road(0),points:[[0,-6],[0,z]]});
for(const z of [6,.3,-3.5]){
  const [path,stream]=strokes([crossingRoad(z),water]);
  const stages=spans(path,[stream]);
  if(z< -2){assert.equal(stages.length,0);continue}
  assert.equal(stages.length,1);
  const span=stages[0],deck=crossing(path,span);
  assert.equal(deck.userData.path,path.id);
  assert.equal(span.high,z<1);
  assert.ok(span.y(.5)>span.y(0));
  if(span.high)assert.ok(span.y(1)>span.y(.5));
  else near(span.y(0),span.y(1));
  deck.traverse(m=>{if(m.isInstancedMesh)assert.ok(m.instanceMatrix.array.every(Number.isFinite))});
  release(deck);
}
const legacy={...house};
for(const k of ['wood','ivy','chimney','planter','dormer'])delete legacy[k];
assert.deepEqual(loadDocument({version:1,items:[legacy]}),[house]);
assert.throws(()=>loadDocument({version:1,items:[{...house,ivy:1.2}]}));
const bare=createCottage({...house,chimney:0,planter:0,dormer:0,ivy:0},info(house));
assert.equal(bare.userData.smokestacks.length,0);assert.equal(bare.userData.dormers,0);
assert.equal(bare.getObjectByName('petal'),undefined);
release(bare);
const empty=createCottage(house,info(house));
const joined=createCottage(house,info(house,[tower]));
assert.ok(joined.userData.panes<empty.userData.panes);release(empty);release(joined);
for(const b of [house,{...house,w:12,d:9,f:5},{...house,w:2.5,d:2.3,style:1},tower,{...tower,r:4.4,f:6,style:1}]){
  const create=b.kind==='house'?createCottage:createTower;
  const a=create(b,info(b)),c=create(b,info(b));
  let n=0;
  a.traverse(m=>{
    if(m.isInstancedMesh){assert.ok(m.instanceMatrix.array.every(Number.isFinite));n+=m.count}
    if(m.isMesh)assert.ok(m.geometry.attributes.position.array.every(Number.isFinite));
  });
  assert.ok(n>50);
  assert.deepEqual(a.getObjectByProperty('isInstancedMesh',true).instanceColor.array,c.getObjectByProperty('isInstancedMesh',true).instanceColor.array);
  release(a);release(c);
}
for(const k of ['empty','prairie','brook','fort']){
  const items=preset(k);
  assert.deepEqual(loadDocument(JSON.parse(JSON.stringify({version:1,items}))),items);
  const ink=strokes(items).filter(o=>o.kind==='water'||o.kind==='path');
  for(const tree of items.filter(o=>o.kind==='tree')){
    for(const area of ink)assert.ok(area.line.nearest([tree.x,tree.z]).d>area.w/2,k+' 树根侵入道路或河道 '+tree.id);
  }
  if(k==='empty')assert.equal(items.length,0);
  if(k==='prairie')for(const o of items)assert.ok((o.points||[[o.x,o.z]]).every(([x])=>x<12));
}
for(const items of [[house,house],[{...house,x:129}],[{...tower,style:3}],[{...house,w:NaN}],[{...wall,points:[]}]]){
  assert.throws(()=>loadDocument({version:1,items}));
}
console.log('通过',count,'组墙路斜交、弯墙和多门洞、实际网格射线、旋转房屋四面开门、多路门位、邻接吸附、八种转角切面、拱桥与栈桥、极限尺寸、四张场地的树位和存档检查');
