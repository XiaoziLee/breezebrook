import * as T from 'three';
import {grain} from './finish.js';
import {step as lattice} from './terrain.js';

// The terrain is affine inside one triangle. The highest point on a
// cross section occurs at an endpoint or a grid/diagonal crossing.
function support(field,x,z,u,v){
  const height=t=>field.at(x+u*t,z+v*t);
  let level=Math.max(height(-.5),height(.5),height(0));
  function crossings(origin,delta){
    if(Math.abs(delta)<1e-8)return;
    const hi=origin+.5*Math.abs(delta);
    for(let n=Math.ceil((origin-.5*Math.abs(delta))/lattice);n*lattice<hi;n++){
      level=Math.max(level,height((n*lattice-origin)/delta));
    }
  }
  crossings(x,u);crossings(z,v);crossings(x+z,u+v);
  return level+.034;
}

// Solve over actual distance samples. Penalise a high riser much more
// than a minor variation in tread depth. Equal distances on a curved
// hillside can otherwise turn one short flight into a single big ledge.
export function flight(samples,from,to,ds,sign){
  const n=to-from;
  if(n<2)return [];
  const levels=new Float64Array(n+1),score=new Float64Array(n+1).fill(Infinity),prev=new Int32Array(n+1);
  for(let j=n;j>=0;j--){
    const v=samples[sign>0?from+j:to-j];
    levels[j]=j===n?v:Math.min(v,levels[j+1]);
  }
  score[0]=0;
  for(let j=1;j<=n;j++){
    for(let i=j-1;i>=0;i--){
      const run=(j-i)*ds;
      if(run>.57)break;
      if(run<.145||!Number.isFinite(score[i]))continue;
      const rise=levels[j]-levels[i];
      const cost=1+38*(run-.305)**2+121*(rise-.15)**2+28000*Math.max(0,rise-.182)**2+
        2800*Math.max(0,.181-run)**2+430*Math.max(0,.081-rise)**2;
      if(score[j]>score[i]+cost){score[j]=score[i]+cost;prev[j]=i}
    }
  }
  const out=[];
  for(let j=n;j>0;j=prev[j]){
    const i=prev[j],s=(sign>0?from+i:to-j)*ds,t=(sign>0?from+j:to-i)*ds;
    let y=levels[j];
    for(let k=i;k<=j;k++)y=Math.max(y,samples[sign>0?from+k:to-k]);
    out.push({s,t,y,rise:y-levels[i]});
  }
  return sign>0?out.reverse():out;
}

// Mark continuous uphill or downhill runs. Shared stations use the very
// same cross section, so even the outside corners of a curved stair meet.
export function stairways(paths,field){
  const root=new T.Group();root.userData.steps=0;root.userData.maxRise=0;
  if(!field.active)return root;
  for(const path of paths){
    const {line,w}=path,limit=path.style===2?.078:path.style===1?.217:.326;
    if(line.len<.46||w>3.95)continue;
    const edge=(s,u)=>{
      const {p:[x,z],yaw}=line.frame(s);
      return [x+u*Math.sin(yaw),z+u*Math.cos(yaw)];
    };
    const n=Math.ceil(line.len/.0305),ds=line.len/n,steps=[],profile=new Float64Array(n+1);
    for(let i=0;i<=n;i++){
      const {p:[x,z],yaw}=line.frame(ds*i),u=Math.sin(yaw)*w,v=Math.cos(yaw)*w;
      profile[i]=support(field,x,z,u,v);
    }
    let dir=0,from=0;
    for(let i=0;i<=n;i++){
      const a=Math.max(0,i-5),b=Math.min(n,i+5),grade=(profile[b]-profile[a])/((b-a)*ds);
      const sign=i<n&&Math.abs(grade)>limit?Math.sign(grade):0;
      if(sign===dir)continue;
      if(dir&&(i-from)*ds>.36&&dir*(profile[i]-profile[from])>.147){
        steps.push(...flight(profile,from,i,ds,dir));
      }
      dir=sign;from=i;
    }
    if(!steps.length)continue;
    const pos=[],rgb=[],color=new T.Color();
    const face=(a,b,c,d,col,l=1)=>{
      color.setHex(col).multiplyScalar(l);
      for(const v of [a,b,c,a,c,d]){pos.push(...v);rgb.push(color.r,color.g,color.b)}
    };
    const tones=path.style?[0xc5b39b,0xd7c6ac,0xd2b99d,0xd8c1a7,0xcdbfab]:[0xaf8862,0xc7a579,0xb7946d,0xb99875,0xc9aa80];
    const width=w+.012,parts=Math.max(1,Math.ceil(w/.87));
    for(const [j,{s,t,y:level,rise}] of steps.entries()){
      root.userData.maxRise=Math.max(root.userData.maxRise,rise);
      for(let k=0;k<parts;k++){
        const l=width*(k/parts-.5),r=l+width/parts;
        const point=(v,u,h)=>{const [x,z]=edge(v,u);return [x,h,z]};
        const slab=(lo,hi,base,thick,tint)=>{
          const a=point(s,lo,level+base),b=point(s,hi,level+base);
          const c=point(t,hi,b[1]),d=point(t,lo,a[1]);
          const lower=p=>[p[0],p[1]-thick,p[2]];
          face(a,b,c,d,tint);
          for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])face(p,lower(p),lower(q),q,tint,.79);
        };
        const drop=Math.min(...[s,t].flatMap(v=>[l,r].map(u=>field.at(...edge(v,u)))));
        slab(l,r,-.035,.115+level-drop,0x9d8874);
        slab(l+.006,r-.006,0,.066,tones[(j+3*k)%tones.length]);
      }
    }
    root.userData.steps+=steps.length;
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));g.computeVertexNormals();
    const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
    m.userData.path=path.id;m.userData.steps=steps;m.castShadow=m.receiveShadow=true;root.add(grain(m,'wall'));
  }
  return root;
}
