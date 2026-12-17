import * as T from 'three';
import {parts} from './parts.js';
import {edge,clamp,footprint,settings,world,isBuilding} from './layout.js';

export const step=.5, side=edge*2/step, stride=side+1;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const count=stride*stride;
function square(x,z,r,visit){
  const l=Math.max(0,Math.ceil((x-r+edge)/step)),right=Math.min(side,Math.floor((x+r+edge)/step));
  const a=Math.max(0,Math.ceil((z-r+edge)/step)),end=Math.min(side,Math.floor((z+r+edge)/step));
  for(let j=a;j<=end;j++)for(let i=l;i<=right;i++)visit(i+j*stride,i*step-edge,j*step-edge);
}
function sampler(grid){
  return (x,z)=>{
    const u=(x+edge)/step,v=(z+edge)/step;
    if(u<=0||v<=0||u>=side||v>=side)return 0;
    const i=u|0,j=v|0,dx=u-i,dz=v-j,k=i+j*stride;
    // PlaneGeometry uses the diagonal from (i+1,j) to (i,j+1).
    return dx+dz<=1?grid[k]*(1-dx-dz)+grid[k+1]*dx+grid[k+stride]*dz:
      grid[k+stride+1]*(dx+dz-1)+grid[k+1]*(1-dz)+grid[k+stride]*(1-dx);
  };
}
function overlap(a,b){
  // Two pads separated by less than two samples cannot form a stable
  // intervening bank. Share their level instead of creating a vertical spike.
  const tolerance=step*2;
  if(a.r&&b.r)return Math.hypot(a.x-b.x,a.z-b.z)<a.r+b.r+tolerance;
  if(a.r||b.r)return a.r?footprint(b,[a.x,a.z])<a.r+tolerance:footprint(a,[b.x,b.z])<b.r+tolerance;
  const c=Math.abs(Math.cos(a.angle-b.angle)),s=Math.abs(Math.sin(a.angle-b.angle));
  for(const [u,v] of [[a,b],[b,a]]){
    const x=v.x-u.x,z=v.z-u.z;
    if(Math.abs(x*Math.cos(u.angle)-z*Math.sin(u.angle))>(u.w+c*v.w+s*v.d)/2+tolerance||
       Math.abs(x*Math.sin(u.angle)+z*Math.cos(u.angle))>(u.d+s*v.w+c*v.d)/2+tolerance)return false;
  }
  return true;
}
export const flatLand={active:false,at:()=>0,base:()=>0,high:0,low:0,hills:[]};
export function terrain(items,lines){
  const hills=items.filter(o=>o.kind==='hill');
  if(!hills.length)return flatLand;
  const grid=new Float32Array(count),at=sampler(grid);
  for(const o of hills){
    const top=o.style===1?.44:o.style===2?.63:.04;
    square(o.x,o.z,o.r,(i,x,z)=>{
      const w=smooth((1-Math.hypot(x-o.x,z-o.z)/o.r)/(1-top));
      grid[i]=o.style===2?grid[i]*(1-w)+w*o.h:grid[i]+w*o.h;
    });
  }
  // Streams share the zero datum, including the gently graded bridgeheads.
  const water=new Float32Array(count).fill(1);
  for(const s of lines)if(s.kind==='water'){
    const r=s.w/2;
    for(const [x,z] of s.line.xy)square(x,z,r+4.5,(i,u,v)=>{
      const d=(x-u)**2+(z-v)**2;
      if(d<(r+4.5)**2)water[i]=Math.min(water[i],smooth((Math.sqrt(d)-r-1.06)/3.44));
    });
  }
  for(let i=0;i<count;i++){
    const u=i%stride,v=i/stride|0;
    grid[i]=clamp(grid[i],-10,24)*smooth(Math.min(u,v,side-u,side-v)/12)*water[i];
  }
  // Connected wings share one level plinth. The datum is independently
  // recomputed from raw terrain, never from a previously deformed frame.
  const buildings=items.filter(isBuilding),roads=lines.filter(o=>o.kind==='path');
  const raw=sampler(grid.slice());
  const openings=[];
  for(const wall of lines.filter(o=>o.kind==='wall')){
    for(const chunk of settings(wall,items,lines))for(const [a,b] of chunk.arches){
      const {p:[x,z],yaw}=wall.line.frame((a+b)/2);
      openings.push({x,z,yaw,r:(b-a)/2+.62,y:raw(x,z)});
    }
  }
  const groups=buildings.map((_,i)=>i);
  const find=i=>groups[i]===i?i:groups[i]=find(groups[i]);
  for(let i=0;i<buildings.length;i++)for(let j=0;j<i;j++){
    const a=buildings[i],b=buildings[j];
    if(Math.abs(a.x-b.x)<17&&Math.abs(a.z-b.z)<17&&overlap(a,b))groups[find(i)]=find(j);
  }
  const sums=new Map(),levels=new Map();
  for(const [i,b] of buildings.entries()){
    const k=find(i),area=b.r?Math.PI*b.r*b.r:b.w*b.d;
    const old=sums.get(k)||[0,0];
    // A house on a hill meets the approach road on its downhill face.
    const paths=[];
    for(const r of roads)for(const q of [r.points[0],r.points.at(-1)]){
      const gap=footprint(b,q);
      if(gap>-.05&&gap<.62)paths.push(raw(...q));
    }
    const center=raw(b.x,b.z);
    const level=paths.length?.84*paths.reduce((a,v)=>a+v,0)/paths.length+.16*center:center;
    old[0]+=area*level;old[1]+=area;sums.set(k,old);
  }
  // Short approaches to a gate need room for both thresholds AND the
  // level crossing under the arch. Reconcile the two facing pads first.
  for(const gate of openings){
    const facing=[];
    for(const sign of [-1,1]){
      for(let s=.18;s<=3.8;s+=.08){
        const p=[gate.x+sign*s*Math.sin(gate.yaw),gate.z+sign*s*Math.cos(gate.yaw)];
        const index=buildings.findIndex(b=>footprint(b,p)<0);
        if(index<0)continue;
        const record=sums.get(find(index));
        facing.push({record,run:Math.max(0,s-1.03),y:record[0]/record[1]});
        break;
      }
    }
    if(facing.length!==2||facing[0].record===facing[1].record)continue;
    const [a,b]=facing;
    const d=b.y-a.y,total=a.run+b.run;
    const gap=clamp(d,-total*.69,total*.69);
    const centre=(a.y+b.y)*.5;
    a.record[0]=(centre-gap/2)*a.record[1];b.record[0]=(centre+gap/2)*b.record[1];
    gate.y=centre+gap*(a.run-b.run)/(2*(total||1));
  }
  const weights=new Float32Array(count),values=new Float32Array(count),blend=new Float32Array(count);
  const pad=(o,y,r,apron)=>{
    square(o.x,o.z,r+apron+.56,(k,x,z)=>{
      const d=footprint(o,[x,z]);
      if(d>=apron+.45)return;
      const v=smooth((apron+.45-d)/apron),w=v/(.005+Math.max(d,0)**2);
      weights[k]+=w;values[k]+=w*y;blend[k]=Math.max(v,blend[k]);
    });
  };
  for(const [i,b] of buildings.entries()){
    const [total,area]=sums.get(find(i)),y=total/area;
    levels.set(b.id,y);pad(b,y,b.r||Math.hypot(b.w,b.d)*.5,2.43);
  }
  // Paved squares and stalls need a flat footing just as much as houses.
  for(const p of items)if(p.kind==='prop'&&p.c>=4){
    const r=(p.c===6?1.62:1.12)*p.size;
    pad({...p,w:r*2,d:p.c===6?2*r:1.4*p.size},at(p.x,p.z),r*1.42,1.18);
  }
  // Sample a longitudinal grade, then level the entire road width to it.
  // This prevents the two neighbouring house platforms from twisting steps.
  const roadBed=new Float32Array(count),amount=new Float32Array(count);
  const paved=new Uint8Array(count);
  for(const road of roads){
    const {line,w}=road;
    if(line.len<.1)continue;
    const n=Math.ceil(line.len/.22),r=w/2;
    const samples=[];
    for(let j=0;j<=n;j++){
      const s=j*line.len/n,p=line.at(s);
      let y=raw(...p);
      for(const b of buildings){
        const d=footprint(b,p);
        if(d>2.05)continue;
        const influence=smooth((1.94-d)/1.72);
        y+=(levels.get(b.id)-y)*influence;
      }
      samples.push(y);
    }
    for(let j=0;j<=n;j++){
      const s=j*line.len/n,{p:[x,z],yaw}=line.frame(s);
      const dx=Math.cos(yaw),dz=-Math.sin(yaw);
      let grade=0;
      for(let a=-5;a<=5;a++)grade+=samples[clamp(j+a,0,n)]*(6-Math.abs(a))/36;
      square(x,z,r+1.1,(k,u,v)=>{
        const along=(u-x)*dx+(v-z)*dz;
        if(Math.abs(along)>.3)return;
        const side=Math.abs((u-x)*dz-(v-z)*dx);
        const weight=smooth((r+1.04-side)/.84)*(.3-Math.abs(along))*(road.style?3:1);
        if(side<r+.09)paved[k]=1;
        if(weight>0){amount[k]+=weight;roadBed[k]+=grade*weight}
      });
    }
  }
  let high=0,low=0;
  for(let k=0;k<count;k++){
    if(weights[k])grid[k]+=(values[k]/weights[k]-grid[k])*blend[k]*water[k];
    if(amount[k]&&weights[k]<150){
      const strength=Math.min(1,amount[k]/.33);
      grid[k]+=(roadBed[k]/amount[k]-grid[k])*strength;
    }
    if(water[k]===0)grid[k]=0;
  }
  const fixed=new Uint8Array(count);
  for(const {x,z,r,yaw,y} of openings){
    const c=Math.cos(yaw),s=Math.sin(yaw);
    square(x,z,r+2.1,(k,u,v)=>{
      const dx=Math.abs((u-x)*c-(v-z)*s),dz=Math.abs((u-x)*s+(v-z)*c);
      const f=smooth((r+1.25-dx)/1.12)*smooth((1.83-dz)/1.38);
      if(dx<=r&&dz<.45)fixed[k]=1;
      grid[k]+=(y-grid[k])*f;
    });
  }
  // Relax the transitions outside foundations, keeping the water datum locked.
  const before=grid.slice();
  for(let k=stride+1;k<count-stride-1;k++){
    if(weights[k]<150)grid[k]+=(.25*(before[k-1]+before[k+1]+before[k-stride]+before[k+stride])-before[k])*.49;
    if(water[k]===0)grid[k]=0;

  }
  // Enforce the horizontal bearing surface a second time after grading.
  // Near a stream the bank wins and short masonry piers cover the gap.
  const nearest=new Float32Array(count).fill(Infinity);
  for(const b of buildings){
    const level=levels.get(b.id),r=b.r||Math.hypot(b.w,b.d)/2;
    square(b.x,b.z,r+1.45,(k,x,z)=>{
      const gap=footprint(b,[x,z]);
      if(gap>=nearest[k]||gap>1.14||water[k]===0)return;
      nearest[k]=gap;
      const q=smooth((1.08-gap)/.55);
      grid[k]+=(level-grid[k])*q;
    });
  }
  // Spread a sudden change in elevation along available road instead of
  // forcing a cliff into the last half-metre before a building. Only the
  // sparse road ribbon participates. Water, arch floors and pads stay put.
  const band=[];
  for(let k=0;k<count;k++){
    if(water[k]===0||nearest[k]<=.54||k<stride||k>=count-stride||k%stride===0||k%stride===side)fixed[k]=1;
    if(amount[k]>.02&&(paved[k]||!fixed[k]))band.push(k);
  }
  const offsets=[1,stride,stride-1,stride+1];
  for(let pass=0;pass<22;pass++){
    let excess=0;
    for(let i=0;i<band.length;i++){
      const k=band[pass%2?band.length-1-i:i];
      for(const offset of offsets){
        const j=k+offset;
        if(!(amount[j]>.02)||fixed[k]&&fixed[j]||fixed[k]&&!paved[k]||fixed[j]&&!paved[j])continue;
        const difference=grid[j]-grid[k],limit=step*(offset>1&&offset!==stride?1.4142:1)*.738;
        if(Math.abs(difference)<=limit)continue;
        const adjust=difference-Math.sign(difference)*limit;
        if(!fixed[k])grid[k]+=adjust*(fixed[j]?1:.5);
        if(!fixed[j])grid[j]-=adjust*(fixed[k]?1:.5);
        excess=Math.max(excess,Math.abs(adjust));
      }
    }
    if(excess<.003)break;
  }
  for(const v of grid){high=Math.max(high,v);low=Math.min(low,v)}
  return {active:true,hills,grid,at,high,low,base:o=>levels.get(o.id)??at(o.x,o.z)};
}
// First surface hit, including the near side of a ridge. Sampling only the
// y=0 intersection makes the cursor drift badly at grazing angles.
export function terrainHit(ray,land){
  const a=ray.origin,b=ray.direction;
  if(b.y>=-.000001)return null;
  const point=t=>[a.x+b.x*t,a.z+b.z*t];
  if(!land.active)return point(-a.y/b.y);
  const end=(land.low-.1-a.y)/b.y;
  let t=Math.max(0,(land.high+.1-a.y)/b.y);
  const gap=t=>a.y+t*b.y-land.at(a.x+b.x*t,a.z+b.z*t);
  const stride=Math.min(.5,.24/Math.max(.001,Math.hypot(b.x,b.z)));
  for(;t<end;t+=stride){
    if(gap(t+stride)>0)continue;
    let l=t,h=t+stride;
    for(let i=0;i<18;i++){const m=(l+h)/2;if(gap(m)>0)l=m;else h=m}
    return point((l+h)/2);
  }
  return null;
}
// Ground-bound stonework can span many elevations. Bend masonry vertices
// and shear each individual brick in world space without tilting the doors.
export function followGround(root,land){
  if(!land.active)return;
  root.updateMatrixWorld(true);
  const at=land.at;
  root.traverse(m=>{
    if(!m.isMesh||m.material.transparent)return;
    if(m.isInstancedMesh){
      const a=m.instanceMatrix.array;
      for(let k=0;k<a.length;k+=16){
        const x=a[k+12],z=a[k+14],sy=root.scale.y;
        const dx=(at(x+.18,z)-at(x-.18,z))/.36/sy;
        const dz=(at(x,z+.18)-at(x,z-.18))/.36/sy;
        for(const i of [0,4,8])a[k+i+1]+=dx*a[k+i]+dz*a[k+i+2];
        a[k+13]+=at(x,z)/sy;
      }
      m.instanceMatrix.needsUpdate=true;m.boundingSphere=null;
    }else{
      const p=m.geometry.attributes.position;
      for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+at(p.getX(i),p.getZ(i))/root.scale.y);
      p.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingSphere();
    }
  });
}
export function drapeShade(group,land){
  if(!land.active&&!group.userData.draped)return;
  group.userData.draped=land.active;
  group.updateMatrixWorld(true);
  const q=new T.Vector3();
  group.traverse(m=>{
    if(!m.userData.contact)return;
    const p=m.geometry.attributes.position,inv=m.matrixWorld.clone().invert();
    for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);
      q.y=land.at(q.x,q.z)+.009;
      q.applyMatrix4(inv);p.setXYZ(i,q.x,q.y,q.z);
    }
    p.needsUpdate=true;m.geometry.computeBoundingSphere();
  });
}


