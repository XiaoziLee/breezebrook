// All offsets in this module use the original editable footprint. A shared
// gable cuts the rendered span only, never the user's stored position or size.
import {clamp,world,local,floorTop,footprint,edge} from './layout.js';

import {profile,roofSpace} from './roof-space.js';
import {spire} from './spire.js';
const half=(o)=>o.w/2;
const ridge=o=>floorTop(o)+o.d*.5*o.roof;
export function cover(o,p){
  if(footprint(o,p)>.22)return -Infinity;
  if(o.style)return floorTop(o)+.62;
  if(o.kind==='tower'){
    return spire(o).top(Math.hypot(p[0]-o.x,p[1]-o.z))+.077;
  }
  return (o.form?profile(o).at(...local(o,p)):ridge(o)-o.roof*Math.abs(local(o,p)[1]))+.15;
}

export function outline(o,others){
  let left=-half(o),right=half(o),west=false,east=false;
  const sides=[];
  for(const b of others){
    if(b.kind!=='house'||o.form===1||o.form===3||(o.form||0)!==(b.form||0)||o.style!==b.style||o.f!==b.f||Math.abs(o.d-b.d)>.001||
       Math.abs(Math.sin(o.angle-b.angle))>.0001||(!o.style&&Math.abs(o.roof-b.roof)>.001))continue;
    const [x,z]=local(o,[b.x,b.z]);
    if(Math.abs(z)>.001||Math.abs(x)>half(o)+half(b)+.002)continue;
    const l=x-half(b),r=x+half(b);
    if(l< -half(o)-.02&&r<half(o)-.02){
      left=Math.max(left,(r-half(o))/2);west=true;
    }else if(l> -half(o)+.02&&r>half(o)+.02){
      right=Math.min(right,(l+half(o))/2);east=true;
    }else continue;
    sides.push(b.id);
  }
  const adjacent=others.filter(b=>!sides.includes(b.id));
  const center=(left+right)*.5;
  const width=right-left;
  const coverAt=(x,z)=>adjacent.reduce((y,b)=>Math.max(y,cover(b,world(o,x+center,z))+(b.base||0)-(o.base||0)),-Infinity);
  const roofEnds=[-width/2-(west?0:.22),width/2+(east?0:.22)];
  const trim=[!west,!east];
  const valleys=[],mitres=[];
  if(!o.style)for(const b of adjacent){
    if(b.kind!=='house'||b.style||o.form||b.form||Math.abs((o.base||0)-(b.base||0))>.001)continue;
    const s=Math.sin(b.angle-o.angle),c=Math.cos(b.angle-o.angle);
    if(Math.abs(s)<.06)continue;
    const [cx,cz]=local(b,world(o,center,0));
    // Solve both centres in their own coordinates, including the sign
    // of a clockwise crossing. Both cutters must share a single line.
    const xCross=-cz/s,zCross=cx+c*xCross;
    const peak=ridge(o),other=ridge(b),run=o.d/2+.22;
    // When a transverse gable terminates on the other ridge, don't carry
    // its eaves, ridge and chimney all the way through the opposite slope.
    if(Math.abs(c)<.0001&&Math.abs(peak-other)<.001&&Math.abs(o.roof-b.roof)<.001){
      const end=xCross<0?0:1,dir=end?1:-1;
      const da=width/2-Math.abs(xCross),db=half(b)-Math.abs(zCross);
      const margin=run-.46;
      if(da>=-.015&&db>=-.015&&da<run&&db<run&&Math.max(da,db)>=margin){
        // Outside elbow. The two hip cuts are complementary vertical planes.
        // Extend both sheets to the corner before clipping the individual tiles.
        const sz=Math.sign(s)*(zCross<0?-1:1);
        roofEnds[end]=xCross+dir*run;
        trim[end]=false;
        mitres.push({x:xCross,dir,sz,peer:b.id});
        if(o.id<b.id){
          const tip=[xCross,peak+.171,0];
          for(const sign of [-1,1])valleys.push([tip,[xCross+sign*dir*run,peak-run*o.roof+.171,-sz*sign*run]]);
        }
        continue;
      }else if(da>=-.01&&da<run&&db>=run){
        roofEnds[end]=xCross+dir*.035;trim[end]=false;
      }
    }
  }
  return {center,width,west,east,adjacent,coverAt,roofEnds,trim,valleys,mitres};
}
export function joinPlan(o,others){
  const plan=outline(o,others);
  if(!o.style){
    plan.space=roofSpace(o,plan,b=>outline(b,[o,...others.filter(v=>v!==b)]));
    plan.valleys.push(...plan.space.flashing);
  }
  return plan;
}

