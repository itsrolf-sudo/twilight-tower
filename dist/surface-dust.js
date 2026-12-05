import * as T from './vendor/three.module.js';

const sources=36,grains=40;
export function roofDustRadius(polygon,x,z){
 let clearance=3.6;
 for(let i=0;i<polygon.length;i++){
  const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dz=b[1]-a[1];
  const t=T.MathUtils.clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1);
  clearance=Math.min(clearance,Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz));
 }
 return Math.max(0,clearance-.35);
}
export function createSurfaceDust(scene){
 const geometry=new T.BufferGeometry(),data=new Float32Array(sources*grains*3);
 const positions=new T.BufferAttribute(data,3).setUsage(T.DynamicDrawUsage);
 const seeds=new Float32Array(sources*grains*3),radii=new Float32Array(sources*grains);
 const seedAttribute=new T.BufferAttribute(seeds,3).setUsage(T.DynamicDrawUsage);
 const range=new T.BufferAttribute(radii,1).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',positions);geometry.setAttribute('seed',seedAttribute);geometry.setAttribute('radius',range);
 geometry.setDrawRange(0,0);
 const wisps=typeof document==='undefined'?null:new T.TextureLoader().load('./assets/ocean/surface-dust.webp');
 const uniforms={clock:{value:0},pixels:{value:1},wisps:{value:wisps}};
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
 vertexShader:`uniform float clock,pixels;attribute vec3 seed;attribute float radius;
  varying float alpha,mote,tint,variant,height;
  varying vec2 screenWind,verticalSpan;
  void main(){
   float region=fract(dot(position.xz,vec2(.00713,.01123)));
   float age=fract(clock*(.07+.08*seed.z)+seed.x+region);
   float gust=smoothstep(-.63,1.02,sin(clock*.72+position.x*.045+position.z*.021)+.32*sin(clock*1.43+region*6.28));
   float heading=.6+.92*sin(clock*.23+position.z*.014)+.34*sin(clock*.87+region*6.28);
   vec2 wind=vec2(cos(heading),sin(heading)),lateral=vec2(-wind.y,wind.x);
   mote=step(.24,seed.y);variant=floor(fract(seed.z+region)*4.);
   float curl=sin(age*6.283+seed.z*4.+region*3.);
   float travel=mix(age,age*age*(3.-2.*age),.44);
   vec3 p=position;
   p.xz+=radius*(wind*((travel*1.40-.70)*(.76+.24*gust))+lateral*((seed.z-.5)*1.10+.07*curl));
   float plume=sin(age*3.14159);
   // Heavier grit makes short ballistic hops; fine dust curls above it.
   float hop=fract(age*(2.+floor(seed.z*3.)));
   height=.022+plume*(.035+gust*mix(.24+.15*curl,4.*hop*(1.-hop)*(.07+.19*seed.z),mote));
   p.y+=height;
   vec4 eye=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*eye;
   vec3 headingEye=mat3(viewMatrix)*vec3(wind.x,0.,wind.y);
   vec2 projectedWind=headingEye.xy-headingEye.z*eye.xy/min(-.01,eye.z);
   screenWind=length(projectedWind)>.001?normalize(projectedWind):vec2(1.,0.);
   tint=clamp(.23+.49*seed.z+.22*gust+.12*dot(wind,vec2(-.37,-.93)),0.,1.);
   float size=mix(.32+.36*plume+.24*seed.z,.014+.035*seed.z,mote);
   size=min(size,.62+.16*radius);
   float pxPerMeter=projectionMatrix[1][1]*pixels/max(.1,-eye.z);
   float projected=size*pxPerMeter;
   gl_PointSize=clamp(projected,1.,64.);
   verticalSpan=vec2(viewMatrix[1][0],viewMatrix[1][1])*(.5*gl_PointSize/pxPerMeter);
   alpha=mix(.12,.38,mote)*(.31+.69*gust)*smoothstep(0.,.15,age)*(1.-smoothstep(.69,1.,age))
          *(1.-smoothstep(20.,44.,length(eye.xyz)))*min(1.,projected*projected);
  }`,
 fragmentShader:`uniform sampler2D wisps;
  varying float alpha,mote,tint,variant,height;
  varying vec2 screenWind,verticalSpan;
  void main(){
   vec2 q=vec2(gl_PointCoord.x,1.-gl_PointCoord.y)*2.-1.;
   float ground=smoothstep(.0,.045,height+dot(verticalSpan,q));
   vec2 p=vec2(dot(q,screenWind),dot(q,vec2(-screenWind.y,screenWind.x)));
   float coverage;
   if(mote<.5){
    vec2 uv=clamp(p*.5+.5,0.,1.);
    vec2 tile=vec2(mod(variant,2.),floor(variant*.5));
    coverage=texture2D(wisps,(tile*128.+.5+uv*127.)/256.).r;
   }else{
    p.y*=1.3+.5*tint;
    coverage=1.-smoothstep(.06,1.,dot(p,p));
   }
   gl_FragColor=vec4(mix(vec3(.34,.28,.23),vec3(.76,.64,.47),tint),alpha*coverage*ground);
  }`});
 const mesh=new T.Points(geometry,material);mesh.name='Windblown surface dust';mesh.frustumCulled=false;mesh.visible=false;
 mesh.onBeforeRender=r=>{uniforms.pixels.value=r.domElement.height*.5;};scene.add(mesh);
 let count=0,limit=0,per=0;
 return {
  tick(time){uniforms.clock.value=time;},
  begin(mode){count=0;limit=mode==='low'?12:mode==='max'?36:24;per=mode==='low'?16:grains;},
  add(x,y,z,r){
   if(count>=limit||r<.35)return;
   // Spatially seeded streams stay stable across sector repacking, while
   // neighboring sources no longer repeat the same particle arrangement.
   let state=(Math.imul(Math.round(x*100),73856093)^Math.imul(Math.round(z*100),19349663)^Math.imul(Math.round(y*100),83492791))>>>0;
   const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
   // Repack nearby sources only when the litter sector changes.
   for(let j=0;j<per;j++){const i=count*per+j;positions.setXYZ(i,x,y,z);radii[i]=r;seedAttribute.setXYZ(i,random(),random(),random());}
   count++;
  },
  finish(){mesh.visible=count>0;geometry.setDrawRange(0,count*per);if(count){positions.needsUpdate=range.needsUpdate=seedAttribute.needsUpdate=true;}}
 };
}
