import * as T from './vendor/three.module.js';
import {oceanUniforms} from './render-settings.js';
import {waterSurfaceEffects} from './water-surface-effects.js';

// Two overlapping distance bands. The grid follows the camera, but each bank's
// shape and noise coordinates belong to a fixed world cell.
export function createMarineFog(scene){
 const box=new T.BoxGeometry(2,2,2),geometry=new T.InstancedBufferGeometry();
 geometry.index=box.index;geometry.setAttribute('position',box.attributes.position);
 const cells=[];
 for(const spacing of [155,500])for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++)cells.push(x,z,spacing);
 geometry.setAttribute('cell',new T.InstancedBufferAttribute(new Float32Array(cells),3));
 geometry.instanceCount=cells.length/3;
 const loader=new T.TextureLoader();
 const noise=loader.load('./assets/ocean/marine-billows.png'),shore=loader.load('./assets/ocean/marine-shore.png');
 noise.flipY=shore.flipY=false;
 noise.generateMipmaps=false;noise.minFilter=T.LinearFilter;
 const uniforms={atmosphereScale:oceanUniforms.atmosphereScale,noiseMap:{value:noise},shoreMap:{value:shore},windTime:{value:0},sunlight:{value:1},fineDetail:{value:1}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.BackSide,
 vertexShader:`
 uniform float windTime;
 attribute vec3 cell;
 varying vec3 world,center,radii;
 varying float farBand;
 float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 void main(){
  float spacing=cell.z;farBand=step(300.,spacing);
  vec2 id=floor(cameraPosition.xz/spacing)+cell.xy;
  float a=hash(id+spacing),b=hash(id.yx+spacing*.31);
  vec2 anchor=(id+.5+(vec2(a,b)-.5)*.48)*spacing;
  float height=mix(4.8,10.5,b)*(1.+farBand*.64);
  // Long waves travel through fixed world cells, lifting the top of one bank
  // as the neighboring bank thins. The surface stays underneath both banks.
  float swell=sin(dot(anchor,vec2(.009,.006))-windTime*.095);
  float crosswind=sin(dot(anchor,vec2(-.004,.013))-windTime*.061);
  anchor+=vec2(swell*4.+crosswind*1.6,crosswind*2.4);
  height*=1.+.12*swell+.065*crosswind;
  center=vec3(anchor.x,height*.36,anchor.y);
  radii=vec3(spacing*(.74+.30*a),height,spacing*(.54+.24*b));
  world=center+position*radii;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`,
 fragmentShader:`
 uniform mat4 projectionMatrix;
 uniform sampler2D noiseMap,shoreMap;
 uniform float windTime,sunlight,fineDetail,atmosphereScale;
 varying vec3 world,center,radii;
 varying float farBand;
 // Trilinear samples of a periodic density and light-transmission volume.
 vec2 slab(float k,vec2 uv){
  vec2 tile=vec2(mod(k,8.),floor(k/8.));
  return texture2D(noiseMap,(tile*50.+1.+uv*48.)/vec2(400.,200.)).rg;
 }
 vec2 billow(vec3 p,float detail){
  vec2 drift=windTime*vec2(1.34,.46);
  vec2 q=p.xz-drift;
  float curl=sin(dot(q,vec2(.032,-.017))+p.y*.15-windTime*.13);
  q+=vec2(4.6,-2.7)*curl+p.y*vec2(.95,-.52);
  q=mix(q,q*1.83+vec2(31.,-17.)+vec2(.32,-.18)*windTime,detail);
  vec2 uv=fract(q/vec2(190.,134.));
  float layer=fract(p.y/33.+curl*.042+windTime*.0031)*32.;
  float k=floor(layer);
  return mix(slab(k,uv),slab(mod(k+1.,32.),uv),fract(layer));
 }
 void main(){
  vec3 ray=normalize(world-cameraPosition),o=(cameraPosition-center)/radii,d=ray/radii;
  float dd=dot(d,d),closest=-dot(o,d)/dd;
  vec3 axis=o+d*closest;
  float peak=1.-dot(axis,axis);
  if(peak<=0.)discard;
  float chord=sqrt(peak/dd);
  float entry=max(closest-chord,0.),exitD=closest+chord;
  // Keep the visible path in the air, including when seen from tall roofs.
  if(abs(ray.y)>.00001){
   float sea=-cameraPosition.y/ray.y;
   if(ray.y<0.)exitD=min(exitD,sea);else entry=max(entry,sea);
  }else if(cameraPosition.y<0.)discard;
  if(exitD<=entry)discard;
  float mid=.5*(entry+exitD);
  vec3 samplePos=cameraPosition+ray*mid;
  float range=length(samplePos.xz-cameraPosition.xz);
  float outer=smoothstep(245.,380.,range);
  float lod=mix(smoothstep(36.,125.,range)*(1.-outer),outer*(1.-smoothstep(925.,1240.,range)),farBand);
  if(lod<.001)discard;
  // Analytic integral of a parabolic density profile over the clipped chord.
  float a=(entry-closest)/chord,b=(exitD-closest)/chord;
  float column=peak*chord*(b-a)*(1.-(a*a+a*b+b*b)/3.);
  vec2 coastUV=(samplePos.xz+vec2(10240.,20224.))/vec2(36864.,57344.);
  float water=texture2D(shoreMap,coastUV).r;
  float exposure=mix(.095,1.,water);
  // The two interior samples integrate wisps along the sightline; street
  // canyons and the low preset use a single sample of the same volume.
  vec2 mass;
  if(fineDetail>.5&&water>.16){
   vec3 stepRay=ray*((exitD-entry)*.21);
   mass=.67*billow(samplePos-stepRay,0.)+.33*billow(samplePos+stepRay,1.);
  }else mass=billow(samplePos,0.);
  float density=smoothstep(.14,.82,mass.r)*mix(1.08,.82,smoothstep(.18,.95,samplePos.y/radii.y));
  float lesCanyon=(1.-smoothstep(95.,310.,distance(samplePos.xz,vec2(724.079,4856.876))))*(1.-smoothstep(2.,7.,samplePos.y));
  float tau=(1.+.14*lesCanyon)*column*mix(.0044,.0016,farBand)*lod*exposure*density;
  float alpha=1.-exp(-tau*atmosphereScale);
  if(alpha<.002)discard;
  float sun=max(dot(ray,normalize(vec3(-.4,.0433,-1.))),0.);
  vec3 tint=mix(vec3(.128,.118,.15),vec3(.32,.195,.18),sun*sun*sun*sun*sunlight);
  tint+=vec3(.045,.022,.006)*lesCanyon*sun*sun*sunlight;
  tint*=mix(.73,1.24,mass.g);
  tint+=vec3(.048,.028,.014)*sun*sun*sunlight*mass.g*(1.-density);
  // Depth-test the contributing air, not the far face of the bounding box.
  vec4 clip=projectionMatrix*viewMatrix*vec4(samplePos,1.);
  gl_FragDepth=.5+.5*clip.z/clip.w;
  gl_FragColor=vec4(tint,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const mesh=new T.Mesh(geometry,material);mesh.name='harbor-waterline-fog';mesh.frustumCulled=false;mesh.renderOrder=670;waterSurfaceEffects(scene).add(mesh);
 return function update(time,light,mode,outside){
  mesh.visible=outside;
  uniforms.windTime.value=time;uniforms.sunlight.value=light;uniforms.fineDetail.value=mode==='low'?0:1;
 };
}
