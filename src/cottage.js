import * as THREE from 'three';
import {mitreCuts} from './mitre.js';
import {frontage} from './frontage.js';
import {joinPlan} from './joins.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// 只在 CPU 上缓存原型。每栋房子使用独立副本，替换时可整组释放。
const triangle = new THREE.Shape();
triangle.moveTo(-.5, 0).lineTo(.5, 0).lineTo(0, 1).closePath();

// 顶点颜色乘上实例颜色，保留太阳光和实时投影。小尺寸细节无需纹理贴图。
function paint(geometry, shade) {
  const p = geometry.attributes.position;
  const color = new THREE.BufferAttribute(new Float32Array(p.count * 3), 3);
  for (let i = 0; i < p.count; i++) {
    const tint = shade(p.getX(i), p.getY(i), p.getZ(i), i);
    color.setXYZ(i, tint.r, tint.g, tint.b);
  }
  return geometry.setAttribute('color', color);
}

// 低缓的瓦背、弧形瓦舌以及被上一排瓦片遮住的暗边。
function clayTile(across=6,down=2) {
  const tile = new THREE.BoxGeometry(1, 1, 1, across, 1, down);
  const p = tile.attributes.position;
  const tint = new THREE.Color();
  paint(tile, (x, y, z, i) => {
    const edge = 4 * x * x;
    const lip = Math.max(0, 2 * z);
    p.setXYZ(i, x * (.978 - .079 * lip * edge), y + .157 * (1 - edge),
      z - lip * (.112 * edge + .041 * edge * edge));
    const brightness = y < 0 ? .43 : (.986 + .13 * z - .078 * edge) * (z < 0 ? .69 : 1);
    return tint.setRGB(brightness, brightness, brightness);
  });
  tile.computeVertexNormals();
  return tile;
}

function plasterWall(xSegments=32,ySegments=18,zSegments=16) {
  const tint = new THREE.Color();
  return paint(new THREE.BoxGeometry(1, 1, 1, xSegments, ySegments, zSegments), (x, y, z) => {
    // 利用离地、檐口和转角的距离，把潮湿墙脚和檐下的阴影揉进石灰墙。
    const grain = .024 * Math.sin(51 * x + 32 * z) * Math.cos(48 * y + 7 * z);
    const corner = Math.pow(Math.abs(4 * x * z), 8);
    const dark = .32 * Math.pow(.5 - y, 6) + .41 * Math.pow(.5 + y, 10) + .09 * corner;
    return tint.setRGB(1 + grain - dark, 1 + grain - 1.13 * dark, 1 + grain - 1.16 * dark);
  });
}

function reflectedGlass(xSegments=4,ySegments=10) {
  const tint = new THREE.Color(), sky = new THREE.Color(0x99bdc5);
  return paint(new THREE.BoxGeometry(1, 1, 1, xSegments, ySegments, 1), (x, y) => {
    const t = .5 + y;
    const gleam = Math.max(0, 1 - Math.abs(y - .23 - x * .43) * 7);
    return tint.setHex(0x203943).lerp(sky, .68 * t ** 2 + .32 * gleam);
  });
}

// 门拱的每一块石头都有收窄的内沿，径向缝隙不会卡进邻块。
function voussoir() {
  const arch = new RoundedBoxGeometry(1, 1, 1, 1, .072);
  const p = arch.attributes.position;
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (1 + .308 * p.getY(i)));
  return arch;
}

