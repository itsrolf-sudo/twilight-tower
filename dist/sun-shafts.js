import * as T from './vendor/three.module.js';

import {cloudFieldGLSL,solarOpeningGLSL} from './sky.js';
// Measure the visible solar disc against the main view's existing opaque depth.
export function createSunShafts(scene,sun){
 const direction=sun.position.clone().sub(sun.target.position).normalize();
 const right=new T.Vector3().crossVectors(direction,new T.Vector3(0,1,0)).normalize();
 const up=new T.Vector3().crossVectors(right,direction).normalize();
 const uniforms={sunDir:{value:direction},axisX:{value:right},axisY:{value:up},
  offset:{value:new T.Vector2()},radius:{value:.0018},intensity:{value:0}};
 const vertexShader=`
  uniform vec3 sunDir,axisX,axisY;uniform vec2 offset;uniform float radius;
  varying vec2 disc;
  void main(){
   disc=position.xy;
   vec2 angle=offset+disc*radius;
   vec3 ray=sunDir+axisX*angle.x+axisY*angle.y;
   vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
   gl_Position=vec4(clip.xy,clip.w,clip.w);
  }`;
 const quad=new T.PlaneGeometry(2,2);
 const meter=new T.ShaderMaterial({uniforms,vertexShader,
  fragmentShader:'varying vec2 disc;void main(){if(dot(disc,disc)>1.)discard;gl_FragColor=vec4(0.);}',
  transparent:true,colorWrite:false,depthWrite:false,depthTest:true});
 const glowUniforms={...uniforms,offset:{value:new T.Vector2()},radius:{value:.135}};
 const glow=new T.ShaderMaterial({uniforms:glowUniforms,vertexShader,transparent:true,
  blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
  fragmentShader:`varying vec2 disc;uniform float intensity;
   void main(){
    float r2=dot(disc,disc);
    float taper=1.-smoothstep(.36,1.,r2);
    float scatter=(.74*exp(-32.*r2)+.26*exp(-6.*r2))*taper;
    gl_FragColor=vec4(1.,.64,.37,intensity*scatter*.19);
   }`});
 const probe=new T.Mesh(quad,meter),halo=new T.Mesh(quad,glow);
 for(const mesh of [probe,halo]){mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);}
 probe.name='solar-disc-visibility';halo.name='solar-lens-scatter';
 probe.renderOrder=900;halo.renderOrder=901;
 // Depth-test several thin samples of illuminated air in a single draw. Near
 // architecture masks the distant samples while nearer haze can veil a far facade.
 const positions=[],indices=[];
 for(const distance of [35,120,420]){
  const base=positions.length/3, sectors=160;
  for(let i=0;i<=sectors;i++){
   const angle=i*Math.PI*2/sectors;
   for(const radius of [.002,.50]){
    positions.push(Math.cos(angle)*radius,Math.sin(angle)*radius,distance);
   }
   if(i<sectors){const j=base+2*i;indices.push(j,j+1,j+2,j+2,j+1,j+3);}
  }
 }
 const airGeometry=new T.BufferGeometry();
 airGeometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));airGeometry.setIndex(indices);
 const airUniforms={...uniforms,skyTime:{value:0},cloudOctaves:{value:3}};
 const airMaterial=new T.ShaderMaterial({uniforms:airUniforms,side:T.DoubleSide,forceSinglePass:true,
  transparent:true,blending:T.AdditiveBlending,depthTest:true,depthWrite:false,
  vertexShader:`uniform vec3 sunDir,axisX,axisY;uniform float skyTime;uniform int cloudOctaves;
   varying vec2 angular;varying float density;
   ${cloudFieldGLSL}
   ${solarOpeningGLSL}
   void main(){
    angular=position.xy;
    vec3 radial=axisX*angular.x+axisY*angular.y;
    float gap=solarOpening(sunDir,normalize(radial),skyTime*vec2(.0007,.00018));
    density=gap*(position.z<40.?.13:position.z<150.?.27:.60);
    vec3 eye=mat3(viewMatrix)*(sunDir+radial)*position.z;
    gl_Position=projectionMatrix*vec4(eye,1.);
   }`,
  fragmentShader:`varying vec2 angular;varying float density;uniform float intensity;
   void main(){
    float radius=length(angular);
    float falloff=smoothstep(.002,.034,radius)*exp(-3.8*radius)*(1.-smoothstep(.32,.49,radius));
    float lowAir=1.-smoothstep(.08,.38,angular.y);
    // Golden forward scatter close to the opening grades into muted warm
    // haze across the rooftops. Each layer still uses opaque scene depth.
    vec3 tint=mix(vec3(1.,.74,.46),vec3(.90,.58,.37),smoothstep(.03,.34,radius));
    gl_FragColor=vec4(tint,density*falloff*lowAir*intensity*.39);
   }`});
 const air=new T.Mesh(airGeometry,airMaterial);
 air.name='sunlit-air-between-buildings';air.frustumCulled=false;air.visible=false;air.renderOrder=899;scene.add(air);
 const offsets=[[0,0],[.0031,0],[-.0031,0],[0,.0031],[0,-.0031]];
 const visible=new Float32Array(offsets.length),viewDirection=new T.Vector3(),screen=new T.Vector3();
 let query=null,index=0,total=0,level=0,last=-1,next=0,epoch=0,sampleEpoch=0;
 probe.onBeforeRender=renderer=>{
  const gl=renderer.getContext();
  if(!query)query=gl.createQuery();
  gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);
 };
 let pending=false;
 probe.onAfterRender=renderer=>{
  renderer.getContext().endQuery(renderer.getContext().ANY_SAMPLES_PASSED);
  pending=true;sampleEpoch=epoch;probe.visible=false;
 };
 return {update(camera,time,light,mode,renderer){
  const gl=renderer.getContext(),dt=last<0?0:Math.max(0,Math.min(.1,time-last));last=time;
  camera.updateWorldMatrix(true,false);
  viewDirection.copy(direction).transformDirection(camera.matrixWorldInverse);
  screen.copy(viewDirection).applyMatrix4(camera.projectionMatrix);
  const enabled=mode!=='low'&&light>.015&&viewDirection.z<0&&Math.abs(screen.x)<1.03&&Math.abs(screen.y)<1.03;
  if(pending&&gl.getQueryParameter(query,gl.QUERY_RESULT_AVAILABLE)){
   if(enabled&&sampleEpoch===epoch){
    const hit=Number(gl.getQueryParameter(query,gl.QUERY_RESULT));
    total+=hit-visible[index];visible[index]=hit;index=(index+1)%visible.length;
   }
   pending=false;
  }
  if(!enabled){
   if(level||total||pending)epoch++;
   visible.fill(0);total=level=0;index=0;air.visible=probe.visible=halo.visible=false;next=time;return;
  }
  level=T.MathUtils.damp(level,total/visible.length,10,dt);
  uniforms.intensity.value=level*light;halo.visible=uniforms.intensity.value>.001;
  air.visible=halo.visible;airUniforms.skyTime.value=time;airUniforms.cloudOctaves.value=mode==="max"?4:3;
  probe.visible=!pending&&time>=next;
  if(probe.visible){uniforms.offset.value.fromArray(offsets[index]);next=time+.035;}
 }};
}
