import * as T from 'three';
import {stall,fountain} from './market.js';
import { parts, shade } from './parts.js';

const tau = Math.PI * 2;

// 独轮车的轮轴沿 X，车头朝 +Z。扶手、支架和轮辐都按两端定位。
export function wheelbarrow() {
  const { add, build } = parts();
  const iron = 0x454441, oak = 0x885034, honey = 0xc5824c, brass = 0xf9bb62;
  function strut(color, a, b, w, d = w) {
    const [x, y, z] = a;
    const dx = b[0] - x, dy = b[1] - y, dz = b[2] - z;
    add('brick', color, x+dx/2, y+dy/2, z+dz/2, w, Math.hypot(dx,dy,dz), d,
      Math.atan2(Math.hypot(dx,dz), dy), Math.atan2(dx,dz));
  }

  const y = .24, z = .64;
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16;
    const sy = Math.cos(a), sz = Math.sin(a);
    add('box', i%3 ? honey : 0xac663a, 0, y+.191*sy, z+.191*sz, .093,.055,.082,a);
    if (i%2) strut(oak,[0,y,z],[0,y+.183*sy,z+.183*sz],.049,.032);
  }
  add('disc', oak, 0,y,z, .063,.225,.063, 0,0,Math.PI/2);
  for (const side of [-1,1]) {
    strut(oak,[side*.113,y,z+.06],[side*.327,.62,-.89],.079,.084);
    strut(honey,[side*.296,.565,-.667],[side*.337,.643,-.964],.091,.091);
    add('disc', iron, side*.155,y,z, .053,.032,.053, 0,0,Math.PI/2);
    add('ball', brass, side*.174,y,z, .018,.027,.027);
    strut(oak,[side*.279,.015,-.36],[side*.228,.49,-.265],.072);
    strut(iron,[side*.266,.096,-.337],[side*.184,.366,.124],.034);
    add('brick', iron, side*.277,.026,-.354, .094,.061,.086);
  }
  add('brick', oak, 0,.137,-.337, .55,.056,.06);
  add('brick', oak, 0,.429,.223, .54,.15,.087);
  add('brick', oak, 0,.515,-.05, .51,.052,.758);

  // 两排向外微张的木板，黄铜铆钉压住角上的窄包铁。
  for (const side of [-1,1]) {
    for (let row = 0; row < 2; row++) {
      const h = .582 + row*.118;
      const w = .262 + row*.029, l = .383 + row*.029;
      const color = row ? 0xc4824e : 0xaf693a;
      add('brick', color, side*w,h,-.05, .043,.118,l*2+.035, 0,0,-side*.24);
      add('brick', color, 0,h,-.05+side*l, w*2-.023,.118,.042, side*.24);
    }
    add('brick', 0xe0a468, side*.306,.761,-.05, .061,.033,.905);
    for (const end of [-1,1]) {
      add('brick', iron, side*.303,.635,-.05+end*.295, .019,.239,.055, 0,0,-side*.24);
      for (const row of [-1,1])
        add('bead', brass, side*(.316+row*.017),.635+row*.073,-.05+end*.295, .014,.016,.016);
    }
  }

  function flowers(x, z, size, color, phase) {
    const top = .54 + .27 * size;
    add('stick', 0xbd5d37, x,top-.135*size,z, .161*size,.27*size,.161*size, Math.PI);
    add('disc', 0xec925e, x,top-.016,z, .172*size,.058,.172*size);
    add('disc', 0x624336, x,top+.013,z, .145*size,.012,.145*size);
    for (let i = 0; i < 10; i++) {
      const a = phase + i*2.4, dx = Math.sin(a)*size, dz = Math.cos(a)*size;
      const h = (.12 + (i%3)*.028) * size;
      add('leaf', [0x4e854b,0x85a343,0x437952][i%3], x+dx*.104,top+h*.53,z+dz*.104,
        .062*size,.156*size,.035*size, 1.02,a);
      if (i >= 5) continue;
      const xx = x+dx*.113, yy = top+h+.042, zz = z+dz*.113;
      add('stick', 0x598240, xx,top+h*.55,zz, .012,h+.068,.012);
      for (let k = 0; k < 5; k++) {
        const b = k*tau/5 + a;
        add('bead', color, xx+.037*Math.sin(b),yy,zz+.037*Math.cos(b), .032,.024,.045,-.28,b);
      }
      add('bead', 0xffb944, xx,yy+.021,zz, .031,.026,.031);
    }
  }
  flowers(-.132,-.227,.81,0xffedab,1.2);
  flowers(.126,-.198,.85,0xea6056,2.7);
  flowers(0,.122,1.05,0xfff9e7,.8);

  const group = build();
  const tire = new T.Mesh(new T.TorusGeometry(.216,.029,6,24),
    new T.MeshLambertMaterial({color:iron, flatShading:true}));
  tire.rotation.y = Math.PI/2;
  tire.position.set(0,y,z);
  tire.castShadow = tire.receiveShadow = true;
  group.add(tire);
  shade(group,0,-.055,1.31,2.03,.54);
  shade(group,0,z,.31,.46,.61);
  return group;
}

