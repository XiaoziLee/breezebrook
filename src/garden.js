import * as T from 'three';
import {parts,shade,randomStream,release} from './parts.js';
import {flatLand,conform,meadowGrid,gradeChanges} from './terrain.js';
import {stairways} from './stairs.js';
import {plant} from './orchard.js';
import {breeze} from './wind.js';
import {grain} from './finish.js';
import {spans,crossing} from './bridge.js';
import {clamp, TAU,edge} from './layout.js';
export function tree(o){
  const g=new T.Group(),{add,build}=parts();
  plant(g,add,o);
  g.add(build());
  return g;
}
const dim=32,px=704,ratio=px/dim;

function forest(){
  const {add,build}=parts(),rng=randomStream(981363),root=new T.Group();
  const base=new T.PlaneGeometry(1024,1024,256,256).rotateX(-Math.PI/2),p=base.attributes.position,colors=[];
  // Broad blends of sun-dried and damp grasses, independent of the 32 m tiles.
  const seeds=randomStream(293);
  const patches=Array.from({length:420},()=>[seeds()*416-208,seeds()*416-208,8+seeds()*26,seeds()-.55]);
  function terrain(x,z) {
    const t=Math.max(Math.abs(x),Math.abs(z));
    return clamp((t-140)/42,0,1)*(14+7*Math.sin(x*.091+z*.05)+6*Math.sin(z*.072-x*.057)+2*Math.cos(z*.25+x*.19));
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),y=terrain(x,z);
    p.setY(i,y);
    let blend=.56+.13*(seeds()-.5);
    for(const [xx,zz,r,amp] of patches){
      if(Math.abs(xx-x)>r||Math.abs(zz-z)>r)continue;
      blend+=amp*1.36*Math.max(0,1-((xx-x)**2+(zz-z)**2)/(r*r))**2;
    }
    const col=new T.Color(0x739e48).lerp(new T.Color(0xcdcf61),clamp(blend,0,1));
    col.lerp(new T.Color(0x508367),clamp(y*.042,0,.89));
    colors.push(col.r,col.g,col.b);
  }
  base.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  base.computeVertexNormals();
  const meadow=new T.Mesh(base,new T.MeshLambertMaterial({vertexColors:true}));
  meadow.receiveShadow=true;meadow.material.defines={MEADOW:1};
  root.add(meadow);root.userData.grade=meadowGrid(root,meadow);
  for(let i=0;i<1240;i++){
    const side=i%4;
    const a=rng()*337-168,b=(side%2?-1:1)*(134+rng()*39+5*(1+Math.sin(a*.082+side*7)));
    const x=side<2?a:b,z=side<2?b:a;
    const h=6.2+rng()*10,w=2.6+rng()*3.1,y=terrain(x,z)-.18;
    add('stick','#68513f',x,y+h*.32,z,.23,h*.83,.21);
    if(rng()<.42){
      for(let j=0;j<4;j++)add('pine',[0x2b6252,0x43765a,0x478960,0x70a75b][j],
        x,y+h*(.38+.147*j),z,w*(1-j*.184),h*.48,w*(1-j*.184),0,j);
    }else{
      for(let j=0;j<5;j++)
        add('bead',[0x396a46,0x498756,0x67984e,0x93af4a,0xa3b449][j],x+Math.sin(j*2.4)*w*.5,
          y+h*(.48+.083*j),z+Math.cos(j*2.4)*w*.5,w*.82,h*.247,w*.76,.04,j);
    }
  }
  // Thicker tree cover at the two stream banks just outside the field.
  for(const sign of [-1,1])for(let j=0;j<27;j++){
    const x=(sign<0?-79:-82)+Math.cos(2.4*j)*2.36*Math.sqrt(j);
    const z=sign*(138+Math.sin(2.4*j)*1.33*Math.sqrt(j)),h=7+rng()*6,r=2+rng()*2.2;
    add('stick',0x795645,x,h*.35,z,.26,h*.82,.26);
    for(let i=0;i<6;i++){
      const k=1-.08*i;
      add('ball',[0x2d634f,0x477d4e,0x5a894b,0x719e54,0x86ae53,0xa3b953][i],
        x+Math.cos(i*2.7)*r*.53*k,terrain(x,z)+h*(.42+.09*i),z+Math.sin(i*2.7)*r*.53*k,
        r*k,r*k*1.05,r*k,.19,i);
    }
  }
  root.add(build());return root;
}
function grass() {
  const random=randomStream(1171),v=[],norm=[],rgb=[],roots=[];
  for(let i=0;i<18500;i++){
    const x=(random()-.5)*dim,z=(random()-.5)*dim;
    const density=.66+.16*Math.cos(3.24*x+2.7*z)+.18*Math.sin(x-3*z);
    if(random()>density)continue;
    const from=v.length/3;
    const h=(.041+random()*.1)*density*1.23;
    const c=new T.Color('#799742').lerp(new T.Color('#ebdd69'),.82*random());
    for(let j=0;j<4;j++) {
      const a=random()*TAU,dx=Math.cos(a),dz=Math.sin(a);
      const w=(.083+random()*.072)*h,k=random()*.143;
      const u=x+k*dx,r=z+k*dz,l=h*(.53+random()*.72);
      v.push(u+w*dz,.003,r-w*dx,u-w*dz,.003,r+w*dx,u+l*(dx*.65+.24),l,r+l*dz*.66);
      for (const f of [.9,.99,1.38]){rgb.push(c.r*f,c.g*f,c.b*f);norm.push(.32*dx,.92,.32*dz)}
    }
    roots.push([Math.floor((z+dim/2)*ratio)*px+Math.floor((x+dim/2)*ratio),from]);
  }
  const g=new T.BufferGeometry();
  for(const [n,attr] of [['position',v],['normal',norm],['color',rgb]])g.setAttribute(n,new T.Float32BufferAttribute(attr,3));
  const alt=new T.BufferAttribute(new Float32Array(v.length/3),1);
  g.setAttribute('altitude',alt);
  const ix=new T.Uint32BufferAttribute(new Uint32Array(v.length/3),1);
  ix.setUsage(T.DynamicDrawUsage);g.setIndex(ix);
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  // Fade the blade tips into the turf before a patch is recycled.
  const centre={value:new T.Vector2()},limit={value:22};
  mesh.material.defines={BLADES:1};
  mesh.material.onBeforeCompile=shader=>{
    breeze(shader);
    Object.assign(shader.uniforms,{grassCentre:centre,grassLimit:limit});
    shader.vertexShader='attribute float altitude; uniform vec2 grassCentre; uniform float grassLimit;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nfloat r=length((modelMatrix*vec4(position,1.)).xz-grassCentre);\nfloat fade=smoothstep(grassLimit*.45,grassLimit,r);transformed.y=altitude+transformed.y*(1.-fade)-.009*fade;');
  };
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  const bare=new Uint8Array(roots.length);
  const raise=field=>{
    const p=g.attributes.position,x=mesh.position.x,z=mesh.position.z;
    bare.fill(0);
    if(!field.active){alt.array.fill(0);alt.needsUpdate=true;return}
    for(let j=0;j<roots.length;j++){
      const from=roots[j][1],u=x+p.getX(from),v=z+p.getZ(from);
      const h=field.at(u,v);
      // Do not seed blades on near-vertical rock faces.
      const dx=field.at(u+.16,v)-h,dz=field.at(u,v+.16)-h;
      if(dx*dx+dz*dz>.034){bare[j]=1;continue}
      for(let i=from;i<from+12;i+=3){
        const base=i===from?h:field.at(x+p.getX(i),z+p.getZ(i));
        alt.setX(i,base);alt.setX(i+1,base);alt.setX(i+2,base);
      }
    }
    alt.needsUpdate=true;
  };
  const mow=data=>{
    let k=0;
    for(let j=0;j<roots.length;j++){
      const [pixel,from]=roots[j];
      if(bare[j]||data&&data[pixel*4+3]>38)continue;
      for(let t=0;t<12;t++)ix.array[k++]=from+t;
    }
    g.setDrawRange(0,k);ix.needsUpdate=true;
  };
  return {mesh,mow,raise,centre,limit};
}
function stroke(ctx,line,w,color){
  ctx.strokeStyle=ctx.fillStyle=color;
  ctx.lineWidth=w;
  ctx.beginPath();
  if(line.xy.length===1){ctx.arc(...line.xy[0],w*.5,0,TAU);ctx.fill();return}
  ctx.moveTo(...line.xy[0]);for(const p of line.xy)ctx.lineTo(...p);
  ctx.stroke();
}
// The stones repeat on a fixed world-space lattice, including across the
// seam between two canvas tiles. The broad edge course sits under all paths.
let setts;
function cobbles(ctx){
  if(!setts){
    const rng=randomStream(29177),unit=104;
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=4*unit;
    const c=canvas.getContext('2d');
    c.fillStyle='#938374';c.fillRect(0,0,canvas.width,canvas.height);
    const tints=['#c7b8a2','#b9a99c','#c9b598','#c8b8aa','#b2a595','#d2c3a7','#d1bead'];
    const h=unit/4;
    for(let row=0;row<16;row++){
      const n=row%3?10:11,w=canvas.width/n,shift=row%2?w*.5:0;
      for(let i=0;i<n;i++){
        const tint=tints[Math.floor(rng()*tints.length)];
        const skew=(rng()-.5)*.051;
        for(const copy of [0,-canvas.width]){
          const x=shift+(i+.5)*w+copy;
          if(x< -w)continue;
          c.save();c.translate(x,(row+.5)*h);c.rotate(skew);
          for(const [a,b,col] of [[0,.7,'#786456'],[-.3,-.7,'#e6d8bc'],[.2,1,tint]]){
            c.fillStyle=col;c.beginPath();c.roundRect(-w/2+.86+a,-h/2+.83+b,w-1.67,h-1.63,3.42);c.fill();
          }
          c.restore();
        }
      }
    }
    setts=ctx.createPattern(canvas,'repeat');
    setts.setTransform(new DOMMatrix().scale(1/unit));
  }
  return setts;
}
function layer(){
  const c=document.createElement('canvas');c.width=c.height=px;
  const ctx=c.getContext('2d',{willReadFrequently:true});
  ctx.lineCap=ctx.lineJoin='round';
  ctx.scale(ratio,ratio);ctx.translate(dim/2,dim/2);return ctx;
}
function flower(add,x,z,c,rng){
  const tone=[0xfffbe4,0xe8644e,0xffbe32,0xb190e4,0xff9fbc][c];
  const h=.17+rng()*.216;
  add('leaf',0x6b942e,x,h*.51,z,.017,h*.59,.016);
  add('leaf',0x8fa935,x+.037,h*.36,z,.046,h*.43,.029,0,0,-.54);
  if(c===3){
    for(let j=0;j<4;j++)add('bead',j%2?0x9e7bd3:0xcfaffe,x-.012*j,h+.049*j,z,.049-j*.006,.055,.046-j*.006);
  }else{
    for(let j=0;j<5;j++){
      const a=j*1.2566;
      add('leaf',tone,x+.046*Math.cos(a),h,z+.046*Math.sin(a),.059,.034,.041,0,-a,.24);
    }
    add('bead',0xf8b84c,x,h+.019,z,.039,.026,.038);
  }
}
export function landscape() {
  const root=new T.Group(), tiles=new Map(), lawns=new Map();
  const background=grain(forest());root.add(background);
  let trim,flowers,flowerKey,bridges=new T.Group(),stairs=new T.Group(),field=flatLand;
  root.add(bridges,stairs);
  const roadMesh=()=>new T.PlaneGeometry(dim,dim,field.active?64:1,field.active?64:1).rotateX(-Math.PI/2);
  function grade(next){
    if(field===next)return;
    const change=field.active!==next.active;
    const changed=gradeChanges(field,next);
    field=next;
    background.userData.grade(field,changed);
    for(const {mesh} of tiles.values()){
      if(!change&&!changed(mesh.position.x,mesh.position.z))continue;
      if(change){mesh.geometry.dispose();mesh.geometry=roadMesh()}
      conform(mesh.geometry,mesh.position.x,mesh.position.z,field);
    }
    for(const lawn of lawns.values())if(changed(lawn.mesh.position.x,lawn.mesh.position.z))lawn.dirty=true;
  }
  // Rasterize only 32 m tiles touched by a brush. The rest of the meadow is
  // the continuous vertex-coloured terrain, including at the overview scale.
  function endUnderTrees(p){
    // Continue water beyond a border before its rounded stroke end.
    if(p.kind!=='water'||p.points.length<2)return p.line;
    const xy=p.line.xy.slice();
    for(const sign of [-1,1]){
      const a=sign<0?xy[0]:xy.at(-1);
      const b=a.map(v=>Math.abs(v)===edge?v+Math.sign(v)*12:v);
      if(sign<0)xy.unshift(b);else xy.push(b);
    }
    return {xy};
  }
  function prepare(paths,water){
    const jobs=new Map();
    for(const p of [...paths,...water]){
      const touched=new Set();
      for(const [x,z] of endUnderTrees(p).xy){
        const r=p.w/2+.32;
        for(let i=Math.floor((x-r)/dim);i<=Math.floor((x+r)/dim);i++)
          for(let j=Math.floor((z-r)/dim);j<=Math.floor((z+r)/dim);j++){
            const key=i+','+j;
            if(touched.has(key))continue;
            touched.add(key);
            if(!jobs.has(key))jobs.set(key,{x:(i+.5)*dim,z:(j+.5)*dim,items:[]});
            jobs.get(key).items.push(p);
          }
      }
    }
    for(const [key,tile] of tiles)if(!jobs.has(key)){
      release(tile.mesh);tile.tex.dispose();tiles.delete(key);
      lawns.get(key)?.mow(null);
    }
    const canvasList=[];
    for(const [key,j] of jobs){
      if(!tiles.has(key)){
        const ctx=layer();
        ctx.translate(-j.x,-j.z);
        const tex=new T.CanvasTexture(ctx.canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
        const mesh=new T.Mesh(roadMesh(),
          new T.MeshLambertMaterial({map:tex,alphaTest:.17,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3}));
        mesh.material.defines={GROUND_INK:1};mesh.position.set(j.x,.012,j.z);mesh.receiveShadow=true;root.add(grain(mesh));
        if(field.active)conform(mesh.geometry,j.x,j.z,field);
        tiles.set(key,{mesh,tex,ctx});
      }
      const tile=tiles.get(key);
      const sig=JSON.stringify(j.items.map(p=>[p.id,p.kind,p.w,p.style,p.points]));
      if(tile.sig===sig)continue;
      tile.sig=sig;tile.tex.needsUpdate=true;
      const ctx=tile.ctx;
      ctx.clearRect(j.x-16,j.z-16,dim,dim);
      for(const [offset,c] of [[.115,'#a9a657'],[.016,'#b99769'],[-.127,'#d5ab75'],[-.28,'#e1bc89']])
        for(const p of j.items)if(p.kind==='path')stroke(ctx,p.line,Math.max(.18,p.w+offset),c);
      for(const p of j.items)if(p.kind==='path'&&p.style)stroke(ctx,p.line,p.w,cobbles(ctx));
      for(const [offset,c] of [[.26,'#8b9e4b'],[.146,'#b7b867'],[.055,'#dfc887'],[0,'#86c9ae'],[-.29,'#5bafaa'],[-.72,'#479c9f'],[-1.4,'#378895']])
        for(const p of j.items)if(p.kind==='water'&&p.w+offset>.1)stroke(ctx,endUnderTrees(p),p.w+offset,c);
      tile.mask=null;
      if(lawns.has(key))lawns.get(key).dirty=true;
      canvasList.push(tile);
    }
    return canvasList;
  }
  function focus(x,z,h,fast){
    const active=new Set();
    const reach=h<=56?Math.min(32,h*1.08+7):0;
    if(reach>0)for(let i=Math.floor((x-reach)/dim);i<=Math.floor((x+reach)/dim);i++)
      for(let j=Math.floor((z-reach)/dim);j<=Math.floor((z+reach)/dim);j++)active.add(i+','+j);
    for(const [key,lawn] of lawns)lawn.mesh.visible=active.has(key)&&!fast;
    if(fast)return;
    for(const key of active){
      const [i,j]=key.split(',').map(Number);
      if(!lawns.has(key)){
        let lawn;
        for(const [old,spare] of lawns)if(!active.has(old)){lawns.delete(old);lawn=spare;break}
        if(!lawn){lawn=grass();root.add(lawn.mesh)}
        lawn.mesh.position.set((i+.5)*dim,0,(j+.5)*dim);
        lawn.mesh.visible=true;lawn.dirty=true;lawns.set(key,lawn);
      }
      const lawn=lawns.get(key);
      lawn.centre.value.set(x,z);lawn.limit.value=reach;
      if(lawn.dirty){
        const t=tiles.get(key);
        if(t&&!t.mask)t.mask=t.ctx.getImageData(0,0,px,px).data;
        if(field.active||lawn.raised)lawn.raise(field);
        lawn.raised=field.active;lawn.mow(t?.mask);lawn.dirty=false;
      }
    }
  }
  function redraw(lines,fast) {
    const water=lines.filter(o=>o.kind==='water'),paths=lines.filter(o=>o.kind==='path');
    const stones=parts(),build=stones.build;
    const lift=fn=>(name,c,x,y,z,...args)=>fn(name,c,x,y+field.at(x,z),z,...args);
    const add=lift(stones.add);
    if(!fast){
      release(stairs);stairs=stairways(paths,field);root.add(stairs);
    }else stairs.visible=false;
    // Keep reeds, flowers and the previous bridge visible during the stroke.
    // The bridge is regenerated when the path or stream changes, including
    // while dragging an endpoint.
    const bridgesByPath=new Map();
    const key=JSON.stringify([...water,...paths].map(p=>[p.id,p.kind,p.w,p.points]));
    if(bridges.userData.key!==key){
      release(bridges);bridges=new T.Group();bridges.userData.key=key;root.add(bridges);
      for(const p of paths){
        const sections=spans(p,water);bridgesByPath.set(p.id,sections);
        for(const interval of sections)bridges.add(crossing(p,interval));
      }
      bridges.userData.spans=bridgesByPath;
    }
    // A fast drag and its final high-quality render must never reuse the
    // temporary, untextured tile.
    if(!fast)for(const t of tiles.values())if(t.preview)t.sig=null;
    const dirty=prepare(paths,water);
    for(const tile of dirty)tile.preview=fast;
    const beds=lines.filter(o=>o.kind==='flowers');
    const flowerSig=JSON.stringify(beds.map(p=>[p.id,p.c,p.w,p.points]));
    if(fast&&flowerSig===flowerKey)return;
    flowerKey=flowerSig;
    if(trim&&!fast){release(trim);trim=null}
    const dot=(x,z,rx,rz,a,c)=>{
      const tile=tiles.get(Math.floor(x/dim)+','+Math.floor(z/dim));
      if(!tile||!dirty.includes(tile))return;
      const ctx=tile.ctx;ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,z,rx,rz,a,0,TAU);ctx.fill();
    };
    if(!fast){
      const paving=paths.filter(p=>p.style);
      const flights=new Map(stairs.children.map(m=>[m.userData.path,m.userData.steps]));
      for(const p of paths){
        if(p.style)continue;
        const rng=randomStream(p.id*631);
        for(let s=0;s<=p.line.len;s+=.209){
          const {p:[x,z],yaw}=p.line.frame(s),dx=Math.sin(yaw),dz=Math.cos(yaw);
          if(bridges.userData.spans.get(p.id)?.some(({a,b})=>s>=a&&s<=b))continue;
          for(let j=0;j<8;j++){
            const t=(rng()-.5)*p.w;
            if(paving.some(r=>r.line.within([x+dx*t,z+dz*t],r.w/2)))continue;
            dot(x+dx*t,z+dz*t,.008+rng()*.051,.009+rng()*.029,yaw,['#99764e51','#ffe3bd80','#ffffee54'][j%3]);
          }
          // Loose rocks can pierce a horizontal tread, particularly where
          // two streets meet below a gate.
          if(flights.get(p.id)?.some(step=>s>step.s-.25&&s<step.t+.25))continue;
          for(const f of [-1,1])if(rng()<.38){
            const u=f*(p.w/2-.037+rng()*.13);
            if(paths.some(r=>r!==p&&r.line.within([x+dx*u,z+dz*u],r.w/2+.12)))continue;
            add('rock',0xd7b27a,x+dx*u,.015,z+dz*u,.084,.046,.066,0,rng()*3);
          }
          if(rng()<.38){
            const t=(rng()-.5)*(p.w-.34);
            if(paths.some(r=>p!==r&&r.line.within([x+dx*t,z+dz*t],r.w/2+.19)))continue;
            add('rock',rng()>.5?0xeaca98:0xcda572,x+t*dx,.002,z+t*dz,.156,.032,.21,0,yaw+.3);
          }
        }
      }
      for(const p of water){
        const rng=randomStream(p.id*1297+243);
        const edgeWidth=p.w*.5;
        function shore(x,z,dx,dz,yaw,cap=false,lotus=false){
          const offset=edgeWidth+.036;
          const xx=x+dx*offset,zz=z+dz*offset;
          const point=[xx,zz];
          // A bank offset from one segment may lie inside a tighter bend
          // upstream, or inside another pond. Only dress the outer contour.
          if(paths.some(r=>r.line.within(point,r.w/2+.3))||
            water.some(r=>r.line.within(point,r.w/2-(r===p?.025:0))))return;
          if(cap&&rng()<.53){
            const scale=.032+rng()*.065;
            add('rock',rng()>.5?0xada88d:0xd6c399,xx-dx*.056,.019,zz-dz*.056,scale,.49*scale,scale*.79,.15,yaw);
          }
          if(rng()<.32){
            const size=.088+rng()*.18;
            add('rock',rng()<.5?0x97947a:0xb6ac86,xx,.018,zz,size,.76*size,size*1.21,0,rng()*TAU);
            for(let i=0;i<7;i++){
              const h=.123+rng()*.337,a=yaw+rng()*2.9;
              add('leaf',[0x90a63b,0x547544,0xadbb43][i%3],xx+(rng()-.5)*.27,h*.71,zz+(rng()-.5)*.23,
                .026,h*.86,.03,.12+rng()*.44,a,(i-3)*.21);
            }
            if(rng()<.34){
              const h=.41+rng()*.32;
              add('stick',0x628042,xx,h*.48,zz,.013,h,.013);
              add('stick',0x8b4e30,xx,h,zz,.037,.148,.037);
              add('bead',0xe1ae63,xx,h+.078,zz,.018,.036,.018);
            }
          }
          if(lotus||rng()<.045){
            for(let i=0;i<3;i++){
              const x1=xx-dx*.51+.63*rng()-.315,z1=zz-dz*.51+.62*rng()-.31;
              if(!p.line.within([x1,z1],p.w*.5-.16))continue;
              const radius=.102+rng()*.112;
              add('disc',[0x427957,0x96b957,0x5c9354][i],x1,.031+i*.009,z1,radius,.014,radius*.9,0,rng()*TAU);
              if(i===2){
                for(let j=0;j<11;j++){
                  const a=j*2.4;
                  const r=j>6?.041:.073;
                  add('leaf',j>6?0xffefd9:0xffadc3,x1+r*Math.sin(a),j>6?.136:.098,z1+r*Math.cos(a),.046,.093,.035,j>6?.52:1.16,a);
                }
                add('bead',0xf6bc47,x1,.171,z1,.043,.03,.043);
              }
            }
          }
        }
        for(let s=0;s<=p.line.len+.1;s+=.17){
          const {p:[x,z],yaw}=p.line.frame(s),dx=Math.sin(yaw),dz=Math.cos(yaw);
          for(let i=0;i<6;i++){
            const a=rng()*TAU,r=rng()*p.w*.455;
            dot(x+Math.cos(a)*r,z+Math.sin(a)*r,.052+rng()*.18,.015+rng()*.016,.17,i%2?'#c2f8e689':'#6fcfc575');
          }
          if(p.line.len>0)for(const f of [-1,1])shore(x,z,f*dx,f*dz,yaw);
        }
        // The painted stroke has round caps. For a single click these two
        // half circles make the complete shoreline of a freestanding pond.
        if(!p.line.closed)for(const end of [0,1]){
          const {p:[x,z],yaw}=p.line.frame(end*p.line.len);
          if(p.line.len>0&&(Math.abs(x)===edge||Math.abs(z)===edge))continue;
          const n=Math.ceil(edgeWidth*Math.PI/.184);
          for(let i=0;i<n;i++){
            const a=(end?0:Math.PI)-yaw+Math.PI*((i+.5)/n-.5);
            const lotus=p.line.len===0&&p.w>=1.6&&i===Math.floor(.34*n)&&end===1;
            shore(x,z,Math.cos(a),Math.sin(a),-a,true,lotus);
          }
        }
      }
    }
    if(!fast){trim=grain(build());root.add(trim)}
    if(flowers){release(flowers);flowers=null}
    if(!beds.length)return;
    const bloom=parts(),bases={};
    let anchor;
    const sprout=lift((type,...args)=>{
      (bases[type]??=[]).push(...anchor);
      bloom.add(type,...args);
    });
    for(const p of beds){
      const rng=randomStream(417+p.id*33);
      const n=Math.min(1400,Math.ceil((p.line.len+p.w)*p.w*(fast?4:11)));
      for(let i=0;i<n;i++){
        const [x,z]=p.line.at(p.line.len*rng()),a=rng()*TAU,d=p.w*.5*Math.sqrt(rng());
        const xx=x+d*Math.cos(a),zz=z+d*Math.sin(a);
        if(!fast&&[...water,...paths].some(q=>q.line.within([xx,zz],q.w/2+.066)))continue;
        anchor=[xx,field.at(xx,zz),zz];
        flower(sprout,xx,zz,p.c,rng);
      }
    }
    flowers=grain(bloom.build());
    for(const m of flowers.children){
      m.geometry.setAttribute('flowerBase',new T.InstancedBufferAttribute(new Float32Array(bases[m.name]),3));
      m.material.defines={WIND:1,BLOOMS:1};
    }
    root.add(flowers);
  }
  return {root,redraw,focus,background,tiles,lawns,grade,get field(){return field},get stairs(){return stairs},get bridges(){return bridges}};
}
