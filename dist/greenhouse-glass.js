import * as T from './vendor/three.module.js';
let weather;
function paneWeather(){
 if(weather)return weather;
 const w=256,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x%128,edge=Math.min(u,127-u,y,127-y);
  const gasket=Math.max(0,1-edge/8);
  const runoff=(.5+.5*Math.cos(x*.49+Math.sin(y*.023)*.4))**12;
  // Baked micro-droplets in the existing atlas: no extra layer or shader fetch.
  const cx=Math.floor(x/7),cy=Math.floor(y/9),seed=((cx*1973+cy*9277)^0x51f5)>>>0;
  const dx=x%7-(1.5+seed%4),dy=y%9-(2+(seed>>>4)%5);
  const radius=Math.sqrt(dx*dx+dy*dy*.7);
  const drop=seed%3===0?Math.max(0,1-Math.abs(radius-1.4)/.8):0;
  const highlight=seed%3===0?Math.max(0,1-((dx+.6)**2+(dy-.7)**2)/1.1):0;
  const mist=.035*(.5+.5*Math.cos(x*.09+y*.035))*(1-y/h);
  const sealMist=Math.exp(-edge/9)*(.045+.07*runoff);
  const dew=Math.min(1,drop*.56+highlight*.3+mist+sealMist);
  const dirt=.42*gasket*gasket+runoff*(.05+.16*(1-y/h));
  const i=(y*w+x)*4;
  // R/B encode the optical slope of water beads and gently bowed glazing.
  // G carries roughness; A carries scattering from moisture and deposits.
  const bead=seed%3===0?Math.max(0,1-radius/2.2):0;
  const bow=Math.sin(u*Math.PI/64)*Math.sin(y*Math.PI/127);
  data[i]=Math.round(128+105*bead*dx+9*bow);
  data[i+2]=Math.round(128+88*bead*dy+5*Math.sin(y*.049)*Math.sin(u*.025));
  data[i+1]=Math.round((.095+dirt*.68+dew*.34)*255);

  data[i+3]=Math.round(Math.min(1,dew+dirt*.65)*255);
 }
 // Hairlines occupy only one of the two panes in the repeating atlas.
 function line(x,y,dx,dy,strength){
  const steps=Math.ceil(Math.hypot(dx,dy)*2);
  for(let i=0;i<=steps;i++){const t=i/steps;
   const px=Math.round(x+dx*t),py=Math.round(y+dy*t+1.1*Math.sin(t*6));
   const offset=(py*w+px)*4;data[offset+3]=Math.max(data[offset+3],Math.round(255*strength*(1-t*.75)));
   data[offset]=Math.round(128+65*strength*(1-t));
  }
 }
 for(const [dx,dy]of [[-21,-12],[14,-27],[29,9],[-7,33],[-25,14]])line(37,63,dx,dy,.65);
 line(46,46,12,-3,.38);line(32,84,-10,9,.34);
 // Stress fractures around one corner fixing, with clear glass between branches.
 for(const [x,y,dx,dy] of [[111,15,-23,13],[111,15,-9,30],[111,15,12,17],[111,15,-24,-8],[97,23,4,18],[106,32,12,-6],[97,23,-10,-5]])line(x,y,dx,dy,.48);
 weather=new T.DataTexture(data,w,h);weather.wrapS=weather.wrapT=T.RepeatWrapping;
 weather.generateMipmaps=true;weather.minFilter=T.LinearMipmapLinearFilter;weather.magFilter=T.LinearFilter;weather.needsUpdate=true;
 return weather;
}
export function finishGlass(material,far){
 material.color.set(0x9daea9);material.opacity=.075;material.metalness=0;
 material.roughness=far?.23:1;material.envMapIntensity=.85;material.forceSinglePass=true;
 if(!far)material.roughnessMap=paneWeather();
 material.onBeforeCompile=shader=>{
  if(!far)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   // Reuse the weather texel already fetched for roughness. Orient its slopes
   // to each pane, including both pitched roof faces and the reverse side.
   vec3 gx=dFdx(-vViewPosition),gy=dFdy(-vViewPosition);
   vec2 ux=dFdx(vRoughnessMapUv),uy=dFdy(vRoughnessMapUv);
   vec3 px=cross(gy,normal),py=cross(normal,gx);
   vec3 paneU=px*ux.x+py*uy.x,paneV=px*ux.y+py*uy.y;
   vec2 tilt=(texelRoughness.rb-vec2(128./255.))*.53;
   normal=normalize(normal+(paneU*tilt.x+paneV*tilt.y)*inversesqrt(max(max(dot(paneU,paneU),dot(paneV,paneV)),1e-14)));
  `);
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float edgeView=1.-clamp(dot(normal,geometryViewDir),0.,1.);
   float edge2=edgeView*edgeView;
   float fresnel=.04+.96*edge2*edge2*edgeView;
   float dew=${far?'0.0':'texelRoughness.a'};
   float scatter=${far?'0.025':'max(0.,texelRoughness.g-.095)*.29+dew*.26'};
   diffuseColor.a=min(.66,opacity+.50*fresnel+scatter);
   // Preserve specular radiance through straight-alpha compositing while keeping
   // frontal views clear enough to see the crop rows and suspended fixtures.
   outgoingLight+=min(vec3(1.2),(reflectedLight.indirectSpecular+reflectedLight.directSpecular)*
     (.62/max(diffuseColor.a,.08)-.62));
   outgoingLight+=(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse)*dew*.22;
   #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>far?'farm-glass-far-v7':'farm-glass-near-v7';
}
