// Static, world-scale material variation shared by the two Canal Street shops.
// No textures are allocated per window and no per-frame CPU work is required.
export function weatherShopMaterial(material,kind){
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 shopPoint;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nshopPoint=position;');
  s.fragmentShader=`varying vec3 shopPoint;
float shopHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float shopNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(shopHash(i),shopHash(i+vec3(1,0,0)),f.x),mix(shopHash(i+vec3(0,1,0)),shopHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(shopHash(i+vec3(0,0,1)),shopHash(i+vec3(1,0,1)),f.x),mix(shopHash(i+vec3(0,1,1)),shopHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`+s.fragmentShader;
  const finish={
   brick:`float coat=smoothstep(.52,.61,coarse*.7+fine*.3)*smoothstep(8.,14.,shopPoint.y);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.105,.045)*( .8+fine*.3),coat*.92);`,
   chalk:`float chalk=clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*2.5,.12,1.);diffuseColor.rgb=vec3(.76,.71,.59)*chalk;diffuseColor.rgb*=mix(.62,1.08,coarse);`,
   wood:`float grain=shopNoise(vec3(shopPoint.x*30.,shopPoint.y*.6,shopPoint.z*30.));diffuseColor.rgb*=.52+grain*.8;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.21,.17),smoothstep(.57,.68,fine)*.45);`,
   iron:`float rust=smoothstep(.48,.65,coarse*.6+fine*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.09,.032),rust*.85);`,
   stone:`diffuseColor.rgb*=.76+coarse*.4;`
  }[kind]||'';
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
float coarse=shopNoise(shopPoint*1.3),fine=shopNoise(shopPoint*24.);
${finish}
float runnels=shopNoise(shopPoint*vec3(9.,.23,9.));
diffuseColor.rgb*=1.-.18*smoothstep(.5,.75,runnels);
diffuseColor.rgb*=mix(.65,1.,smoothstep(2.8,5.,shopPoint.y));`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+(fine-.5)*.17,.38,1.);`);
 };
 material.customProgramCacheKey=()=>`les-shop-weathering-${kind}-v2`;return material;
}