// Locate the nearest point of each road to a facade in its own tangent frame.
// Use the actual crossing of a segment, not its nearest sampled vertex.
export function access(o,plan,roads,blocked){
  const {width,center,west,east}=plan;
  const ports=[[],[],[],[]],entrances=[];
  const faces=[[0,o.d/2,1,0],[width/2,0,0,-1],[0,-o.d/2,-1,0],[-width/2,0,0,1]];
  const choices=[],approaches=[];
  for(let i=0;i<4;i++){
    if((i===3&&west)||(i===1&&east))continue;
    const [ox,oz,tx,tz]=faces[i],limit=(i%2?o.d:width)/2-.86;
    if(limit<0)continue;
    const clear=u=>[-.64,0,.64].every(b=>!blocked(ox+center+(u+b)*tx-.12*tz,oz+(u+b)*tz+.12*tx,.42));
    for(const x of [0,-limit*.56,limit*.56,-limit,limit])if(clear(x)){choices.push([i,x]);break}
    for(const r of roads){
      let prev,best=Infinity,where;
      function check(u,v,end=false){
        if(Math.abs(u)>limit+.53||v<-.025||v>r.w*.5+.23)return;
        const t=clamp(u,-limit,limit);
        const score=Math.hypot(v,u-t)+Math.abs(t)*.045-(end&&v<.63?.76:0);
        if(score<best&&clear(t)){where=t;best=score}
      }
      for(const [j,p] of r.line.xy.entries()){
        const [x,z]=local(o,p),dx=x-center-ox,dz=z-oz;
        const u=dx*tx+dz*tz,v=dz*tx-dx*tz;
        if(prev&&prev[1]*v<0)check(prev[0]+(u-prev[0])*prev[1]/(prev[1]-v),0);
        check(u,v,j===0||j===r.line.xy.length-1);prev=[u,v];
      }
      if(where!==undefined)approaches.push({i,where,best,road:r.id});
    }
  }
  // Prefer a walk drawn to a door over a passing street. Resolve all options
  // together so painting the very same roads in reverse order is equivalent.
  approaches.sort((a,b)=>a.best-b.best||a.i-b.i||a.where-b.where);
  const taken=[];
  for(const hit of approaches){
    const {i,where,road,best}=hit;
    if(ports[i].some(u=>Math.abs(u-where)<=1.88))continue;
    if(taken.some(t=>t.road===road&&t.i%2!==i%2))continue;
    if(best>=0&&taken.some(t=>t.best<0&&t.i%2!==i%2))continue;
    ports[i].push(where);taken.push(hit);
  }
  for(let i=0;i<4;i++)if(ports[i].length){ports[i].sort((a,b)=>a-b);entrances.push(i)}
  if(!entrances.length&&choices.length){
    const [face,pos]=choices[0];ports[face].push(pos);entrances.push(face);
  }
  return {ports,entrances};
}
// A road may point at a clear door centre while a jamb or sill touches a
// neighbour. Placement and rendering must agree on the entire opening.
export const towerWidth=(r,door)=>Math.min(door ? .72 : .41,r*.76);
export function fitsTowerOpening(r,angle,blocked,w,bottom){
  const sin=Math.sin(angle),cos=Math.cos(angle),y=Math.max(.08,bottom-.09);
  for(let i=-2;i<=2;i++){
    const u=i*(w/2+.178)*.5;
    for(const d of [r+.04,r+.204]){
      if(blocked(d*sin+u*cos,d*cos-u*sin,y))return false;
    }
  }
  return true;
}
export function towerAccess(o,roads,blocked){
  let target=0,best=Infinity;
  for(const r of roads)for(const p of r.line.xy){
    const [x,z]=local(o,p),d=Math.hypot(x,z),error=Math.abs(d-o.r);
    if(error>r.w*.5+.22||d<.01||error>=best||blocked(o.r*x/d,o.r*z/d,.6))continue;
    target=Math.atan2(x,z);best=error;
  }
  const halfTurn=Math.max(24,Math.ceil(Math.PI*o.r/.19)),w=towerWidth(o.r,true);
  for(let k=0;k<halfTurn*2;k++){
    const a=target+Math.ceil(k/2)*Math.PI/halfTurn*(k%2?1:-1);
    if(fitsTowerOpening(o.r,a,blocked,w,0))return a;
  }
  return target;
}

// Match the eaves or a return wing while staying close to the intended edge.
// Evaluate from the unsnapped pointer on each move. No hidden constraints
// remain in the saved document when the user drags away again.
export function snapHouse(o,items,eps){
  if(o.kind!=='house')return '';
  let best;
  for(const b of items){
    if(b===o||b.id===o.id||b.kind!=='house'||(o.form||0)!==(b.form||0)||o.f!==b.f||o.style!==b.style||
       Math.abs(o.roof-b.roof)>.001||Math.abs(o.d-b.d)>eps)continue;
    const [x,z]=local(b,[o.x,o.z]);
    const turns=Math.round((o.angle-b.angle)/(Math.PI/2));
    const angle=b.angle+turns*Math.PI/2;
    if(Math.abs(angle-o.angle)>.047)continue;
    const u=Math.sign(x)||1,v=Math.sign(z)||1;
    let X=x,Z=z,label;
    if(turns%2===0){
      const meet=(b.w+o.w)/2;
      if(Math.abs(x)>meet+eps||Math.abs(x)<Math.abs(b.w-o.w)/2+.5||Math.abs(z)>eps)continue;
      if(Math.abs(Math.abs(x)-meet)<=eps)X=u*meet;
      Z=0;label='两屋对齐';
    }else{
      if(o.style||o.form)continue;
      const end=(b.w-b.d)/2,wing=(o.w-o.d)/2;
      if(wing<0||end<0||Math.abs(x)>end+eps||Math.abs(Math.abs(z)-wing)>eps)continue;
      if(Math.abs(Math.abs(x)-end)<=eps)X=u*end;
      Z=v*(o.w-b.d)/2;label='直角相接';
    }
    const score=Math.hypot(X-x,Z-z,o.d-b.d)+Math.abs(o.angle-angle);
    if(!best||score<best.score)best={point:world(b,X,Z),angle,d:b.d,label,score};
  }
  if(!best||best.point.some(n=>Math.abs(n)>edge))return '';
  [o.x,o.z]=best.point;o.angle=best.angle;o.d=best.d;
  return best.label;
}
