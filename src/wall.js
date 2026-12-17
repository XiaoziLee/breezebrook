import * as T from 'three';
import { parts, shade, randomStream } from './parts.js';


const H=2.04;
const stone=['#c3b49f','#cbb99e','#c7b59d','#c1b19c','#afa293','#b5a490','#d0b99b','#cdbda8','#baab9b','#c6b69f'];
const base=['#a39882','#ab9e89','#b5a48f','#a89e8d','#bcaa8f'];
const trim=['#ead1b0','#ead9bb','#d9bd9e','#e6d2ac','#d9c9ae','#e4c7a5'];
const clay=['#9d5140','#b96549','#ad563d','#b95d41','#ae5d49','#c36a4a','#975344'];
const moss=['#7b893d','#879741','#687a39','#91a14c'];
const greens=['#397049','#487940','#578947','#729c46','#97b64d','#a5c653'];
const pick=(a,rng)=>a[Math.floor(rng()*a.length)];

// Lay out courses once in world space. Moving a cut only affects the stone it crosses.
function courses(limit,heights,seed,tiles=false) {
  const out=[];
  for(let i=1;i<heights.length;i++) {
    const rng=randomStream(seed+i*37973);
    const y0=heights[i-1],y1=heights[i];
    let a=-(i%2)*.18;
    while(a<limit) {
      const b=a+(tiles ? .29+rng()*.12 : .29+rng()*.42);
      const split=!tiles && y1-y0>.248 && rng()<.24;
      const mid=y0+(y1-y0)*(.42+.16*rng());
      for(let j=0;j<=Number(split);j++) {
        out.push({a,b,lo:j===1?mid:y0,hi:split && j===0?mid:y1,
          tint:pick(tiles?clay:i===1?base:stone,rng),
          depth:.481+.058*rng(), skew:rng()-.5, seed:Math.floor(rng()*2**32)});
      }
      a=b;
    }
  }
  return out;
}
export function createWall(wall,chunks) {
  const {line,h}=wall;
  const root=new T.Group(), batch=parts();
  // Give the first two additional courses to the jambs. Taller ramparts
  // still grow above the arch, keeping its crown in proportion to the road.
  const extra=Math.max(0,Math.round((h-2.26)/.278));
  const lift=chunks.some(c=>c.arches.length)?Math.min(2,extra):0;
  const spring=1.04+.278*lift;
  const rows=[0,.258,.536,.724,1.04];
  for(let i=1;i<=lift;i++)rows.push(1.04+.278*i);
  for(const row of [1.285,1.576,1.789,H])rows.push(row+.278*lift);
  for(let i=lift+1;i<=extra;i++)rows.push(H+i*.278);
  const top=rows.at(-1);
  const scale=h/(top+.23);
  const field=courses(line.len,rows,927);
  const coping=courses(line.len,[0,1],182,true);
  const cache=new Map();
  function frame(x){
    if(!cache.has(x))cache.set(x,line.frame(x));
    return cache.get(x);
  }
  function map(x,z){
    const {p,yaw}=frame(x);
    return [p[0]+Math.sin(yaw)*z,p[1]+Math.cos(yaw)*z];
  }
  function add(kind,tint,x,y,z,w,ht,d,rx=0,ry=0,rz=0){
    const width=kind==='stick'?ht:w;
    const n=(kind==='box'||kind==='brick')&&w>.84?Math.ceil(w/.5):1;
    for(let i=0;i<n;i++) {
      const u=x+((i+.5)/n-.5)*width;
      const [X,Z]=map(u,z);
      batch.add(kind,tint,X,y,Z,n===1?w:w/n+.024,ht,d,rx,ry+frame(u).yaw,rz);
    }
  }
  const block=(c,x,y,z,w,h,d,rz=0)=>add('brick',c,x,y,z,w,h,d,0,0,rz);
  const vertices=[], colors=[];
  const rgb=new T.Color();
  function face(a,b,c,d,tint,k=1) {
    for(const [x,y,z] of [a,b,c,a,c,d]){
      const [X,Z]=map(x,z);vertices.push(X,y,Z);
    }
    rgb.set(tint).multiplyScalar(k);
    for(let i=0;i<6;i++)colors.push(rgb.r,rgb.g,rgb.b);
  }
  // Front and back faces, with the longitudinal edge darkened like a mortar joint.
  function slab(points,z,tint,edges=[0,1,2,3]) {
    const f=points.map(v=>[...v,z]), b=points.map(v=>[...v,-z]);
    face(...f,tint); face(b[3],b[2],b[1],b[0],tint);
    for(const i of edges) {
      const k=(i+1)%4;
      face(f[k],f[i],b[i],b[k],tint,.86);
    }
  }

  // The arch extrados also cuts the horizontal masonry above the doorway.
  // Precompute a piecewise-linear upper boundary for the spandrel stones.
  let cuts=[], openings=[];
  const pierWidth=.16;
  function arch(a,b) {
    const rng=randomStream(811);
    const x=(a+b)/2, r=(b-a)/2, rise=Math.min(.68,.08+r*.96);
    const thick=pierWidth;
    const curve=(t,d=0)=>[x+(r+d)*Math.cos(t),spring+(rise+d)*Math.sin(t)];
    const n=2*Math.ceil(r*5)+3;
    const contour=[];
    for(let i=0;i<n;i++) {
      const u=i*Math.PI/n,v=(i+1)*Math.PI/n;
      const [x1,y1]=curve(u,thick),[x2,y2]=curve(v,thick);
      slab([[x1,y1],[x1,top],[x2,top],[x2,y2]],.209,'#99836c',[]);
      const key=i===(n-1)/2;
      const depth=key ? .376 : .321+rng()*.017;
      const tint=key?'#ffe2b3':pick(trim,rng);
      const footing=[curve(u),curve(u,thick),curve(v,thick),curve(v)];
      // Recessed joints and a narrow bevel around each individual voussoir.
      slab(footing,.29,'#ab9071',[1,3]);
      const trimAngle=.011/(r+thick);
      const front=[curve(u+trimAngle,.012),curve(u+trimAngle,thick-.01),
        curve(v-trimAngle,thick-.01),curve(v-trimAngle,.012)];
      for(const sign of [-1,1]) {
        const top=front.map(q=>[...q,sign*depth]);
        const back=footing.map(q=>[...q,sign*(depth-.016)]);
        const bottom=footing.map(q=>[...q,sign*.29]);
        face(...top,tint);
        for(let j=0;j<4;j++) {
          const k=(j+1)%4;
          face(top[j],top[k],back[k],back[j],tint,j===3? .82:1);
          if(j%2===1 || key)face(back[j],back[k],bottom[k],bottom[j],tint,.88);
        }
      }
      for(let j=0;j<4;j++) contour.push(curve(u+(v-u)*j/4,thick));
    }
    contour.push(curve(Math.PI,thick));
    cuts.push(contour.reverse());
  }
  function jamb(x,w) {
    const rng=randomStream(952);
    const sections=[0,.16,.22,.461,.681,.909];
    for(let i=1;i<=lift;i++)sections.push(.909+.278*i);
    sections.push(spring-.085,spring);
    for(let i=1;i<sections.length;i++) {
      const a=sections[i-1],b=sections[i];
      const edge=i===1||i===sections.length-1;
      block(edge?'#e5c8a4':pick(trim,rng),x,(a+b)/2,0,w*(edge?1:.94),
        b-a-.004,edge ? .765 : i===2||i===6 ? .71 : .659);
    }
    add('box','#bea486',x,spring/2,0,w,spring,.565);
  }
  // Raise the bottom of each cut stone to the outer arch, clipping against both
  // horizontal joints. Insert the actual crossing points to avoid notched edges.
  function fillStone(st,a,b,lo,hi) {
    const nearby=cuts.filter(c=>b>c[0][0] && a<c.at(-1)[0]);
    if(!nearby.length || hi<=spring) {
      block(st.tint,(a+b)/2,(lo+hi)/2,0,b-a,hi-lo,st.depth,st.skew*.024);
      return;
    }
    const samples=[[a,lo]];
    function segment(x0,y0,x1,y1) {
      if(x1<=a || x0>=b || x1-x0<1e-8)return;
      const left=Math.max(a,x0),right=Math.min(b,x1);
      const at=x=>y0+(x-x0)*(y1-y0)/(x1-x0);
      samples.push([left,Math.max(lo,at(left))]);
      const edges=y1>y0?[lo,hi]:[hi,lo];
      for(const h of edges) {
        if(h<=Math.min(y0,y1) || h>=Math.max(y0,y1))continue;
        const x=x0+(x1-x0)*(h-y0)/(y1-y0);
        if(x>left && x<right)samples.push([x,h]);
      }
      samples.push([right,Math.max(lo,at(right))]);
    }
    for(const c of nearby)for(let i=1;i<c.length;i++)segment(...c[i-1],...c[i]);
    samples.push([b,lo]);
    for(let i=1;i<samples.length;i++) {
      const [x0,y0]=samples[i-1],[x1,y1]=samples[i];
      if(x1-x0<1e-7 || Math.min(y0,y1)>=hi-1e-7)continue;
      const edges=[0,2];
      if(x0===a)edges.push(3);
      if(x1===b)edges.push(1);
      slab([[x0,Math.min(y0,hi)],[x1,Math.min(y1,hi)],[x1,hi],[x0,hi]],st.depth/2,st.tint,edges);
    }
  }
  function masonry(a,b) {
    for(const st of field) {
      const foot=st.hi<=spring && openings.length;
      const x0=Math.max(st.a,a), x1=Math.min(st.b,b);
      if(x1-x0<.043)continue;
      const rng=randomStream(st.seed);
      const lo=st.lo+.004+.004*rng(), hi=st.hi-.004-.004*rng();
      if(foot) {
        let from=x0;
        for(const [l,r] of openings){
          if(from>=r+pierWidth||x1<=l-pierWidth)continue;
          if(l-pierWidth-from>.043)fillStone(st,from+.005,l-pierWidth-.005,lo,hi);
          from=Math.max(from,r+pierWidth);
        }
        if(x1-from>.043)fillStone(st,from+.005,x1-.005,lo,hi);
        continue;
      }
      fillStone(st,x0+.005,x1-.005,lo,hi);
      if(st.lo>=.537 || x1-x0<.28 || rng()>.42)continue;
      for(let j=0;j<4;j++) {
        const x=x0+.095+rng()*(x1-x0-.19);
        add('bead',pick(moss,rng),x,lo+.016*rng(),st.depth*.50,
          .038+rng()*.058,.016+rng()*.021,.022,0,0,st.skew*.15);
      }
    }
  }
  function cap(a,b) {
    if(b-a<.04)return;
    const x=(a+b)*.5;
    block('#90735c',x,top+.018,0,b-a,.065,.59);
    block('#d7bd99',x,top+.045,0,b-a,.051,.615);
    for(const st of coping) {
      const l=Math.max(st.a,a),r=Math.min(st.b,b);
      if(r-l<.024)continue;
      const cx=(l+r)*.5;
      if(h>=3.18){
        if(Math.floor(st.a*1.52)%2===0)block('#d1bda0',cx,top+.28,0,r-l-.004,.49,.57);
      }else{
        for(const f of [-1,1])add('brick',st.tint,cx,top+.112+st.skew*.012,
           .182*f,r-l-.006,.082+st.skew*.008,.389,f*.286,0,st.skew*.041);
        add('stick',st.tint,cx,top+.161,0,.069,r-l-.003,.069,0,0,Math.PI*.5);
      }
    }
  }
  function post(a,b) {
    const x=(a+b)/2, w=b-a, rng=randomStream(6452);
    add('box','#9a846d',x,top/2,0,w*.93,top,.462);
    block('#bba384',x,.117,0,w,.233,.678);
    block('#d7c3a5',x,.258,0,w*.94,.057,.646);
    const n=Math.round((top-.44)/.264),step=(top-.44)/n;
    for(let i=0;i<n;i++)
      block(pick(trim,rng),x,.287+(i+.5)*step,0,w*(i%2 ? .852 : .90),step-.008,.583+rng()*.029);
    block('#bfa686',x,top-.138,0,w*.927,.063,.664);
    block('#e6d3b2',x,top-.031,0,w,.15,.715);
    block('#804737',x,top+.07,0,w,.059,.745);
    block('#b65a43',x,top+.16,0,w,.124,.779);
    block('#c46a4b',x,top+.244,0,w*.80,.061,.612);
  }
  function ivy(a,b,x,w,seed) {
    // Independent vines stay anchored even when the neighbouring strand is cut.
    const count=Math.ceil(w*6);
    for(let i=0;i<count;i++) {
      const rng=randomStream(seed*1813+i*61021);
      const ox=x+w*((i+.5)/count-.5);
      if(ox<a+.21 || ox>b-.21)continue;
      const len=Math.floor(4+(6+rng()*11)*(1-1.5*Math.abs((ox-x)/w)));
      const phase=rng()*6.28,flower=pick(['#fff2d4','#ed806d','#faab85','#f7b1a8'],rng);
      for(let j=-3;j<len;j++) {
        const y=top+(j<0? .204:.174-j*.084);
        const cx=ox+.05*Math.sin(phase+j*.652);
        const z=j<0 ? .34+j*.099 : .316+.087*Math.max(0,1-j*.28)+.018*rng();
        const t=Math.max(0,j/len);
        const size=(.079+.038*rng())*(1-t*.52);
        const side=j%2===0?1:-1;
        if(j>=1)add('box','#577139',cx,y,z-.022,.019,.142,.022,0,0,.31*Math.cos(phase+j*.652));
        add('bead',greens[Math.floor(rng()*3)],cx,y,z,size*.9,size,size*.59);
        for(const f of [side,-side]) {
          const shade=j<=2?2:1;
          add('leaf',greens[shade+Math.floor(rng()*4)],cx+f*size*.56,y+f*size*.16,
            z+.038,size*.66,size*1.07,size*.38,j<0?-1.22:-.26,rng()*.42,f*(.54+.53*rng()));
        }
        if(j>0 && j<len-1 && rng()<.115) {
          for(let q=0;q<5;q++) {
            const t=q*1.2566;
            add('bead',flower,cx+.04*Math.cos(t),y+.041*Math.sin(t),z+.09,.036,.038,.031);
          }
          add('bead','#f8b84c',cx,y,z+.112,.03,.028,.026);
        }
      }
    }
  }
  function fence(a,b){
    const n=Math.ceil((b-a)/1.28);
    for(let i=0;i<=n;i++){
      const x=a+i*(b-a)/n;
      block('#875335',x,h*.51,0,.155,h*1.02,.16);
      block('#c18758',x,h+.01,0,.195,.095,.19);
      if(i>0)for(const y of [.33,.78])
        block('#b1764b',x-(b-a)/n*.5,h*y,0,(b-a)/n+.035,.123,.10);
    }
  }
  for(const chunk of chunks){
    const {a,b,arches}=chunk;
    if(h<1.3){fence(a,b);continue}
    if(b-a<.68){post(a,b);continue}
    cuts=[];openings=arches;
    for(const pair of openings)arch(...pair);
    const left=a+Math.min(.46,(b-a)*.36,(arches[0]?.[0]??b)-a-pierWidth);
    const right=b-Math.min(.46,(b-a)*.36,b-(arches.at(-1)?.[1]??a)-pierWidth);
    post(a,left);post(right,b);masonry(left,right);cap(left,right);
    let from=left;
    function span(l,r) {
      if(r-l<.001)return;
      add('box','#988573',(l+r)/2,top/2,0,r-l,top,.428);
      for(let i=Math.floor(l/2.34);i<=Math.ceil(r/2.34);i++){
        ivy(l,r,i*2.34+.96+.27*Math.sin(i*31),.74+.47*Math.cos(i*7.2),i*371+249);
      }
      if(r-l>.39){
        const {p,yaw}=frame((l+r)*.5);
        shade(root,p[0],p[1],(r-l)*1.31,1.02,.49);
        root.children.at(-1)?.rotation.set(-Math.PI/2,yaw,0,'YXZ');
      }
    }
    for(const [l,r] of openings){
      span(from,l-pierWidth);
      jamb(l-pierWidth*.5,pierWidth);
      jamb(r+pierWidth*.5,pierWidth);
      from=r+pierWidth;
    }
    span(from,right);
  }
  if(vertices.length){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    m.receiveShadow=m.castShadow=true;root.add(m);
  }
  for(const m of batch.build().children.slice())root.add(m);
  root.scale.y=h<1.3?1:scale;
  root.userData.arches=chunks.reduce((s,c)=>s+c.arches.length,0);
  return root;
}
