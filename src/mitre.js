import * as T from 'three';

// Preserve instancing everywhere except the few pieces that cross the hip.
// Clipping the actual mesh keeps selection, silhouettes and shadows consistent.
export function mitreCuts(cuts,center){
  const chunks=new Map(),pos=new T.Vector3(),inv=new T.Matrix3(),n=new T.Vector3(),col=new T.Color();
  const edges=cuts.map(({x,dir,sz})=>({a:dir,b:sz,y:0,c:-dir*(center+x)}));
  const ab=new T.Vector3(),ac=new T.Vector3();
  let keep=edges,holes=[];
  function select(mask){
    keep=mask?[...edges,...mask.keep]:edges;
    holes=mask?.holes||[];
  }
  function filter(type,geometry,xf,tint){
    if(!keep.length&&!holes.length)return true;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    const m=xf.elements;
    // Interval of a plane over the transformed template box. Most tiles
    // can be accepted or suppressed without looking at a single triangle.
    function classify({a,b,c,y}){
      const u=a*m[0]+y*m[1]+b*m[2],v=a*m[4]+y*m[5]+b*m[6],w=a*m[8]+y*m[9]+b*m[10];
      const h=c+a*m[12]+y*m[13]+b*m[14];
      const lo=h+u*(u<0?max.x:min.x)+v*(v<0?max.y:min.y)+w*(w<0?max.z:min.z);
      if(lo>1e-7)return 1;
      const hi=h+u*(u>0?max.x:min.x)+v*(v>0?max.y:min.y)+w*(w>0?max.z:min.z);
      return hi<=1e-7?-1:0;
    }
    const active=[],remove=[];
    for(const cut of keep){
      const result=classify(cut);
      if(result===1)return false;
      if(!result)active.push(cut);
    }
    outer:for(const hole of holes){
      const portion=[];
      for(const cut of hole){
        const result=classify(cut);
        if(result===1)continue outer;
        if(!result)portion.push(cut);
      }
      if(!portion.length)return false;
      remove.push(portion);
    }
    if(!active.length&&!remove.length)return true;
    if(!chunks.has(type))chunks.set(type,{p:[],n:[],c:[]});
    const out=chunks.get(type),{position,normal,color}=geometry.attributes;
    inv.getNormalMatrix(xf);
    const read=i=>{
      if(geometry.index)i=geometry.index.getX(i);
      const p=pos.fromBufferAttribute(position,i).applyMatrix4(xf).clone();
      const v=n.fromBufferAttribute(normal,i).applyMatrix3(inv).normalize().clone();
      const c=col.setHex(tint).clone();
      if(color)c.multiply(col.fromBufferAttribute(color,i));
      return {p,v,c};
    };
    function clip(poly,plane,outer=false){
      const {a,b,c,y}=plane;
      const result=[];
      for(let j=0;j<poly.length;j++){
        const u=poly[j],v=poly[(j+1)%poly.length];
        const d=a*u.p.x+y*u.p.y+b*u.p.z+c,e=a*v.p.x+y*v.p.y+b*v.p.z+c;
        if((d>0)===outer)result.push(u);
        if((d>0)!==(e>0)){
          const t=d/(d-e);
          result.push({p:u.p.clone().lerp(v.p,t),v:u.v.clone().lerp(v.v,t).normalize(),c:u.c.clone().lerp(v.c,t)});
        }
      }
      return result;
    }
    for(let k=0;k<(geometry.index?.count??position.count);k+=3){
      let poly=[read(k),read(k+1),read(k+2)];
      for(const cut of active)poly=clip(poly,cut);
      if(poly.length<3)continue;
      let pieces=[poly];
      for(const hole of remove){
        const rest=[];
        for(let inside of pieces){
          // Reject whole triangles before splitting them into one fragment
          // per facet of a round neighbour. This also bounds the cost when
          // many tapered towers share the same roof.
          if(hole.length>5&&hole.some(({a,b,c,y})=>inside.every(({p})=>a*p.x+b*p.z+y*p.y+c>0))){
            rest.push(inside);continue;
          }
          for(const cut of hole){
          const outside=clip(inside,cut,true);
          if(outside.length>2)rest.push(outside);
          inside=clip(inside,cut);
          if(inside.length<3)break;
          }
        }
        pieces=rest;
      }
      for(const pts of pieces)for(let j=1;j<pts.length-1;j++){
        const a=pts[0],b=pts[j],d=pts[j+1];
        if(ab.subVectors(b.p,a.p).cross(ac.subVectors(d.p,a.p)).lengthSq()<1e-16)continue;
        for(const {p,v,c} of [a,b,d]){
          out.p.push(p.x,p.y,p.z);out.n.push(v.x,v.y,v.z);out.c.push(c.r,c.g,c.b);
        }
      }
    }
    return false;
  }
  function append(group){
    for(const [name,{p,n,c}] of chunks){
      if(!p.length)continue;
      const g=new T.BufferGeometry();
      for(const [key,data] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(data,3));
      const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.89}));
      m.castShadow=m.receiveShadow=true;m.name=name;group.add(m);
    }
  }
  return {filter,append,select};
}
