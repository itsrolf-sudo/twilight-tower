import * as T from './vendor/three.module.js';
// Local, shadow-free irradiance from occupied-roof festoons. No extra render passes
// or scene lights; the existing building LOD also removes these finishes at distance.
export function finishStringLights(group,bulbs,materials){
 if(!bulbs.length)return;
 const sources=[];for(let i=0;i<bulbs.length;i+=4){const p=new T.Vector3();const end=Math.min(i+4,bulbs.length);for(let j=i;j<end;j++)p.add(bulbs[j]);sources.push(p.multiplyScalar(1/(end-i)));}
 // Select evenly across the roof, bounded independently of the city light count.
 const selected=Array.from({length:Math.min(8,sources.length)},(_,i)=>sources[Math.floor(i*sources.length/Math.min(8,sources.length))]);
 for(const material of new Set(materials)){
  const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.onBeforeCompile=function(s,r){previous.call(this,s,r);s.uniforms.lesFestoonSources={value:selected};
   s.vertexShader='varying vec3 festoonPoint;\n'+s.vertexShader;
   s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfestoonPoint=position;');
   s.fragmentShader=`varying vec3 festoonPoint; uniform vec3 lesFestoonSources[${selected.length}];\n`+s.fragmentShader;
   s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
    for(int bulb=0;bulb<${selected.length};bulb++){
     vec3 delta=lesFestoonSources[bulb]-festoonPoint;
     float d2=dot(delta,delta), falloff=pow(max(0.,1.-d2/36.),2.)/(1.+d2);
     vec3 lightDirection=normalize(mat3(viewMatrix)*delta+vec3(.00001));
     reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.,.51,.19)*2.6*falloff*max(0.,dot(normal,lightDirection));
    }`);
  };material.customProgramCacheKey=()=>key+'-les-festoon-'+selected.length;
 }
 const geometry=new T.BufferGeometry().setFromPoints(bulbs);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,
  vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(95./max(1.,-p.z),2.,18.);}',
  fragmentShader:'void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*5.)*(1.-smoothstep(.55,1.,r));gl_FragColor=vec4(1.,.55,.23,a*.32);}'
 });
 const halos=new T.Points(geometry,material);halos.name='LES warm string-bulb halos';group.add(halos);
}
