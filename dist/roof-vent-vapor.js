import * as T from './vendor/three.module.js';

// The CPU bounds encompass the animated envelope for chunk frustum culling.
export function exhaustPuffs(){
 const planes=[];
 for(let i=0;i<6;i++){
  const g=new T.PlaneGeometry(4,4);
  g.translate(0,2,0);
  g.setAttribute('puffPhase',new T.Float32BufferAttribute(Array(4).fill(i/6),1));
  planes.push(g);
 }
 return planes;
}

export function roofVentVapor(){
 return new T.ShaderMaterial({transparent:true,depthWrite:false,
 uniforms:{clock:{value:0}},
 vertexShader:`uniform float clock;
 attribute float puffPhase;
 varying vec2 plume;
 varying float age;
 varying float phase;
 varying float visibility;
 void main(){
  vec4 mouth=modelMatrix*instanceMatrix*vec4(1.54,2.42,-.86,1.);
  float seed=fract(dot(mouth.xz,vec2(.037,.061)));
  age=fract(clock*(.30+.06*seed)+seed+puffPhase);
  phase=seed*37.+puffPhase*17.+age*2.;
  vec3 drift=vec3(1.25,.0,.46)*age*age;
  drift.xz+=vec2(sin(phase),cos(phase*.83))*.19*age;
  drift.y=age*(2.85+.46*seed);
  vec4 eye=viewMatrix*vec4(mouth.xyz+drift,1.);
  visibility=1.-smoothstep(120.,240.,length(eye.xyz));
  plume=2.*uv-1.;
  eye.xy+=plume*vec2(.145+.89*age,.19+.76*age);
  gl_Position=projectionMatrix*eye;
 }`,
 fragmentShader:`varying vec2 plume;
 varying float age;
 varying float phase;
 varying float visibility;
 void main(){
  vec2 curl=plume+.14*vec2(sin(plume.y*5.+phase),cos(plume.x*6.-phase));
  float edge=length(curl)+.066*sin(11.*plume.x+phase)*sin(9.*plume.y-phase);
  float core=1.-smoothstep(.12,.85,edge);
  float density=core*smoothstep(0.,.07,age)*(1.-smoothstep(.30,1.,age));
  vec3 tint=mix(vec3(.54,.59,.65),vec3(.94,.93,.90),clamp(.55+.29*plume.y+.16*core,0.,1.));
  gl_FragColor=vec4(tint,.43*density*visibility);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
}
