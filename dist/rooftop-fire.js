import * as T from './vendor/three.module.js';import {flameIntensity} from './flame-intensity.js';
const flameAtlas={value:null};
let loading;
export async function prepareRooftopFire(renderer){
 if(!loading)loading=new T.TextureLoader().loadAsync('./assets/fire/rooftop-flame.png').catch(error=>{loading=null;throw error;});
 const texture=await loading;
 renderer.initTexture(texture);flameAtlas.value=texture;
}

export function createRooftopFire(scene){
 const time={value:0},noise=`float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}`;
 const flames=new T.ShaderMaterial({
  transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{time,flameAtlas},
  vertexShader:`attribute float fireSeed;
   uniform float time;varying vec2 uv0;varying vec2 uv1;varying float blendFrame;varying vec2 flameUV;varying float seed;
   vec2 atlasUV(float frame){return (vec2(mod(frame,8.),3.-floor(frame/8.))+uv*vec2(.9875,.9921875)+vec2(.00625,.00390625))/vec2(8.,4.);}
   void main(){
    flameUV=uv;seed=fireSeed;
    float phase=mod(time*(17.+4.*fireSeed)+fireSeed*32.,32.);
    float frame=floor(phase);blendFrame=fract(phase);
    uv0=atlasUV(frame);uv1=atlasUV(mod(frame+1.,32.));
    vec4 base=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    vec3 up=mat3(modelViewMatrix)*instanceMatrix[1].xyz;
    vec2 right=vec2(up.y,-up.x);right=dot(right,right)>.0001?normalize(right):vec2(1.,0.);
    float sway=sin(time*2.7+fireSeed*19.+position.y*4.)*.045*position.y*position.y;
    base.xy+=right*(position.x+sway)*length(up);base.xyz+=up*position.y*(1.+.07*sin(time*4.1+fireSeed*27.));
    gl_Position=projectionMatrix*base;
   }`,
  fragmentShader:`uniform sampler2D flameAtlas;uniform float time;varying vec2 uv0;varying vec2 uv1;varying float blendFrame;varying vec2 flameUV;varying float seed;${noise}
   void main(){
    float curl=noise(flameUV*vec2(7.,5.)+vec2(seed*31.,-time*2.8));
    float fine=noise(flameUV*vec2(17.,11.)+vec2(seed*13.,-time*5.));
    float border=smoothstep(0.,.14,flameUV.x)*(1.-smoothstep(.86,1.,flameUV.x));
    vec2 warp=vec2((curl-.5)*.038*flameUV.y*border/8.,0.);
    vec3 field=mix(texture2D(flameAtlas,uv0+warp).rgb,texture2D(flameAtlas,uv1+warp).rgb,blendFrame);
    field.g*=.83+.24*curl+.12*fine;
    if(field.g<.025)discard;
    vec3 radiance=vec3(.94,.026,.002)+field.r*vec3(1.48,.34,.018)+field.b*vec3(.8,1.58,.47);
    gl_FragColor=vec4(radiance,field.g*.92);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const fireGeometry=new T.PlaneGeometry(.71,1.1);fireGeometry.translate(0,.55,0);
 fireGeometry.setAttribute('fireSeed',new T.InstancedBufferAttribute(new Float32Array(48),1));
 const fire=new T.InstancedMesh(fireGeometry,flames,48);fire.frustumCulled=false;fire.count=0;scene.add(fire);
 // World-space buoyancy and wind prevent the plume rotating with the camera.
 const smokeMat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time},
 vertexShader:`attribute float fireSeed;uniform float time;varying vec2 v;varying float age;varying float seed;varying float extentFade;
 void main(){v=uv;seed=fireSeed;extentFade=length(instanceMatrix[0].xyz);
  age=fract(time*(.13+.025*fract(seed*7.))+seed);
  vec3 origin=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
  float rise=age*4.6;
  vec3 wind=vec3(.58,0.,.24)*age*age*2.;
  vec3 curl=vec3(sin(age*8.+seed*23.),0.,cos(age*6.+seed*17.))*.19*age;
  vec4 center=modelViewMatrix*vec4(origin+(wind+curl+vec3(0.,.35+rise,0.))*extentFade,1.);
  float angle=seed*19.+age*.65;mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  center.xy+=rotation*position.xy*(.55+age*2.2)*extentFade;gl_Position=projectionMatrix*center;
 }`,fragmentShader:`uniform float time;varying vec2 v;varying float age;varying float seed;varying float extentFade;${noise}
 void main(){vec2 p=v-.5;
  vec2 flow=v*3.+vec2(seed*17.,-time*.10);
  float coarse=noise(flow),detail=noise(flow*2.13+coarse*1.3),fine=noise(flow*4.27);
  float density=coarse*.55+detail*.30+fine*.15;
  float edge=1.-smoothstep(.12,.49,length(p)+(density-.5)*.21);
  float life=smoothstep(0.,.12,age)*(1.-smoothstep(.50,1.,age));
  float alpha=edge*life*(.065+.15*density)*extentFade;
  vec3 soot=mix(vec3(.11,.105,.10),vec3(.32,.33,.34),density*.75+age*.25);
  // Warm translucent air at the source cools into soft soot billows above it.
  soot+=vec3(.34,.12,.025)*exp(-age*9.)*density;
  gl_FragColor=vec4(soot,alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`});
 const smokeGeo=new T.PlaneGeometry(1,1);smokeGeo.setAttribute('fireSeed',new T.InstancedBufferAttribute(new Float32Array(192),1));const smoke=new T.InstancedMesh(smokeGeo,smokeMat,192);smoke.frustumCulled=false;smoke.count=0;scene.add(smoke);
 const sparksGeo=new T.BufferGeometry();sparksGeo.setAttribute('position',new T.BufferAttribute(new Float32Array(48*12*3),3));sparksGeo.setAttribute('sparkSeed',new T.BufferAttribute(Float32Array.from({length:48*12},(_,i)=>(i*.618)%1),1));const sparks=new T.Points(sparksGeo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{time},vertexShader:`attribute float sparkSeed;uniform float time;varying float fade;varying float heat;void main(){float age=fract(time*(.26+sparkSeed*.13)+sparkSeed);float lift=age*(2.2+sparkSeed*2.3);
 vec3 p=position+vec3(sin(sparkSeed*32.+age*9.)*age*.48+age*age*.9,.24+lift,cos(sparkSeed*28.+age*7.)*age*.38+age*age*.35);
 heat=1.-age;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(100./max(1.,-mv.z),1.,3.5)*(1.-age*.35);fade=smoothstep(0.,.08,age)*pow(1.-age,1.4)*(.65+.35*sin(time*(9.+sparkSeed*13.)+sparkSeed*71.)*sin(time*5.+sparkSeed*19.))*(1.-smoothstep(100.,220.,-mv.z));}`,fragmentShader:`varying float fade;varying float heat;void main(){vec2 p=(gl_PointCoord-.5)*vec2(1.3,.8);float a=exp(-dot(p,p)*20.)*(1.-smoothstep(.28,.5,length(p)));vec3 color=mix(vec3(1.1,.08,.005),vec3(3.,1.3,.24),heat*heat);gl_FragColor=vec4(color,a*fade);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));sparks.frustumCulled=false;sparksGeo.setDrawRange(0,0);scene.add(sparks);
 const lights=Array.from({length:2},()=>{const light=new T.PointLight(0xffa458,0,9,2);scene.add(light);return light;});
 const dummy=new T.Object3D(),up=new T.Vector3();
 const lastMatrices=Array.from({length:48},()=>new T.Matrix4()),lastSeeds=new Float64Array(48).fill(NaN);
 return {update(clock,viewer,bodies,mode){time.value=clock;const cap=mode==='low'?10:mode==='max'?48:28;let count=0,lit=0,dirty=false;
 for(const body of bodies){if(body.kind!=='can'||count>=cap||body.position.distanceTo(viewer)>420)continue;up.set(0,1,0).applyQuaternion(body.quaternion);if(up.y<.6||body.position.y<.15)continue;
  dummy.position.copy(body.position).addScaledVector(up,.29);dummy.quaternion.copy(body.quaternion);const distance=dummy.position.distanceTo(viewer),scale=1-T.MathUtils.smoothstep(distance,330,420);dummy.scale.setScalar(Math.min(scale,1-T.MathUtils.smoothstep(body.viewDistance??distance,(mode==='low'?400:800)-80,mode==='low'?400:800)));dummy.updateMatrix();
  if(lastSeeds[count]!==body.seed||!lastMatrices[count].equals(dummy.matrix)){
   lastSeeds[count]=body.seed;lastMatrices[count].copy(dummy.matrix);dirty=true;
   fire.setMatrixAt(count,dummy.matrix);fireGeometry.attributes.fireSeed.setX(count,body.seed);
  for(let j=0;j<4;j++){smoke.setMatrixAt(count*4+j,dummy.matrix);smokeGeo.attributes.fireSeed.setX(count*4+j,body.seed+j/4);}
  for(let j=0;j<12;j++)sparksGeo.attributes.position.setXYZ(count*12+j,dummy.position.x,dummy.position.y,dummy.position.z);
  }
  if(lit<2&&distance<18&&mode!=='low'){const l=lights[lit++];l.position.copy(dummy.position).addScaledVector(up,.24);
   const frame=(clock*(17+4*body.seed)+body.seed*32)%32,index=Math.floor(frame);
   l.intensity=46*T.MathUtils.lerp(flameIntensity[index],flameIntensity[(index+1)%32],frame-index)*(1-T.MathUtils.smoothstep(distance,12,18));}
  count++;
 }
 for(;lit<2;lit++)lights[lit].intensity=0;fire.count=count;smoke.count=count*4;sparksGeo.setDrawRange(0,count*12);if(!dirty)return;for(const mesh of[fire,smoke]){mesh.instanceMatrix.needsUpdate=true;mesh.geometry.attributes.fireSeed.needsUpdate=true;}sparksGeo.attributes.position.needsUpdate=true;
 }};
}