// Mark only tiles affected by new elevations. Include a one-sample collar
// on BOTH sides of each edge: normals there depend on the next tile.
export function gradeChanges(before,after){
  if(!before.active||!after.active)return ()=>before.active!==after.active;
  const dirty=new Uint8Array(64),a=before.grid,b=after.grid;
  for(let z=0;z<8;z++)for(let x=0;x<8;x++){
    const end=Math.min(side,64*(z+1)+1),right=Math.min(side,64*(x+1)+1);
    tile:for(let j=Math.max(0,z*64-1);j<=end;j++){
      const stop=j*stride+right;
      for(let k=j*stride+Math.max(0,x*64-1);k<=stop;k++){
        if(a[k]!==b[k]){dirty[z*8+x]=1;break tile}
      }
    }
  }
  return (x,z)=>x>=-edge&&z>=-edge&&x<edge&&z<edge&&!!dirty[(Math.floor(z/32)+4)*8+Math.floor(x/32)+4];
}

// Preserve the original coarse grass colours. Only the changed 32 m patches
// get a dense grid. Road surfaces share their exact vertices and normals.
export function conform(geometry,cx,cz,field){
  const p=geometry.attributes.position,n=geometry.attributes.normal;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i)+cx,z=p.getZ(i)+cz;
    p.setY(i,field.at(x,z));
    const dx=field.at(x-step,z)-field.at(x+step,z);
    const dz=field.at(x,z-step)-field.at(x,z+step);
    const scale=1/Math.hypot(dx,step*2,dz);
    n.setXYZ(i,dx*scale,step*2*scale,dz*scale);
  }
  p.needsUpdate=n.needsUpdate=true;geometry.computeBoundingSphere();
}
export function meadowGrid(parent,meadow){
  const base=meadow.geometry,original=base.index,paint=base.attributes.color;
  const outer=[],p=base.attributes.position;
  for(let i=0;i<original.count;i+=3){
    const a=original.getX(i),b=original.getX(i+1),c=original.getX(i+2);
    if([a,b,c].some(k=>Math.abs(p.getX(k))>edge||Math.abs(p.getZ(k))>edge))outer.push(a,b,c);
  }
  const border=new T.Uint32BufferAttribute(outer,1),tiles=new Map();
  const patch=(x,z,dense)=>{
    const n=dense?32/step:8;
    const g=new T.PlaneGeometry(32,32,n,n).rotateX(-Math.PI/2);
    const v=g.attributes.position,colour=new T.BufferAttribute(new Float32Array(v.count*3),3);
    for(let i=0;i<v.count;i++){
      const a=(x+v.getX(i)+512)/4,b=(z+v.getZ(i)+512)/4;
      const k=Math.floor(b)*257+Math.floor(a),u=a%1,l=b%1;
      for(let j=0;j<3;j++){
        const at=t=>paint.array[t*3+j];
        colour.array[3*i+j]=(1-l)*((1-u)*at(k)+u*at(k+1))+l*((1-u)*at(k+257)+u*at(k+258));
      }
    }
    g.setAttribute('color',colour);
    const mesh=new T.Mesh(g,meadow.material);
    mesh.position.set(x,0,z);mesh.receiveShadow=true;mesh.userData.dense=dense;
    parent.add(mesh);return mesh;
  };
  return (field,changed=()=>true)=>{
    if(base.index!==(field.active?border:original)){
      base.dispose();base.setIndex(field.active?border:original);
    }
    if(!field.active){
      for(const m of tiles.values()){m.removeFromParent();m.geometry.dispose()}
      tiles.clear();return;
    }
    for(let i=-4;i<4;i++)for(let j=-4;j<4;j++){
      const key=i+','+j,x=i*32+16,z=j*32+16;
      let m=tiles.get(key),dense=false;
      if(m&&!changed(x,z))continue;
      for(let u=-16;u<=16&&!dense;u+=step)for(let v=-16;v<=16;v+=step){
        if(field.at(x+u,z+v)!==0){dense=true;break}
      }
      if(!m||m.userData.dense!==dense){
        if(m){m.removeFromParent();m.geometry.dispose()}
        m=patch(x,z,dense);tiles.set(key,m);
      }
      if(dense)conform(m.geometry,x,z,field);
    }
  };
}

