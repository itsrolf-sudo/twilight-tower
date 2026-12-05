import {containerGlow} from './container-glow.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const mats=new Map();
function surface(name,color,metalness,roughness,map=null){
 if(!mats.has(name)){
  const m=new T.MeshStandardMaterial({color,metalness,roughness,side:T.DoubleSide});
  if(map&&typeof document!=='undefined'){
   m.map=new T.TextureLoader().load('./assets/liberty-cargo/'+map+'.webp');
   m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;
  }
  mats.set(name,m);
 }
 return mats.get(name);
}
function assembly(){
 const parts=new Map();
 function add(mat,g,x,y,z){g.translate(x,y,z);if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(g.index?g.toNonIndexed():g);}
 function box(mat,x,y,z,w,h,d){add(mat,new T.BoxGeometry(w,h,d),x,y,z);}
 function finish(parent){for(const [mat,p] of parts){const g=mergeGeometries(p);const m=new T.Mesh(g,mat);m.castShadow=m.receiveShadow=true;parent.add(m);p.forEach(i=>i.dispose());}}
 return {add,box,finish};
}
// Open tapered tray with a raised lip, grease marks, and the lid left behind it.
export function takeawayGeometry(){
 const pieces=[];
 function piece(g,x,y,z,color,printed=false){
  g=g.index?g.toNonIndexed():g;g.translate(x,y,z);
  const c=new T.Color(color),rgb=[],uv=g.attributes.uv;for(let i=0;i<g.attributes.position.count;i++){rgb.push(c.r,c.g,c.b);uv.setXY(i,printed?.01+uv.getX(i)*.85:.95,printed?uv.getY(i):.5);}
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));pieces.push(g);
 }
 function tray(x,z,tilt){
  const ring=[[.09,.062,0],[.125,.09,.039],[.131,.095,.042],[.124,.089,.045],[.088,.060,.008]];
  const p=[];for(let j=0;j<ring.length-1;j++)for(let i=0;i<4;i++){
   const corner=(n,k)=>{const [w,d,h]=ring[n];return [[-w,h,-d],[w,h,-d],[w,h,d],[-w,h,d]][k%4];};
   p.push(...[corner(j,i),corner(j,i+1),corner(j+1,i+1),corner(j,i),corner(j+1,i+1),corner(j+1,i)].flat());
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.computeVertexNormals();g.rotateX(tilt);piece(g,x,.005+Math.abs(Math.sin(tilt))*.095,z,0xc2b59e);
  const base=new T.BoxGeometry(.18,.009,.125);base.rotateX(tilt);piece(base,x,.011+Math.abs(Math.sin(tilt))*.095,z,0xb6a288);
 }
 tray(-.08,.075,0);tray(-.08,-.105,-.45);
 for(let i=0;i<9;i++){const fry=new T.BoxGeometry(.059+.004*i,.009,.009);fry.rotateY(i*2.4);piece(fry,-.085+.072*Math.cos(i*2.4),.021+i%3*.006,.075+.043*Math.sin(i*2.4),i%3?0xb38339:0x916536);}
 const tin=new T.LatheGeometry([[0,-.057],[.031,-.057],[.034,-.050],[.033,.042],[.029,.053],[.03,.057],[.022,.057],[0,.053]].map(([r,y])=>new T.Vector2(r,y)),12);
 tin.rotateZ(Math.PI/2);piece(tin,.16,.035,.185,0x9b9b90);
 piece(new T.CylinderGeometry(.0335,.0335,.082,12,1,true).rotateZ(Math.PI/2),.16,.035,.185,0x983e31);
 // Pinched paper bag with an uneven mouth and dark folded interior.
 const bag=new T.CylinderGeometry(.09,.085,.19,8,2,true),bp=bag.attributes.position;
 for(let i=0;i<bp.count;i++){const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i);bp.setXYZ(i,x*(1+.10*Math.cos(37*z+12*y)),y+.015*Math.sin(x*52+z*22),z*(.76+.16*Math.cos(28*x)));}bag.computeVertexNormals();bag.computeBoundingBox();piece(bag,.18,-bag.boundingBox.min.y,-.038,0xf1e6cf,true);
 piece(new T.CylinderGeometry(.075,.078,.005,8),.18,.096,-.038,0x463420);
 const g=mergeGeometries(pieces);pieces.forEach(i=>i.dispose());return g;
}
export function takeawayMaterial(){const m=surface('food',0xffffff,0,.73,'kraft');m.vertexColors=true;return m;}
export function addLibertyCargo(pier,deck){
 const {add,box,finish}=assembly(),body=surface('graphite',0x343638,.52,.56),rail=surface('edge',0x494943,.67,.48),yellow=surface('ochre',0xab782c,.48,.65),panel=surface('panel',0xffffff,.37,.65,'arc-panel'),end=surface('service',0xffffff,.49,.58,'service-end'),cloth=surface('cloth',0x373833,.02,.96),light=surface('marker',0x96e5e6,.18,.35);
 light.emissive.setHex(0x49b7bc);light.emissiveIntensity=.75;
 // The service-end photograph contains the cyan lens and its reflected spill.
 // Isolate those texels using the existing linear-color diffuse sample.
 const power={value:.75};
 end.onBeforeCompile=shader=>{
  shader.uniforms.arcPower=power;
  shader.fragmentShader='uniform float arcPower;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   #ifdef USE_MAP
    float housing = smoothstep(.05,.18,diffuseColor.b-diffuseColor.r);
    float tube = smoothstep(.58,.89,min(diffuseColor.g,diffuseColor.b));
    float mask = max(housing*.6,tube);
    totalEmissiveRadiance += vec3(.10,.80,1.) * mask * arcPower;
    diffuseColor.rgb *= 1. - mask*.48;
   #endif`);
 };
 const glow=containerGlow(0x48dfff);
 const arcMarker=light.clone();
 function updateArcLight(time){
  const phase=.5-.5*Math.cos(time*(2*Math.PI/6.4));
  glow.power.value=.34+1.78*phase;
  power.value=.60+2.9*phase;
  arcMarker.emissiveIntensity=1.05+3.05*phase;
 }
 const cases=[];
 function crate(x,dz,w,h,d,small){
  const z=deck.z+dz,y=deck.height;cases.push({x,z,w,d,h});
  box(small?yellow:body,x,y+h/2,z,w-.07,h-.04,d-.07);
  for(const sign of [-1,1]){
   for(const v of [.10,h-.105])box(rail,x,y+v,z+sign*(d/2-.032),w,.14,.074);
   for(const u of [-1,1])box(rail,x+u*(w/2-.075),y+h/2,z+sign*(d/2-.05),.14,h,.115);
   if(!small){
    const sideYaw=sign>0?0:Math.PI;
    glow.patch(x+w*.29,y+.16,z+sign*(d/2+.014),.8,.33,sideYaw,.55);
    glow.patch(x+w*.29,y+.025,z+sign*(d/2+.19),1.04,.66,sideYaw,.30,true);
    for(const [u,v,sw,sh] of [[.38,.19,.42,.76],[.93,.88,.28,.34]]){
     const lensZ=z-sign*(u-.5)*(d-.20);
     glow.patch(x+sign*(w/2-.018),y+h/2+(v-.5)*(h-.28),lensZ,sw,sh,sign*Math.PI/2,.53);
     if(v<.5)glow.patch(x+sign*(w/2+.24),y+.024,lensZ,.86,1.25,sign*Math.PI/2,.3,true);
    }
    add(panel,new T.PlaneGeometry(w-.38,h-.39).rotateY(sign>0?0:Math.PI),x,y+h/2,z+sign*(d/2-.029));
    add(end,new T.PlaneGeometry(d-.20,h-.28).rotateY(sign*Math.PI/2),x+sign*(w/2-.028),y+h/2,z);
   }
   if(small){
    box(body,x,y+h*.72,z+sign*(d/2-.018),w-.09,.052,.052);
    for(const u of [-.27,.27]){
     box(rail,x+w*u,y+h*.70,z+sign*d/2,.088,.17,.032);
     box(yellow,x+w*u,y+h*.74,z+sign*(d/2+.018),.039,.049,.012);
    }
   }
   box(small?light:arcMarker,x+w*.29,y+.16,z+sign*d/2,w*.08,.024,.014);
   for(const u of [-.29,.29])box(rail,x+w*u,y+h+.012,z+sign*d*.34,w*.09,.043,d*.16);
  }
  if(!small){
   const g=new T.PlaneGeometry(.95,1.95,10,16);const p=g.attributes.position;
   for(let i=0;i<p.count;i++){const u=p.getX(i),t=.975-p.getY(i),fold=Math.sin(u*27+t*3)*.031;
    p.setXYZ(i,u+.04*Math.sin(t*3),h+.045+fold-Math.max(0,t-d*.66)*.96,-d*.15+Math.min(t,d*.66)+Math.max(0,t-d*.66)*.07);}
   g.computeVertexNormals();add(cloth,g,x-w*.23,y,z);
  }
 }
 crate(5.35,-2.2,3.55,1.97,1.55,false);crate(3.54,-.72,1.04,.75,.81,true);crate(4.61,-.58,.89,.58,.69,true);
 finish(pier);
 const lightPatches=new T.Group();pier.add(lightPatches);glow.finish(lightPatches);updateArcLight(0);
 const geo=takeawayGeometry(),mat=takeawayMaterial();
 for(const [x,dz,yaw] of [[3.2,.63,.45],[5.45,-.82,-1.7],[-4.6,-2.75,2.3]]){
  const m=new T.Mesh(geo,mat);m.position.set(x,deck.height+.012,deck.z+dz);m.rotation.y=yaw;m.receiveShadow=m.castShadow=true;pier.add(m);
 }
 return {cases,updateArcLight};
}
