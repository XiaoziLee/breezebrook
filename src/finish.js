import * as T from 'three';
import {breeze,windShadow} from './wind.js';
import {atmosphere} from './air.js';
import { randomStream } from './parts.js';

// A periodic noise tile for the mineral grain of limewash, fired clay and soil.
const rand=randomStream(49583);
const pixels=Uint8Array.from({length:256*256},()=>rand()*256);
const noise=new T.DataTexture(pixels,256,256,T.RedFormat);
noise.magFilter=T.LinearFilter;
noise.minFilter=T.LinearMipmapLinearFilter;
noise.wrapS=noise.wrapT=T.RepeatWrapping;
noise.generateMipmaps=true;noise.needsUpdate=true;

// Tileable outcrop. The two nearest jittered centres describe one face and
// its chipped edge. Bake once so only the texture lookups run per fragment.
let bedrock;
function rockTile(){
  if(bedrock)return bedrock;
  const n=256,m=7,rng=randomStream(102918),rgba=new Uint8Array(n*n*4);
  const sites=Array.from({length:m*m},()=>[.11+.78*rng(),.12+.76*rng(),rng(),rng()]);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i*m/n,y=j*m/n,u=Math.floor(x),v=Math.floor(y);
    let a=Infinity,b=Infinity,stone,dx,dy;
    for(let h=v-1;h<=v+1;h++)for(let k=u-1;k<=u+1;k++){
      const s=sites[(k+m)%m+(h+m)%m*m];
      const px=x-k-s[0],py=y-h-s[1],d=px*px+py*py;
      if(d<a){b=a;a=d;stone=s;dx=px;dy=py}
      else if(d<b)b=d;
    }
    const gap=Math.sqrt(b)-Math.sqrt(a),lip=Math.min(1,gap*5.2);
    const edge=lip*(2-lip),tone=stone[2];
    const o=4*(j*n+i);
    rgba[o]=Math.round(255*tone);
    rgba[o+1]=Math.round(255*edge);
    rgba[o+2]=Math.round(255*edge*(.51+.25*stone[3]+.15*dy+.09*dx));
    rgba[o+3]=255;
  }
  const tile=bedrock=new T.DataTexture(rgba,n,n);
  tile.wrapS=tile.wrapT=T.RepeatWrapping;
  tile.magFilter=T.LinearFilter;tile.minFilter=T.LinearMipmapLinearFilter;
  tile.generateMipmaps=true;tile.needsUpdate=true;
  return tile;
}