// A foundation is horizontal even when part of the plot reaches the bank.
// Only expose stone below the plinth where a supporting course is needed.
export function foundation(b,field){
  if(!field.active)return null;
  const y=field.base(b),{add,build}=parts(),tints=[0xb19778,0xbda888,0xc8ad8b,0x98846d];
  let used=false;
  const sides=b.r?Math.ceil(2*Math.PI*b.r/.48):4;
  for(let j=0;j<sides;j++){
    const a=j*2*Math.PI/sides,depth=b.r?b.r*Math.cos(Math.PI/sides):(j%2?b.w:b.d)/2;
    const span=b.r?2*b.r*Math.sin(Math.PI/sides):(j%2?b.d:b.w);
    const n=Math.ceil(span/.56),width=span/n,dx=Math.cos(a),dz=Math.sin(a);
    const local=(u,v)=>[u*dx+v*dz,-u*dz+v*dx];
    for(let i=0;i<n;i++){
      const x=(i+.5)*width-span/2;
      let drop=0;
      for(const u of [-.5,0,.5]){
        const p=world(b,...local(x+u*width,depth));
        drop=Math.max(drop,y-field.at(...p));
      }
      if(drop<.012)continue;
      const [u,v]=local(x,depth-.078);
      const rows=Math.ceil((drop+.06)/.228);
      add('box',0x796553,u,-rows*.114,v,width+.035,.228*rows,.182,0,a);
      for(let k=0;k<rows;k++)add('brick',tints[(j+3*i+k)%4],u,-.09-k*.228,v,width+.006,.225,.236,0,a);
      used=true;
    }
  }
  return used?build():null;
}
