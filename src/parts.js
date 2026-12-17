import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function randomStream(seed) {
  return () => ((seed=Math.imul(1664525,seed)+1013904223>>>0) / 4294967296);
}

// One batch for all copies of a given geometry, even if individually tinted.
export function parts() {
  const sets=new Map();
  const obj=new T.Object3D();
  const shapes={
    brick:()=>new RoundedBoxGeometry(1,1,1,1,.074),
    box:()=>new T.BoxGeometry(),
    ball:()=>new T.IcosahedronGeometry(1,1),
    rock:()=>new T.DodecahedronGeometry(1,0),
    bead:()=>new T.IcosahedronGeometry(1,0),
    leaf:()=>new T.OctahedronGeometry(1),
    stick:()=>new T.CylinderGeometry(.7,1,1,7),
    pine:()=>new T.ConeGeometry(1,1,10),
    disc:()=>new T.CylinderGeometry(1,.95,1,8),
  };
  function add(name,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    if(!sets.has(name)) sets.set(name,[]);
    obj.position.set(x,y,z); obj.scale.set(w,h,d);
    obj.rotation.set(rx,ry,rz,'YXZ'); obj.updateMatrix();
    sets.get(name).push([obj.matrix.clone(),new T.Color(color)]);
  }
  function build() {
    const root=new T.Group();
    const mat=new T.MeshLambertMaterial();
    for(const [name,items] of sets) {
      const m=new T.InstancedMesh(shapes[name](),mat,items.length);
      items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,c)});
      m.name=name;
      m.castShadow=name!=='leaf' && name!=='bead';
      m.receiveShadow=true; root.add(m);
    }
    return root;
  }
  return {add,build};
}

// Bake contact shade into soft transparent ellipses on the ground.
let shadeMap;
export function shade(parent,x,z,w,d,opacity=.4) {
  if(typeof document==="undefined")return;
  if (!shadeMap) {
    const canvas=document.createElement('canvas'); canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d');
    const g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'#fff'); g.addColorStop(.48,'#ffffff99'); g.addColorStop(1,'#ffffff00');
    ctx.fillStyle=g; ctx.fillRect(0,0,96,96); shadeMap=new T.CanvasTexture(canvas);
  }
  const m=new T.Mesh(new T.PlaneGeometry(w,d,Math.min(14,Math.ceil(w*1.6)),Math.min(14,Math.ceil(d*1.6))),new T.MeshBasicMaterial({
    map:shadeMap,color:0x493322,opacity,transparent:true,depthWrite:false
  }));
  m.userData.contact=true;
  m.position.set(x,.008,z); m.rotation.x=-Math.PI/2; parent.add(m);
}

export function release(group) {
  group.removeFromParent();
  const resources=new Set();
  group.traverse(o=>{
    if (o.isInstancedMesh) o.dispose();
    if (o.geometry) resources.add(o.geometry);
    if(o.material) for(const m of [o.material].flat()) resources.add(m);
  });
  resources.forEach(r=>r.dispose());
}