// One sun drives shadow direction, cloud projection, water light and the
// balance between reflected daylight and light coming through the windows.
const lightLimit=32;
export const sky={
  direction:{value:new T.Vector3(-.6,.7,.36)}, dusk:{value:0},
  haze:{value:new T.Vector2()}, fast:{value:0},
  lights:{value:Array.from({length:lightLimit},()=>new T.Vector4())},lightCount:{value:0}
};
const vary=`
  varying vec3 surfacePoint;
  #ifdef MEADOW
    varying vec3 bankNormal;
  #endif
  #ifdef BUILT
    varying vec3 objectPoint;
    varying vec2 timber;
  #endif
`;
function applyTexture(shader) {
  Object.assign(shader.uniforms,{variation:{value:noise},sunward:sky.direction,lamps:sky.dusk,clouds:sky.haze,draft:sky.fast,lightsNear:sky.lights,numNear:sky.lightCount});
  if(shader.defines?.MEADOW)shader.uniforms.rockFaces={value:rockTile()};
  shader.vertexShader=vary+shader.vertexShader.replace(
    '#include <project_vertex>',`
      #include <project_vertex>
      vec4 wp = vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      surfacePoint = (modelMatrix * wp).xyz;
      #ifdef MEADOW
        bankNormal=mat3(modelMatrix)*normal;
      #endif
      #ifdef BUILT
        objectPoint=wp.xyz;
        #ifdef USE_INSTANCING
          vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
          vec3 coord=transformed*extent;
          // Along and across the longest axis of each individual plank.
          timber=extent.x>max(extent.y,extent.z)?vec2(coord.x,coord.y+.84*coord.z):
                 extent.z>extent.y?vec2(coord.z,coord.x+.89*coord.y):vec2(coord.y,coord.x+.78*coord.z);
          timber+=vec2(dot(instanceMatrix[3].xyz,vec3(1.9,.73,3.)),dot(instanceMatrix[3].xyz,vec3(.75,3.6,.81)));
        #else
          timber=wp.xy;
        #endif
      #endif
    `);
  if(shader.defines?.WIND)breeze(shader);
  if(shader.defines?.GROUND_INK)shader.fragmentShader=shader.fragmentShader.replace(
    '#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.a=1.-water;');
  shader.fragmentShader=vary+`
    uniform sampler2D variation;
    #ifdef MEADOW
      uniform sampler2D rockFaces;
    #endif
    uniform vec3 sunward;
    uniform vec2 clouds;
    uniform float lamps,draft;
    uniform vec4 lightsNear[${lightLimit}];
    uniform int numNear;
    float toneAt(vec2 p){return texture2D(variation,p/256.).r-.5;}
    vec2 spin(vec2 p){return mat2(.6,-.8,.8,.6)*p;}
    // A height derivative in screen space is converted to a surface gradient.
    vec3 relief(vec3 n,vec3 position,float h){
      vec3 sx=dFdx(position),sy=dFdy(position);
      vec3 r=cross(sy,n),s=cross(n,sx);
      float det=dot(sx,r);
      vec3 grad=sign(det)*(dFdx(h)*r+dFdy(h)*s)/max(.00000002,abs(det));
      return normalize(n-grad);
    }
  `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 pigment=diffuseColor.rgb;
      vec2 ground=surfacePoint.xz;
      vec2 b=ground+vec2(.45,.87)*surfacePoint.y;
      #ifdef BUILT
        // Project the mineral grain onto each dominant plane. Compressing a
        // wall and its top edge into one oblique field smears the stone pores.
        vec3 axis=abs(cross(dFdx(objectPoint),dFdy(objectPoint)));
        b=axis.y>max(axis.x,axis.z)?objectPoint.xz:
          (axis.x>axis.z?objectPoint.zy:objectPoint.xy);
        #ifdef CLAY
          b=objectPoint.xz*vec2(1.,1.36);
        #endif
      #endif
      #ifdef CROWN
        b=surfacePoint.xz+vec2(.56,.73)*surfacePoint.y;
        float leaf=toneAt(b*9.47)+.72*toneAt(spin(b)*17.2)+.54*toneAt(surfacePoint.xy*8.21);
        float shade=toneAt(surfacePoint.zy*3.72)+.51*toneAt(b*2.14);
        diffuseColor.rgb*=.91+.33*smoothstep(.12,.39,leaf)+.28*shade-.15*smoothstep(.31,.5,-leaf);
      #endif
      #ifdef BARK
        vec2 bark=vec2(surfacePoint.x+.58*surfacePoint.z,surfacePoint.y);
        float groove=toneAt(bark*vec2(33.,2.2)+toneAt(bark*3.3)*1.43);
        diffuseColor.rgb*=.98+.45*groove-.25*(1.-smoothstep(.01,.6,bark.y));
      #endif
      float salt=toneAt(b*72.);
      float grit=toneAt(spin(b)*25.);
      float stain=toneAt(b*4.27);
      float bump=.00083*salt+.0013*grit+.0017*stain;
      float shine=0.;
      float water=0.;
      float hearth=0.;
      diffuseColor.rgb *= 1.+.187*salt+.132*grit+.118*stain;
      #ifdef MEADOW
        vec2 bend=vec2(toneAt(ground*.095),toneAt(spin(ground)*.11+87.));
        vec2 meadow=ground+bend*2.7;
        float broad=toneAt(meadow*.039)+.45*toneAt(spin(meadow)*.087);
        float fine=toneAt(meadow*.807)+.54*toneAt(spin(meadow)*1.8)+.34*stain+.38*grit;
        float turf=toneAt(meadow*.215)+.48*toneAt(spin(meadow)*.51);
        diffuseColor.rgb*=1.+broad*vec3(.41,.25,.086)+turf*vec3(.34,.21,.033)+fine*vec3(.22,.146,.072);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.52,.093),smoothstep(.48,.95,turf+fine*.46)*.4);
        bump+=.019*fine+.027*turf;
        // Front-facing vertical cuts expose stratified earth beneath turf.
        // Interpolate the sampled field normal across each triangle to keep
        // the soil line continuous on curving shoulders and road cuts.
        vec3 slope=normalize(bankNormal);
        float steep=1.-abs(slope.y);
        // Blend vertical projections by orientation so steeper slopes have
        // the same size of stone as shallow banks and no seam at a turn.
        float weight=smoothstep(-.44,.44,abs(slope.x)-abs(slope.z));
        float vein=mix(toneAt(surfacePoint.xy*2.25),toneAt(surfacePoint.zy*2.25),weight);
        float fold=toneAt(ground*.39)*.67+turf*.36+stain*.058+vein*.133;
        vec3 ledge=vec3(ground+vec2(.139,-.117)*surfacePoint.y+.119*stain+.21*vein,surfacePoint.y+fold);
        vec3 rock=mix(texture2D(rockFaces,ledge.xz*vec2(.106,.272)).rgb,
                      texture2D(rockFaces,ledge.yz*vec2(.112,.272)+vec2(.32,.14)).rgb,weight);
        float bank=smoothstep(.14,.54,steep+.175*turf+.12*stain+.047*grit+.168*(rock.r-.5)+.164*vein);
        vec3 earth=mix(vec3(.249,.174,.111),vec3(.507,.407,.275),rock.r*.69+.19+.24*stain+.21*grit);
        float joint=(1.-rock.g)*smoothstep(-.47,.16,vein+.41*turf+.38*stain);
        float moss=smoothstep(.36,.72,vein-turf*.38+stain*.23+grit*.18+joint*.23);
        earth=mix(earth,vec3(.258,.292,.075),moss*.58);
        diffuseColor.rgb=mix(diffuseColor.rgb,earth*(1.+.22*salt-.36*joint+.13*stain),bank*.96);
        bump=mix(bump,.036*rock.b-.012*joint+.011*vein+.006*stain+.002*grit+.001*salt,
          max(bank,smoothstep(.095,.56,steep)*.86));
      #endif
      #ifdef GROUND_INK
        water=smoothstep(.017,.112,pigment.b-pigment.r);
        vec2 pool=ground;
        float current=toneAt(pool*.85)+.51*toneAt(ground*1.7);
        float crest=toneAt(vec2(pool.x*5.17,pool.y*22.+current*3.3));
        float shimmer=toneAt(vec2(pool.x*4.74+2.,pool.y*51.+current*6.));
        vec3 sand=diffuseColor.rgb*(1.+.26*grit+.17*salt+.16*stain+.13*toneAt(ground*1.4));
        vec3 lake=pigment*vec3(.82,1.,1.12)*(1.+.24*current+.13*crest+.09*shimmer);
        diffuseColor.rgb=mix(sand,lake,water);
        bump=mix(bump*2.,.011*crest+.003*shimmer+.028*current,water);
        shine=water*smoothstep(.334,.59,crest+.55*shimmer+current*.14);
      #endif
      #ifdef BUILT
        float fleck=toneAt(spin(b)*125.);
        float pits=smoothstep(.277,.537,grit*.58+fleck);
        float bloom=toneAt(b*1.68);
        diffuseColor.rgb*=1.+.127*bloom+.124*fleck-.23*pits;
        bump+=.00096*fleck-.0019*pits;
        #ifdef STUCCO
          float waterline=1.-smoothstep(.065,.56+stain*.27,objectPoint.y);
          diffuseColor.rgb*=1.+vec3(.17,.21,.26)*(bloom+stain*.5)-waterline*vec3(.34,.30,.29);
          bump+=.0023*salt+.0021*grit+.005*stain;
        #endif
        #ifdef CLAY
          float firing=toneAt(spin(b)*9.3)+.4*stain;
          diffuseColor.rgb*=vec3(1.)+vec3(.12,.19,.23)*firing;
          float oxide=toneAt(spin(b)*3.48)+.46*stain+grit*.37;
          float patina=smoothstep(.31,.59,oxide)*.44;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.216,.236,.072)*(.81+grit*.49),patina);
          bump+=.0022*firing+.0031*patina;
        #endif
        #ifdef FITTINGS
          float wood=1.-smoothstep(.135,.36,pigment.g);
          #ifdef MASONRY
            wood*=1.-smoothstep(.17,.31,pigment.r);
          #endif
          #ifdef MASONRY
            float limestone=smoothstep(.19,.38,pigment.g);
            float drift=toneAt(b*vec2(3.4,10.8)+vec2(.0,bloom*.78));
            float mineral=1.-smoothstep(.018,.082,abs(drift-.12+.47*stain));
            float moss=(1.-smoothstep(.03,.58+.14*drift,objectPoint.y))*smoothstep(-.26,.41,bloom+stain);
            diffuseColor.rgb*=1.+limestone*(.088*mineral+.084*drift);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.132,.178,.061),.47*moss*limestone);
            bump+=limestone*(.0029*drift+.00038*mineral+.0025*moss);
          #endif
          float burl=toneAt(timber*vec2(2.,10.));
          vec2 fibres=timber*vec2(4.,113.)+vec2(0.,burl*2.7);
          float grain=toneAt(fibres)+.56*toneAt(fibres*vec2(.69,.41))+.27*burl;
          float growth=sin(timber.y*173.+burl*4.71+grain*.56);
          float ring=smoothstep(.67,.99,growth)*(1.-smoothstep(.009,.04,fwidth(timber.y)));
          diffuseColor.rgb*=1.+wood*(grain*vec3(.41,.48,.46)+.098*(.32-ring));
          bump+=.0021*wood*grain;
          // Only the amber glass of a porch lantern or a street lantern emits light.
          #ifdef LANTERN
            hearth=step(.985,pigment.r)*step(.50,pigment.g)*step(pigment.g,.58)*step(abs(pigment.b-.1274),.004);
          #endif
          #ifdef TOWER
            hearth+=step(abs(pigment.b-.102)+abs(pigment.g-.084)+abs(pigment.r-.042),.015);
          #endif
        #endif
        #ifdef PANE
          hearth=.83+.1*bloom;
          bump=0.;
          // Sky light and a diagonal glint across the panes are viewpoint dependent.
          float wave=toneAt(b*3.41);
          float gleam=dot(normalize(vViewPosition),vec3(.43,.61,.13))+.028*wave;
          float white=1.-smoothstep(.013,.086,abs(gleam-.278));
          diffuseColor.rgb=pigment*(.98+.16*wave)+vec3(.056,.104,.129)*white*(1.-lamps);
        #endif
      #endif
    `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      #if defined(BUILT) || defined(MEADOW) || defined(GROUND_INK)
        if(draft<.5)normal=relief(normal,-vViewPosition,bump);
      #endif
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec2 shadowUV=ground+sunward.xz*(26.-surfacePoint.y)*.72+clouds;
      float veil=toneAt(shadowUV*.047)+.56*toneAt(spin(shadowUV)*.107)+.185*toneAt(shadowUV*.23);
      float direct=1.-smoothstep(.018,.52,veil)*.436;
      reflectedLight.directDiffuse*=direct;
      if(lamps>.003&&numNear>0){
        vec3 normalWS=transformDirectionByInverseViewMatrix(normal,viewMatrix);
        float glow=0.;
        for(int i=0;i<${lightLimit};i++){
          if(i>=numNear)break;
          vec4 source=lightsNear[i];
          vec3 delta=source.xyz-surfacePoint;
          float square=dot(delta,delta);
          if(square>12.)continue;
          float theta=max(0.,dot(normalWS,delta)*inversesqrt(max(.0001,square)));
          float soft=1.-smoothstep(.62,12.,square);
          glow+=soft*source.w*(.18+.82*theta)/(square+.26);
        }
        reflectedLight.indirectDiffuse+=lamps*glow*vec3(1.43,.58,.14)*(diffuseColor.rgb+.075);
      }
      #ifdef GROUND_INK
        vec3 eye=normalize(cameraPosition-surfacePoint);
        float glint=pow(max(0.,dot(eye,reflect(-sunward,vec3(0.,1.,0.)))),9.);
        float skyLight=pow(1.-max(0.,eye.y),3.);
        totalEmissiveRadiance+=water*(vec3(.19,.31,.37)*skyLight+vec3(.97,.93,.67)*(shine*.245+glint*(.24+shine*1.42)))*direct*(1.-lamps*.7);
      #endif
      #ifdef BUILT
        totalEmissiveRadiance+=vec3(1.42,.54,.095)*lamps*hearth;
        #ifdef PANE
          totalEmissiveRadiance*=.89+.22*sin(objectPoint.y*2.7)+.14*stain;
          float ref=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
          totalEmissiveRadiance+=vec3(.21,.41,.52)*(.076+ref*.61)*(1.-lamps);
        #endif
      #endif
    `);
}
export function grain(group,role='') {
  group.traverse(o=>{
    const mat=o.material;
    if(!o.isMesh||(!mat.isMeshLambertMaterial&&!mat.isMeshStandardMaterial))return;
    if(role==='tree'||o.name==='pennant'){
      const mode=role!=='tree'?'PENNANT':o.name==='stick'?'BARK':'CROWN';
      windShadow(o,mode);
      if(o.name==='stick')o.material=mat.clone();
      o.material.defines={WIND:1,[mode]:1};
      if(o.name==='foliage')o.material.defines.FLUTTER=1;
      o.material.onBeforeCompile=applyTexture;return;
    }
    if(role){
      mat.defines={...mat.defines,BUILT:1};
      if(role==='house'){
        const tag={glass:'PANE',plaster:'STUCCO',gable:'STUCCO',tile:'CLAY',block:'FITTINGS',soft:'FITTINGS'}[o.name];
        if(tag)mat.defines[tag]=1;
        if(o.name==='soft')mat.defines.LANTERN=1;
      }else if(role==='tower'&&o.name==='spire'){
        mat.defines.CLAY=1;
      }else{
        mat.defines.FITTINGS=1;
        if(role==='tower')mat.defines.TOWER=1;
        if(role==='tower'||role==='wall')mat.defines.MASONRY=1;
        if(role==='lamp')mat.defines.LANTERN=1;
      }
    }
    mat.onBeforeCompile=applyTexture;
  });
  return group;
}

