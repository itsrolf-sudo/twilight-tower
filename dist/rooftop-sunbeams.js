import * as T from './vendor/three.module.js';

export function lesSkyRayStrength(position){
 const d=Math.hypot(position.x-724.079,position.z-4856.876);
 return (1-T.MathUtils.smoothstep(d,45,110))*(1-T.MathUtils.smoothstep(position.y,8,18));
}
// Ten feathered, depth-tested intervals integrate soft moving rooftop haze.
export function createRooftopSunbeams(scene,sun){
 const edges=[.5,1.6,3.,4.8,7.2,10.5,14.7,20,26.5,34,42],positions=[],indices=[];
 for(let i=0;i<edges.length-1;i++){
  const base=positions.length/3;
  for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])positions.push(x,y,i);
  indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setIndex(indices);
 const uniforms={shadowTex:{value:null},lightMatrix:{value:sun.shadow.matrix},texel:{value:new T.Vector2()},
  viewToWorld:{value:new T.Matrix4()},inverseProjection:{value:new T.Matrix4()},edges:{value:edges},
  penumbra:{value:new T.Vector2()},sunDir:{value:new T.Vector3()},roofY:{value:0},hazeHeight:{value:10},time:{value:0},power:{value:0},clipZW:{value:new T.Vector2()}};
 const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:true,transparent:true,
  forceSinglePass:true,blending:T.AdditiveBlending,
  vertexShader:`uniform mat4 viewToWorld,inverseProjection;uniform float edges[11],roofY,hazeHeight;
   varying vec3 sight;varying vec2 interval;varying float layer;
   void main(){
    layer=position.z;int i=int(position.z);interval=vec2(edges[i],edges[i+1]);
    vec2 ndc=position.xy;
    vec3 axis=mat3(viewToWorld)*vec3(position.x*inverseProjection[0].x,0.,-1.);
    float slope=viewToWorld[1].y*inverseProjection[1].y;
    if(slope>.001){
     vec2 bottom=(roofY+.025-cameraPosition.y)/interval;
     vec2 top=(roofY+hazeHeight-cameraPosition.y)/interval;
     float lo=clamp((min(bottom.x,bottom.y)-axis.y)/slope,-1.,1.);
     float hi=clamp((max(top.x,top.y)-axis.y)/slope,-1.,1.);
     ndc.y=mix(lo,hi,position.y*.5+.5);
    }
    vec4 eye=inverseProjection*vec4(ndc,0.,1.);
    sight=mat3(viewToWorld)*(eye.xyz/-eye.z);
    // Limit rasterization to the projected height range of the rooftop mist.
    vec4 nearAir=projectionMatrix*vec4(0.,0.,-interval.x,1.);
    gl_Position=vec4(ndc,nearAir.z/nearAir.w,1.);
   }`,
  fragmentShader:`#include <packing>
   varying vec3 sight;varying vec2 interval;varying float layer;
   uniform sampler2D shadowTex;uniform mat4 lightMatrix;uniform vec2 texel,clipZW,penumbra;
   uniform vec3 sunDir;uniform float roofY,power,time,hazeHeight;
   float visibleTap(vec2 uv,float depth){
    float blocker=unpackRGBAToDepth(texture2D(shadowTex,clamp(uv,texel*.5,1.-texel*.5)));
    return smoothstep(-.00065,.00065,blocker-depth);
   }
   void main(){
    // Clip the ray segment against the physical haze layer before sampling.
    vec2 span=interval;
    float vertical=abs(sight.y)<.00001?.00001:sight.y;
    vec2 heights=(roofY+vec2(.025,hazeHeight)-cameraPosition.y)/vertical;
    span=vec2(max(span.x,min(heights.x,heights.y)),min(span.y,max(heights.x,heights.y)));
    if(span.y<=span.x)discard;
    float facing=max(dot(normalize(sight),sunDir),0.);
    float core=facing*facing*facing;
    float scattering=.18+.32*facing+.50*core;
    float integrated=0.;
    // Two stable samples per interval avoid broad illuminated sheets. Density
    // moves slowly in world space rather than sparkling with the screen pixels.
    for(int sampleIndex=0;sampleIndex<2;sampleIndex++){
     float depth=mix(span.x,span.y,(float(sampleIndex)+.5)*.5);
     vec3 world=cameraPosition+sight*depth;
     vec3 sc=(lightMatrix*vec4(world,1.)).xyz;
     vec3 border=min(sc,1.-sc);
     float edge=smoothstep(0.,.10,min(border.x,min(border.y,border.z)));
     float h=world.y-roofY,r=length(world.xz-cameraPosition.xz);
     float air=smoothstep(.025,1.2,h)*(1.-smoothstep(2.,hazeHeight,h))*(1.-smoothstep(14.,42.,r));
     vec2 footprint=max(penumbra,texel);
     vec2 origin=lightMatrix[3].xy;
     vec2 grid=(sc.xy-origin)/footprint;
     vec2 f=fract(grid),uv=sc.xy-f*footprint;
     f=f*f*(3.-2.*f);
     float lit=mix(mix(visibleTap(uv,sc.z),visibleTap(uv+vec2(footprint.x,0.),sc.z),f.x),
                   mix(visibleTap(uv+vec2(0.,footprint.y),sc.z),visibleTap(uv+footprint,sc.z),f.x),f.y);
     float density=.87+.09*sin(dot(world,vec3(.17,.21,.13))-time*.055)
                       +.04*sin(dot(world,vec3(-.31,.14,.24))+time*.04);
     integrated+=air*edge*lit*density*.5;
    }
    if(integrated<=0.)discard;
    float opacity=.02025*(span.y-span.x)*scattering*integrated*power;
    // Dither only the depth test at opaque intersections. The radiance stays
    // coherent, and a roof crossing a slice fades over its full depth range.
    float coverage=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+layer*.618034);
    float testDepth=mix(span.x,span.y,coverage);
    gl_FragDepth=.5*(clipZW.y/testDepth-clipZW.x)+.5;
    gl_FragColor=vec4(mix(vec3(.96,.62,.39),vec3(1.,.79,.54),core),opacity);
   }`});
 const mesh=new T.Mesh(geometry,material);mesh.name='sunlight-in-rooftop-haze';
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=895;scene.add(mesh);
 return function update(camera,floor,light,mode,time=0,lesStrength=0){
  const dockHaze=lesStrength>0&&floor===0;uniforms.hazeHeight.value=dockHaze?18:10;
  uniforms.time.value=time;
  mesh.visible=mode!=='low'&&Number.isFinite(floor)&&(floor>6||dockHaze)&&Math.abs(camera.position.y-floor)<14&&light>.015&&!!sun.shadow.map;
  if(!mesh.visible)return;
  camera.updateWorldMatrix(true,false);
  uniforms.viewToWorld.value.copy(camera.matrixWorld);uniforms.inverseProjection.value.copy(camera.projectionMatrixInverse);
  const p=camera.projectionMatrix.elements;uniforms.clipZW.value.set(p[10],p[14]);
  uniforms.sunDir.value.copy(sun.position).sub(sun.target.position).normalize();
  uniforms.texel.value.set(1/sun.shadow.map.width,1/sun.shadow.map.height);
  const ortho=sun.shadow.camera;
  uniforms.penumbra.value.set(1.1/(ortho.right-ortho.left),1.1/(ortho.top-ortho.bottom));
  uniforms.shadowTex.value=sun.shadow.map.texture;uniforms.roofY.value=floor;uniforms.power.value=light*(dockHaze?1.4*lesStrength:1)*(1-T.MathUtils.smoothstep(Math.abs(camera.position.y-floor),9,14));
 };
}
