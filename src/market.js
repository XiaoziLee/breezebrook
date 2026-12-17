import * as T from 'three';
import {parts,shade,randomStream} from './parts.js';

// Market canopies have a slightly sagging cloth roof and a sewn scalloped hem.
export function stall(florist){
  const {add,build}=parts(),rng=randomStream(florist?425:762);
  const oak=0x934f2c,wood=0xc98648,iron=0x463337;
  const stripes=[0xffefc9,florist?0x207f80:0xcd493c];
  for(const x of [-1.03,1.03])for(const z of [-.565,.565]){
    add('brick',oak,x,.988,z,.084,1.962,.085);
    add('brick',iron,x,.135,z,.119,.182,.12);
    add('brick',wood,x,1.654,z,.126,.094,.127);
    add('ball',0xeac278,x,1.956,z,.081,.092,.081);
  }
  for(const x of [-1.03,1.03]){
    add('box',oak,x,2,0,.088,.082,1.38);
    add('brick',wood,x,2.16,0,.087,.42,.087);
    for(const s of [-1,1])add('box',wood,x,1.847,s*.412,.066,.446,.067,-s*.66);
  }
  add('brick',wood,0,2.346,0,2.44,.082,.081);
  for(const z of [-.52,.52])add('box',oak,0,1.9,z,2.25,.084,.079);
  const strip=.345;
  for(let i=0;i<7;i++){
    const x=(i-3)*strip,c=stripes[i%2];
    for(const side of [-1,1]){
      const height=t=>2.376-.47*t-.076*Math.sin(Math.PI*t);
      for(let j=0;j<5;j++){
        const a=height(j/5),b=height((j+1)/5),d=.176;
        add('box',c,x,(a+b)*.5,side*(j+.5)*d,strip+.0004,.035,Math.hypot(a-b,d)+.012,side*Math.atan2(a-b,d));
      }
      add('box',c,x,1.836,side*.879,strip,.16,.04);
      add('ball',c,x,1.76,side*.879,strip*.509,.13,.02);
      add('box',0xeec987,x,1.9,side*.904,strip,.022,.02);
    }
  }
  for(let i=0;i<12;i++){
    add('brick',i%2?wood:0xb16938,(i-5.5)*.168,.402,.55,.163,.74,.073);
  }
  for(const h of [.115,.72])add('brick',oak,0,h,.595,2.03,.069,.046);
  for(const s of [-1,1]){
    add('brick',oak,s*.995,.44,.247,.08,.74,.71);
    add('brick',wood,s*.995,.58,-.268,.065,.14,.61);
  }
  add('brick',wood,0,.785,.32,2.17,.108,.79);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.483;
    if(!florist){
      add('box',0x674227,x,.874,.32,.45,.076,.58);
      for(const sign of [-1,1]){
        add('box',0xe8ae64,x,.944,.32+.28*sign,.46,.104,.032);
        add('box',0x9f5f30,x+.213*sign,.946,.32,.037,.112,.53);
      }
      for(let j=0;j<16;j++){
        const k=j%3;
        const col=[0xc33722,0xfdb425,0x8da642,0x6a4b92][i];
        const xx=x+(k-1)*.118+rng()*.034,zz=.089+(Math.floor(j/3)%4)*.137+rng()*.05;
        const y=.978+(j>11?.097:0)+rng()*.016;
        add('bead',col,xx,y,zz,.071,.073,.071);
        if(!(j%3))add('leaf',0x567933,xx+.027,y+.069,zz,.016,.048,.022,0,.35,-.94);
      }
    }else{
      add('stick',0xbc5738,x,.957,.31,.172,.254,.161,Math.PI);
      add('disc',0xe48549,x,1.08,.31,.168,.065,.173);
      for(let j=0;j<9;j++){
        const a=j*2.4,x1=x+Math.cos(a)*.16,z1=.313+Math.sin(a)*.17;
        const y=1.236+rng()*.226;
        add('leaf',0x63933f,x1,1.185,z1,.06,.189,.056,.36,-a);
        for(let k=0;k<5;k++){
          const v=k*1.257;
          add('bead',[0xfaad39,0xf66286,0xefedde,0xa88bde][i],x1+Math.sin(v)*.045,y,z1+Math.cos(v)*.045,.038,.04,.04);
        }
        add('bead',0xffc42a,x1,y+.016,z1,.042,.046,.042);
      }
    }
  }
  const root=build();shade(root,0,0,3.27,2.46,.64);
  return root;
}

export function fountain(){
  const {add,build}=parts(),stone=0xc9b794,light=0xe8d4ad;
  const ring=(r,y,h,d,n=24)=>{
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      add('brick',[light,0xdabf9c,0xceb599,light][i%4],Math.sin(a)*r,y,Math.cos(a)*r,
        2*Math.tan(Math.PI/n)*r-.01,h,d,0,a);
    }
  };
  ring(1.39,.107,.192,.34);ring(1.39,.286,.238,.232);ring(1.39,.456,.129,.313);
  ring(.395,.592,.192,.284,12);
  const root=build();
  function circle(t,b,h,y,c,n=32){
    const obj=new T.Mesh(new T.CylinderGeometry(t,b,h,n),new T.MeshLambertMaterial({color:c}));
    obj.position.y=y;obj.castShadow=obj.receiveShadow=true;root.add(obj);
  }
  circle(1.396,1.43,.355,.18,stone);
  circle(1.32,1.32,.034,.38,0x409da3,48);
  circle(.264,.369,.89,1,stone,10);circle(.53,.31,.128,1.352,light,16);
  circle(.676,.493,.234,1.53,stone,16);
  circle(.71,.699,.065,1.65,light,16);
  circle(.626,.626,.021,1.686,0x65babe);
  circle(.092,.184,.33,1.852,light,10);circle(.151,.153,.076,2.01,0xaa7145,12);
  const glass=new T.MeshBasicMaterial({color:0xa2e2dc});
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
    for(const [from,to,y,drop,r] of [[.62,1.10,1.688,1.293,.021],[.023,.38,2.025,.323,.016]]){
      const pts=[];
      for(let j=0;j<=8;j++){
        const t=j/8,b=from+(to-from)*t;
        pts.push(new T.Vector3(c*b,y+.49*t*(1-t)-drop*t*t,s*b));
      }
      const geo=new T.TubeGeometry(new T.CatmullRomCurve3(pts),10,r,5,false);
      root.add(new T.Mesh(geo,glass));
      const ripple=new T.Mesh(new T.TorusGeometry(r*6,.008,4,19),glass);
      ripple.position.set(c*to,y-drop,s*to);ripple.rotation.x=Math.PI/2;root.add(ripple);
    }
  }
  shade(root,0,0,4.16,4.16,.55);return root;
}