// Linearize perspective depth. Reconstruct a camera-space
// tangent plane using the two closest neighbours to prevent depth halos.
export function finish(renderer,film=false) {
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    samples:film?0:Math.min(4,renderer.capabilities.maxSamples)
  });
  target.texture.minFilter=T.LinearMipmapLinearFilter;
  target.texture.generateMipmaps=true;
  const still=new T.WebGLRenderTarget(1,1);
  still.texture.colorSpace=T.SRGBColorSpace;
  const air=atmosphere(renderer,still.texture,target.depthTexture,noise,sky);
  const size=new T.Vector2();
  const screen=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={
    lamps:sky.dusk,tex:{value:target.texture},zbuf:{value:target.depthTexture},resolution:{value:size},
    metres:{value:1},nearZ:{value:.3},farZ:{value:1800},focus:{value:23}
  };
  const mat=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 vUv;
      uniform sampler2D tex;
      uniform highp sampler2D zbuf;
      uniform vec2 resolution;
      uniform float metres, nearZ, farZ, focus, lamps;
      float getZ(vec2 p){return -nearZ*farZ/(farZ-texture2D(zbuf,p).x*(farZ-nearZ));}
      float closer(float a, float b){return abs(a)<abs(b)?a:b;}
      void main(){
        vec2 px=1./resolution;
        vec2 x=vec2(px.x,0.), y=vec2(0.,px.y);
        float z=getZ(vUv);
        float a=closer(getZ(vUv+x)-z,z-getZ(vUv-x));
        float b=closer(getZ(vUv+y)-z,z-getZ(vUv-y));
        vec3 n=normalize(vec3(-a,-b,metres));
        float occlusion=0.;
        float seed=fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.25,.5625)));
        vec2 d=vec2(cos(seed*6.283),sin(seed*6.283));
        mat2 spiral=mat2(-.737,.675,-.675,-.737);
        float reach=min(.56,metres*59.);
        for(int i=0;i<18;++i) {
          float f=(float(i)+.48)/18.;
          vec2 delta=d*(metres*1.25+f*f*reach);
          vec3 v=vec3(delta,getZ(vUv+delta*px/metres)-z);
          float r=length(v);
          occlusion += max(dot(n,v)/r-.115,0.) * max(1.-r/.76,0.);
          d=spiral*d;
        }
        float ao=clamp(1.-occlusion*.121,.47,1.);
        vec3 color=textureLod(tex,vUv,0.).rgb;
        // Keep the whole buildable area in focus, soften the distant forest.
        float delta=(-z-focus)*min(1.,23./max(focus,1.));
        float coc=(smoothstep(6.,21.,delta)+smoothstep(10.,17.,-delta)) * min(4.,resolution.y/280.);
        if(coc>.26){
          vec3 soft=color;
          for(int i=0;i<12;i++){
            d=spiral*d;
            soft+=textureLod(tex,vUv+px*d*coc*sqrt((float(i)+1.)*.105),0.).rgb;
          }
          color=soft/13.;
          ao=mix(ao,1.,min(.91,coc*.32));
        }
        if(lamps>.05){
          // Scatter the light of bright, warm pixels across neighbouring edges.
          vec3 scatter=vec3(0.);
          float level=clamp(log2(resolution.y/840.),-.47,1.46);
          for(int j=0;j<3;j++){
            float lod=level+float(j)+2.;
            vec2 off=px*exp2(lod)*.58;
            vec3 q=(textureLod(tex,vUv+off,lod).rgb+textureLod(tex,vUv-off,lod).rgb+
                    textureLod(tex,vUv+vec2(-off.x,off.y),lod).rgb+textureLod(tex,vUv+vec2(off.x,-off.y),lod).rgb)*.25;
            scatter+=q*smoothstep(.073,.44,q.r-q.b)*smoothstep(.08,.41,q.r);
          }
          color+=scatter*vec3(.158,.127,.078)*lamps;
        }
        color*=mix(vec3(ao),pow(vec3(ao),vec3(1.1,1.,.82)),.65);
        color*=1.05;
        color=pow(color,vec3(1.036,1.046,1.021));
        color+=vec3(.005,.006,.012);
        vec2 dist=vUv-.5;
        color*=1.-dot(dist,dist)*.34;
        gl_FragColor=vec4(color,1.-textureLod(tex,vUv,0.).a);
        #include <colorspace_fragment>
      }
    `
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
  function draw(scene,camera,point,objects,land,lines,time){
    const focus=point.clone().setY(point.y+1.25);
    renderer.getDrawingBufferSize(size);
    target.setSize(size.x,size.y);
    uniforms.metres.value=camera.userData.span/size.y;
    uniforms.nearZ.value=camera.near;uniforms.farZ.value=camera.far;
    uniforms.focus.value= -focus.clone().applyMatrix4(camera.matrixWorldInverse).z;
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    still.setSize(size.x,size.y);
    renderer.setRenderTarget(still);
    renderer.render(screen,cam);
    air.bake(scene,camera,point,objects,land,lines);
    air.present(time);
  }
  return {draw,present:air.present,active:air.active};
}
