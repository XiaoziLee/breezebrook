import {cover,joinPlan,access,towerAccess} from './joins.js';
// Coordinates are in metres. Points on the horizontal plane are [x,z] pairs.
// The document stores editable strokes and footprints, never generated geometry.
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const PI=Math.PI, TAU=2*PI;
export const edge=128;
export const dist=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export const bounded=p=>p.map(x=>clamp(x,-edge,edge));
export const isStroke=o=>['path','water','wall','flowers'].includes(o.kind);
export const isBuilding=o=>o.kind==='house'||o.kind==='tower';
export const labels={select:'选取',house:'房屋',tower:'圆塔',wall:'围墙',path:'小路',water:'水景',tree:'树木',flowers:'花丛',prop:'摆件',erase:'橡皮',hill:'地形'};
export const defaults={
  hill:{r:12,h:3,style:0,angle:0},
  house:{form:0,front:0,spacing:1,w:4.6,d:3.4,f:1,roof:.92,c:0,wall:0,angle:0,style:0,wood:0,chimney:1,dormer:1,planter:1,ivy:1},
  tower:{r:1.43,f:2,roof:1.8,c:1,angle:0,style:0},
  wall:{h:2.22},path:{w:1.55,style:0},water:{w:3.25},flowers:{w:1.05,c:0},
  tree:{size:1,c:0,angle:0},prop:{size:1,c:0,angle:0},
};
export const limits={
  hill:{r:[2.5,52],h:[-6,12],style:[0,2]},
  house:{form:[0,3],front:[0,4],spacing:[.72,1.55],w:[2.5,12],d:[2.3,9],f:[1,5],roof:[.28,1.55],c:[0,4],wall:[0,3],style:[0,1],wood:[0,4],chimney:[0,1],dormer:[0,1],planter:[0,1],ivy:[0,2]},
  tower:{r:[.73,4.4],f:[1,6],roof:[.45,2.9],c:[0,4],style:[0,1]},
  wall:{h:[.48,4.85]},path:{w:[.46,5.5],style:[0,2]},water:{w:[.85,9]},flowers:{w:[.45,4],c:[0,4]},
  tree:{size:[.26,1.85],c:[0,5]},prop:{size:[.48,1.95],c:[0,6]},
};
export function local(o,p) {
  const c=Math.cos(o.angle),s=Math.sin(o.angle),x=p[0]-o.x,z=p[1]-o.z;
  return [x*c-z*s,x*s+z*c];
}
export function world(o,x,z) {
  const c=Math.cos(o.angle),s=Math.sin(o.angle);
  return [o.x+x*c+z*s,o.z-x*s+z*c];
}
export function footprint(o,p) {
  if(o.kind==='tower')return Math.hypot(p[0]-o.x,p[1]-o.z)-o.r;
  const [x,z]=local(o,p);
  return Math.max(Math.abs(x)-o.w/2,Math.abs(z)-o.d/2);
}
export const floorTop=b=>b.f*(b.kind==='tower'?2.23:2.52);
export function height(b){
  if(b.kind==='wall')return b.h;
  if(isBuilding(b))return floorTop(b)+(b.style? .54:b.kind==='house'?b.roof*b.d/2+.25:b.r*b.roof+.45);
  return b.size||0;
}
export function segment(p,a,b) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const f=clamp(((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  return Math.hypot(p[0]-a[0]-dx*f,p[1]-a[1]-dz*f);
}

// Keep bends as editable points and remove redundant pointer samples.
export function simplify(points,error=.105){
  if(points.length<3)return points.slice();
  const keep=new Set([0,points.length-1]),stack=[[0,points.length-1]];
  while(stack.length){
    const [a,b]=stack.pop();
    let largest=error,k=-1;
    for(let i=a+1;i<b;i++){
      const d=segment(points[i],points[a],points[b]);
      if(d>largest){k=i;largest=d}
    }
    if(k>0){keep.add(k);stack.push([a,k],[k,b]);}
  }
  const indices=[...keep].sort((a,b)=>a-b),out=[];
  for(let i=0;i<indices.length-1;i++){
    const a=points[indices[i]],b=points[indices[i+1]],n=Math.ceil(dist(a,b)/4.5);
    for(let j=0;j<n;j++)out.push([a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n]);
  }
  out.push(points.at(-1));
  return out;
}
export function curve(points){
  const xy=[points[0]],lengths=[0],segs=[];
  const closed=points.length>=4&&dist(points[0],points.at(-1))<.02;
  // Cubic Hermite interpolation. Limit each tangent by its adjacent chords.
  for(let i=1;i<points.length;i++){
    const l=points[i-2]??(closed?points.at(-2):points[0]),a=points[i-1],b=points[i];
    const r=points[i+1]??(closed?points[1]:b),d=dist(a,b);
    if(d<.00001)continue;
    const n=Math.max(4,Math.ceil(d/.18));
    const k0=Math.min(d*1.2/(dist(l,b)||1),.46),k1=Math.min(d*1.2/(dist(a,r)||1),.46);
    for(let j=1;j<=n;j++){
      const t=j/n,q=1-t,u=q*q*(1+2*t);
      const p=a.map((v,h)=>u*v+(1-u)*b[h]+(b[h]-l[h])*k0*q*q*t-(r[h]-a[h])*k1*t*t*q);
      const len=dist(p,xy.at(-1));if(len<.00001)continue;
      segs.push(i-1);xy.push(p);lengths.push(lengths.at(-1)+len);
    }
  }
  const len=lengths.at(-1);
  function at(s) {
    if(!len)return xy[0];
    s=clamp(s,0,len);
    let a=0,b=xy.length-1;
    while(b-a>1){const k=(a+b)>>1;if(lengths[k]<s)a=k;else b=k;}
    const t=(s-lengths[a])/(lengths[b]-lengths[a]);
    return [xy[a][0]+t*(xy[b][0]-xy[a][0]),xy[a][1]+t*(xy[b][1]-xy[a][1])];
  }
  function frame(s){
    const a=at(s-.12),b=at(s+.12);
    return {p:at(s),yaw:-Math.atan2(b[1]-a[1],b[0]-a[0])};
  }
  function nearest(p){
    let d=dist(p,xy[0]),k=0;
    for(let i=1;i<xy.length;i++){
      const a=xy[i-1],b=xy[i];
      if(p[0]<Math.min(a[0],b[0])-d||p[0]>Math.max(a[0],b[0])+d||p[1]<Math.min(a[1],b[1])-d||p[1]>Math.max(a[1],b[1])+d)continue;
      const t=segment(p,a,b);
      if(t<d){d=t;k=i-1}
    }
    return {d,i:segs[k]||0};
  }
  // Most of a large garden is unrelated to a given brush. Use the sampled
  // curve hull to reject distant tiles, then test the stroke capsule exactly.
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(const [x,z] of xy){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
  function within(p,r){
    const [x,z]=p;
    if(x<x0-r||x>x1+r||z<z0-r||z>z1+r)return false;
    if(xy.length===1)return dist(p,xy[0])<r;
    for(let i=1;i<xy.length;i++){
      const a=xy[i-1],b=xy[i];
      if(x<Math.min(a[0],b[0])-r||x>Math.max(a[0],b[0])+r||z<Math.min(a[1],b[1])-r||z>Math.max(a[1],b[1])+r)continue;
      if(segment(p,a,b)<r)return true;
    }
    return false;
  }
  return {xy,len,at,frame,nearest,within,closed};
}
export function ranges(line,inside) {
  if(!line.len)return [];
  const out=[],n=Math.ceil(line.len/.085);
  let last=inside(line.at(0)),start=0;
  for(let i=1;i<=n;i++){
    let r=i/n*line.len,l=(i-1)/n*line.len;
    const ok=inside(line.at(r));
    if(ok!==last){
      for(let j=0;j<9;j++){
        const mid=(l+r)/2;
        if(inside(line.at(mid))===last)l=mid;else r=mid;
      }
      if(last)out.push([start,l]);else start=r;
      last=ok;
    }
  }
  if(last)out.push([start,line.len]);
  return out;
}
export function strokes(items) {
  return items.filter(isStroke).map(o=>({...o,line:curve(o.points)}));
}
// Intervals belong to wall arc length, so the same code works on curves,
// rotated walls, several crossings, wide roads and cut-off wall ends.
export function wallPlan(wall,roads,buildings){
  const {line,h}=wall, chunks=[];
  const near=p=>roads.some(r=>r.line.within(p,r.w/2+.035));
  const openings=ranges(line,near);
  const solid=ranges(line,p=>!buildings.some(b=>footprint(b,p)<-.07));
  for(const [a,b] of solid) {
    const gaps=[];
    for(const [l,r] of openings) {
      if(r<=a||l>=b)continue;
      const x=Math.max(l,a),y=Math.min(r,b);
      if(gaps.length&&x-gaps.at(-1)[1]<.58)gaps.at(-1)[1]=y;
      else gaps.push([x,y]);
    }
    let start=a,arches=[];
    function end(to) {
      if(to>start+.26)chunks.push({a:start,b:to,arches});
      arches=[];
    }
    for(const [x,y] of gaps){
      if(h<1.3 || x-a<.48 || b-y<.48 || y-x>8.35) {
        end(x-.05);start=y+.05;continue;
      }
      const n=Math.ceil((y-x)/2.52),cell=(y-x+.32)/n;
      for(let j=0;j<n;j++)arches.push([x+j*cell,x+(j+1)*cell-.32]);
    }
    end(b);
  }
  return chunks;
}
export function settings(o,items,lines) {
  if(o.kind!=='wall'&&!isBuilding(o))return null;
  const buildings=items.filter(isBuilding),roads=lines.filter(l=>l.kind==='path');
  if(o.kind==='wall')return wallPlan(lines.find(l=>l.id===o.id),roads,buildings);
  // A short drive several blocks away cannot change this facade.
  const nearby=roads.filter(r=>r.line.within([o.x,o.z],(o.r||Math.hypot(o.w,o.d)*.5)+r.w/2+.76));
  const contact=buildings.filter(b=>b!==o&&Math.hypot(o.x-b.x,o.z-b.z)<
    (o.r||Math.hypot(o.w,o.d)*.5)+(b.r||Math.hypot(b.w,b.d)*.5)+.65);
  // Only the owner of a coincident tower draws its surface. A duplicate
  // must not suppress that owner's doors, windows or pennant.
  if(o.kind==='tower')for(let k=contact.length-1;k>=0;k--){
    const b=contact[k];
    if(b.kind==='tower'&&b.id>o.id&&b.style===o.style&&b.f===o.f&&b.roof===o.roof&&
       Math.abs(b.r-o.r)<.001&&Math.hypot(o.x-b.x,o.z-b.z)<.001)contact.splice(k,1);
  }
  const plan=o.kind==='house'?joinPlan(o,contact):null;
  const neighbours=plan?.adjacent??contact;
  const blocked=(x,z,y=1.1)=>neighbours.some(b=>cover(b,world(o,x,z))+(b.base||0)>y+(o.base||0)-.07);
  if(!plan)return {contact,blocked,bearing:towerAccess(o,nearby,blocked)};
  return {blocked,contact,plan,...access(o,plan,nearby,blocked)};
}
export function loadDocument(data){
  if(data?.version!==1||!Array.isArray(data.items)||data.items.length>2000)throw Error('无法识别此场景文件');
  const ids=new Set();
  function num(n,a,b) {
    if(!Number.isFinite(n)||n<a-.0001||n>b+.0001)throw Error('场景中的尺寸或坐标无效');
    return clamp(n,a,b);
  }
  return data.items.map(o=>{
    if(!Object.hasOwn(defaults,o.kind)||!Number.isSafeInteger(o.id)||o.id<1||ids.has(o.id))throw Error('场景中的物件无效');
    ids.add(o.id);
    const item={id:o.id,kind:o.kind,...defaults[o.kind]};
    if(isStroke(o)){
      if(!Array.isArray(o.points)||!o.points.length||o.points.length>2000)throw Error('无效的笔画');
      item.points=o.points.map(p=>[num(p[0],-edge,edge),num(p[1],-edge,edge)]);
    }else{
      item.x=num(o.x,-edge,edge);item.z=num(o.z,-edge,edge);item.angle=num(o.angle,-1e5,1e5);
    }
    for(const [key,range] of Object.entries(limits[o.kind])){
      // Documents saved before individual facade controls use their original look.
      const detail=o.kind==='house'&&['form','front','wood','chimney','dormer','planter','ivy'].includes(key);
      if((detail||o.kind==='path'&&key==='style'||o.kind==='house'&&key==='spacing')&&o[key]===undefined)continue;
      item[key]=num(o[key],...range);
      if(detail&&!Number.isInteger(item[key]))throw Error('无效的装饰选项');
      if(['c','wall','f','style'].includes(key)&&!Number.isInteger(item[key]))throw Error('无效的样式编号');
    }
    return item;
  });
}
