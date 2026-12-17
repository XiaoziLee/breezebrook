import * as T from 'three';
import {farDetails} from './cottage.js';
import {height,isBuilding} from './layout.js';
import {release} from './parts.js';

const flat=new T.BoxGeometry();
const cheap={...farDetails,soft:flat,brick:flat,bud:new T.IcosahedronGeometry(.5,0),
  petal:new T.OctahedronGeometry(.5),rock:new T.IcosahedronGeometry(1,0)};
const shapes=new Set(Object.keys(cheap));
const tiny=new Set(['petal','bud','hoop','bead','leaf']);

// Keep full originals on the object and share a small set of distant templates.
// Restoring the originals before release prevents disposal of shared geometry.
export function population(group,o,field){
  const meshes=[];
  const bounds=new T.Sphere(),point=bounds.center;
  if(isBuilding(o)){
    const h=height(o);
    point.set(o.x,h/2,o.z);
    bounds.radius=Math.hypot(h/2,o.r||Math.hypot(o.w,o.d)/2)+1.2;
  }else if(o.kind==='wall'){
    const box=new T.Box3();
    for(const [x,z] of o.points)box.expandByPoint(new T.Vector3(x,0,z));
    box.getBoundingSphere(bounds);
    bounds.radius+=o.h+1+(field?.active?Math.max(field.high,-field.low):0);
  }else{
    point.set(o.x,o.size*(o.kind==='prop'?1:2.44),o.z);
    bounds.radius=o.size*(o.kind==='prop'?2.9:4.51);
  }
  point.y+=group.position.y;
  group.traverse(m=>{
    if(!m.isInstancedMesh||(!shapes.has(m.name)&&!tiny.has(m.name)))return;
    // A geometry that needs vertex colours must retain that attribute.
    const coarse=cheap[m.name];
    const low=coarse&&(!m.material.vertexColors||coarse.attributes.color)?coarse:m.geometry;
    meshes.push({m,original:m.geometry,low,small:tiny.has(m.name),shadow:m.castShadow});
  });
  let level=0;
  function choose(n){
    if(level===n)return;
    level=n;
    for(const {m,original,low,small,shadow} of meshes){
      m.geometry=n?low:original;
      if(small)m.visible=n<2;
      m.castShadow=shadow&&!(n&&small);
    }
  }
  return {bounds,choose,dispose(){choose(0);release(group)}};
}