function flue() {
  const profile = [
    [.202, -.025], [.188, .044], [.164, .18], [.221, .191], [.224, .263],
    [.213, .29], [.165, .29], [.147, .259], [.135, .006],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tint = new THREE.Color();
  return paint(new THREE.LatheGeometry(profile, 16), (x, y, z) => {
    const intensity = Math.hypot(x, z) < .155 ? .115 : .83 + .89 * y;
    return tint.setRGB(intensity, intensity, intensity);
  });
}

const parts = {
  block: new THREE.BoxGeometry(),
  soft: new RoundedBoxGeometry(1, 1, 1, 1, .085),
  gable: new THREE.ExtrudeGeometry(triangle, { depth: 1, bevelEnabled: false }).translate(0, 0, -.5),
  tile: clayTile(),
  plaster: plasterWall(),
  glass: reflectedGlass(),
  voussoir: voussoir(),
  flue: flue(),
  pot: new THREE.CylinderGeometry(.5, .46, 1, 12),
  disk: new THREE.CylinderGeometry(.5, .5, 1, 24).rotateX(Math.PI / 2),
  bud: new THREE.DodecahedronGeometry(.5),
  petal: new THREE.IcosahedronGeometry(.5,0),
  hoop: new THREE.TorusGeometry(.455, .045, 6, 24),
};

// These templates are shared across all far houses. The vertex colours use
// the same plaster, glass and lip calculations as the close-up version.
export const farDetails={tile:clayTile(2,1),plaster:plasterWall(5,6,4),glass:reflectedGlass(1,3)};

const colors = {
  plaster: 0xffeac5, sand: 0xe9c99d, stone: 0xc8aa8d, toast: 0xa97a58,
  oak: 0x8d5237, dark: 0x583831, shadow: 0x493735, gold: 0xffb958,
  blue: 0x326565, teal: 0x379589, mint: 0x6eb4a1, glass: 0x385563,
};
const reds = [0xd86747, 0xe47b53, 0xc8593e, 0xda6545, 0xe76b45, 0xcc573b, 0xe47652, 0xd36a4e];
const offsets = [-.016, .009, .017, 0, -.011, -.007, .013, .004];
const rock = [0xe7cfad, 0xd9ba98, 0xeacda4, 0xceb096, 0xefd6b5];
const petals = [[0xff6255,0xd63849,0xffc381],[0xffb433,0xffefad,0xffdd6c],
  [0xfff9dd,0xffebe7,0xfffcda],[0xe95e84,0xff9c87,0xffdebc],[0x9478d8,0xc39def,0xffdfd3]];
const sides = [-1, 1];

// 颜色由行列决定。房子变宽、增加瓦片时，原有部分保持图案。
function pick(palette, a, b = 0) {
  let n = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return palette[((n ^ (n >>> 16)) >>> 0) % palette.length];
}

export const roofs=[reds,
  [0x495972,0x5f7289,0x405670,0x4d6680,0x576d86,0x576880],
  [0x54847c,0x427269,0x639287,0x3f7771,0x54867a],
  [0xb78c54,0xce9d57,0xdbab62,0xac7848,0xb9884e],
  [0x754442,0x854242,0x873a3e,0x993e38,0xa84b46]
];
export const shutters=[
  [0x326565,0x397570,0x379589,0x57a799,0x6eb4a1],
  [0x2e475d,0x40556b,0x456a89,0x5e87a9,0x7a9fbc],
  [0x505c36,0x586a3e,0x798b52,0x92a361,0xacc17c],
  [0x6c3432,0x8d3934,0xa3483e,0xbb5d4d,0xd77660],
  [0x62402d,0x7b5031,0x955e3e,0xb47747,0xd89a62],
];
export const plasterColors=[0xffeac5,0xf1b37e,0xe8cf94,0xb1c9be];
export function createCottage(b,{blocked,entrances,ports,plan=joinPlan(b,[])}) {
  const {width,center,west,east,roofEnds,trim,coverAt}=plan;
  const depth=b.d,half=width/2,eave=b.f*2.52;
  const rise=b.roof*depth/2, peak=eave+rise;
  const windows=Math.max(1,Math.floor((width-1.14)/2.22));
  const batches=new Map(), clays=roofs[b.c];
  const [blue,board,teal,slat,mint]=shutters[b.wood??0];
  const c={...colors,plaster:plasterColors[b.wall],blue,teal,mint};
  const v=new THREE.Vector3(),q=new THREE.Quaternion(),rotation=new THREE.Euler();
  let panes=0,dormers=0;
  const lights=[];
  let frame = new THREE.Matrix4().makeTranslation(center,0,0);
  const doorSpots=[],smokestacks=[];
  const cutters=mitreCuts(plan.mitres,center),space=plan.space;
  let cutting=false;

  // 门、窗、山墙均按朝 +Z 方向编排，安装时再旋到指定墙面。
  function local(x, y, z, yaw, draw) {
    const base = frame;
    frame = base.clone().multiply(new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    draw();
    frame = base;
  }
  function part(type, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const xf = new THREE.Matrix4().makeRotationFromQuaternion(
      q.setFromEuler(rotation.set(rx, ry, rz, 'YXZ'))
    ).scale(v.set(w, h, d)).setPosition(x, y, z).premultiply(frame);
    if(cutting&&!cutters.filter(type,parts[type],xf,color))return;
    if(type==='flue')smokestacks.push(new THREE.Vector3().setFromMatrixPosition(xf).add(new THREE.Vector3(0,.29,0)));
    if(type==='glass'||color===0xffc764){
      const centre=new THREE.Vector3().setFromMatrixPosition(xf);
      const normal=new THREE.Vector3(0,0,1).transformDirection(xf);
      const window=type==='glass';
      lights.push({p:centre.addScaledVector(normal,window?.38:.09),power:window?.14:.52});
    }
    if (!batches.has(type)) batches.set(type, []);
    batches.get(type).push({ xf, color });
  }
  const box = (...args) => part('block', ...args);
  const soft = (...args) => part('soft', ...args);
  const bud = (...args) => part('bud', ...args);
  const glass = (...args) => part('glass', 0xffffff, ...args);

  const blade=(...args)=>part('petal',...args);
  function blossom(x,y,z,r,tone,turn){
    const n=turn>0?6:5;
    const lip=.28+.12*Math.cos(turn);
    for(let j=0;j<n;j++){
      const angle=turn+Math.PI*2*j/n,dx=r*Math.sin(angle),dy=r*Math.cos(angle);
      blade(tone,x+dx*.54,y+dy*.5,z-dy*lip*.5,r*.79,r*1.17,r*.44,-lip,.08,-angle);
    }
    bud(0xffb83c,x,y+.008,z+r*.25,r*.77,r*.71,r*.59);
  }
  function vine(x,y,z,length,dir,key){
    const n=Math.ceil(length/.066);
    for(let i=0;i<n;i++){
      const f=i/n,sign=i%2?1:-1;
      const px=x+dir*.066*Math.sin(i*.61+key),py=y-.066*i;
      const s=1.1-f*.36+pick(offsets,key,i)*7;
      const a=sign*(.42+.36*Math.sin(key+1.62*i));
      blade(pick([0x367741,0x7e9e39,0x91b447,0x5c9044],key,i),px+.043*sign,py,z+.021*Math.cos(i),
        .112*s,.163*s,.051*s,-.18+f*.31,sign*.24,a);
      if(i%4===1&&i+2<n)blossom(px,py,z+.061,.041,0xffebbf,key+i);
    }
  }
  function flowerBox(x, y, w, key) {
    soft(c.dark, x, y - .045, .094, w * .88, .151, .157);
    soft(c.oak, x, y, .187, w, .192, .28);
    soft(c.toast, x, y + .068, .17, w + .035, .05, .31);
    for (const s of sides) {
      const px = x + s * w * .342;
      box(c.dark, px, y - .034, .327, .053, .138, .019);
      soft(c.oak, px, y - .146, .13, .089, .104, .258, -.48);
    }
    const count=Math.max(4,Math.round(6.23*w));
    const group=pick(petals,b.id*7,key+11);
    for(let i=0;i<count;i++){
      const dx=x+((i+.5)/count-.5)*w;
      const variance=pick(offsets,i,key),h=y+.152+variance*3.7;
      const z=.262+variance*1.6;
      for(const sign of sides){
        const a=sign*(.7+.3*Math.sin(i+key));
        blade(sign<0?0x518137:0x7ba638,dx-sign*.041,y+.143,z,.131,.226,.087,.5,.08,a);
      }
      blade(0x6c933e,dx,h-.035,.19,.18,.199,.149);
      blossom(dx,h+.088,z+.041,.072+variance*.54,pick(group,key,i),Math.sin(key+1.4*i)*3.);
      if(i%3===1){
        blossom(dx+.054,h+.113,.15,.043,pick(group,key+5,i),i);
        vine(dx-.062,y+.087,.345,.23+Math.abs(variance)*11,1,key+i);
      }
    }
  }

  function windowAt(x, w, key, planter = true) {
    panes++;
    const y = 1.37, h = 1.03, shutter = w * .32;
    soft(c.dark, x, y, .031, w + .143, h + .143, .12);
    box(c.glass, x, y, .097, w, h, .027);
    glass(x, y, .115, w - .018, h, .013);
    box(c.plaster, x, y, .134, .045, h, .034);
    box(c.plaster, x, y + .132, .135, w, .048, .036);
    box(c.plaster, x, y - .184, .135, w, .037, .036);
    for (const s of sides) {
      const border = x + s * (w / 2 + .026);
      soft(c.sand, border, y, .118, .062, h + .08, .066);
      const sx = border + s * (shutter / 2 + .039);
      soft(c.teal, sx, y, .076, shutter, h + .105, .067, 0, s * .12);
      for (let i = -2; i <= 2; i++) {
        box(i % 2 ? c.mint : slat, sx, y + i * .165, .12, shutter * .84, .13, .045, .36);
      }
      for (const t of sides) {
        box(c.blue, sx, y + t * .464, .12, shutter, .069, .046);
        box(c.shadow, sx - s * .031, y + t * .464, .154, shutter * .68, .036, .021);
      }
    }
    soft(c.stone, x, y + .62, .07, w + .26, .138, .18);
    soft(c.plaster, x, y + .692, .092, w + .3, .068, .208);
    soft(c.sand, x, y - .607, .106, w + .255, .115, .235);
    if (planter&&b.planter!==0) flowerBox(x, y - .563, w + .17, key);
  }

  function entrance(withPot) {
    const spot=new THREE.Vector3(0,0,.21).applyMatrix4(frame);
    doorSpots.push([spot.x,spot.z]);
    const spring = 1.54;
    // 圆形气窗下半部被木门遮住，门头逐块放置楔形排列的石条。
    part('disk', c.dark, 0, spring, .041, .91, .91, .112);
    part('disk', c.gold, 0, spring, .1, .735, .735, .046);
    for (let i = -1; i <= 1; i++) {
      const a = i * .775;
      box(c.dark, .18 * Math.sin(a), spring + .18 * Math.cos(a), .134, .038, .37, .045, 0, 0, -a);
    }
    for (let i = -4; i <= 4; i++) {
      const a = i * Math.PI / 9;
      part('voussoir', i === 0 ? c.plaster : pick(rock, i), .515 * Math.sin(a), spring + .515 * Math.cos(a),
        .065, .177, i === 0 ? .23 : .157, i === 0 ? .223 : .167, 0, 0, -a);
    }
    box(c.dark, 0, .863, .064, .91, 1.43, .145);
    for (let i = -2; i <= 2; i++) {
      soft(i % 2 ? c.blue : board, i * .15, .86, .141, .144, 1.30, .054);
    }
    for (const s of sides) {
      for (let i = 0; i < 5; i++) {
        soft(pick(rock, i, s), s * .515, .328 + i * .27, .074, .156, .267, .172);
      }
      soft(c.blue, 0, .88 + s * .51, .171, .748, .088, .037);
      soft(c.shadow, -.268, .88 + s * .51, .20, .247, .052, .035);
      bud(c.toast, -.181, .88 + s * .51, .221, .031, .036, .029);
    }
    soft(c.dark, 0, 1.551, .154, .83, .091, .094);
    bud(c.gold, 0, 1.219, .184, .085, .085, .079);
    part('hoop', c.gold, 0, 1.128, .198, .175, .175, .289);
    soft(c.dark, .258, .793, .186, .069, .201, .04);
    bud(c.gold, .258, .834, .224, .102, .102, .101);
    soft(c.stone, 0, .055, .232, 1.257, .126, .465);
    soft(0xe0c299, 0, .147, .128, 1.087, .119, .27);

    // 门灯挂在拱脚上，花盆落在台阶外侧，最小开间里也不会挡住百叶窗。
    local(.516, 1.489, .31, 0, () => {
      box(c.shadow, 0, .201, -.093, .046, .047, .239);
      box(c.shadow, 0, .155, 0, .047, .104, .047);
      soft(0xffc764, 0, 0, 0, .151, .212, .15);
      for (const s of sides) {
        soft(c.shadow, 0, s * .109, 0, .205, .049, .204);
        box(c.oak, s * .071, 0, .076, .022, .208, .024);
      }
      bud(c.dark, 0, -.15, 0, .076, .08, .076);
    });
    if(withPot)local(-.85, 0, .272, 0, () => {
      part('pot', 0xb85238, 0, .124, 0, .294, .249, .294);
      part('pot', 0xda7149, 0, .243, 0, .344, .08, .344);
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4, h = .4 + .063 * Math.cos(i * 1.37);
        const dx = .118 * Math.sin(a), dz = .118 * Math.cos(a);
        bud(i % 2 ? 0x698746 : 0x7d9b4d, dx * .79, .33, dz * .79, .112, .265, .118, .74, a);
        bud(i % 2 ? 0xa574a8 : 0xdbc2ef, dx, h + .055, dz, .076, .176, .073, .28, a);
      }
    });
  }

  const fronts=frontage(b,{part,box,soft,glass,flowerBox,c,board,slat});
  function facade(span,face,level){
    if((face===1&&east)||(face===3&&west)||span<.12)return;
    const doors=level?[]:ports?.[face]??(entrances.includes(face)?[0]:[]);
    const shared=sign=>face%2===0&&((face===2?-sign:sign)<0?west:east);
    const left=-span/2,right=span/2;
    const hidden=(u,y)=>{
      const p=new THREE.Vector3(u,y,.081).applyMatrix4(frame);
      return blocked(p.x,p.z,p.y);
    };
    const n=Math.max(3,Math.round(span/.5)),step=span/n;
    const isEnd=face%2===1;
    for(let i=0;i<n;i++){
      const x=(i+.5)*step-span/2;
      if(doors.some(u=>Math.abs(x-u)<.47+step/2)||hidden(x,.12))continue;
      if(!level)soft(pick(rock,i,4),x,.121,.005,step-.008,.24,.139);
    }
    for(const sign of sides){
      if(shared(sign)||hidden(sign*span/2,1.2))continue;
      for(let i=0;i<8;i++){
        const w=i%2 ? .21:.29;
        soft(pick(rock,i,8),sign*(span/2-w/2+.019),.38+.253*i,.006,w,.244,.076);
      }
    }
    const top=level===b.f-1;
    const shift=(Number(shared(-1))-Number(shared(1)))*.036;
    const length=span+(2-Number(shared(-1))-Number(shared(1)))*.072;
    const pitched=top&&!isEnd&&!b.style;
    const pitch=pitched?(eave-space.at(0,(face===2?-1:1)*(depth/2+.18)))/.18:0;
    const lip=pitched?Math.min(.131,.115/pitch):.131;
    soft(c.dark,shift,2.39,(lip-.041)/2,length,.128,lip+.041);
    if(!top||isEnd||b.style){
      soft(c.oak,shift,2.49,.045,length,.094,.13);
      if(level>0)for(const sign of sides){
        soft(c.oak,sign*(span/2-.11),1.21,.048,.134,2.43,.118);
        box(c.dark,sign*(span/2-.34),2.12,.053,.092,.72,.1,0,0,-sign*.749);
      }
    }else{
      // A deep gambrel eave can descend through a standard horizontal
      // bracket. Keep the outer end tucked under this particular pitch.
      const reach=Math.min(.254,.235/pitch),fall=Math.max(.044,pitch*reach-.048);
      const tilt=Math.atan2(fall,reach+.043);
      for(let i=0;i<=n;i++){
        const x=(i/n-.5)*(span-.21);
        if(hidden(x,2.29))continue;
        soft(c.oak,x,2.34-fall/2,(reach-.043)/2,.093,.122,Math.hypot(reach+.043,fall),tilt);
        box(c.toast,x,2.34-fall,reach+.003,.078,.083,.014,tilt);
      }
    }
    for(const u of doors)local(u,0,0,0,()=>entrance(u-left>1.11&&!hidden(-.86,.41)));
    // Split the usable wall at the actual porch offsets and the silhouettes of
    // adjacent buildings. Never squeeze a shutter into a neighbouring wall.
    const bld=b;
    let windowKey=0;
    function bay(a,b){
      const free=b-a;
      if(free<1.02)return;
      if(bld.front){
        const deep=(x,r)=>[-r,0,r].every(dx=>{
          const p=new THREE.Vector3(x+dx,1.14,.88).applyMatrix4(frame);
          return !blocked(p.x,p.z,p.y);
        });
        const n=fronts.draw({a,end:b,level,face,key:level*47+face*17+windowKey,deep});
        windowKey+=n;panes+=n;return;
      }
      const count=Math.max(1,Math.floor((free+.22)/(1.51*(bld.spacing||1))));
      const step=free/count;
      for(let i=0;i<count;i++){
        const x=a+(i+.5)*step,w=Math.min(.873,(step-.16)/1.7);
        windowAt(x,w,level*37+face*13+windowKey++ + 7*Number(west),face===0||(level+i+face)%3===1);
      }
    }
    const min=left+(shared(-1)?.05:.18),max=right-(shared(1)?.05:.18);
    let begin=null;
    const nSteps=Math.max(1,Math.ceil((max-min)/.066));
    for(let j=0;j<=nSteps;j++){
      const x=min+(max-min)*j/nSteps;
      const usable=j<nSteps&&!doors.some(u=>Math.abs(x-u)<.706)&&
        !hidden(x,.81)&&!hidden(x,1.89);
      if(usable&&begin===null)begin=x;
      if(!usable&&begin!==null){bay(begin,x);begin=null}
    }
    if(top&&b.ivy!==0&&span>2.89&&(b.ivy===2||(b.id+2*face+level)%5<2)){
      // Climbing stems cling to an exposed quoin, clear of the porch arch.
      for(const side of b.ivy===2?sides:[(b.id+face)%2?1:-1]){
        if(shared(side)||hidden(side*(span/2-.15),1.8)||doors.some(x=>Math.abs(side*span/2-x)<1.03))continue;
        for(let i=0;i<3;i++){
          const u=side*(span/2-.046-.092*i);
          const len=(b.ivy===2?1.28:1)*[.71,1.13,.51][i];
          vine(u,2.26-.024*i,.106+.027*i,len,side,i*17+face);
        }
      }
    }
    if(!isEnd||!top||b.style||b.form===1||!trim[face===1?1:0])return;
    // Opposite gables see opposite offsets. Measure every fitting from the
    // actual apex to its own eave, including the shorter half of a saltbox.
    const sign=face===1?-1:1,apex=sign*space.offset;
    const along=u=>apex+u*span/2-Math.abs(u)*apex;
    const clearance=x=>Math.min(space.at(0,sign*(x-.062)),space.at(0,sign*(x+.062)))-eave;
    if(hidden(apex,2.52+rise*.32))return;
    if(b.front===1){
      for(const u of [-.65,-.33,0,.33,.65]){
        const x=along(u),high=clearance(x)-.106;
        if(high>.14)fronts.beam(x,2.51,x,2.52+high,.055,.104);
      }
      for(const a of sides){
        const x=along(a*.69),high=Math.min(clearance(apex)-.104,rise*.72);
        if(clearance(x)>.16&&high>.18)fronts.beam(x,2.54,apex,2.52+high,.07,.091);
      }
    }else{
      const y=2.52+rise*.32;
      const room=space.planes.every(([,s,k])=>k+s*space.offset-eave-rise*.32>.403*Math.hypot(1,s));
      if(rise>1.06&&room){
        part('disk',c.dark,apex,y,.028,.71,.71,.105);
        part('disk',c.glass,apex,y,.086,.61,.61,.033);
        part('hoop',c.sand,apex,y,.108,.648,.648,.96);
        box(c.plaster,apex,y,.125,.049,.574,.043);
        box(c.plaster,apex,y,.125,.574,.049,.043);
      }
      for(const a of sides){
        const x=along(a*.69),u=along(a*.36);
        const high=Math.min(rise*.32,clearance(u)-.103);
        if(high>.12&&clearance(x)>.1&&(!room||Math.abs(u-apex)>.46))fronts.beam(x,2.5,u,2.52+high,.046,.092,c.oak);
      }
    }
  }

  // 屋脊沿 X。坡面上的每行瓦错开半格，伸出屋檐的边瓦按剩余长度裁短。
  function roof(span, run, rise, height, small) {
    const angle = Math.atan2(rise, run);
    const length = Math.hypot(run, rise);
    const across = small ? .212 : .318;
    const count = small ? 4 : Math.max(4,Math.ceil(length/.27));
    const pitch = length / count, unit = small ? .65 : 1;
    const start=small?-span/2:roofEnds[0],end=small?span/2:roofEnds[1];
    if(end-start<.02)return;
    span=end-start;
    const mid=(end+start)*.5;
    const anchor=west||east?b.x*Math.cos(b.angle)-b.z*Math.sin(b.angle)+center:0;
    for (const s of sides) {
      if(!small)cutters.select(space.mask(space.planes[s>0?0:1],false));
      local(mid, height, 0, s < 0 ? Math.PI : 0, () => {
        box(c.dark, 0, -rise / 2, run / 2, span, .12 * unit, length, angle);
        soft(c.oak, 0, -rise - .016, run, span + .02, .139 * unit, .115 * unit);
        soft(c.toast, 0, -rise - .046 * unit, run + .045 * unit, span, .037 * unit, .051 * unit);
        for (let row = 0; row < count; row++) {
          const offset = row%2/2-(small?0:((anchor+mid)*s/across)%1);
          const extent = Math.ceil(span / (2 * across))+2;
          for (let i = -extent; i <= extent; i++) {
            const pos=(i+offset)*across;
            const joinLeft=!small&&(s===1?west:east),joinRight=!small&&(s===1?east:west);
            // A course owns every shingle whose centre falls in its half-open
            // interval. A shared end never squeezes a shingle into two slivers.
            if(joinLeft&&pos< -span/2-1e-6||joinRight&&pos>=span/2-1e-6)continue;
            const l=Math.max(joinLeft?-Infinity:-span/2,pos-across/2);
            const r=Math.min(joinRight?Infinity:span/2,pos+across/2);
            if (r - l < .009) continue;
            const key=small?i:Math.round(s*(l+r)*.5/across+(mid+anchor)/across);
            const jitter = pick(offsets,key+47,row+31);
            const t = (row + .51) / count + jitter * unit / length;
            const pad = (.098 + pick(offsets,key,row+45)*.29)*unit;
            part('tile',pick(clays,key,row), (l + r) / 2,
              -rise * t + pad * Math.cos(angle), run * t + pad * Math.sin(angle),
              r - l, .063 * unit, pitch * 1.225, angle - .172 + jitter,
              pick(offsets,key+67,row), jitter * .8);
          }
        }
        for (const side of sides) {
          if(!small&&!trim[side*s<0?0:1])continue;
          soft(0x743e2e, side * span / 2, -rise / 2, run / 2,
            .098 * unit, .196 * unit, length + .152 * unit, angle);
          soft(clays[2], side * span / 2, -rise / 2 + .08 * unit, run / 2 + .068 * unit,
            .104 * unit, .086 * unit, length + .149 * unit, angle);
        }
      });
    }
    if(!small)cutters.select(space.capMask());
    const ridgePitch = small ? .26 : .4;
    const n = Math.ceil(span / (2 * ridgePitch));
    for (let i = -n; i <= n; i++) {
      const l = Math.max(-span/2,(i-.5)*ridgePitch);
      const r = Math.min(span/2,(i+.5)*ridgePitch);
      if(r-l<.014)continue;

      part('pot', clays[i % 3 === 0 ? 1 : 2], mid+(l+r)/2, height + .079 * unit, 0,
        .265 * unit, r-l+.018, .265 * unit, 0, 0, Math.PI / 2);
      part('pot', clays[0], mid+l, height + .079 * unit, 0,
        .297 * unit, .049 * unit, .297 * unit, 0, 0, Math.PI / 2);
    }
  }

  function shapedRoof(){
    const {planes,offset,bend,hip}=space;
    // Lay each pitch in its own tangential frame. The envelope clips both
    // the supporting boards and the staggered tile courses at the hips.
    for(const [index,plane] of planes.entries()){
      const side=index%2?-1:1,hipEnd=b.form===1&&index>=2;
      const lower=b.form===2&&index>=2;
      const start=hipEnd?half-hip:lower?bend:offset*side;
      const stop=hipEnd?half+.22:b.form===2&&!lower?bend:depth/2+.22;
      const run=stop-start,slope=Math.hypot(plane[0],plane[1]);
      const top=lower?space.at(0,bend):peak;
      const angle=Math.atan(slope),len=Math.hypot(1,slope)*run;
      const span=hipEnd?depth+.44:roofEnds[1]-roofEnds[0],mid=hipEnd?0:(roofEnds[1]+roofEnds[0])/2;
      const yaw=(hipEnd?Math.PI/2:0)+(side<0?Math.PI:0);
      cutters.select(space.mask(plane));
      local(hipEnd?side*start:mid,top,hipEnd?0:side*start,yaw,()=>{
        box(c.dark,0,-slope*run/2,run/2,span,.13,len+.015,angle);
        const rows=Math.max(2,Math.ceil(len/.269)),pitch=len/rows;
        const cols=Math.ceil(span/.316);
        for(let row=0;row<rows;row++){
          const t=(row+.51)/rows,u=span/cols;
          for(let i=0;i<=cols;i++){
            const a=Math.max(0,(i-(row%2)*.5)*u),e=Math.min(span,(i+1-(row%2)*.5)*u);
            if(e-a<.012)continue;
            const x=(a+e-span)*.5;
            const jitter=pick(offsets,i+33,row+index*11);
            const dz=run*t+.097*Math.sin(angle);
            if(b.form===1&&space.at(hipEnd?side*(start+dz):x,hipEnd?x:side*(start+dz))<top-slope*run*t-.39*Math.max(1,slope))continue;
            part('tile',pick(clays,i+index*7,row),x,-slope*run*t+.098*Math.cos(angle)+jitter*.18,dz,
              e-a,.064,pitch*1.234,angle-.157+jitter,jitter,jitter*.52);
          }
        }
        if(b.form!==2||lower){
          soft(c.oak,0,-slope*run-.017,run,span,.152,.12);
          soft(c.toast,0,-slope*run-.065,run+.045,span,.046,.064);
        }
        if(b.form!==1)for(const s of sides){
          if(!trim[s*side<0?0:1])continue;
          soft(c.oak,s*span/2,-slope*run/2,run/2,.115,.19,len+.1,angle);
          soft(clays[2],s*span/2,-slope*run/2+.08,run/2+.081,.119,.087,len+.125,angle);
        }
      });
    }
    if(b.form===2){
      for(const sign of sides){
        const z=sign*space.bend,y=space.at(0,z);
        cutters.select(space.capMask());
        const n=Math.ceil((roofEnds[1]-roofEnds[0])/.316);
        for(let i=0;i<n;i++){
          const width=(roofEnds[1]-roofEnds[0])/n,x=roofEnds[0]+width*(i+.5);
          part('tile',pick(clays,i,49),x,y+.072,z+sign*.105,width+.006,.085,.346,
            Math.atan(b.roof*.96),sign<0?Math.PI:0);
        }
      }
    }
    const l=b.form===1?-half+hip:roofEnds[0],r=b.form===1?half-hip:roofEnds[1];
    cutters.select(space.capMask());
    const n=Math.ceil((r-l)/.38);
    for(let i=0;i<n;i++){
      const x=l+(i+.5)*(r-l)/n;
      part('pot',pick(clays,i,3),x,peak+.08,offset,.27,(r-l)/n+.019,.27,0,0,Math.PI/2);
      part('pot',clays[1],x-(r-l)/n*.5,peak+.08,offset,.3,.039,.3,0,0,Math.PI/2);
    }
  }
  function dormer(x) {
    dormers++;
    const z=depth*.387, offset=space.at(x,z)-2.73;
    local(x, offset, z, 0, () => {
      box(c.plaster, 0, 3.182, -.518, .928, .771, 1.036);
      part('gable', c.plaster, 0, 3.567, -.518, .928, .375, 1.036);
      soft(c.dark, 0, 3.583, .043, .915, .071, .102);
      for (const side of sides) {
        soft(c.oak, side * .426, 3.222, .036, .073, .667, .09);
      }
      soft(c.oak, 0, 3.282, .043, .595, .596, .093);
      glass(0, 3.282, .098, .478, .505, .043);
      box(c.sand, 0, 3.282, .134, .045, .511, .039);
      box(c.sand, 0, 3.33, .134, .506, .044, .039);
      soft(c.stone, 0, 2.98, .076, .811, .102, .226);
      soft(c.dark, 0, 2.907, .118, .957, .063, .173);
      local(0, 0, -.475, Math.PI / 2, () => roof(1.319, .592, .486, 3.942, true));
    });
  }

  function chimney(x) {
    local(x, peak-4.08-.12, space.offset-.31, 0, () => {
      const brick = [0xc47953, 0xd99169, 0xad6043, 0xd08b60, 0xc37250, 0xd7815e];
      soft(0xdab395, 0, 4.086, 0, .521, 1.283, .521);
      for (let i = 0; i < 7; i++) {
        local(0, 3.518 + i * .174, 0, (i % 2) * Math.PI / 2, () => {
          for (const s of sides) soft(pick(brick, s, i), 0, 0, s * .139, .55, .167, .269);
        });
      }
      soft(0x965239, 0, 4.671, 0, .655, .107, .653);
      soft(c.stone, 0, 4.77, 0, .64, .105, .637);
      soft(c.sand, 0, 4.852, 0, .744, .104, .732);
      part('flue', 0xc36848, 0, 4.904, 0, 1, 1, 1);
      part('pot', 0x302627, 0, 4.923, 0, .301, .035, .301);
    });
  }

  part('plaster',c.plaster,0,eave/2,0,width,eave,depth);
  for(let j=0;j<b.f;j++){
    for(let face=0;face<4;face++){
      const angle=face*Math.PI/2;
      local(Math.sin(angle)*half,j*2.52,Math.cos(angle)*depth/2,angle,
        ()=>facade(face%2?depth:width,face,j));
    }
  }
  if(!b.style){
    cutting=true;
    const start=Math.max(-half,roofEnds[0]),end=Math.min(half,roofEnds[1]);
    cutters.select(space.volume());
    if(b.form){
      box(c.plaster,(start+end)/2,eave+rise/2,0,end-start,rise,depth);
      shapedRoof();
    }else{
      part('gable',c.plaster,(start+end)*.5,eave,0,depth,rise,Math.max(.01,end-start),0,Math.PI/2);
      const run=depth/2+.22;
      roof(width+.44,run,b.roof*run,peak,false);
    }
    cutters.select(null);cutting=false;
    for(const [a,end] of space.hips){
      const vec=new THREE.Vector3(...end).sub(new THREE.Vector3(...a));
      const len=vec.length(),n=Math.ceil(len/.32);
      const yaw=-Math.atan2(vec.z,vec.x),roll=Math.atan2(vec.y,Math.hypot(vec.x,vec.z));
      for(let i=0;i<n;i++){
        const v=vec.clone().multiplyScalar((i+.5)/n).add(new THREE.Vector3(...a));
        part('pot',pick(clays,i,1),v.x,v.y,v.z,.235,len/n+.029,.235,0,yaw,roll-Math.PI/2);
      }
    }
    if(b.dormer!==0&&rise>1.34&&b.roof>.75&&b.form!==2){
      const k=b.form===1?1:Math.min(4,windows);
      for(let i=0;i<k;i++){
        const x=width*((i+.5)/k-.5)*.94;
        if(width>1.55&&(b.form!==1||width-2*space.hip>1.26)&&x>roofEnds[0]+.72&&x<roofEnds[1]-.72&&
          [-.68,0,.68].every(dx=>[depth*.387,depth*.387-.68].every(z=>coverAt(x+dx,z)<peak-depth*.387*b.roof+.16)))dormer(x);
      }
    }
    // The flashing wraps around the tower, rising and falling with the roof.
    for(const [a,end] of space.collars){
      const v=new THREE.Vector3(...end).sub(new THREE.Vector3(...a));
      const mid=v.clone().multiplyScalar(.5).add(new THREE.Vector3(...a));
      const yaw=-Math.atan2(v.z,v.x),roll=Math.atan2(v.y,Math.hypot(v.x,v.z));
      box(0x594b42,mid.x,mid.y-.02,mid.z,v.length()+.036,.158,.152,0,yaw,roll);
      part('pot',0xa97e57,mid.x,mid.y+.052,mid.z,.078,v.length()+.025,.078,0,yaw,roll-Math.PI/2);
    }
    // A narrow lead valley sits below the tile lips, following both slopes.
    for(const [a,b] of plan.valleys){
      const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
      const mid=v.clone().multiplyScalar(.5).add(new THREE.Vector3(...a));
      const yaw=-Math.atan2(v.z,v.x),roll=Math.atan2(v.y,Math.hypot(v.x,v.z));
      soft(0x78695c,mid.x,mid.y+.019,mid.z,v.length(),.075,.207,0,yaw,roll);
      soft(0xb59473,mid.x,mid.y+.057,mid.z,v.length(),.058,.061,0,yaw,roll);
    }
    if(b.chimney!==0&&width>1.64){
      const edge=b.form===1?Math.max(.02,half-space.hip-.08):half-.573;
      const choices=west&&!east?[edge,-edge]:[-edge,edge];
      for(const x of choices){
        if(x>roofEnds[0]+.4&&x<roofEnds[1]-.4&&[-.38,.38].every(dx=>[space.offset-.67,space.offset+.08].every(z=>coverAt(x+dx,z)<peak-.42))){
          chimney(x);break;
        }
      }
    }
  }else{
    soft(c.sand,0,eave,0,width+.2,.16,depth+.2);
    soft(c.toast,0,eave+.097,0,width-.09,.07,depth-.09);
    for(let face=0;face<4;face++){
      const angle=face*Math.PI/2,span=face%2?depth:width;
      local(Math.sin(angle)*half,eave,Math.cos(angle)*depth/2,angle,()=>{
        const n=Math.round(span/.87);
        soft(c.stone,0,.18,0,span+.13,.26,.26);
        for(let i=0;i<n;i++){
          const x=((i+.5)/n-.5)*span;
          soft(c.plaster,x,.461,0,.48,.36,.295);
          soft(c.sand,x,.656,0,.53,.081,.34);
        }
      });
    }
  }
  const house=new THREE.Group();
  house.userData={panes,dormers,front:b.front||0,form:b.form||0,entrances,lights,smokestacks,doorSpots,roofEnds,trim};
  const tint = new THREE.Color();
  for (const [kind, items] of batches) {
    const mesh = new THREE.InstancedMesh(
      new THREE.BufferGeometry().copy(parts[kind]),
      new THREE.MeshStandardMaterial({
        roughness: kind === 'glass' ? .35 : .89,
        vertexColors: parts[kind].hasAttribute('color'),
      }),
      items.length
    );
    mesh.name = kind;
    items.forEach(({ xf, color }, i) => {
      mesh.setMatrixAt(i, xf);
      mesh.setColorAt(i, tint.setHex(color));
    });
    mesh.castShadow = kind!=='petal';mesh.receiveShadow=true;
    house.add(mesh);
  }
  cutters.append(house);
  return house;
}
