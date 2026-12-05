import {writeInstance} from './instance-updates.js';
import {greenhouseCrops} from './greenhouse-crops.js';
import {finishGreenhouse} from './greenhouse-finish.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {campHash} from './rooftop-camp-plan.js';
import {fallbackRoofOccupied} from './ammo-loot.js';
export function planGreenhouses(buildings,inside,occupied,floor,props=[],ammo=[]){
 const items=[],report={eligible:0,selected:0,rejected:0};
 for(const b of buildings){if(!b.p||b.landmark||b.bridgeAnchor||b.h<16)continue;const roof=b.h-4,outline={...b,p:b.tiers?.at(-1)?.p??b.p};let site=null;
 for(let n=0;n<48&&!site;n++){const variant=n<16?2:n<32?1:0,w=[3,3.8,4.6][variant],d=[4,5,6][variant],r=Math.hypot(w,d)/2+.6,x=b.x+(campHash(b.x,b.z,n+121)-.5)*b.w*.8,z=b.z+(campHash(b.z,b.x,n+201)-.5)*b.d*.8;
 if(Math.abs(x-b.x)<r+1.4||Math.abs(z-b.z)<r+1.4)continue;
 let clear=true;for(let k=0;k<24;k++){const a=k*Math.PI/12;if(!inside(outline,x+Math.cos(a)*(r+1.8),z+Math.sin(a)*(r+1.8)))clear=false;}if(!clear)continue;
 if(occupied(x,z,r,roof,3.4)||fallbackRoofOccupied(b,inside,x,z,r)||props.some(p=>Math.abs(p.roof-roof)<3&&Math.hypot(p.x-x,p.z-z)<r+p.radius+1)||ammo.some(p=>Math.abs(p.y-roof)<3&&Math.hypot(p.x-x,p.z-z)<r+2))continue;
 if(Math.abs((floor(x,z,roof+.1)??-999)-roof)>.05)continue;
 site={building:b,x,z,y:roof,w,d,r,variant,yaw:campHash(x,z,33)>.5?Math.PI:0};}
 if(!site){report.rejected++;continue;}report.eligible++;if(campHash(b.x,b.z,917)<.75){items.push(site);report.selected++;}
 }return {items,report};
}
export function greenhouseModel(variant=0,far=false){
 const w=[3,3.8,4.6][variant],d=[4,5,6][variant],parts=new Map(),boxes=[];
 const mats={frame:new T.MeshStandardMaterial({color:0x858c80,metalness:.65,roughness:.64}),glass:new T.MeshStandardMaterial({color:0xa9c6bc,transparent:true,opacity:.12,roughness:.22,metalness:.04,depthWrite:false,side:T.DoubleSide}),soil:new T.MeshStandardMaterial({color:0x3e3425,roughness:1}),leaf:new T.MeshStandardMaterial({color:0xffffff,roughness:.82,side:T.DoubleSide,vertexColors:true})};
 finishGreenhouse(mats,far);
 const crops=greenhouseCrops();
 const tint=new T.Color();
 const add=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,fan=null,glow=0,finish=0xffffff)=>{if(m==='glass'){const uv=g.attributes.uv,repeats=Math.abs(x)>=w/2-.001?2:1;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*repeats+(x<0?.5:0));}g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);const a=g.index?g.toNonIndexed():g;if(m==='frame'&&!far){tint.set(finish);const rgb=new Float32Array(a.attributes.position.count*3);for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);a.setAttribute('color',new T.BufferAttribute(rgb,3));}if(m==='frame'){const f=new Float32Array(a.attributes.position.count*4),e=new Float32Array(a.attributes.position.count);for(let i=0;i<e.length;i++){if(fan)f.set([...fan,1],i*4);e[i]=glow;}a.setAttribute('farmFan',new T.BufferAttribute(f,4));a.setAttribute('farmGlow',new T.BufferAttribute(e,1));}if(a!==g)g.dispose();if(!parts.has(m))parts.set(m,[]);parts.get(m).push(a);};
 const box=(x,y,z,sx,sy,sz,m='frame',collision=false)=>{if(m==='glass'){const side=sx<sz;add(new T.PlaneGeometry(side?sz:sx,sy),m,x,y,z,0,side?Math.PI/2:0);}else add(new T.BoxGeometry(sx,sy,sz),m,x,y,z);if(collision)boxes.push(new T.Box3(new T.Vector3(x-sx/2,y-sy/2,z-sz/2),new T.Vector3(x+sx/2,y+sy/2,z+sz/2)));};
 for(const x of[-w/2,w/2]){box(x,1.05,0,.06,2.1,d,'glass',true);for(let z=-d/2;z<=d/2+.01;z+=d/(far?2:4))box(x,1.05,z,.055,2.1,.055);for(const y of[.06,1,2.1])box(x,y,0,.06,.06,d);}
 box(0,1.05,-d/2,w,2.1,.045,'glass',true);
 for(const sign of[-1,1]){const panel=(w-1.1)/2;box(sign*(.55+panel/2),1.05,d/2,panel,2.1,.045,'glass',true);box(sign*.56,1.05,d/2,.055,2.1,.06);}
 box(0,2.1,d/2,w,.07,.07);box(0,.035,0,w,.07,d,'frame');
 const rise=variant===1?.48:.8,angle=Math.atan2(rise,w/2),slope=Math.hypot(w/2,rise);
 for(const sign of[-1,1]){add(new T.PlaneGeometry(slope,d), 'glass',sign*w/4,2.1+rise/2,0,-Math.PI/2,0,-sign*angle);for(const z of[-d/2,0,d/2])add(new T.BoxGeometry(slope,.05,.05),'frame',sign*w/4,2.1+rise/2,z,0,0,-sign*angle);}
 const fanRadius=Math.min(.32,rise*.39),fanY=2.1+rise*.48;
 for(const z of [-d/2,d/2]){
  const outline=new T.Shape();outline.moveTo(-w/2,0);outline.lineTo(w/2,0);outline.lineTo(0,rise);outline.closePath();
  if(!far){const opening=new T.Path();opening.absarc(0,fanY-2.1,fanRadius,0,2*Math.PI,true);outline.holes.push(opening);}
  const gable=new T.ShapeGeometry(outline,10),uv=gable.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)/w,uv.getY(i)/2.1);
  add(gable,'glass',0,2.1,z);
 }
 box(0,2.1+rise,0,.065,.065,d);
 for(const sign of[-1,1]){const x=sign*(w/2-.48);box(x,.60,0,.65,.12,d-.65,'frame',true);box(x,.68,0,.61,.06,d-.7,'soil');for(const z of[-d/2+.5,d/2-.5])box(x,.3,z,.05,.6,.05);box(x,.80,0,.025,.025,d-.7,'frame');
 const count=far?3:8;
 for(let j=0;j<count;j++){
  const z=-d/2+.55+j*(d-1.1)/(count-1);
  const seed=j+variant*7+(sign>0?3:0),tall=(j+variant)%3===0;
  const seedling=!far&&!tall&&seed%5===0;
  const height=crops.plant(x,z,seed,tall,far,seedling);
  if(!far&&!tall&&!seedling&&seed%4===0){
   for(let k=0;k<2;k++)crops.pepper(x,.87+k*.034,z,seed+k*3);
  }
  if(tall&&!far)for(let k=0;k<3;k++){
   const angle=seed*2.39996+(k-1)*.48;
   const reach=.12+.053*k;
   const radius=.037+k*.004,fruitY=.715+height*.53-.041*k;
   crops.tomatoTruss(x,fruitY,z,angle,radius*.91,reach);
   const fruit=new T.SphereGeometry(radius,7,3).scale(1,.91,1);
   const fruitUV=fruit.attributes.uv;for(let i=0;i<fruitUV.count;i++)fruitUV.setXY(i,.95,.5);
   const colors=new Float32Array(fruit.attributes.position.count*3);
   const color=new T.Color([0xbd3926,0xd08039,0x99a248][(seed+k)%3]);
   for(let i=0;i<colors.length;i+=3){const shoulder=fruit.attributes.position.getY(i/3)/radius;
    colors[i]=color.r*(1-.18*Math.max(0,shoulder));colors[i+1]=color.g*(1+.27*Math.max(0,shoulder));colors[i+2]=color.b;
   }
   fruit.setAttribute('color',new T.BufferAttribute(colors,3));
   add(fruit,'leaf',x+Math.sin(angle)*reach,fruitY,z+Math.cos(angle)*reach);
  }
 }
 }
 // Emissive grow bars share the frame batch even at distance; no dynamic lights.
 for(const sign of[-1,1]){const x=sign*(w/2-.48);add(new T.BoxGeometry(.10,.045,d*.58),'frame',x,1.98,0,0,0,0,null,1);}
 if(!far){
 for(const sign of[-1,1]){const x=sign*(w/2-.48);
  for(const z of[-d*.27,d*.27]){box(x,2.16,z,.012,.32,.012);box(x,2.005,z,.16,.06,.13);}
  // Irrigation lines and valves stay beneath the collision-covered benches.
  box(x,.46,0,.035,.035,d-.8);box(x,.33,-d*.3,.12,.15,.15);box(x,.5,-d*.3,.18,.025,.025);
  box(sign*(w/2-.08),1.65,-d*.32,.12,.23,.22);box(sign*(w/2-.07),1.14,-d*.32,.025,.9,.025);
  // Folded tray lips and drip emitters are confined to the planting benches.
  for(const edge of[-.31,.31])box(x+edge,.705,0,.018,.10,d-.68);
  for(let j=0;j<4;j++){
   const z=(j-1.5)*(d-.95)/4;
   add(new T.CylinderGeometry(.009,.009,.20,5,1,true),'frame',x+.105,.765,z,0,0,Math.PI*.5,null,0,0x626967);
   add(new T.CylinderGeometry(.013,.009,.085,5,1,true),'frame',x+.20,.727,z,0,0,0,null,0,0xb6ce96);
  }
  // Existing hanging pots receive trailing, varied folded foliage.
  for(const z of[-d*.24,d*.24])crops.vine(x,z,sign+z+variant);
 }
 if(variant!==1)crops.espalier(-w/2-.08,d*.22,1.96,variant+2,.008);
 crops.espalier(w/2-.17,-d*.25,1.40,variant+1);
 // Instruments and nursery shelf fit in the existing rear service cabinet.
 box(0,.59,-d/2+.35,.44,.034,.38);
 for(let i=0;i<4;i++){
  add(new T.CylinderGeometry(.033,.043,.092,7),'frame',-.135+i*.088,.65,-d/2+.28,0,0,0,null,0,0xb8b588);
 }
 box(.012,.40,-d/2+.539,.23,.13,.014);
 add(new T.BoxGeometry(.16,.067,.006),'frame',.012,.40,-d/2+.55,0,0,0,null,.38,0x78b5a6);

 box(.19,.56,-d/2+.48,.012,.18,.012);
 // The guards face outwards at both ends of the open exhaust sleeves.
 for(const side of [-1,1]){
  const z=side*d/2,R=fanRadius,y=fanY,face=side<0?Math.PI:0;
  const rim=(inner,outer,offset,color)=>add(new T.RingGeometry(inner,outer,24),'frame',0,y,z+side*offset,0,face,0,null,0,color);
  add(new T.CylinderGeometry(R,R,.14,24,1,true),'frame',0,y,z+side*.035,Math.PI/2,0,0,null,0,0x969e9a);
  rim(R*.94,R*1.09,.105,0xd6dbce);
  for(let i=0;i<6;i++){
   const blade=new T.BufferGeometry();
   blade.setAttribute('position',new T.Float32BufferAttribute([.13,-.08,-.04,.56,-.18,-.07,.92,.12,-.03,.88,.32,.07,.50,.13,.11,.12,.10,.05],3));
   blade.setAttribute('uv',new T.Float32BufferAttribute([0,0,.5,0,1,0,1,1,.5,1,0,1],2));
   blade.setIndex([0,1,4,0,4,5,1,2,3,1,3,4]);blade.computeVertexNormals();blade.scale(R,R,R);
   add(blade,'frame',0,y,z+side*.046,0,face,i*Math.PI/3,[0,y,side],0,0xe3e5d8);
  }
  for(const r of [.48,.77])rim(R*r-.004,R*r+.004,.112,0x9da69f);
  for(let i=0;i<3;i++)add(new T.BoxGeometry(2*R,.008,.009),'frame',0,y,z+side*.114,0,0,i*Math.PI/3,null,0,0xadb1a7);
  add(new T.CylinderGeometry(.18*R,.22*R,.07,12),'frame',0,y,z+side*.071,side*Math.PI/2,0,0,null,0,0xc6c9bd);
 }

 }
 if(!far){
 // Entry service bay beside the clear central aisle.
 const front=d/2,post=w/2-.43;
 const fixture=(geo,x,y,z,tag,tint=0xffffff)=>add(geo,'frame',x,y,z,0,0,0,null,tag,tint);
 fixture(new T.BoxGeometry(.48,.52,.22),post,.31,front-.18,-2);
 fixture(new T.BoxGeometry(.40,.26,.065),post,1.33,front+.005,0,0x65706a);
 fixture(new T.PlaneGeometry(.33,.18),post,1.33,front+.039,.38);
 const planterX=-w/2+.44;
 fixture(new T.BoxGeometry(.69,.32,.32),planterX,.19,front-.21,-1);
 add(new T.PlaneGeometry(.64,.275),'soil',planterX,.354,front-.21,-Math.PI/2);
 crops.espalier(planterX,front-.22,1.9,1.8+variant,.35);
 for(const z of [-d*.28,d*.28])for(const sign of [-1,1]){
  add(new T.BoxGeometry(slope,.028,.033),'frame',sign*w/4,2.1+rise/2+.018,z,0,0,-sign*angle);
 }
 for(const sign of [-1,1]){
  const x=sign*(w/2-.48);
  fixture(new T.BoxGeometry(.42,.20,.45),x,.175,-d*.16,-3);
  // Spun steel reservoir with pressed bands, domed shoulder and capped neck.
  const profile=[[.134,0],[.143,.025],[.141,.16],[.149,.17],[.141,.18],[.139,.39],[.11,.42],[.042,.437],[.042,.46],[.001,.46]];
  add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),10),'frame',x,.036,front-.85,0,0,0,null,-4,0xe3e9e6);
 }
 // Gutters, downpipes, rain barrel, panel clamps and open entrance hardware.
 for(const x of[-w/2,w/2]){
  box(x,2.08,0,.12,.09,d+.12);
  box(x,.99,-d/2+.1,.065,1.98,.065);
  for(let z=-d/2;z<=d/2+.01;z+=d/4)for(const y of[.12,1.02,2.02]){box(x,y,z,.10,.08,.07);add(new T.OctahedronGeometry(.018),'frame',x+Math.sign(x)*.055,y,z);}
 }
 // Rainwater storage stays inside the bench footprint, away from the aisle.
 add(new T.CylinderGeometry(.22,.23,.52,12),'frame',-w/2+.45,.29,-d/2+.45);
 const tankX=-w/2+.45,tankZ=-d/2+.45;
 add(new T.CylinderGeometry(.109,.117,.032,12),'frame',tankX,.564,tankZ,0,0,0,null,0,0x797975);
 add(new T.CylinderGeometry(.045,.045,.23,8),'frame',tankX+.17,.25,tankZ+.17,0,0,0,null,0,0xd3cca3);
 add(new T.TorusGeometry(.042,.009,4,10),'frame',tankX+.17,.39,tankZ+.17,Math.PI/2,0,0,null,0,0xe79a64);
 for(const y of[.12,.43])add(new T.TorusGeometry(.23,.012,3,10),'frame',-w/2+.45,y,-d/2+.45,Math.PI/2);
 for(const sign of[-1,1]){box(sign*.58,1.1,d/2,.06,.24,.09);for(const y of[.35,1.75])box(sign*.58,y,d/2,.10,.08,.10);}
 // Raised roof vent and narrow sash; one low-cost shared material batch.
 add(new T.BoxGeometry(.65,.045,.8),'frame',w*.22,2.1+rise*.56+.055,.05,0,0,-angle);
 add(new T.PlaneGeometry(.55,.65),'glass',w*.22,2.1+rise*.56+.084,.05,-Math.PI/2,0,-angle);
 for(const sign of[-1,1]){const x=sign*(w/2-.45);for(const z of[-d*.24,d*.24]){
  add(new T.CylinderGeometry(.16,.12,.18,10,1,true),'frame',x,1.65,z,0,0,0,null,0,0xd69474);
  add(new T.CylinderGeometry(.169,.166,.023,10,1,true),'frame',x,1.733,z,0,0,0,null,0,0xe7b091);
  add(new T.CircleGeometry(.153,10),'soil',x,1.746,z,-Math.PI/2);
  box(x,1.91,z,.009,.35,.009);
 }}
 }
 if(!far){for(const x of[-w/2,w/2])for(const z of[-d/2,d/2])box(x,.14,z,.13,.18,.13);box(0,.28,-d/2+.35,.4,.56,.35,'frame',true);}
 add(crops.geometry(),'leaf');
 return {parts:[...parts].map(([key,gs])=>({key,geometry:(()=>{const merged=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());return merged;})(),material:mats[key]})),boxes};
}
export function createGreenhouses(scene,buildings,inside,occupied,surfaces,props,ammo){
 const plan=planGreenhouses(buildings,inside,occupied,surfaces.floor,props,ammo),models=[],pools=[],cells=new Map(),dummy=new T.Object3D();
 for(let v=0;v<3;v++){models[v]=greenhouseModel(v);for(let level=0;level<2;level++){const model=level?greenhouseModel(v,true):models[v];pools[v*2+level]=model.parts.map(p=>{const mesh=new T.InstancedMesh(p.geometry,p.material,48);mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=!level&&!p.material.transparent;
 if(mesh.castShadow){
  let visibleCount=0;
  mesh.onBeforeShadow=()=>{visibleCount=mesh.count;mesh.count=mesh.userData.nearCasters||0;};
  mesh.onAfterShadow=()=>{mesh.count=visibleCount;};
 }
 scene.add(mesh);return mesh;});}}
 for(const p of plan.items){p.matrix=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.yaw),new T.Vector3(1,1,1));p.inverse=p.matrix.clone().invert();const key=Math.floor(p.x/100)+','+Math.floor(p.z/100);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(p);}
 const nearby=(pos,r)=>{const out=[];for(let x=Math.floor((pos.x-r)/100);x<=Math.floor((pos.x+r)/100);x++)for(let z=Math.floor((pos.z-r)/100);z<=Math.floor((pos.z+r)/100);z++)for(const p of cells.get(x+','+z)||[])if(Math.hypot(p.x-pos.x,p.z-pos.z)<r)out.push(p);return out;};let next=0,lastVisible=[];
 return {plan,reserved(pos,r){
  for(const p of nearby(pos,10)){
   if(Math.abs(pos.y-p.y)>.5)continue;
   // Both the whole glasshouse and its entrance apron stay clear of loose debris.
   const sign=p.yaw===0?1:-1,x=Math.abs(pos.x-p.x),z=(pos.z-p.z)*sign;
   if(x<p.w/2+r&&Math.abs(z)<p.d/2+r)return true;
   if(x<.72+r&&z>p.d/2&&z<p.d/2+1.6+r)return true;
  }
  return false;
 },foodNear(pos){for(const p of nearby(pos,10)){const local=pos.clone().applyMatrix4(p.inverse);if(Math.abs(local.y)<.6&&Math.abs(local.x)<p.w/2-.2&&Math.abs(local.z)<p.d/2-.2)return p;}return null;},blocked(from,to,r=.36,h=1.75){for(const p of nearby(to,10)){const local=to.clone().applyMatrix4(p.inverse);for(const b of models[p.variant].boxes)if(local.x>b.min.x-r&&local.x<b.max.x+r&&local.z>b.min.z-r&&local.z<b.max.z+r&&local.y<b.max.y&&local.y+h>b.min.y)return true;}return false;},shot(ray,max){let distance=max;for(const p of nearby(ray.origin,max+10)){const local=ray.clone().applyMatrix4(p.inverse);for(const b of models[p.variant].boxes){const hit=local.intersectBox(b,new T.Vector3());if(hit)distance=Math.min(distance,hit.applyMatrix4(p.matrix).distanceTo(ray.origin));}}return distance;},update(time,pos,mode){for(const batch of pools)for(const mesh of batch)if(mesh.material.userData.shader)mesh.material.userData.shader.uniforms.farmTime.value=time;if(time<next)return;next=time+.2;for(const p of lastVisible)p.rendered=false;const list=nearby(pos,mode==='low'?350:650).filter(p=>Math.abs(p.y-pos.y)<350).sort((a,b)=>Math.hypot(a.x-pos.x,a.y-pos.y,a.z-pos.z)-Math.hypot(b.x-pos.x,b.y-pos.y,b.z-pos.z)).slice(0,mode==='low'?12:mode==='max'?48:28),counts=Array(6).fill(0),nearCasters=Array(6).fill(0);lastVisible=list;for(const p of list){p.rendered=true;const distance=Math.hypot(p.x-pos.x,p.y-pos.y,p.z-pos.z),level=distance<90?0:distance>115?1:(p.lod??(distance<100?0:1)),index=p.variant*2+level,i=counts[index]++;if(distance<100)nearCasters[index]++;p.lod=level;for(const mesh of pools[index])writeInstance(mesh,i,p.matrix,p);}for(let n=0;n<6;n++)for(const mesh of pools[n]){mesh.count=counts[n];mesh.userData.nearCasters=nearCasters[n];}scene.userData.greenhouses={...plan.report,visible:list.length};}};
}
