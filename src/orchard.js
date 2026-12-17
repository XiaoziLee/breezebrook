import * as T from 'three';
import { randomStream, shade } from './parts.js';

const tau=2*Math.PI;
const rand=randomStream;
function foliage() {
  const verts=[],rgb=[],norms=[],indices=[];
  function leaf(x,y,z,size,angle,tilt,normal,c) {
    const k=verts.length/3, u=Math.cos(angle)*size,v=Math.sin(angle)*size,h=tilt*size;
    // A raised midrib and two folded margins catch light independently.
    const wide=.535+.103*Math.sin(angle*3.1),twist=size*.18*Math.cos(angle);
    for(const [a,b,r,t] of [[-1,0,0,.67],[-.38,1,.012,.89],[.41,.73,.01,1.08],
        [1,0,-.13,1.23],[.41,-.73,.01,.91],[-.38,-1,.012,.78],[.08,0,.17,1.13]]){
      verts.push(x+u*a-v*b*wide,y+h*a+size*r+b*twist,z+v*a+u*b*wide);
      rgb.push(c.r*t,c.g*t,c.b*t);
      norms.push(normal[0]-.22*b*v/size,normal[1],normal[2]+.22*b*u/size);
    }
    for(let j=0;j<6;j++)indices.push(k+6,k+j,k+(j+1)%6);
  }
  function mesh() {
    const g=new T.BufferGeometry();
    for(const [name,data] of [['position',verts],['normal',norms],['color',rgb]])
      g.setAttribute(name,new T.Float32BufferAttribute(data,3));
    g.setIndex(indices);
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    m.name='foliage';m.receiveShadow=true;return m;
  }
  return {leaf,mesh};
}

// Layered crowns with tapered limbs, small individual shoots and a shaded core.
export function plant(root,add,o) {
  // The tree silhouette is always present. Recreate the same seeded shoots
  // only for trees close enough for individual leaves to be seen.
  const detail=!root;
  const blades=foliage();
  const green=[0x2c6649,0x579443,0x92b940,0xe0db60];
  const lime=[0x637b36,0x97ac38,0xc4cd43,0xf6df70];
  const gold=[0xa65328,0xdb712b,0xf0a63c,0xffd760];
  const jade=[0x205048,0x2f7659,0x5a994a,0xa5c351];
  const palette=c=>c.map(t=>new T.Color(t));
  function cloud(rng,x,y,z,rx,ry,rz,colors,brightness,count) {
    const c0=palette(colors);
    function tint(k) {
      const t=T.MathUtils.clamp(k*3,0,2.998), a=Math.floor(t);
      return c0[a].clone().lerp(c0[a+1],t-a);
    }
    add('ball',tint(brightness-.145),x,y,z,rx*.82,ry*.86,rz*.85,0,0,.08);
    for(let j=0;j<count;j++){
      const ang=2.4*j, ny=2*(j+.5)/count-1, f=Math.sqrt(1-ny*ny);
      const nx=f*Math.cos(ang),nz=f*Math.sin(ang);
      const bs=.285+rng()*.178;
      const px=x+nx*rx*.79, py=y+ny*ry*.79,pz=z+nz*rz*.79;
      const light=brightness+.23*ny-.084*nx+.055*nz+.085*(rng()-.5);
      add('rock',tint(light-.12),px,py,pz,rx*bs,ry*bs*.83,rz*bs,.22,rng()*tau,.05);
      const k=rx>.55?21:13;
      if(!detail){
        for(let i=0;i<4*k;i++)rng();
        continue;
      }
      for(let l=0;l<k;l++){
        const aa=l*2.40,sy=2*(l+.5)/k-1,fl=Math.sqrt(1-sy*sy);
        const tx=fl*Math.sin(aa),tz=fl*Math.cos(aa);
        const sl=(.079+.086*rng())*Math.min(1.05,Math.sqrt(rx));
        const m=bs*(.88+rng()*.34);
        const normal=[nx*.61+tx*.43,.74+ny*.36+sy*.25,nz*.61+tz*.43];
        const col=tint(light+.11*sy+.21*rng()-.03);
        blades.leaf(px+rx*m*tx,py+ry*m*sy*.84,pz+rz*m*tz,sl*1.29,ang+aa,-.42+1.04*rng(),normal,col);
      }
    }
  }
  function tree(x,z,h,r,colors,poplar,seed) {
    const rng=rand(seed*371+12398);
    const drift=rng()-.5;
    const w=h*.031;
    function limb(x0,y0,z0,x1,y1,z1,radius) {
      const dx=x1-x0,dy=y1-y0,dz=z1-z0;
      add('stick','#73503a',(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,radius,Math.hypot(dx,dy,dz)+.06,radius,
        0,-Math.atan2(dz,dx),-Math.atan2(Math.hypot(dx,dz),dy));
    }
    limb(x,0,z,x+drift*.28,h*.374,z+.03,w*1.18);
    limb(x+drift*.28,h*.37,z+.03,x+drift*.8,h*.81,z,w*.83);
    for(let j=0;j<5;j++) {
      const a=1.256*j;
      limb(x+.27*Math.cos(a),-.07,z+.27*Math.sin(a),x,.3,z,.08);
    }
    const ct=poplar?12:11;
    for(let i=0;i<ct;i++){
      const a=i*2.4, t=i/(ct-1), d=r*(poplar? .51:1.04)*(1-t*t)*(.8+.28*rng());
      const xx=x+d*Math.sin(a)+drift*.51,zz=z+d*Math.cos(a);
      const yy=h*((poplar? .33:.566)+(poplar? .55:.287)*t+rng()*.055);
      const rr=r*(.59+.21*rng()-.14*t);
      if(i<7) limb(x+drift*.28,h*(poplar? .23:.367),z,xx,yy,zz,w*(.46+rng()*.18));
      cloud(rng,xx,yy,zz,rr,poplar?h*.148:rr*.76,rr*.98,colors,.22+t*.48,poplar?11:14);
    }
    if(root)shade(root,x,z,r*3.33,r*3.12,.52);
  }
  const rng=rand(o.id*1783);
  function bush(x,z,r,colors=green) {
    for(let i=0;i<5;i++){
      const a=i*2.4,d=r*i*.165,w=r*(.43+.16*rng());
      cloud(rng,x+d*Math.cos(a),w*(i===0?1.08:.55),z+d*Math.sin(a),w,w*.91,w,colors,.57-i*.061,9);
    }
    if(root)shade(root,x,z,r*2.95,r*2.7,.51);
  }

  const palettes=[green,lime,gold,jade,[0x93524b,0xc47973,0xe68b88,0xffdcc3],green];
  if(o.c===5)bush(0,0,.94,green);
  else tree(0,0,o.c===3?5.8:4.15,o.c===3? .76:1.29,palettes[o.c],o.c===3,o.id);
  if(detail)return blades.mesh().geometry;
  const crown=blades.mesh();
  const seed={c:o.c,id:o.id};
  crown.visible=false;
  crown.userData.wake=()=>{
    if(!crown.geometry.attributes.position.count){
      crown.geometry.dispose();
      crown.geometry=plant(null,()=>{},seed);
      crown.geometry.computeBoundingSphere();
    }
  };
  crown.userData.rest=()=>{
    if(crown.geometry.attributes.position.count){
      crown.geometry.dispose();
      crown.geometry=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([],3));
    }
  };
  root.add(crown);
}
