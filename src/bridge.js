import {ranges,clamp} from './layout.js';
import {parts,randomStream} from './parts.js';
import {grain} from './finish.js';

// Work in arc length on the path so a waterway can wind through it repeatedly.
// A path ending in the water becomes a level jetty at its open end.
export function spans(path,water){
  if(!water.length||!path.line.len)return [];
  const {line}=path;
  const wet=(s)=>water.some(w=>w.line.within(s,w.w/2+.041));
  const hits=ranges(line,wet),result=[];
  for(const [a,b] of hits){
    const left=Math.max(0,a-.34),right=Math.min(b+.34,line.len);
    if(b-a<.23)continue;
    if(result.length&&left-result.at(-1).b<.46)result.at(-1).b=right;
    else result.push({a:left,b:right});
  }
  return result.map(({a,b})=>{
    const len=b-a,low=a<.02&&wet(line.at(0)),high=b>=line.len-.02&&wet(line.at(line.len));
    const rise=low||high?clamp(len*.086,.07,.42):clamp(len*.165,.07,1.08);
    const y=t=>.078+rise*(low&&high?.66:low?.73*(1-t*t):high?.73*t*(2-t):4*t*(1-t));
    return {a,b,len,y,low,high};
  });
}
export function crossing(path,span){
  const {a,len,y,low,high}=span;
  const {add,build}=parts(),rng=randomStream(Math.round(2317*path.id+len*3));
  const width=path.w+.44,rail=width*.5-.103;
  function at(t,u,h){
    const {p:[x,z],yaw}=path.line.frame(a+t*len);
    return [x+Math.sin(yaw)*u,y(t)+h,z+Math.cos(yaw)*u];
  }
  function beam(from,to,height,width,tint,round=false){
    const [x,y,z]=from,[u,v,w]=to;
    const side=Math.hypot(w-z,u-x),l=Math.hypot(side,v-y);
    if(l<.00001)return;
    add(round?'brick':'box',tint,(x+u)/2,(y+v)/2,(z+w)/2,l+.013,height,width,
      0,-Math.atan2(w-z,u-x),Math.atan2(v-y,side));
  }
  // Deck boards follow the slope. Darker bearer timbers close the gaps.
  const count=Math.max(3,Math.ceil(len/.25));
  const tones=[0xbb7647,0xd08a53,0xad6944,0xc98252,0xc58a5d,0xad7046];
  for(let i=0;i<count;i++){
    const t=(i+.5)/count;
    const {p:[x,z],yaw}=path.line.frame(a+t*len);
    const rise=y((i+1)/count)-y(i/count),run=len/count;
    const d=Math.hypot(rise,run);
    add('box',0x77432f,x,y(t)-.091,z,d+.035,.101,width-.075,0,yaw,Math.atan2(rise,run));
    add('brick',tones[Math.floor(rng()*tones.length)],x,y(t)-.022,z,d-.008,.103,width+.037*rng(),
      0,yaw,Math.atan2(rise,run));
    for(const sign of [-1,1]){
      const u=sign*(rail-.115);
      add('disc',0x554035,...at(t,u,.033),.023,.012,.023);
    }
  }
  const n=Math.max(1,Math.round(len/1.04)),h=len>1.38?.636:.268;
  for(const f of [-1,1]){
    const u=f*rail;
    for(let i=0;i<=n;i++){
      const end=!i||i===n,t=i/n,[x,elev,z]=at(t,u,0),w=end?.146:.114;
      const heading=path.line.frame(a+t*len).yaw;
      const base=end||(i%3===0&&(low||high||Math.abs(t-.5)>.225))?-.04:elev-.092;
      add('brick',0x7b492e,x,(elev+h+base)/2,z,w,elev+h-base,w,0,heading);
      if(base<0)add('box',0x65412e,x,.054,z,w+.051,.106,w+.053,0,heading);
      add('box',0x453631,x,elev+h-.091,z,w+.009,.044,w+.009,0,heading);
      add('brick',0xce9162,x,elev+h,z,w+.041,.061,w+.041,0,heading);
      if(end)add('bead',0xc99754,x,elev+h+.054,z,.038,.039,.038);
      if(i===n)continue;
      for(let j=0;j<4;j++){
        const left=(i+j/4)/n,right=(i+(j+1)/4)/n;
        beam(at(left,u,-.064),at(right,u,-.064),.154,.131,0x663927);
        beam(at(left,u,h-.161),at(right,u,h-.161),.081,.112,0x975832,true);
        if(h>.3)beam(at(left,u,h-.133),at(right,u,h-.133),.038,.109,0xc38d57);
      }
      if(h>.3)beam(at(t,u,.076),at((i+1)/n,u,.076),.086,.088,0x925335);
    }
  }
  for(const t of [0,1]){
    if((!t&&low)||(t&&high)){
      beam(at(t,-rail,-.021),at(t,rail,-.021),.15,.12,0x613c29);
      for(const f of [-1,1])add('disc',0x854c32,...at(t,f*(rail-.15),.087),.071,.19,.071);
    }
  }
  const result=grain(build(),'bridge');
  result.userData.path=path.id;
  return result;
}