export function mushrooms() {
  const { add, build } = parts();
  for (const [x,z,r,tint] of [[-.25,-.065,.31,0x938778],[-.38,.128,.146,0xb4a58a],
    [.315,-.12,.193,0xb4a48e],[.422,.161,.111,0x94836e]]) {
    add('rock', tint, x,r*.266,z, r,.627*r,.8*r, -.25,x*2,.12);
    add('rock', 0x819741, x-.03,r*.715,z-.027, r*.87,r*.21,r*.57, -.07,x*2,.15);
  }
  for (const [x,z,r,cap] of [[.026,-.06,.223,0xdd4c2c],[.247,.133,.143,0xf67735],[-.134,.196,.106,0xce4c34]]) {
    add('stick', 0xffdfac, x,r*.77,z, r*.35,r*1.56,r*.35,0,0,.09);
    add('ball', 0xffedc8, x,r*1.405,z, r*.966,r*.241,r*.953);
    add('ball', cap, x,r*1.6,z, r,r*.64,r, .035);
    for (let i=0;i<8;i++) {
      const a=i*2.4, d=.83*Math.sqrt(i/7), h=Math.sqrt(1-d*d);
      const rad=r*(i%2?.112:.144);
      add('bead', 0xfff0cf, x+r*d*Math.sin(a),r*(1.6+.629*h),z+r*d*Math.cos(a),
        rad,rad*.6,rad,.58*d,a);
    }
  }
  for (const [x,z] of [[-.38,-.092],[.34,-.12],[-.204,.158]]) {
    for (let i=0;i<7;i++) {
      const a=i*2.4, h=.12+(i%3)*.035;
      add('leaf', [0x4e8248,0x7ca34e,0x98b84a][i%3], x+.087*Math.sin(a),h*.65,z+.087*Math.cos(a), .039,h,.026,.74,a);
    }
  }
  const group = build();
  shade(group,-.021,.01,1.62,1.13,.57);
  return group;
}

export function accessory(o){
  if(o.c===0)return wheelbarrow();
  if(o.c===1)return mushrooms();
  if(o.c===4||o.c===5)return stall(o.c===5);
  if(o.c===6)return fountain();
  const {add,build}=parts();
  if(o.c===2){
    for(const x of [-.69,.69]) {
      for(const z of [-.215,.225])add('box',0x75472e,x,.222,z,.099,.45,.095);
      add('box',0x5d3d2d,x,.392,0,.114,.091,.62);
      add('box',0x926042,x,.76,-.246,.078,.778,.089,-.12);
    }
    for(let i=0;i<3;i++)add('brick',0xb97238,0,.47,(i-1)*.2,1.98,.076,.18);
    for(let i=0;i<2;i++)add('brick',0xc3884a,0,.79+i*.235,-.203-i*.03,1.98,.192,.092,-.12);
  }else{
    add('brick',0x8d684b,0,1.1,0,.137,2.2,.149);
    add('brick',0x714730,.26,2.102,0,.86,.114,.141);
    add('brick',0x865839,.145,1.91,0,.088,.51,.111,0,0,-.787);
    add('stick',0x473e35,.528,1.98,0,.022,.28,.023);
    add('brick',0xffbf64,.53,1.617,0,.281,.385,.277);
    for(const f of [-1,1]){
      add('brick',0x3b4443,.53,1.618+f*.215,0,.366,.084,.366);
      for(const k of [-1,1])add('box',0x483935,.53+f*.139,1.616,k*.139,.033,.396,.033);
    }
    add('brick',0x94846a,0,.12,0,.33,.24,.33);
  }
  const g=build();shade(g,0,0,o.c===2?2.65:.86,1.25,.53);return g;
}
