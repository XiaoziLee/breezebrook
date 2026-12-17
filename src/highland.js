import {defaults,loadDocument} from './layout.js';
export const hillViews={
  town:{x:0,z:-4.56,h:57,alt:.652,az:-.23,hour:15.55},
  square:{x:.28,z:-5.2,h:17.6,alt:.59,az:-.32,hour:14.65},
  gate:{x:0,z:-11.76,h:10.9,alt:.525,az:.006,hour:15.48},
  keep:{x:.06,z:-21.86,h:33,alt:.618,az:.143,hour:15.22},
  quay:{x:-2.55,z:9.83,h:23,alt:.508,az:-.7,hour:16.4},
  wings:{x:33.6,z:-21.96,h:15.8,alt:.77,az:-.24,hour:14.71},
  back:{x:33.65,z:-21.8,h:16.7,alt:.852,az:2.569,hour:11.05},
  street:{x:-14.8,z:-5.51,h:12.5,alt:.496,az:-.41,hour:15.26},
  dusk:{x:0,z:-4,h:40,alt:.566,az:-.28,hour:19.16},
  map:{x:0,z:0,h:83,alt:1.566,az:0,hour:15.45},
};
// Keep the original waterfront, but set individual roof lines and openings.
// These are ordinary saved house and hill parameters, not special scenery.
export function hillside(doc){
  const dress={
    26:[2,2,1.14],31:[2,3,1.16],33:[1,1,1.28],35:[0,1,1.11],37:[0,3,1.11],
    39:[3,0,1.06],41:[1,4,1.05],43:[3,2,1.31],45:[0,0,.92],47:[1,2,1.17],
    49:[3,4,1.29],51:[0,1,.86],53:[2,0,1.08],55:[1,3,1.28],57:[3,2,.99],
    59:[2,1,1.03],61:[3,4,1.14],63:[1,2,1.19],65:[0,1,1.29],67:[1,3,1.04],
    69:[0,0,1.12],71:[2,4,1.27],73:[3,1,.99],75:[1,4,1.13],77:[2,2,1.04],
    79:[0,1,1.23],81:[3,0,1.05],83:[1,4,1.33],
  };
  const items=loadDocument(doc);
  for(const b of items)if(b.kind==='house'&&dress[b.id]){
    [b.form,b.front,b.roof]=dress[b.id];
    b.spacing=({26:1.18,31:1.06,33:.89,39:1.21,43:1.24,49:1.09,65:.94,69:1.25,77:1.31,81:1.24})[b.id]||1;
    if([33,39,43,45,49,57,61,71,77].includes(b.id))b.dormer=0;
    if([35,49,55,61,69,73,81].includes(b.id))b.chimney=0;
    if([33,43,47,61,75].includes(b.id))b.wood=4;
    if([31,49,55,65].includes(b.id))b.wall=2;
  }
  for(const [id,x,z] of [[253,27.3,-25.3],[255,30.6,-26.4],[256,35,-25.7],[257,39.6,-25],[258,40.62,-21.1],[259,26.97,-23.52],[260,42.5,-16.64],[261,43.3,-12.1]]){
    const t=items.find(o=>o.id===id);if(t)Object.assign(t,{x,z});
  }
  // Share one landing with the cross street on both sides of the east gate.
  for(const id of [52,58]){
    const path=items.find(o=>o.id===id);
    if(path?.points)path.points[path.points.length-1]=[14.39,-13.48];
  }
  let id=451;
  const add=(kind,fields)=>items.push({id:id++,kind,...defaults[kind],...fields});
  const wing=(x,z,w,d,angle,roof,c,front,form=0)=>add('house',{
    x,z,w,d,f:2,angle:angle*Math.PI/180,roof,c,front,form,wall:0,wood:4,chimney:0,dormer:0,
  });
  wing(33.6,-21.54,9.4,4.4,0,1.07,0,1);
  wing(30.17,-20.02,6.37,3.52,61,1.19,2,2);
  wing(37.35,-20.17,6.07,3.75,-52,.92,4,4,2);
  const walk=(...points)=>add('path',{w:1.31,points,style:1});
  walk([33.58,-19.23],[33.62,-16.76],[32.85,-14.1],[31.29,-13.48]);
  walk([28.72,-17.08],[28.26,-15.62],[28.37,-14.21]);
  walk([39.3,-17.58],[39.33,-14.75],[36.07,-12.62],[33.26,-10.39]);
  for(const [x,z,angle] of [[31.34,-16.11,.15],[35.92,-15.94,3.06]])add('prop',{x,z,angle,c:3,size:1});
  for(const [x,z,r,h,style] of [
    [0,-26.5,22.4,4.78,1],[-25,-18.97,21,3.67,0],[27,-25.33,24.6,3.91,0],
    [35,-24.71,13.44,1.51,1],[-32,28.1,21.3,3.8,0],[25.63,34,23.6,4.81,0],
    [0,-56,34,8.7,0],[-44,-44,28,6.79,0],[61,-36,34,9.2,0],[-70,-17,35,6.28,0],
    [66,49,35,6.54,0],[-52,67,41,8.41,0],[0,-.19,8.42,0,2]
  ])add('hill',{x,z,r,h,style});
  return {version:1,preset:'hills',items,view:hillViews.town};
}
