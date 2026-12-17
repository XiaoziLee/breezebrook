import {defaults,loadDocument} from './layout.js';
import {readFileSync} from 'node:fs';
const from=(kind,o,i)=>({id:i,kind,...defaults[kind],...o});
const hall=(id,x,z,w,d,f,angle,c,roof,front,form,detail={})=>from('house',{x,z,w,d,f,angle,c,roof,front,form,wood:4,...detail},id);
const items=[
 hall(1,-.28,0,9.45,4.22,2,0,0,1.12,1,0),
 from('tower',{x:-3.4,z:1.12,r:1.64,f:3,roof:1.57,c:1},2),
 from('tower',{x:3.32,z:1.27,r:1.7,f:2,roof:1.61,c:2},3),
 hall(4,1.29,-1.97,6.61,3.75,2,-1.15,3,1.17,2,2,{chimney:0}),
 from('path',{points:[[-.21,2.05],[.21,4.28],[2.22,6.04],[3.31,9.8]],style:1},5),
 from('hill',{x:0,z:-4.12,r:17,h:3.4,style:1},6),
 ...[[-4.76,3.36], [4.58,3.43],[-1.12,2.98],[1.17,3.29]].map(([x,z],i)=>from('flowers',{points:[[x-.36,z],[x+.35,z+.1]],w:1,c:i},7+i)),
 ...[[-7.11,1.24,2],[-6.8,-2.92,3],[-7.9,-1.2,1],[6.81,-.43,0],[6.9,-3.46,1],[5.64,-4.6,3],[-4.2,-4.72,0],[-4,-6.22,1],[.06,-6.19,3],[-5.8,3.69,5],[5.98,3.82,5],[-4.34,5.11,5]].map(([x,z,c],i)=>from('tree',{x,z,c,size:.97},11+i)),
 from('prop',{x:1.99,z:4.21,c:3,angle:-1.5},23)
];
export const samples={
  twin:{items,view:{x:.2,z:-1.45,h:14.83,alt:.56,az:.31,hour:15.3}},
  spire:{items,view:{x:1.62,z:-4.62,h:9.56,alt:.835,az:.33,hour:14.7}},
  peer:{items:[...items.filter(o=>o.id!==2&&o.id!==3),
    hall(24,2.73,1.83,5.95,3.34,2,-1.082,2,1.32,4,1),
    hall(25,-1.75,1.09,5.71,3.3,2,1.09,4,1.06,2,3)],view:{x:.36,z:-3.5,h:10.67,alt:1.006,az:-.22,hour:14.61}},
  lane:{items:loadDocument(JSON.parse(readFileSync(new URL('溪湾山城.json',import.meta.url)))),
    view:{x:14.58,z:-13.81,h:6.3,alt:1.234,az:1.48,hour:13.6}},
  grade:{items:[from('hill',{x:-2,z:0,r:7,h:5,style:1},1),
    hall(2,-2.3,0,4.6,3.2,1,0,1,1.22,2,3),
    from('path',{points:[[.18,.08],[2.96,.625],[6,.72],[8,.72]],w:1.42,style:2},3)],
    view:{x:2,z:1.35,h:10.44,alt:.579,az:.63,hour:14.67}}
};
export const testScene=k=>({version:1,preset:'empty',...samples[k]});
