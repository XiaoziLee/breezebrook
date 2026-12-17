import * as T from 'three';
import {wind} from './wind.js';
import {finish,grain,sky} from './finish.js';
import {landscape,tree} from './garden.js';
import {createTower} from './tower.js';
import {createCottage} from './cottage.js';
import {createWall} from './wall.js';
import {accessory} from './props.js';
import {shade,release} from './parts.js';
import {terrain,flatLand,terrainHit,followGround,drapeShade,foundation} from './terrain.js';
import {population} from './detail.js';
import {isStroke,isBuilding,strokes,settings,clamp,edge,dist} from './layout.js';

export const startView={az:-.18,alt:.495,h:35.2,x:-58,z:0};
export function makeWorld(canvas,film=false) {
  const compact=!film&&(matchMedia('(pointer:coarse)').matches||innerWidth<=640);
  const renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance'});
  renderer.info.autoReset=false;
  let triangles=0,calls=0;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.12,1800);
  scene.background=new T.Color('#ffedd1');scene.fog=new T.Fog('#fff1c9',57.4,77);
  const bounce=new T.HemisphereLight(0xd5e5ff,0xffdec6,1.72);
  scene.add(bounce);
  const sun=new T.DirectionalLight(0xffedc7,2.5);
  sun.position.set(-26,36,14);sun.castShadow=true;
  const atlas=compact?1536:3072;
  sun.shadow.mapSize.set(atlas,atlas);
  Object.assign(sun.shadow.camera,{left:0,right:0,top:0,bottom:0,near:56,far:642});
  sun.shadow.bias=-.000028;sun.shadow.normalBias=.019;sun.shadow.radius=2.34;
  scene.add(sun,sun.target);
  const land=landscape(),frame=finish(renderer,film||compact),target=new T.Vector3();
  scene.add(land.root);
  const objects=new Map();
  let source=[],field=flatLand,gradeKey='',version=0;
  let lines=[],soilKey='',needShadow=true,items=[],baseKey='',lastStrokes=new Map();
  const view={...startView,hour:15.25};
  let previousHour=-1;
  function sunlight(){
    const t=view.hour;
    if(t===previousHour)return;
    previousHour=t;needShadow=true;
    const smooth=T.MathUtils.smoothstep,blend=T.MathUtils.lerp;
    const day=Math.sin(Math.PI*clamp((t-5.67)/13.2,0,1));
    const gold=1.-smooth(day,.09,.86);
    const blue=smooth(t,17.47,19.5);
    const bearing=(12.22-t)*.329,elevation=.12+1.021*day;
    const dir=sky.direction.value;
    dir.set(Math.sin(bearing)*Math.cos(elevation),Math.sin(elevation),Math.cos(bearing)*Math.cos(elevation));
    sky.haze.value.set((t-15.35)*6.9+13.8,(t-15.35)*3.2+4.1);
    sky.dusk.value=Math.max(1-smooth(t,6.,7.69),smooth(t,16.86,19.31));
    const mix=(col,a,b,c)=>col.setHex(a).lerp(new T.Color(b),gold).lerp(new T.Color(c),blue);
    mix(sun.color,0xffefcd,0xff984f,0xc2c4ff);
    mix(bounce.color,0xd3e7ff,0xc7cbff,0x92ade7);
    mix(bounce.groundColor,0xffdebf,0xf89b91,0x8775ae);
    mix(scene.fog.color,0xfceed0,0xffbb80,0x8489ba);
    scene.background.copy(scene.fog.color);
    sun.intensity=blend(2.77+.66*gold,.46,blue);
    bounce.intensity=blend(1.68-.35*gold,1.01,blue);
    sun.shadow.radius=blend(2.72,3.85,gold);
    sun.position.copy(sun.target.position).addScaledVector(dir,347);
  }
  const ray=new T.Raycaster();
  const ground=new T.Plane(new T.Vector3(0,1,0),0);
  let pixelRatio=1;
  function resize(w=innerWidth,h=innerHeight){
    if(!film){w=innerWidth;h=innerHeight}
    pixelRatio=film?1:Math.min(devicePixelRatio,compact?1.35:2,(compact?1320:2650)/w,(compact?1460:2300)/h);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w,h,false);
    orient();
  }
  function orient(){
    sunlight();
    const {x,z,az,alt,h}=view,ratio=innerWidth/innerHeight;
    const span=h*Math.max(1,1.139/ratio);
    // Orbit and zoom use the point on the field under the crosshair.
    const distance=span/(2*Math.tan(Math.PI*.1));
    target.set(x,field.at(x,z),z);
    camera.aspect=ratio;
    camera.position.set(Math.cos(alt)*Math.sin(az),Math.sin(alt),Math.cos(alt)*Math.cos(az)).multiplyScalar(distance).add(target);
    camera.lookAt(target);
    camera.near=Math.max(.09,distance*.008);
    camera.far=distance+1000;
    camera.updateMatrixWorld();camera.updateProjectionMatrix();
    camera.userData.span=span;
    scene.fog.near=distance+.21*span;
    scene.fog.far=scene.fog.near+Math.max(27,span*1.76);
  }
  function projected([x,z],h=0){
    const v=new T.Vector3(x,h+field.at(x,z),z).project(camera);
    return [(1+v.x)*innerWidth/2,(1-v.y)*innerHeight/2];
  }
  function aim(x,y){
    ray.setFromCamera({x:2*x/innerWidth-1,y:1-2*y/innerHeight},camera);
  }
  function flat(x,y,h){
    aim(x,y);
    if(h===undefined){
      const hit=terrainHit(ray.ray,field);
      if(hit)return hit;
      h=0;
    }
    ground.constant=-h;
    const p=ray.ray.intersectPlane(ground,new T.Vector3());
    return p?[p.x,p.z]:[view.x,view.z];
  }
  function pan(p,q){
    view.x=clamp(view.x+p[0]-q[0],-edge,edge);
    view.z=clamp(view.z+p[1]-q[1],-edge,edge);
    orient();
  }
  function zoom(f,x,y,u=x,v=y){
    const p=flat(x,y);
    view.h=clamp(view.h*f,3.6,321);
    orient();pan(p,flat(u,v));
  }
  function sync(state,fast=false) {
    source=state;
    items=state.filter(o=>o.kind!=='hill');
    // A preset or an imported save may reuse an ID for a painted stroke.
    // Only live meshes should be carried over into the next draw.
    const present=new Set(items.filter(o=>!isStroke(o)||o.kind==='wall').map(o=>o.id));
    for(const [id,rec] of objects)if(!present.has(id)){
      rec.detail.dispose();objects.delete(id);needShadow=true;
    }
    const signatures=new Map(items.map(o=>[o.id,JSON.stringify(o)]));
    const outline=items.filter(o=>isBuilding(o)||o.kind==='path').map(o=>signatures.get(o.id)).join('|');
    const layoutChanged=outline!==baseKey;
    baseKey=outline;
    const liveStrokes=new Map();
    lines=items.filter(isStroke).map(o=>{
      const key=signatures.get(o.id),last=lastStrokes.get(o.id);
      const record=last?.key===key?last:{key,value:strokes([o])[0]};
      liveStrokes.set(o.id,record);
      return record.value;
    });
    lastStrokes=liveStrokes;
    const nextGrade=state.some(o=>o.kind==='hill')?JSON.stringify(state.flatMap(o=>
      o.kind==='hill'||isStroke(o)&&o.kind!=='flowers'||o.kind==='prop'&&o.c>=4?[o]:
      isBuilding(o)?[[o.id,o.kind,o.x,o.z,o.w,o.d,o.r,o.angle]]:[])):'';
    const graded=nextGrade!==gradeKey;
    if(graded){
      field=terrain(state,lines);land.grade(field);gradeKey=nextGrade;version++;
      orient();needShadow=true;
    }
    if(field.active)items=items.map(o=>isBuilding(o)?{...o,base:field.base(o)}:o);
    const painted=lines.filter(o=>o.kind!=='wall');
    const key=JSON.stringify(painted.map(({line,...o})=>o));
    if(graded||soilKey!==key||(!fast&&land.pending)){
      land.redraw(painted,fast);land.pending=fast;
      soilKey=key;needShadow=true;
    }
    for(const o of items){
      if(isStroke(o)&&o.kind!=='wall')continue;
      const old=objects.get(o.id);
      const input=signatures.get(o.id);
      if(!graded&&old?.input===input&&(!layoutChanged||!isBuilding(o)&&o.kind!=='wall'))continue;
      const info=settings(o,items,lines);
      const {x,z,angle,size,base,...design}=o;
      const level=o.kind==='wall'?0:field.base(o);
      const signature=JSON.stringify([design,info?.ports,info?.bearing,info?.contact?.length?[x,z,angle,info.contact,level]:null,o.kind==='wall'?[info,version]:null]);
      const pose=JSON.stringify([x,z,angle,size,level]);
      if(old&&old.signature===signature&&old.pose===pose&&(!graded||!isBuilding(o))){
        if(graded)drapeShade(old.group,field);
        old.input=input;continue;
      }
      needShadow=true;
      let group;
      if(old&&old.signature===signature){old.detail.choose(0);group=old.group}
      else {
        if(old)old.detail.dispose();
        if(o.kind==='house')group=createCottage(o,info);
        if(o.kind==='tower')group=createTower(o,info);
        if(o.kind==='wall'){
          group=createWall(lines.find(l=>l.id===o.id),info);
          followGround(group,field);
        }
        if(o.kind==='tree')group=tree(o);
        if(o.kind==='prop')group=accessory(o);
        if(isBuilding(o))shade(group,0,0,(o.w||o.r*2)*1.55,(o.d||o.r*2)*1.62,.65);
        if(o.kind==='prop'&&o.c===3)group.userData.lights=[{p:new T.Vector3(.53,1.59,0),power:1.78}];
        group.userData.id=o.id;grain(group,o.kind==='prop'&&o.c===3?'lamp':o.kind);scene.add(group);
      }
      if(isBuilding(o)){
        const oldPlinth=group.getObjectByName('foundation');
        if(oldPlinth)release(oldPlinth);
        const plinth=foundation(o,field);
        if(plinth){plinth.name='foundation';group.add(grain(plinth,'wall'))}
      }
      if(o.kind!=='wall'){
        group.position.set(x,level,z);group.rotation.y=angle;
        if(size)group.scale.setScalar(size);
      }
      group.updateMatrixWorld(true);
      drapeShade(group,field);
      if(o.kind==='tree')group.userData.canopy={y:o.size*(o.c===5?.54:o.c===3?3.64:2.91),radius:o.size*(o.c===5?.89:o.c===3?1.22:1.97)};
      objects.set(o.id,{group,signature,pose,input,kind:o.kind,detail:population(group,o,field),
        leaves:o.kind==='tree'?group.getObjectByName('foliage'):null,
        clusters:o.kind==='tree'?group.getObjectByName('rock'):null});
    }
  }
  function eveningLights(){
    sky.lightCount.value=0;
    if(sky.dusk.value<.003)return;
    const lit=[];
    for(const {group} of objects.values()){
      if(!group.visible||!group.userData.lights)continue;
      for(const {p,power} of group.userData.lights){
        const pos=p.clone().applyMatrix4(group.matrixWorld);
        const ndc=pos.clone().project(camera);
        if(ndc.z>1||ndc.z< -1||Math.abs(ndc.x)>1.3||Math.abs(ndc.y)>1.3)continue;
        // Street lighting takes precedence over the much smaller window spill.
        const score=(power>1?4:0)+power/(.8+ndc.x*ndc.x+ndc.y*ndc.y);
        lit.push({pos,power,score});
      }
    }
    lit.sort((a,b)=>b.score-a.score);
    sky.lightCount.value=Math.min(lit.length,sky.lights.value.length);
    for(let i=0;i<sky.lightCount.value;i++){
      const {pos,power}=lit[i];
      sky.lights.value[i].set(pos.x,pos.y,pos.z,power);
    }
  }
  const controls={motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,cutaway:true};
  let live=false,lastTime=0,moment=6.2,animation=0,frames=0;
  const inWind=()=>view.h<(compact?42:80);
  const animate=()=>frame.active()||inWind();
  function play(now){
    animation=0;
    if(!live||!controls.motion||document.hidden||!animate())return;
    if(now-lastTime>=(inWind()?(view.h>(compact?24:48)?182:compact?88:67):40)){
      moment+=Math.min(.1,(now-lastTime)*.001);lastTime=now;
      renderer.info.reset();
      if(inWind()){
        wind.time.value=moment;
        renderer.shadowMap.needsUpdate=frames%4===0;
        frame.draw(scene,camera,target,objects,land,lines,moment);
      }else frame.present(moment);
      canvas.dataset.frame=String(++frames);
    }
    animation=requestAnimationFrame(play);
  }
  function resume(){
    if(!film&&!animation&&controls.motion&&live&&!document.hidden&&animate()){
      lastTime=performance.now();animation=requestAnimationFrame(play);
    }
  }
  document.addEventListener('visibilitychange',resume);
  function draw(fast=false){
    renderer.info.reset();
    eveningLights();
    wind.time.value=moment;
    sky.fast.value=fast?1:0;
    // During an orbit, only redraw the fine leaves close to the focus.
    // Keep the coarse crown and its shadow. High density returns on release.
    const ratio=fast?Math.min(pixelRatio,1,1520/innerWidth):pixelRatio;
    if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);
    const focusPoint=target.clone().setY(target.y+1.13);
    const axis=new T.Line3(camera.position,focusPoint);
    const clip=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    const region=new T.Frustum().setFromProjectionMatrix(clip);
    const axisZ=new T.Vector3();
    camera.getWorldDirection(axisZ);
    const eye=camera.position.dot(axisZ);
    const pixelSpan=camera.userData.span*864/(innerHeight*ratio);
    for(const {group,leaves,clusters,detail} of objects.values()){
      if(film&&group.userData.unbuilt)continue;
      const depth=detail.bounds.center.dot(axisZ)-eye;
      const size=depth*pixelSpan/target.distanceTo(camera.position);
      if(film)detail.choose(depth>51?2:depth>11.6?1:0);
      else if(compact)detail.choose(size>(fast?21:54)?2:size>(fast?7:20)?1:0);
      else detail.choose(size>(fast?28:90)?2:size>(fast?10:34)?1:0);
      if(!leaves)continue;
      const tree=group.userData.canopy,centre=group.position.clone().add(new T.Vector3(0,tree.y,0));
      const along=axis.closestPointToPointParameter(centre,true);
      const near=axis.at(along,new T.Vector3()).distanceTo(centre);
      const comfort=tree.y>1.37?view.h*.079:0;
      const hide=controls.cutaway&&view.h<16&&along>.01&&along<.88&&near<(tree.radius+comfort)*(group.visible?1:1.12);
      if(hide===group.visible){group.visible=!hide;needShadow=true}
      const distance=Math.hypot(group.position.x-view.x,group.position.z-view.z);
      const metres=(film?camera.position.distanceTo(centre)*1.46:Math.max(view.h*.52,distance))/group.scale.x;
      const detailed=metres<(fast?12:compact?16:29)&&view.h<(compact?25:49)&&group.visible&&region.intersectsSphere(new T.Sphere(centre,tree.radius*1.38));
      if(!fast&&detailed)leaves.userData.wake();
      else if(!fast&&metres>47)leaves.userData.rest();
      leaves.visible=detailed&&leaves.geometry.attributes.position.count>0;
      const show=metres<(fast?27:66);
      if(clusters.visible!==show){clusters.visible=show;needShadow=true}
    }
    const radius=film?54:Math.min(219,Math.max(11,view.h*1.12));
    if(film||target.distanceTo(sun.target.position)>radius*.18||
       radius>sun.shadow.camera.right*1.16||radius<sun.shadow.camera.right*.72){
      if(film)sun.target.position.set(0,1,-6);
      else sun.target.position.copy(target);
      sun.position.copy(sun.target.position).addScaledVector(sky.direction.value,347);
      Object.assign(sun.shadow.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:56,far:642});
      sun.shadow.camera.updateProjectionMatrix();needShadow=true;
    }
    land.focus(view.x,view.z,view.h,fast);
    renderer.shadowMap.needsUpdate=needShadow;needShadow=false;
    live=!fast;
    if(fast)renderer.render(scene,camera);
    else{frame.draw(scene,camera,target,objects,land,lines,moment);resume()}
    ({triangles,calls}=renderer.info.render);
  }
  let pickHeight=0;
  function pick(x,y){
    pickHeight=0;
    const p=flat(x,y);
    const hits=[];
    for(const {group,kind,detail} of objects.values()){
      if(!group.visible||!ray.ray.intersectsSphere(detail.bounds))continue;
      if(kind==='tree'){
        const radius=4.32*group.scale.x;
        const centre=group.position.clone().add(new T.Vector3(0,2.9*group.scale.x,0));
        if(ray.ray.distanceSqToPoint(centre)>radius*radius)continue;
      }
      group.traverse(m=>{
        if(!m.visible||m.name==='foliage')return;
        if(m.isMesh&&!m.material.transparent){
          if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();
          hits.push(m);
        }
      });
    }
    for(const mesh of land.stairs.children)hits.push(mesh);
    for(const bridge of land.bridges.children)bridge.traverse(m=>{if(m.isMesh)hits.push(m)});
    const hit=ray.intersectObjects(hits,false)[0];
    // Don't let a pick ray select a building behind a hillside. Allow a
    // small tolerance for embedded road edges and wall footings.
    const earth=field.active?ray.ray.origin.distanceTo(new T.Vector3(p[0],field.at(...p),p[1])):Infinity;
    if(hit&&hit.distance<=earth+.035){
      pickHeight=hit.point.y;let g=hit.object;
      while(g&&!g.userData.id&&!g.userData.path)g=g.parent;
      if(g)return source.find(o=>o.id===(g.userData.id??g.userData.path));
    }
    const choices=[];
    for(const l of lines){
      const {d}=l.line.nearest(p),r=l.kind==='wall'? .25:l.w/2;
      if(d<=r+.085)choices.push({d:d/r+(l.kind==='water'? .45:0),id:l.id});
    }
    choices.sort((a,b)=>a.d-b.d);
    return source.find(o=>o.id===choices[0]?.id);
  }
  resize();
  function shoot({eye,aim,fov=55,bank=0,hour=15.25,far=122},time){
    moment=time;controls.motion=false;controls.cutaway=false;
    view.hour=hour;sunlight();
    camera.position.fromArray(eye);target.fromArray(aim);
    camera.up.set(0,1,0);camera.lookAt(target);camera.rotateZ(bank);
    camera.fov=fov;camera.aspect=canvas.width/canvas.height;
    camera.near=.048;camera.far=550;camera.updateMatrixWorld();camera.updateProjectionMatrix();
    const depth=camera.position.distanceTo(target);
    camera.userData.span=2*depth*Math.tan(Math.PI*fov/360);
    scene.fog.near=Math.max(24,depth*.82);scene.fog.far=Math.max(far,depth+63);
    view.h=Math.min(70,camera.userData.span*.84);
    view.x=target.x;view.z=target.z;
    draw(false);
  }
  return {shoot,renderer,scene,camera,land,view,resize,orient,draw,sync,projected,flat,zoom,pan,pick,get pickHeight(){return pickHeight},objects,controls,resume,get frames(){return frames},
    elevation:(x,z)=>field.at(x,z),
    base:o=>field.base(o),
    line:id=>lines.find(l=>l.id===id)?.line,
    metrics:()=>({triangles,calls,stairs:land.stairs.userData.steps||0,high:field.high,hiddenTrees:[...objects.values()].filter(r=>r.kind==='tree'&&!r.group.visible).length,bridges:land.bridges.children.length,meshGroups:objects.size,arches:[...objects.values()].reduce((v,r)=>v+(r.group.userData.arches||0),0),
      metres:camera.userData.span/innerHeight,geometries:renderer.info.memory.geometries})};
}
