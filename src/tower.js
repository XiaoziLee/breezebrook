import * as T from 'three';
import {parts, randomStream} from './parts.js';
import {roofs} from './cottage.js';
import {floorTop,TAU} from './layout.js';
import {outline,towerWidth,fitsTowerOpening} from './joins.js';
import {spire} from './spire.js';
import {spireMask} from './roof-space.js';
import {mitreCuts} from './mitre.js';

// Mortar cylinder, staggered radial stones, narrow arched openings and a
// shingled spire. Rows are counted at each circumference, not texture-mapped.
export function createTower(o,{blocked,bearing=0,contact=[]}){
  const {add,build}=parts(),rng=randomStream(1189),R=o.r,H=floorTop(o);
  const layer=new T.Group(),clay=roofs[o.c];
  const stone=[0xdcc6a6,0xdbbfa5,0xe1d0b4,0xcab59c,0xd8c8b1,0xe1c7ab,0xeeceac];
  const peers=contact.filter(b=>b.kind==='tower');
  const centres=peers.map(b=>{
    const dx=b.x-o.x,dz=b.z-o.z,c=Math.cos(o.angle),s=Math.sin(o.angle);
    return {x:dx*c-dz*s,z:dz*c+dx*s,r:b.r,top:floorTop(b)+(b.base||0)-(o.base||0),id:b.id};
  });
  // Two coincident drums otherwise flicker over their entire height.
  const hiddenShaft=centres.filter(t=>Math.hypot(t.x,t.z)<.001&&Math.abs(t.r-R)<.001&&(t.top>H+.001||Math.abs(t.top-H)<.001&&t.id<o.id));
  if(hiddenShaft.length&&peers.some(b=>hiddenShaft.some(h=>h.id===b.id)&&b.f===o.f&&b.style===o.style&&b.roof===o.roof)){
    layer.userData.bearing=bearing;return layer;
  }
  function radial(kind,c,a,d,y,w,h,z,tilt=0,around=0){
    add(kind,c,Math.sin(a)*d,y,Math.cos(a)*d,w,h,z,tilt,a,around);
  }
  function drum(rt,rb,h,y,color,n=40){
    const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),new T.MeshLambertMaterial({color}));
    m.castShadow=m.receiveShadow=true;m.position.y=y;layer.add(m);
  }
  const n=Math.max(12,Math.round(R*TAU/.57)),m=o.f*8;
  if(!hiddenShaft.length){
  drum(R-.02,R-.02,H,H/2,0x99856e);
  for(let row=0;row<m;row++){
    const base=row===0||row===m-1;
    const r=R+(base? .054:0);
    for(let k=0;k<n;k++){
      const a=(k+(row%2)*.5)*TAU/n;
      radial('brick',stone[Math.floor(7*rng())],a,r-.066,(row+.5)*H/m,
        2*Math.tan(Math.PI/n)*r-.003,H/m-.008,base? .217:.16+rng()*.026);
    }
  }
  for(let i=0;i<=o.f;i++){
    drum(R+.055,R+.067,.08,Math.max(.08,i*2.23-.08),0xb79673);
    drum(R+.073,R+.063,.045,Math.max(.14,i*2.23-.031),0xeedbb9);
    if(i===o.f)break;
    const count=Math.max(3,Math.floor(TAU*R/1.87));
    for(let j=0;j<count;j++){
      const a=bearing+j*TAU/count;
      const door=i===0&&j===0;
      const top=i*2.23+(door?1.41:1.51),bottom=i*2.23+(door?0:.79);
      const w=towerWidth(R,door);
      if(!fitsTowerOpening(R,a,blocked,w,bottom))continue;
      const panel=(color,x,y,ww,h,d,depth,rz=0)=>{
        const rad=R+depth;
        add('brick',color,rad*Math.sin(a)+x*Math.cos(a),y,rad*Math.cos(a)-x*Math.sin(a),ww,h,d,0,a,rz);
      };
      const tint=door?0x603d2e:0x3a525a;
      panel(tint,0,(top+bottom)/2,w,top-bottom,.109,.066);
      radial('disc',tint,a,R+.067,top,w*.5,.094,w*.5,Math.PI/2);
      for(let k=0;k<7;k++){
        const t=(k-3)*Math.PI/7;
        panel(0xffdfb7,(w*.5+.058)*Math.sin(t),top+(w*.5+.058)*Math.cos(t),
          (w+.11)*.215,.125,.168,.095,-t);
      }
      for(const f of [-1,1]) panel(0xefd4ac,f*(w+.094)/2,(bottom+top)/2,.11,top-bottom,.178,.084);
      panel(0xd1ad81,0,bottom,w+.36,.108,.272,.104);
      if(door){
        for(let k=-2;k<=2;k++)panel(k%2?0x9c5d36:0x925533,k*w/5,top/2,w/5-.01,top-.045,.044,.129);
        for(const y of [.22,top-.09])panel(0x533732,0,y,w,.064,.032,.163);
        panel(0xffca66,w*.27,.81,.061,.062,.05,.174);
      } else{
        panel(0xf0d6ab,0,top-.29,.033,top-bottom+.12,.06,.121);
        panel(0xf0d6ab,0,top-.12,w,.04,.066,.115);
      }
    }
  }
  }
  const buried=centres.some(t=>t.top>H+.25&&Math.hypot(t.x,t.z)+R+.19<t.r+.025);
  if(buried){layer.add(build());layer.userData.bearing=bearing;return layer}
  drum(R+.178,R+.065,.24,H+.07,0xd9bd9e);
  let y=H+.19;
  if(o.style){
    drum(R+.18,R+.207,.14,y,0xfce5c1);
    drum(R-.047,R-.063,.02,y+.08,0x906653);
    for(let i=0;i<n;i+=2){
      const a=i*TAU/n;
      if(![-.54,0,.54].some(t=>[R-.16,R+.16].some(r=>blocked(r*Math.sin(a+t*TAU/n),r*Math.cos(a+t*TAU/n),y+.12))))
        radial('brick',0xefd1a9,a,R,y+.294,TAU*R/n,.51,.355);
    }
    y+=.54;
  }else{
    const {h,radius:radiusAt}=spire(o);
    const layers=Math.ceil(Math.hypot(R+.26,h)/.261);
    const off=y;
    const pos=[],clr=[],rgb=new T.Color();
    function p(a,r,y){return [r*Math.sin(a),y,r*Math.cos(a)]}
    function quad(a,b,c,d,color,dim=1){
      rgb.set(color).multiplyScalar(dim);
      pos.push(...a,...b,...c,...a,...c,...d);
      for(let j=0;j<6;j++)clr.push(rgb.r,rgb.g,rgb.b);
    }
    for(let j=0;j<layers;j++){
      const r=radiusAt(j/layers),r1=radiusAt((j+1)/layers),n=Math.max(8,Math.floor(r*TAU/.304));
      const y0=off+h*j/layers,y1=y0+h/layers;
      // One closed shingle shell. A continuous inner liner replaces a
      // separate capped cylinder per row, so cut faces have no stray disks.
      for(let k=0;k<48;k++){
        const a=TAU*k/48,b=TAU*(k+1)/48;
        quad(p(a,r,y0),p(b,r,y0),p(b,r1,y1),p(a,r1,y1),clay[2],.52);
        if(j===0)quad(p(b,r,y0),p(a,r,y0),p(a,R-.053,y0),p(b,R-.053,y0),0x694734);
      }
      for(let k=0;k<n;k++){
        const a=TAU*(k+.5*(j%2))/n;
        const shade=clay[Math.floor(rng()*clay.length)];
        const lip=(t,under)=>{
          const u=2*t-1,edge=u*u;
          const az=a+TAU*(.5+u*(.492-.033*edge))/n;
          return p(az,r+(under?-.015:.077)-edge*.018,y0+(under?-.009:-.048)+.043*edge*edge);
        };
        const head=t=>p(a+TAU*(.012+t*.976)/n,r1+.015,y1+.004);
        for(let part=0;part<4;part++){
          const s=part/4,t=(part+1)/4,A=lip(s),B=lip(t);
          quad(A,B,head(t),head(s),shade,part===0||part===3?.92:1);
          quad(B,A,lip(s,true),lip(t,true),shade,.47);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(clr,3));geo.computeVertexNormals();
    const cut=mitreCuts([],0);
    cut.select(spireMask(o,contact,outline));
    if(cut.filter('spire',geo,new T.Matrix4(),0xffffff)){
      const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      m.name='spire';m.receiveShadow=m.castShadow=true;layer.add(m);
    }else{
      geo.dispose();cut.append(layer);
      const m=layer.getObjectByName('spire');
      if(m)m.material.side=T.DoubleSide;
    }
    y+=h;
  }
  const offset=o.style?R-.03:0;
  if(!blocked(offset,0,y-.04)&&!blocked(offset+.85,0,y+.38)){
    add('stick',0x6b432a,offset,y+.33,0,.028,1.03,.028);
    add('ball',0xefab4e,offset,y+.85,0,.078,.08,.078);
    add('ball',0xd29247,offset,y+.01,0,.13,.165,.13);
    const flag=[],uv=[];
    for(let i=0;i<=16;i++){
      const u=i/16,z=Math.sin(u*7)*.076,yy=y+.563+.058*Math.sin(u*4);
      for(const f of [-1,1]){flag.push(offset+u*.92,yy+f*.178*(1-u*.98),z);uv.push(u,.5+.5*f)}
    }
    const idx=[];
    for(let i=0;i<32;i+=2)idx.push(i,i+2,i+1,i+1,i+2,i+3);
    const fg=new T.BufferGeometry().setIndex(idx);
    fg.setAttribute('position',new T.Float32BufferAttribute(flag,3));fg.computeVertexNormals();
    fg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    const pennant=new T.Mesh(fg,new T.MeshLambertMaterial({side:T.DoubleSide,color:o.c===0?0x3e9293:0xdc5639}));
    pennant.name='pennant';layer.add(pennant);
  }
  layer.add(build());
  layer.userData.bearing=bearing;
  return layer;
}
