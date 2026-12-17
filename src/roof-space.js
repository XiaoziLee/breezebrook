import {towerSolids} from './spire.js';

// A plane [a,b,c] gives height a*x+b*z+c in the current house's frame.
// A pitched roof is the lower envelope of its planes. The same envelope
// controls wall fill, tile outlines, neighbours and flashing at the seams.
const sub=([a,b,c],[u,v,w])=>[a-u,b-v,c-w];
const value=([a,b,c],x,z)=>a*x+b*z+c;
const rectangle=(l,r,d)=>[[1,0,-r],[-1,0,l],[0,1,-d],[0,-1,-d]];
export function profile(o){
  const eave=o.f*2.52,r=o.d/2,p=o.roof,peak=eave+p*r;
  const hip=Math.min(r,.43*o.w),bend=.56*r,offset=o.form===3?-.29*r:0;
  const slope=(peak-eave)/(r-offset),back=(peak-eave)/(r+offset);
  const planes=[[0,-slope,peak+slope*offset],[0,back,peak-back*offset]];
  if(o.form===1){
    const k=r*p/hip;
    planes.push([-k,0,eave+k*o.w/2],[k,0,eave+k*o.w/2]);
  }
  if(o.form===2){
    const upper=.53*p,lower=(r*p-upper*bend)/(r-bend);
    planes[0][1]=-upper;planes[1][1]=upper;
    planes.push([0,-lower,eave+lower*r],[0,lower,eave+lower*r]);
  }
  return {planes,hip,bend,peak,offset,at:(x,z)=>Math.min(...planes.map(t=>value(t,x,z)))};
}
function segmentOnPlane(equal,edges){
  const [a,b,c]=equal,len=Math.hypot(a,b);
  if(len<1e-6)return;
  const x=-a*c/(len*len),z=-b*c/(len*len),dx=b/len,dz=-a/len;
  let lo=-Infinity,hi=Infinity;
  for(const e of edges){
    const delta=e[0]*dx+e[1]*dz,h=value(e,x,z);
    if(Math.abs(delta)<1e-8){if(h>1e-6)return;continue}
    if(delta>0)hi=Math.min(hi,-h/delta);else lo=Math.max(lo,-h/delta);
    if(hi-lo<.002)return;
  }
  return [[x+lo*dx,z+lo*dz],[x+hi*dx,z+hi*dz]];
}
const side=(t,center)=>({a:t[0],b:t[1],c:t[2]-center*t[0],y:0});
const planesUnder=(t,center)=>({a:-t[0],b:-t[1],c:-t[2]+center*t[0],y:1});
// A shorter wing that ends *inside* a taller host terminates at the
// host ridge. A genuine through-wing with both ends outside is untouched.
export function stopsAt(wing,host){
  if(host.style||wing.style||wing.kind!=='house'||host.kind!=='house')return 0;
  const a=profile(wing),b=profile(host);
  const diff=a.peak+(wing.base||0)-b.peak-(host.base||0);
  if(diff>.001||Math.abs(diff)<.001&&(wing.w>host.w||wing.w===host.w&&wing.id<host.id))return 0;
  const s=Math.sin(host.angle-wing.angle),c=Math.cos(host.angle-wing.angle);
  if(Math.abs(s)<.11)return 0;
  const x=wing.x-host.x,z=wing.z-host.z;
  const u=x*Math.cos(host.angle)-z*Math.sin(host.angle)-s*a.offset;
  const v=x*Math.sin(host.angle)+z*Math.cos(host.angle)+c*a.offset;
  const k=(b.offset-v)/s;
  if(Math.abs(k)>wing.w/2+.23||Math.abs(u+c*k)>host.w/2-.05)return 0;
  if(host.form===1){
    // The ridge of a hip roof shortens at both ends. Only terminate a
    // wing if its whole cut lies under this host, including both hips.
    const U=u+s*a.offset,V=v-c*a.offset;
    const bounds=rectangle(-wing.w/2-.22,wing.w/2+.22,wing.d/2+.22);
    bounds.push([c,-s,U-host.w/2-.22],[-c,s,-U-host.w/2-.22]);
    for(const [x,,h] of b.planes.slice(2)){
      const hip=[x*c,-x*s,x*U+h+(host.base||0)-(wing.base||0)+.00001];
      if(segmentOnPlane([s,c,V-b.offset],[...bounds,...a.planes.map(t=>sub(hip,t))]))return 0;
    }
  }
  for(const dir of [-1,1]){
    const end=wing.w*.5*dir;
    if(Math.abs(u+c*end)>host.w/2+.16||Math.abs(v+s*end)>host.d/2+.19)continue;
    if((end-k)*dir<-.23||(end+k)*dir<.64)continue;
    return Math.sign(dir*s);
  }
  return 0;
}
// A wing stopped by a third roof must not continue to occlude another
// neighbour. Carry the true footprint (possibly several convex polygons)
// into every pairwise comparison, in the original editable house frame.
function split(poly,e){
  const inside=[],outside=[];
  for(let j=0;j<poly.length;j++){
    const p=poly[j],q=poly[(j+1)%poly.length],a=value(e,...p),b=value(e,...q);
    (a<=0?inside:outside).push(p);
    if((a<=0)!==(b<=0)){
      const f=a/(a-b),v=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
      inside.push(v);outside.push(v);
    }
  }
  return [inside,outside];
}
const area=poly=>poly.reduce((s,p,j)=>{
  const q=poly[(j+1)%poly.length];return s+p[0]*q[1]-q[0]*p[1];
},0);
function transformFrame(from,to,center=0){
  const dx=from.x-to.x,dz=from.z-to.z;
  const c=Math.cos(to.angle-from.angle),s=Math.sin(to.angle-from.angle);
  const u=dx*Math.cos(to.angle)-dz*Math.sin(to.angle)+c*center;
  const v=dx*Math.sin(to.angle)+dz*Math.cos(to.angle)+s*center;
  return ([a,d,k])=>[a*c+d*s,d*c-a*s,k+u*a+v*d];
}
export function roofPieces(b,plan){
  const l=plan.roofEnds[0]+plan.center,r=plan.roofEnds[1]+plan.center,d=b.d/2+.22;
  let poly=[[l,-d],[r,-d],[r,d],[l,d]];
  for(const m of plan.mitres)poly=split(poly,[m.dir,m.sz,-m.dir*(m.x+plan.center)])[0];
  let parts=[poly];
  for(const host of plan.adjacent){
    const end=stopsAt(b,host);
    if(!end)continue;
    const cuts=[[0,-end,end*profile(host).offset],...rectangle(-host.w/2-.22,host.w/2+.22,host.d/2+.22)].map(transformFrame(b,host));
    parts=parts.flatMap(p=>{
      const fragments=[];
      let core=p;
      for(const cut of cuts){
        const [inside,outside]=split(core,cut);
        if(area(inside)<1e-8)return [p];
        if(area(outside)>1e-8)fragments.push(outside);
        core=inside;
      }
      return fragments;
    });
  }
  return parts.filter(p=>area(p)>1e-8).map(p=>p.flatMap(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length],len=Math.hypot(v-z,x-u);
    if(len<1e-7)return [];
    const a=(v-z)/len,b=(x-u)/len;
    return [[a,b,-a*x-b*z]];
  }));
}
export function spireMask(o,contact,outline){
  const holes=[],keep=[];
  const eave=o.f*2.23+.19;
  for(const b of contact){
    if(b.kind!=='tower')continue;
    const dx=b.x-o.x,dz=b.z-o.z,c=Math.cos(o.angle),s=Math.sin(o.angle);
    const x=dx*c-dz*s,z=dx*s+dz*c,d=Math.hypot(x,z),dy=(b.base||0)-(o.base||0);
    if(d>o.r+b.r+.64)continue;
    const other=b.f*2.23+.19+dy;
    // Equal profiles have a common vertical bisector. Give each surface
    // its exact half, including the projecting lips of the shingles.
    if(!b.style&&Math.abs(other-eave)<1e-5&&Math.abs(b.r-o.r)<1e-5&&Math.abs(o.roof-b.roof)<1e-5){
      if(d>1e-5)keep.push({a:x/d,b:z/d,c:-d*.5,y:0});
      else if(b.id<o.id)keep.push({a:0,b:0,c:1,y:0});
      continue;
    }
    if(other+(b.style?.08:b.r*b.roof)<eave-.06)continue;
    for(const part of towerSolids(b,x,z,dy)){
      if(part.clip.some(p=>!p.a&&!p.b&&p.y>0&&-p.c<eave-.058))continue;
      holes.push(part.clip);
    }
  }
  for(const b of contact){
    if(b.kind!=='house')continue;
    const t=transformFrame(o,b);
    const planes=b.style?[[0,0,b.f*2.52+.16]]:profile(b).planes;
    const under=planes.map(p=>{
      const q=t(p);q[2]+=(b.base||0)-(o.base||0)-.028;
      return planesUnder(q,0);
    });
    const plan=outline(b,contact.filter(c=>c!==b));
    for(const edges of roofPieces(b,plan))holes.push([...edges.map(e=>side(t(e),0)),...under]);
  }
  return {keep,holes};
}
export function roofSpace(o,plan,outlineOf){
  const self=profile(o),{center,roofEnds,adjacent,mitres}=plan;
  const bounds=rectangle(...roofEnds,o.d/2+.22);
  const neighbours=[],limits=[],round=[];
  for(const b of adjacent){
    if(b.kind!=='tower')continue;
    const dx=b.x-o.x,dz=b.z-o.z,c=Math.cos(o.angle),s=Math.sin(o.angle);
    const x=dx*c-dz*s,z=dx*s+dz*c;
    if(Math.hypot(x-center-Math.max(roofEnds[0],Math.min(roofEnds[1],x-center)),Math.max(0,Math.abs(z)-o.d/2-.28))>b.r+.38)continue;
    round.push(...towerSolids(b,x,z,(b.base||0)-(o.base||0)));
  }
  const circular=round.map(b=>b.clip);
  for(const b of adjacent){
    if(b.kind!=='house'||mitres.some(m=>m.peer===b.id))continue;
    const transform=transformFrame(o,b,center);
    const box=rectangle(-b.w/2-.22,b.w/2+.22,b.d/2+.22).map(transform);
    const planes=(b.style?[[0,0,b.f*2.52+.16]]:profile(b).planes).map(t=>{
      const plane=transform(t);plane[2]+=(b.base||0)-(o.base||0);return plane;
    });
    const end=stopsAt(o,b);
    if(end){
      const stop=transform([0,-end,end*profile(b).offset]);
      limits.push([...box,stop].map(t=>side(t,center)));
      // Where the host is higher its full surface already hides this wing.
      // Limiting it again to the near side leaves sliver triangles at the ridge.
    }
    const pieces=outlineOf?roofPieces(b,outlineOf(b)):[rectangle(-b.w/2-.22,b.w/2+.22,b.d/2+.22)];
    for(const piece of pieces)neighbours.push({box:piece.map(transform),planes,id:b.id});
  }
  // Keep a face only where it is the lowest of its own planes. Subtract
  // the convex region in which ALL planes of the neighbour lie above it.
  // Identical planes have a unique owner even if the paint order changes.
  const contactMask=face=>circular.map(clip=>clip.map(e=>
    side([e.a+e.y*face[0],e.b+e.y*face[1],e.c+e.a*center+e.y*face[2]],center)));
  function mask(face,within=true,includeBounds=true){
    const keep=within?self.planes.filter(p=>p!==face).map(p=>side(sub(face,p),center)):[];
    // Project the same cut through the entire thickness of the tile.
    // Testing its raised lip in 3-D would let it peek out across the flashing.
    const holes=includeBounds?[...limits,...contactMask(face)]:[];
    for(const {box,planes,id} of neighbours){
      const cuts=planes.map(q=>sub(face,q));
      if(cuts.some(([a,b,c])=>Math.hypot(a,b)<1e-7&&(c>1e-6||Math.abs(c)<1e-6&&o.id<id)))continue;
      holes.push([...box,...cuts].map(t=>side(t,center)));
    }
    return {keep,holes};
  }
  function capMask(){
    // A convex ridge cap straddles two planes. Remove the union of all
    // covered regions, including the descending slope on the far side.
    const holes=limits.slice();
    for(const p of self.planes){
      holes.push(...mask(p,false,false).holes);
      if(circular.length){
        const own=self.planes.filter(t=>t!==p).map(t=>side(sub(p,t),center));
        for(const h of contactMask(p))holes.push([...own,...h]);
      }
    }
    return {keep:[],holes};
  }
  function volume(){
    return {keep:self.planes.map(t=>planesUnder(t,center)),
      holes:[...limits,...circular,...neighbours.map(n=>[...n.box.map(t=>side(t,center)),...n.planes.map(t=>planesUnder(t,center))])]};
  }
  // A third wing can interrupt a valley. Subtract all hidden portions before
  // producing the two metal strips so no seam continues through the next roof.
  const flashing=[],collars=[];
  const project=(edge,p)=>[edge.a+edge.y*p[0],edge.b+edge.y*p[1],edge.c+edge.a*center+edge.y*p[2]];
  function addLine(a,b,plane,ignore,rise,collar=false){
    let pieces=[[0,1]];
    const occlusions=neighbours.filter(n=>n!==ignore).map(n=>[...n.box,...n.planes.map(p=>sub(plane,p))]);
    for(const hole of [...limits,...circular])if(hole!==ignore)occlusions.push(hole.map(e=>project(e,plane)));
    for(const edge of occlusions){
      let l=0,r=1;
      for(const e of edge){
        const h=value(e,...a),d=value(e,...b)-h;
        if(Math.abs(d)<1e-8){if(h>-.0001)l=2}
        else if(d>0)r=Math.min(r,-h/d);else l=Math.max(l,-h/d);
      }
      if(r<=l)continue;
      pieces=pieces.flatMap(([u,v])=>[[u,Math.min(v,l)],[Math.max(u,r),v]].filter(([i,j])=>j>i));
    }
    const point=t=>{
      const x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
      return [x,value(plane,x,z)+rise,z];
    };
    for(const [u,v] of pieces){
      const p=point(u),q=point(v);
      if(Math.hypot(p[0]-q[0],p[2]-q[2])>(collar?.009:.105))(collar?collars:flashing).push([p,q]);
    }
  }
  for(const other of neighbours){
    if(o.id>other.id)continue;
    for(const p of self.planes)for(const q of other.planes){
      const edge=segmentOnPlane(sub(p,q),[...bounds,...other.box,...self.planes.map(t=>sub(p,t)),...other.planes.map(t=>sub(q,t))]);
      if(edge)addLine(...edge,p,other,.126*Math.min(Math.hypot(1,p[0],p[1]),Math.hypot(1,q[0],q[1])));
    }
  }
  // Intersect the actual hip/gambrel planes with each side of the tower.
  // Each short segment is bounded by the adjacent rings and any third roof.
  const collarBounds=rectangle(roofEnds[0]-.028,roofEnds[1]+.028,o.d/2+.315);
  for(const band of round)for(const p of self.planes){
    const projected=band.clip.map(t=>project(t,p));
    const region=[...collarBounds,...self.planes.map(q=>sub(p,q)),...projected];
    for(let i=0;i<band.sides.length;i++){
      const segment=segmentOnPlane(projected[i],region);
      if(segment)addLine(...segment,p,band.clip,.102*Math.hypot(1,p[0],p[1]),true);
    }
  }
  const hips=[];
  if(o.form===1)for(const a of self.planes.slice(0,2))for(const b of self.planes.slice(2)){
    const edge=segmentOnPlane(sub(a,b),[...bounds,...self.planes.map(t=>sub(a,t))]);
    if(edge){
      const first=flashing.length;
      addLine(...edge,a,null,.129*Math.hypot(1,a[1]));
      hips.push(...flashing.splice(first));
    }
  }
  return {...self,mask,capMask,volume,flashing,hips,collars};
}
