import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {LIBERTY_SITE} from './submerged-liberty.js';
export const RAFT_DECK=1.08;
export const RAFT_CRUISE_SPEED=18;
export const RAFT_OPENING_SPEED=9;
export function arrivalRoute(geo){const statue=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),end=geo(-74.0183,40.7018),direction=new T.Vector3(end.x-statue.x,0,end.z-statue.z).normalize(),right=new T.Vector3(-direction.z,0,direction.x);const start=new T.Vector3(statue.x,0,statue.z).addScaledVector(direction,-70).addScaledVector(right,24);
// Approach east of Castle Clinton, continuing to the State/Pearl waterfront.
const waterfront=geo(-74.014431135197,40.703158884818);
return{start,end:new T.Vector3(waterfront.x-15,0,waterfront.z+17)};}
// A reachable parked vehicle beside the destination, outside the full raft safety corridor.
export function arrivalJetSkiPosition(geo,clear=()=>true,route=arrivalRoute(geo)){
 const forward=route.end.clone().sub(route.start).normalize(),side=new T.Vector3(-forward.z,0,forward.x);
 for(const back of[4,8,12])for(const distance of[11,14,18])for(const sign of[1,-1]){
  const p=route.end.clone().addScaledVector(forward,-back).addScaledVector(side,distance*sign);
  if(clear(p.x,p.z,3))return{x:p.x,z:p.z,yaw:Math.atan2(forward.x,forward.z)};
 }
 throw Error('No clear jet ski berth near the raft arrival');
}
// These boxes are shared by geometry and the moving-platform collision queries.
export const RAFT_OBSTACLES=[
 {x:-1.62,z:-1.0,w:.72,d:2.1,h:.68},{x:1.62,z:-1,w:.72,d:2.1,h:.68},
 {x:0,z:2.65,w:2.05,d:.92,h:.92},{x:-1.65,z:2.3,w:.75,d:1.15,h:.85},{x:1.65,z:2.3,w:.75,d:1.15,h:.85},
 {x:-2.16,z:.2,w:.12,d:6.8,h:1.0},{x:2.16,z:.2,w:.12,d:6.8,h:1.0},
 {x:0,z:3.55,w:4.4,d:.12,h:1.0}
];
export function buildArrivalRaft(){const root=new T.Group();root.name='harbor-arrival-raft';const lod=new T.LOD();root.add(lod);
 const steel=new T.MeshStandardMaterial({color:0x92958f,vertexColors:true,metalness:.78,roughness:.42}),graphite=new T.MeshStandardMaterial({color:0x414442,metalness:.54,roughness:.68}),rubber=new T.MeshStandardMaterial({color:0x181e20,metalness:.02,roughness:.87}),dark=new T.MeshStandardMaterial({color:0x101719,metalness:.3,roughness:.67}),cyan=new T.MeshStandardMaterial({color:0x80d8dc,emissive:0x2ebac8,emissiveIntensity:1.5,roughness:.35});
 // RGB stores tangent-space relief; alpha stores the matching roughness.
 if(typeof document!=='undefined'){
  const loader=new T.TextureLoader();
  for(const [mat,name,u,v,relief] of [[steel,'alloy',2,2,.48],[graphite,'deck',2,2,.72],[rubber,'rubber',12,18,.56],[dark,'alloy',2,3,.36]]){
   const texture=loader.load(new URL('./assets/raft-surfaces/'+name+'.png',import.meta.url).href);
   texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(u,v);texture.anisotropy=4;
   mat.normalMap=texture;mat.normalScale.setScalar(relief);
   mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying float hullHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n hullHeight=position.y;');
    shader.fragmentShader='varying float hullHeight;\n'+shader.fragmentShader
     .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec4 surface=texture2D(normalMap,vNormalMapUv);
      float splashZone=1.-smoothstep(-.05,.49,hullHeight);
      roughnessFactor=clamp(surface.a-.21*splashZone,.18,.91);
      diffuseColor.rgb*=(.88+.19*surface.a)*(1.-.17*splashZone);`)
     .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv ).xyz','surface.xyz'));
   };
   mat.customProgramCacheKey=()=> 'arrival-raft-packed-surface';
  }
 }
 for(let level=0;level<3;level++){const group=new T.Group(),parts=new Map(),detail=level===0;
 const add=(g,mat,p=[0,0,0],rot=[0,0,0],tint=null)=>{if(mat===steel){const color=new T.Color(tint??0xffffff),colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i+=3)color.toArray(colors,i);g.setAttribute('color',new T.BufferAttribute(colors,3));}g.rotateX(rot[0]);g.rotateY(rot[1]);g.rotateZ(rot[2]);g.translate(...p);const out=g.index?g.toNonIndexed():g;if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(out);if(out!==g)g.dispose();};
 const box=(w,h,d,x,y,z,mat=graphite,tint=null)=>add(new T.BoxGeometry(w,h,d),mat,[x,y,z],[0,0,0],tint);
 const rod=(a,b,r=.035,mat=steel)=>{const from=new T.Vector3(...a),to=new T.Vector3(...b),delta=to.clone().sub(from),g=new T.CylinderGeometry(r,r,delta.length(),level===2?5:8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));add(g,mat,from.add(to).multiplyScalar(.5).toArray());};
 for(const x of[-1.65,1.65]){add(new T.CapsuleGeometry(.72,5.8,level===2?3:6,level===2?10:20),rubber,[x,0,0],[Math.PI/2,0,0]);for(const z of[-2.5,2.5]){add(new T.TorusGeometry(.745,.085,6,level===2?10:24),steel,[x,0,z]);box(.22,.58,.32,x-.65,.52,z,steel);box(.22,.58,.32,x+.65,.52,z,steel);}if(level<2)for(const z of[-1.8,0,1.8])add(new T.TorusGeometry(.725,.018,4,20),dark,[x,0,z]);}
 box(4.55,.23,7.4,0,.88,0,steel);box(4.35,.14,7.2,0,.98,0);
 for(const x of[-2.2,2.2]){box(.16,.22,7.2,x,1,0,steel);for(const z of[-2.8,0,2.8])box(.035,.055,1.5,x*1.04,.99,z,cyan);}
 if(level<2)for(let x=-1.5;x<=1.5;x+=1.0)for(let z=-2.65;z<3;z+=1.35){box(.97,.025,1.3,x,1.063,z);if(detail)for(const dx of[-.42,.42])for(const dz of[-.57,.57])add(new T.CylinderGeometry(.025,.025,.016,6),steel,[x+dx,1.084,z+dz]);}
 for(const x of[-1.9,1.9])for(const z of[-3.25,3.25]){box(.65,.22,.7,x,1.14,z,steel);box(.45,.045,.04,x,1.17,z+Math.sign(z)*.36,cyan);}
 for(const p of RAFT_OBSTACLES.slice(0,5)){box(p.w,p.h,p.d,p.x,RAFT_DECK+p.h/2,p.z,dark);box(p.w+.04,.07,p.d+.04,p.x,RAFT_DECK+p.h,p.z,steel);if(level<2){for(const dx of[-p.w*.35,p.w*.35])box(.07,.22,.045,p.x+dx,RAFT_DECK+p.h*.65,p.z-p.d/2-.03,steel);rod([p.x-.2,RAFT_DECK+p.h+.13,p.z],[p.x+.2,RAFT_DECK+p.h+.13,p.z],.035,dark);box(p.w*.45,.035,.02,p.x,RAFT_DECK+p.h-.1,p.z-p.d/2-.04,cyan);}}
 // Chamfered armored lids, inset face plates and recessed carry handles.
 if(level<2)for(const p of RAFT_OBSTACLES.slice(0,5)){
  const w=p.w*.48,d=p.d*.48,cut=.075,y=RAFT_DECK+p.h+.034;
  const lid=new T.Shape();
  const corners=[[-w+cut,-d],[w-cut,-d],[w,-d+cut],[w,d-cut],[w-cut,d],[-w+cut,d],[-w,d-cut],[-w,-d+cut]];
  corners.forEach(([x,z],i)=>i?lid.lineTo(x,z):lid.moveTo(x,z));lid.closePath();
  add(new T.ExtrudeGeometry(lid,{depth:.025,bevelEnabled:true,bevelThickness:.009,bevelSize:.012,bevelSegments:1}),graphite,[p.x,y,p.z],[-Math.PI/2,0,0]);
  for(const side of[-1,1]){
   const end=p.z+side*p.d*.5;
   box(p.w*.83,.055,.026,p.x,RAFT_DECK+.08,end,steel);
   for(const dx of[-w+.035,w-.035]){
    box(.065,p.h*.83,.045,p.x+dx,RAFT_DECK+p.h*.50,end,steel);
    if(detail)box(.045,.08,.014,p.x+dx,y-.13,end+side*.025,steel,0xe5a430);
   }
  }
  for(const dx of[-.18,.18])box(.055,.105,.065,p.x+dx,y+.045,p.z,dark);
 }
 // Rounded tubular side rails, with a clear front opening for disembarking.
 for(const x of[-2.16,2.16]){for(const z of[-3.2,0,3.4])rod([x,1.05,z],[x,1.98,z]);for(const y of[1.55,2.05]){rod([x,y,-3.05],[x,y,3.4]);if(level<2)for(const z of[-1.6,1.7])rod([x,y,z-.3],[x,y,z+.3],.022,cyan);}if(level<2){const points=[new T.Vector3(x,1.05,-3.3),new T.Vector3(x,1.8,-3.3),new T.Vector3(x,2.05,-3.05)];add(new T.TubeGeometry(new T.CatmullRomCurve3(points),8,.035,6,false),steel);}}
 rod([-2.16,2.05,3.55],[2.16,2.05,3.55]);for(const x of[-1.2,1.2]){box(.12,1.7,.14,x,1.9,2.95,steel);if(detail)for(let y=1.2;y<2.7;y+=.25)box(.035,.07,.02,x,y,2.87,dark);}
 if(detail){
 // Sacrificial rubbing strips, rail shoes and recessed stern ventilation.
 for(const side of[-1,1]){
  for(const z of[-3.2,0,3.4]){
   box(.19,.065,.19,side*2.16,1.11,z,steel);
   add(new T.CylinderGeometry(.058,.066,.085,8),dark,[side*2.16,1.18,z]);
  }
  for(const z of[-2.15,-.85,.85,2.15]){
   box(.055,.13,.43,side*2.29,.88,z,dark);
   box(.018,.035,.23,side*2.32,.90,z,steel,0xf1b633);
  }
 }
 box(1.55,.52,.026,0,1.55,2.18,dark);
 for(let row=0;row<8;row++)box(1.48,.027,.045,0,1.34+row*.06,2.15,steel,0x767971);
 for(const x of[-2,2])for(const z of[-2.8,2.8]){box(.25,.045,.3,x,1.12,z,steel);rod([x,1.12,z],[x,1.27,z],.035);rod([x-.14,1.27,z],[x+.14,1.27,z],.035);}
 for(const x of[-2.28,2.28])for(const z of[-3,0,3])box(.12,.18,.55,x,.86,z,rubber);
 for(const x of[-.55,.55])rod([x,.35,-3.65],[x,1.13,-3.65],.035);
 rod([-.55,.45,-3.65],[.55,.45,-3.65],.035);
 }
 if(level===1)for(let x=-.7;x<=.7;x+=.14)for(let y=1.28;y<1.78;y+=.13)box(.075,.065,.012,x,y,2.18,dark);
 for(const[mat,geos]of parts){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=level===0;mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}lod.addLevel(group,[0,100,350][level],.15);
 }return root;}
export function createArrivalRaft(scene,geo,wave,clear=()=>true){const route=arrivalRoute(geo),heading=route.end.clone().sub(route.start).normalize(),plannedLength=route.end.distanceTo(route.start);
 for(let distance=6;distance<=plannedLength;distance+=2){const probe=route.start.clone().addScaledVector(heading,distance);if(!clear(probe.x,probe.z,5)){route.end.copy(route.start).addScaledVector(heading,Math.max(0,distance-8));break;}}
 const mesh=buildArrivalRaft();mesh.userData.deckObstacles=RAFT_OBSTACLES.slice();scene.add(mesh);const direction=route.end.clone().sub(route.start).normalize(),yaw=Math.atan2(-direction.x,-direction.z),velocity=new T.Vector3(),carry=new T.Vector3();let recovery=null,speed=.8,travel=0,arrived=false;const statue=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat);
 const passDistance=Math.max(0,new T.Vector3(statue.x-route.start.x,0,statue.z-route.start.z).dot(direction))+20;
 const length=route.end.distanceTo(route.start),normal=new T.Vector3(),center=new T.Vector3();
 function refresh(){mesh.updateMatrixWorld(true);normal.set(0,1,0).applyQuaternion(mesh.quaternion);center.set(0,RAFT_DECK,0).applyMatrix4(mesh.matrixWorld);}
 function floor(x,z,ceiling=Infinity){const y=center.y-(normal.x*(x-center.x)+normal.z*(z-center.z))/normal.y;if(y>ceiling)return null;const local=mesh.worldToLocal(new T.Vector3(x,y,z));return Math.abs(local.x)<2.17&&Math.abs(local.z)<3.6?y:null;}
 function supported(pos){const y=floor(pos.x,pos.z,pos.y+.18);return y!==null&&Math.abs(pos.y-y)<.16;}
 function blocked(from,to,r=.36,height=1.75){if(to.distanceTo(mesh.position)>15)return false;const p=mesh.worldToLocal(to.clone()),old=mesh.worldToLocal(from.clone());
  for(const o of mesh.userData.deckObstacles){
   const overlap=q=>q.y<RAFT_DECK+o.h&&q.y+height>RAFT_DECK&&Math.abs(q.x-o.x)<o.w/2+r&&Math.abs(q.z-o.z)<o.d/2+r;
   if(!overlap(p))continue;
   // A descending jump or moving/rolling rail may start in shallow contact.
   // Permit only separation toward the nearest horizontal exit, never deeper penetration.
   const depth=q=>Math.min(o.w/2+r-Math.abs(q.x-o.x),o.d/2+r-Math.abs(q.z-o.z));
   if(overlap(old)&&depth(p)<depth(old)-1e-7)continue;
   return true;
  }return false;
 }
 function pose(time,dt,snap=false){const x=mesh.position.x,z=mesh.position.z,side=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));const sample=(f,r)=>wave(x+direction.x*f+side.x*r,z+direction.z*f+side.z*r,time);const front=sample(2.8,0),back=sample(-2.8,0),left=sample(0,-1.65),right=sample(0,1.65),alpha=snap?1:1-Math.exp(-dt*3.2);mesh.position.y=T.MathUtils.lerp(mesh.position.y,(front+back+left+right)/4+.1,alpha);mesh.rotation.order='YXZ';mesh.rotation.set(T.MathUtils.lerp(mesh.rotation.x,T.MathUtils.clamp(Math.atan2(front-back,5.6),-.055,.055),alpha),yaw,T.MathUtils.lerp(mesh.rotation.z,T.MathUtils.clamp(Math.atan2(right-left,3.3),-.05,.05),alpha));refresh();}
 const pickupDistance=Math.max(0,Math.min(length,passDistance-20));
 const pickupBerth=route.start.clone().addScaledVector(direction,pickupDistance);
 let pickupTime=null;
 const api={mesh,yaw,velocity,carry,route,pickupBerth,
 get awaitingPickup(){return pickupTime!==null;},get pickupReady(){return pickupTime!==null&&pickupTime>=40;},
 beginPickup(time){api.reset(time);pickupTime=0;speed=0;mesh.position.copy(route.start);pose(time,0,true);velocity.set(0,0,0);},
 board(){if(!api.pickupReady)return null;pickupTime=null;travel=pickupDistance;speed=0;return mesh.localToWorld(new T.Vector3(0,RAFT_DECK,0));},

 get arrived(){return arrived;},get recovering(){return !!recovery;},get recoveryProgress(){return recovery?recovery.t/2.6:1;},
 cancelRecovery(){recovery=null;},
 beginRecovery(pos){if(recovery)return true;const p=mesh.worldToLocal(pos.clone());if(p.y>RAFT_DECK-.3||p.y< -2||Math.abs(p.x)>1.25||p.z> -3.3||p.z< -5)return false;recovery={t:0,start:p.clone()};return true;},
 recover(dt,pos){if(!recovery)return false;recovery.t=Math.min(2.6,recovery.t+dt);const t=recovery.t/2.6,ease=v=>{v=T.MathUtils.clamp(v,0,1);return v*v*(3-2*v);},p=recovery.start.clone();p.y=T.MathUtils.lerp(p.y,RAFT_DECK,ease((t-.12)/.63));p.z=T.MathUtils.lerp(p.z,-2.9,ease((t-.45)/.45));pos.copy(mesh.localToWorld(p));if(t===1)recovery=null;return true;},
get x(){return mesh.position.x;},get z(){return mesh.position.z;},get speed(){return speed;},raft:true,floor,blocked,supported,hullBlocked(x,z,r=1){const p=mesh.worldToLocal(new T.Vector3(x,mesh.position.y,z));return Math.abs(p.x)<2.4+r&&Math.abs(p.z)<3.8+r;},
 reset(time=0){pickupTime=null;arrived=false;recovery=null;travel=0;speed=.8;mesh.position.copy(route.start);mesh.rotation.set(0,yaw,0);pose(time,0,true);velocity.copy(direction).multiplyScalar(speed);carry.set(0,0,0);return mesh.localToWorld(new T.Vector3(0,RAFT_DECK,0));},
 update(dt,time,pos,canCarry=true,pickupDt=dt){carry.set(0,0,0);if(pickupTime!==null){
  const old=mesh.position.clone();pickupTime=pickupTime+pickupDt>=40-1e-8?40:pickupTime+pickupDt;const remaining=1-pickupTime/40;
  mesh.position.copy(route.start).addScaledVector(direction,pickupDistance*(1-remaining*remaining));mesh.position.y=old.y;pose(time,dt);
  velocity.subVectors(mesh.position,old).divideScalar(Math.max(dt,.0001));speed=2*pickupDistance*remaining/40;return false;
 }const attached=canCarry&&supported(pos),local=attached?mesh.worldToLocal(pos.clone()):null,old=mesh.position.clone();const remaining=length-travel,probe=mesh.position.clone().addScaledVector(direction,Math.min(remaining,Math.max(6,speed*4)));const allowed=!arrived&&remaining>.08&&clear(probe.x,probe.z,5);const cruise=T.MathUtils.lerp(RAFT_OPENING_SPEED,RAFT_CRUISE_SPEED,T.MathUtils.smoothstep(travel,passDistance,passDistance+40));const target=allowed?Math.min(cruise,remaining*.5):0,oldSpeed=speed,rate=allowed&&target>=speed?.65:2;speed=T.MathUtils.damp(speed,target,rate,dt);if(!arrived)travel=Math.min(length,travel+target*dt+(oldSpeed-target)*(1-Math.exp(-rate*dt))/rate);if((length-travel<.08||(!allowed&&remaining<35))&&speed<.04){arrived=true;speed=0;}mesh.position.copy(route.start).addScaledVector(direction,travel);mesh.position.y=old.y;pose(time,dt);velocity.subVectors(mesh.position,old).divideScalar(Math.max(dt,.0001));if(local){const next=mesh.localToWorld(local);carry.subVectors(next,pos);pos.copy(next);}return attached;}
 };api.reset();return api;
}
