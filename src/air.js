import * as T from 'three';
import {randomStream} from './parts.js';

// The garden, its shadows and the view below the waterline are baked once per
// edit or camera pose. Only the final water shader and the depth-tested
// billboards run during quiet frames.
export function atmosphere(renderer,staticColor,depth,variation,sky){
  const reflection=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearFilter});
  const mirror=new T.PerspectiveCamera();
  const screen=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const air=new T.Scene();
  const resolution={value:new T.Vector2()},clock={value:6.2};
  const common={
    depth:{value:depth},mist:{value:variation},resolution,time:clock,dusk:sky.dusk
  };
  const uniforms={...common,
    garden:{value:staticColor},reflection:{value:reflection.texture},
    sun:sky.direction,inv:{value:new T.Matrix4()},reflecting:{value:false},
    eye:{value:new T.Vector3()},fogRange:{value:new T.Vector2()}
  };
  const lake=new T.ShaderMaterial({
    depthTest:false,depthWrite:false,uniforms,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D garden,reflection,mist;
      uniform highp sampler2D depth;
      uniform mat4 inv;
      uniform float time,dusk;
      uniform vec3 eye,sun;
      uniform bool reflecting;
      uniform vec2 fogRange;
      float noiseAt(vec2 p){return textureLod(mist,p/256.,0.).r-.5;}
      void main(){
        vec4 pixel=texture2D(garden,vUv);
        vec3 color=pixel.rgb;
        if(reflecting&&pixel.a>.09){
          vec4 pos=inv*vec4(2.*vUv-1.,texture2D(depth,vUv).r*2.-1.,1.);
          vec3 p=pos.xyz/pos.w;
          vec2 wet=p.xz;
          vec3 viewDir=normalize(eye-p);
          vec2 v=mat2(.84,-.542,.542,.84)*wet;
          float slow=noiseAt(wet*1.71+time*vec2(.27,.37));
          float longWave=sin(wet.y*18.+2.*slow+wet.x*1.02-time*1.67);
          float small=noiseAt(vec2(wet.x*4.63,wet.y*24.+longWave)+time*vec2(-.51,1.91));
          float crossWave=noiseAt(vec2(v.x*2.22,v.y*9.14+slow)+time*vec2(.66,-.81));
          vec2 ripple=vec2(.16*longWave+.43*crossWave+.62*slow,.44*longWave+small*.95+crossWave*.65);
          // Small rings originate at repeatable world-space locations.
          vec2 box=floor(wet/2.7);
          float seed=fract(sin(dot(box,vec2(37.7,82.1)))*1987.31);
          vec2 offset=fract(wet/2.7)-.5+vec2(.47,-.33)*(seed-.5);
          float age=fract(time*.132+seed);
          float ring=sin(126.*length(offset)-age*72.)*(1.-smoothstep(.01,.093,abs(length(offset)-age*.46)))*(1.-smoothstep(.23,.48,age));
          ripple+=ring*offset*4.;
          float grazing=pow(1.-abs(viewDir.y),2.);
          vec2 st=vec2(vUv.x,1.-vUv.y)+ripple*vec2(.004,.009);
          vec3 reflected=texture2D(reflection,clamp(st,.001,.999)).rgb;
          float fresnel=.27+.48*grazing;
          vec3 water=color*mix(vec3(.51,.91,.93),vec3(.38,.7,.82),grazing);
          water=mix(water,reflected*vec3(.87,.95,.97),fresnel);
          float glow=pow(max(dot(viewDir,reflect(-sun,normalize(vec3(.12*ripple.x,1.,.16*ripple.y)))),0.),96.);
          float tips=smoothstep(.51,.89,small+slow*.53+.24*longWave);
          water+=vec3(1.,.93,.74)*(glow*.73+.39*tips+.064*max(0.,ring))*(1.-.86*dusk);
          // Match the scene's view-space fog. Otherwise the mirror paints
          // a hard blue ribbon over a river that has faded into the haze.
          float visibility=1.-smoothstep(fogRange.x,fogRange.y,1./max(.000001,pos.w));
          color=mix(color,water,smoothstep(.055,.81,pixel.a)*visibility);
        }
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }
    `
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),lake));
  const motes=new T.ShaderMaterial({
    uniforms:common,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform float time,dusk;
      attribute vec4 root;
      attribute vec2 phase;
      varying vec2 coord;
      varying float opacity,smoke,seed;
      void main(){
        coord=uv*2.-1.;seed=phase.x;
        smoke=step(.5,root.w);
        vec3 p=root.xyz;
        float size;
        float t=time+phase.y;
        if(smoke>.5){
          float a=fract(time*.157+phase.x);
          p.y+=a*2.79;
          p.x+=a*a*1.81+.126*sin(a*7.+time*.92)*a;
          p.z+=.12*sin(a*8.-time*.41)*a+.35*a;
          size=.182+a*.89;
          opacity=(.245+.12*dusk)*smoothstep(0.,.076,a)*(1.-smoothstep(.06,.92,a));
        }else{
          p.x+=.41*sin(.7*t)+.32*sin(.21*t+phase.x);
          p.z+=.25*cos(t*.49+phase.y)+.17*sin(t*.57);
          p.y+=.24*sin(t*1.26+seed);
          size=mix(.033,.144,dusk)*(.68+.46*seed);
          opacity=(.35+.51*dusk)*pow(.5+.5*sin(t*1.27+phase.x*37.),1.8);
        }
        vec4 mv=modelViewMatrix*vec4(p,1.);
        opacity*=1.-smoothstep(26.,84.,-mv.z);
        mv.xy+=position.xy*size;
        gl_Position=projectionMatrix*mv;
      }
    `,
    fragmentShader:`
      uniform sampler2D mist;
      uniform highp sampler2D depth;
      uniform float dusk,time;
      uniform vec2 resolution;
      varying vec2 coord;
      varying float opacity,smoke,seed;
      void main(){
        vec2 uv=gl_FragCoord.xy/resolution;
        if(gl_FragCoord.z>texture2D(depth,uv).x+.000001||opacity<.008)discard;
        float r=length(coord);
        float alpha;
        vec3 tint;
        if(smoke>.5){
          float n=texture2D(mist,(coord*4.+vec2(18.*seed,-time*.95))/256.).r;
          float billow=texture2D(mist,(coord*9.+vec2(71.*seed,-time*1.7))/256.).r;
          alpha=opacity*pow(max(0.,1.-r+.31*(n-.5)),2.)*(.63+billow*.76);
          tint=mix(vec3(.96,.89,.78),vec3(.39,.42,.54),dusk);
        }else{
          alpha=opacity*(exp(-25.*r*r)+.27*exp(-5.*r*r));
          tint=mix(vec3(1.,.87,.46),vec3(1.,.85,.17),dusk);
        }
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }
    `
  });
  const geometry=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(2,2));
  const count=1200,roots=new T.InstancedBufferAttribute(new Float32Array(count*4),4);
  const seeds=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
  geometry.setAttribute('root',roots);geometry.setAttribute('phase',seeds);
  const sprites=new T.Mesh(geometry,motes);
  sprites.frustumCulled=false;air.add(sprites);
  let current;
  function bake(scene,camera,target,objects,land,lines){
    current=camera;
    renderer.getDrawingBufferSize(resolution.value);
    const {x:w,y:h}=resolution.value;
    uniforms.inv.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.eye.value.copy(camera.position);
    uniforms.fogRange.value.set(scene.fog.near,scene.fog.far);
    let n=0;
    function push(x,y,z,chimney,phase,offset){
      if(n>=count)return;
      roots.setXYZW(n,x,y,z,chimney);seeds.setXY(n,phase,offset);n++;
    }
    const ndc=new T.Vector3();
    for(const {group} of objects.values())if(group.visible&&!group.userData.unbuilt)for(const top of group.userData.smokestacks||[]){
      const p=top.clone().applyMatrix4(group.matrixWorld);
      ndc.copy(p).project(camera);
      if(p.distanceTo(camera.position)>82||ndc.z>1||ndc.z< -1||Math.abs(ndc.x)>1.6||Math.abs(ndc.y)>1.6)continue;
      for(let j=0;j<19;j++)push(p.x,p.y,p.z,1,j/19+group.userData.id*.273,0);
    }
    const streams=lines.filter(o=>o.kind==='water'),p=new T.Vector3();
    let visible=false;
    for(const stroke of lines){
      if(stroke.kind!=='flowers'&&stroke.kind!=='water')continue;
      const rng=randomStream(stroke.id*1947);
      const l=stroke.line;
      for(let s=0;s<=l.len;s+=1.31){
        const [x,z]=l.at(s);
        const h0=land.field.at(x,z);
        p.set(x,h0,z).project(camera);
        if(p.z>1||p.z< -1||Math.abs(p.x)>1.64||Math.abs(p.y)>1.64)continue;
        if(stroke.kind==='water')visible=true;
        if(camera.userData.span>52)continue;
        for(let i=0;i<(stroke.kind==='water'?1:3);i++)
          push(x+(rng()-.5)*stroke.w,h0+.35+rng()*1.13,z+(rng()-.5)*stroke.w,0,rng(),rng()*105.);
      }
    }
    geometry.instanceCount=n;roots.needsUpdate=seeds.needsUpdate=true;
    visible=visible&&streams.length>0&&camera.userData.span<89;
    uniforms.reflecting.value=visible;
    if(!visible)return;
    // A second camera under the horizontal plane sees the same above-water
    // silhouettes. Its screen Y runs in the opposite direction.
    mirror.copy(camera);
    mirror.position.y=.024-camera.position.y;
    const up=new T.Vector3(0,1,0).applyQuaternion(camera.quaternion);
    mirror.up.set(-up.x,up.y,-up.z);
    mirror.lookAt(target.x,.024-target.y,target.z);
    mirror.updateMatrixWorld(true);
    const scale=Math.min(.55,820/w);
    reflection.setSize(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)));
    const hidden=[];
    const hide=m=>{if(m?.visible){hidden.push(m);m.visible=false}};
    hide(land.background);
    for(const t of land.tiles.values())hide(t.mesh);
    for(const t of land.lawns.values())hide(t.mesh);
    for(const {group,leaves,clusters} of objects.values()){
      hide(leaves);hide(clusters);
      if(group.position.distanceTo(target)>58&&!group.userData.arches)hide(group);
      else group.traverse(m=>{if(m.material?.transparent||m.name==='bud')hide(m)});
    }
    const background=scene.background;
    scene.background=new T.Color(0xb1dcea).lerp(new T.Color(0x485581),sky.dusk.value);
    renderer.setRenderTarget(reflection);
    renderer.render(scene,mirror);
    scene.background=background;
    for(const m of hidden)m.visible=true;
  }
  function present(sec){
    clock.value=sec;
    renderer.setRenderTarget(null);
    renderer.render(screen,cam);
    if(geometry.instanceCount){
      renderer.autoClear=false;renderer.render(air,current);renderer.autoClear=true;
    }
  }
  return {bake,present,active:()=>Boolean(uniforms.reflecting.value||geometry.instanceCount)};
}
