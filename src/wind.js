import * as T from 'three';

// Phase moves east with a slow north/south curl. The same packet reaches
// short grass, branches and pennants at different times. Distances in metres.
export const wind={time:{value:6.2},strength:{value:1}};
const gust=`
uniform float windTime,windPower;
#ifdef BLOOMS
  attribute vec3 flowerBase;
#endif
float windAt(vec2 p,float delay){
  float t=windTime-delay;
  float s=dot(p,vec2(.92,.39))-.37*sin(p.y*.67+t*.8);
  float front=sin(s*.94-t*3.48+.62*sin(.27*s-t*1.28));
  return windPower*(.13+.63*smoothstep(-.68,.97,front)+.23*sin(2.11*s-6.79*t+p.y*.58)+.08*sin(dot(p,vec2(3.2,4.1))-9.2*t));
}
`;
const code=`
vec4 localPlant=vec4(transformed,1.);
#ifdef USE_INSTANCING
  localPlant=instanceMatrix*localPlant;
#endif
vec4 rooted=modelMatrix*localPlant;
vec3 wave=vec3(0.);
#ifdef BLADES
  float tip=max(0.,transformed.y-altitude-.003);
  float bend=windAt(rooted.xz,.0);
  wave=vec3(.65*bend,-.29*bend*bend,.26*bend)*tip;
#elif defined(BLOOMS)
  float stalk=max(0.,rooted.y-flowerBase.y);
  float flex=windAt(flowerBase.xz,.035);
  wave=vec3(.29*flex,-.065*flex*flex,.116*flex)*stalk*smoothstep(.0,.19,stalk);
#elif defined(PENNANT)
  float u=uv.x;
  float t=windTime*8.1-u*6.9;
  float flex=windAt(rooted.xz,.035);
  wave=mat3(modelMatrix)*vec3(-.079*abs(sin(t))-.034,.052*sin(t*.73),(.135+.061*flex)*sin(t)+.038*sin(2.25*t))*u*windPower;
#else
  float h=max(0.,localPlant.y);
  vec2 anchor=modelMatrix[3].xz;
  float sway=windAt(mix(anchor,rooted.xz,.18),.11+h*.048);
  float flick=windAt(rooted.xz,.086+h*.033);
  float root=smoothstep(.06,1.18,h);
  float shoulder=h*.041*smoothstep(.0,2.,h);
  float bend=shoulder*sway+root*.027*flick;
  #ifdef CROWN
    bend+=smoothstep(.0,.64,h)*.05*flick;
  #endif
  #ifdef FLUTTER
    bend+=.017*windPower*sin(dot(rooted.xyz,vec3(6.2,10.5,-3.6))-windTime*11.);
  #endif
  wave=vec3(bend,-bend*.17,bend*.36+root*.019*sin(anchor.x+windTime*3.3)*windPower);
#endif
vec4 mvPosition=viewMatrix*vec4(rooted.xyz+wave,1.);
gl_Position=projectionMatrix*mvPosition;`;
export function breeze(shader){
  shader.uniforms.windTime=wind.time;shader.uniforms.windPower=wind.strength;
  shader.vertexShader=gust+shader.vertexShader.replace('#include <project_vertex>',code);
}
const depths=new Map();
export function windShadow(mesh,mode){
  if(!mesh.castShadow)return;
  if(!depths.has(mode)){
    const m=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});
    m.defines={[mode]:1};m.onBeforeCompile=breeze;
    depths.set(mode,m);
  }
  mesh.customDepthMaterial=depths.get(mode);
}
