import {createSurfaceDust,roofDustRadius} from './surface-dust.js';
import {takeawayGeometry,takeawayMaterial} from './liberty-cargo.js';
import {stepPaper} from './wind-paper.js';
import {roofSalvage} from './roof-salvage.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {campHash} from './rooftop-camp-plan.js';
import {fallbackRoofOccupied} from './ammo-loot.js';

function colored(geometry,color){
 const g=geometry.index?geometry.toNonIndexed():geometry;
 const rgb=new Float32Array(g.attributes.position.count*3),c=new T.Color(color);
 for(let i=0;i<g.attributes.position.count;i++){
  const shade=.88+.12*campHash(g.attributes.position.getX(i),g.attributes.position.getZ(i),i%3);
  rgb[i*3]=c.r*shade;rgb[i*3+1]=c.g*shade;rgb[i*3+2]=c.b*shade;
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3));g.deleteAttribute('uv');return g;
}
// Thin folded panels share the litter material and catch the same light as the roof.
function shippingCarton(open){
 const parts=[];
 function quad(points,color){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([0,1,2,0,2,3].flatMap(i=>points[i]),3));
  g.computeVertexNormals();parts.push(colored(g,color));
 }
 const w=.27,d=.18,h=open ? .30 : .37;
 const rim=[[-w,h-.016,-d],[w,h,-d],[w,h-.035,d],[-w,h-.008,d]];
 const kraft=[0x806344,0x936e48,0xa27b53,0x977953];
 for(let i=0;i<4;i++){
  const a=rim[i],b=rim[(i+1)%4];
  quad([[a[0],0,a[2]],[b[0],0,b[2]],b,a],kraft[i]);
  if(open){
   const dx=(a[0]+b[0])*.18,dz=(a[2]+b[2])*.28;
   quad([a,b,[b[0]+dx,b[1]+(i===1?-.09:.09),b[2]+dz],[a[0]+dx,a[1]+.035,a[2]+dz]],0xb49164);
  }
 }
 if(open){
  quad([[-w,.012,-d],[w,.012,-d],[w,.012,d],[-w,.012,d]],0x59432f);
 }else{
  quad(rim,0xaf895a);
  quad([[-w,h-.012,-.028],[w,h+.002,-.028],[w,h-.006,.025],[-w,h-.01,.025]],0xc19e71);
 }
 // Creased delivery label and ink bars on the street-facing panel.
 const z=d+.001;
 quad([[-.18,.11,z],[-.04,.12,z],[-.045,.21,z],[-.185,.20,z]],0xcbbf9f);
 for(let i=0;i<8;i++){
  const x=-.17+i*.014;
  quad([[x,.135,z+.001],[x+.004+i%3*.002,.135,z+.001],[x+.004+i%3*.002,.164,z+.001],[x,.164,z+.001]],0x4b4841);
 }
 // A flattened carton tucked beneath the box leaves a ragged flap on the roof.
 quad([[-.35,.009,-.21],[.32,.009,-.23],[.30,.024,.27],[-.32,.015,.23]],0x886744);
 if(open){
  // A tied refuse sack slumps inside the torn carton.
  const sack=new T.IcosahedronGeometry(1,0);
  sack.scale(.16,.17,.13);sack.rotateY(.38);sack.translate(-.025,.23,0);
  parts.push(colored(sack,0x353831));
  const knot=new T.ConeGeometry(.033,.045,5);knot.translate(-.03,.40,0);
  parts.push(colored(knot,0x454740));
 }else{
  // Dented drink tin discarded alongside the delivery carton.
  const tin=new T.LatheGeometry([[.001,-.047],[.04,-.047],[.041,-.04],[.034,-.008],[.039,.044],[.034,.048],[.001,.048]].map(([r,y])=>new T.Vector2(r,y)),7);
  tin.rotateZ(1.39);tin.translate(.09,.050,.244);parts.push(colored(tin,0x7b817c));
 }
 const mesh=mergeGeometries(parts);parts.forEach(g=>g.dispose());return mesh;
}
export function rooftopLitterGeometry(){
 const stones=[];
 // Seven fractured block fragments replace four round rocks at a lower vertex cost.
 for(let i=0;i<7;i++){
  const g=new T.BoxGeometry(.14+campHash(i,9,1)*.13,.065+campHash(i,7,2)*.11,.11+campHash(i,5,3)*.09).toNonIndexed();
  const positions=g.attributes.position;
  for(let v=0;v<positions.count;v++){
   const x=positions.getX(v),y=positions.getY(v),z=positions.getZ(v);
   const corner=(x>0?1:0)+(y>0?2:0)+(z>0?4:0);
   const chip=.72+.28*campHash(i,corner,13);
   positions.setXYZ(v,x*chip,y*chip,z*chip);
  }
  g.computeVertexNormals();g.rotateY(i*2.399);
  const radius=i===0?0:.25+campHash(i,4,5)*.07;
  g.translate(Math.cos(i*2.399)*radius,.10,Math.sin(i*2.399)*radius);
  // Sit every fragment on the roof, including its irregular broken underside.
  g.computeBoundingBox();g.translate(0,-g.boundingBox.min.y+.008,0);
  stones.push(colored(g,i%3===0?0x887e6e:i%2?0x76766e:0x9a968a));
 }
 const stone=mergeGeometries(stones);stones.forEach(g=>g.dispose());
 const paper=new T.PlaneGeometry(.24,.33,4,4);
 paper.rotateX(-Math.PI/2);
 const vertices=paper.attributes.position;
 for(let i=0;i<vertices.count;i++){
  const x=vertices.getX(i),z=vertices.getZ(i);
  const notch=i%5===0||i%5===4?.011*Math.sin(i*8.7):0;
  vertices.setXYZ(i,x+notch,.008+.13*Math.abs(x+.35*z)+.022*(z+.165)**2/.109,z);
 }
 paper.computeVertexNormals();
 const leaves=[];
 // Five spreading stems with folded leaves, using the previous plant triangle budget.
 for(let stem=0;stem<5;stem++){
  const h=.24+campHash(stem,21,4)*.3,a0=stem*2.399;
  const x=Math.cos(a0)*.22,z=Math.sin(a0)*.22;
  const stalk=new T.CylinderGeometry(.003,.007,h,4,1,true);stalk.translate(x,h/2,z);leaves.push(colored(stalk,0x516b32));
  for(let leaf=0;leaf<4;leaf++){
   const a=leaf*2.4+stem,base=new T.Vector3(x,.055+leaf*h/5,z),length=.13+(3-leaf)*.025;
   const tip=base.clone().add(new T.Vector3(Math.cos(a)*length,.025,Math.sin(a)*length));
   const middle=base.clone().lerp(tip,.5);middle.y+=.026;
   const side=new T.Vector3(-Math.sin(a)*.045,0,Math.cos(a)*.045),left=middle.clone().add(side),right=middle.clone().sub(side);
   const points=[base,left,middle,base,middle,right,left,tip,middle,middle,tip,right];
   const g=new T.BufferGeometry().setFromPoints(points);g.computeVertexNormals();
   leaves.push(colored(g,stem===4&&leaf===0?0x86804a:leaf%2?0x5b813c:0x3d682e));
  }
 }
 const weed=mergeGeometries(leaves);leaves.forEach(g=>g.dispose());return [stone,paper,weed,shippingCarton(true),shippingCarton(false)];
}

export function planRoofLitter(b,inside,occupied,floor){
 if(!b.p||b.landmark||b.bridgeAnchor||b.h<14)return [];
 const outline={...b,p:b.tiers?.at(-1)?.p??b.p},y=b.h-4,items=[];
 const neglect=campHash(b.x,b.z,694);
 const count=Math.min(36,Math.max(6,Math.floor(b.w*b.d/50)));
 const baseCount=Math.ceil(count*(neglect<.22?.34:1));
 // Extra paper uses independent, scattered candidates instead of litter clusters.
 for(let i=0;i<baseCount+count;i++){
  const extraPaper=i>=baseCount;
  let x=b.x+(campHash(b.x,b.z,i+190)-.5)*b.w*.92,z=b.z+(campHash(b.z,b.x,i+470)-.5)*b.d*.92;
  // Accumulate around a few safe anchor sites, with open space between groups.
  if(!extraPaper&&items.length&&i%4!==0){
   const anchor=items[Math.floor(campHash(b.z,b.x,i+784)*items.length)];
   const a=campHash(b.x,b.z,i+962)*Math.PI*2,spread=1.55+campHash(b.z,b.x,i+33)*1.9;
   x=anchor.x+Math.cos(a)*spread;z=anchor.z+Math.sin(a)*spread;
  }
  // Keep climbing aprons, central traversal corridors and existing props clear.
  if(Math.abs(x-b.x)<1.5||Math.abs(z-b.z)<1.5)continue;
  if(![[0,0],[.85,0],[-.85,0],[0,.85],[0,-.85]].every(([dx,dz])=>inside(outline,x+dx,z+dz)))continue;
  if(occupied(x,z,.65,y,.7)||fallbackRoofOccupied(b,inside,x,z,.65))continue;
  const top=floor(x,z,y+.05);if(top===null||Math.abs(top-y)>.04)continue;
  if(items.some(item=>(item.x-x)**2+(item.z-z)**2<1.3**2))continue;
  items.push({x,y:y+.008,z,salvage:neglect>.22&&campHash(x,z,342)<.46?Math.min(4,Math.floor(campHash(x,z,876)*6)):-1,kind:extraPaper?1:Math.floor(campHash(x,z,73)*5),yaw:campHash(x,z,8)*Math.PI*2,scale:.8+campHash(x,z,9)*.45});
 }
 return items;
}

function printedPaper(){
 const m=new T.MeshStandardMaterial({roughness:.94,side:T.DoubleSide});
 if(typeof document==='undefined')return m;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;
 const ctx=canvas.getContext('2d');
 for(let k=0;k<4;k++){
  ctx.save();ctx.translate(k*128,0);
  ctx.fillStyle=['#c3baa5','#d4ccae','#ae8262','#a9b4af'][k];ctx.fillRect(0,0,128,256);
  ctx.fillStyle='#514f46';ctx.font='bold 16px serif';
  ctx.fillText(['CITY PRESS','RECEIPT','MARKET','HARBOR'][k],8,28);
  for(let j=0;j<29;j++){
   const y=42+j*6;
   for(let col=0;col<2;col++)ctx.fillRect(9+col*56,y,22+campHash(k,col,j)*28,1.8);
  }
  if(k===0||k===3){ctx.fillStyle='#74746b';ctx.fillRect(8,47,51,48);}
  if(k===1)for(let j=0;j<42;j++)ctx.fillRect(12+j*2.4,224,1+campHash(j,k,1),19);
  for(let j=0;j<650;j++){ctx.fillStyle=j%2?'rgba(56,44,32,.08)':'rgba(249,243,211,.13)';ctx.fillRect(campHash(k,j,4)*128,campHash(j,k,5)*256,2,1);}
  ctx.restore();
 }
 m.map=new T.CanvasTexture(canvas);m.map.colorSpace=T.SRGBColorSpace;
 m.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float printPanel;\n'+shader.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv.x=(printPanel+0.015+0.97*vMapUv.x)*0.25;');
 };
 return m;
}

export function createRooftopLitter(scene,nearby,inside,occupied,floor,dockPages=[],dustDocks=[]){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,metalness:0,side:T.DoubleSide});
 const capacity=192,meshes=rooftopLitterGeometry().map((geometry,k)=>{
  const mesh=new T.InstancedMesh(geometry,k===1?printedPaper():material,capacity);mesh.count=0;mesh.visible=false;
  if(k===1)geometry.setAttribute('printPanel',new T.InstancedBufferAttribute(new Float32Array(capacity),1));
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.receiveShadow=true;mesh.castShadow=true;
  mesh.name='rooftop-weathered-litter';scene.add(mesh);return mesh;
 });
 const salvage=roofSalvage(),detailLimit=40;
 const clusters=[...salvage.templates,takeawayGeometry()].map((g,i)=>{
  const m=new T.InstancedMesh(g,i===4?takeawayMaterial():salvage.material,detailLimit);m.count=0;m.visible=false;
  m.name='rooftop-salvage';m.receiveShadow=m.castShadow=true;m.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(m);return m;
 });
 const dust=createSurfaceDust(scene);
 const cache=new WeakMap(),dummy=new T.Object3D();let next=-1,pending=[],selected=[],lastMode='';
 let previous=0,activePages=[];
 function drawPages(time,pos){
  const dt=Math.min(.05,Math.max(0,time-previous));previous=time;
  for(let i=0;i<activePages.length;i++){
   const {p,clear,fade}=activePages[i];
   if((p.x-pos.x)**2+(p.z-pos.z)**2+(p.y-pos.y)**2<42**2){
    const steps=Math.ceil(dt*60);
    for(let j=0;j<steps;j++)stepPaper(p,time-dt+(j+1)*dt/steps,dt/steps,clear);
   }
   dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(p.pitch,p.yaw,p.roll);dummy.scale.set(p.scale*fade*(p.panel===1?.56:1),p.scale*fade,p.scale*fade*(p.panel===2?.72:1));
   dummy.updateMatrix();meshes[1].setMatrixAt(i,dummy.matrix);
  }
  if(activePages.length)meshes[1].instanceMatrix.needsUpdate=true;
 }
 function page(item,clear,fade){
  item.physics??={x:item.x,z:item.z,safeX:item.x,safeZ:item.z,y:item.y,base:item.y,scale:item.scale,
   panel:Math.floor(campHash(item.x,item.z,911)*4),yaw:item.yaw,seed:item.yaw*3.77,vx:0,vy:0,vz:0,roll:0,pitch:0,spin:0};
  meshes[1].geometry.attributes.printPanel.setX(activePages.length,item.physics.panel);
  activePages.push({p:item.physics,clear,fade});
 }
 return {meshes,update(time,pos,mode){
  dust.tick(time);
  const range=mode==='low'?80:mode==='max'?150:110;
  let refresh=false;
  if(time>=next||time<next-1||mode!==lastMode){
   next=time+.3;lastMode=mode;refresh=true;
   selected=nearby(pos.x,pos.z,range).filter(b=>Math.abs(b.h-4-pos.y)<range&&Math.hypot(b.x-pos.x,b.z-pos.z)<range+Math.max(b.w,b.d)/2).sort((a,b)=>(a.x-pos.x)**2+(a.z-pos.z)**2-((b.x-pos.x)**2+(b.z-pos.z)**2)).slice(0,24);
   pending=selected.filter(b=>!cache.has(b));
  }
  // At most one roof is evaluated per frame, with a fixed candidate limit.
  if(pending.length){const b=pending.shift();cache.set(b,planRoofLitter(b,inside,occupied,floor));}
  else if(!refresh){drawPages(time,pos);return;}
  activePages=[];
  dust.begin(mode);
  for(const d of dustDocks){if(Math.hypot(pos.x-d.x,pos.y-d.y,pos.z-d.z)<46)dust.add(d.x,d.y,d.z,d.r);}
  const counts=meshes.map(()=>0),limit=mode==='low'?64:mode==='max'?192:128;
  let total=0,detailCount=0;const used=clusters.map(()=>0);
  for(const item of dockPages){
   const dist=Math.hypot(item.x-pos.x,item.y-pos.y,item.z-pos.z);
   if(counts[1]<limit&&dist<range){page(item,item.clear,1-T.MathUtils.smoothstep(dist,range*.65,range));counts[1]++;}
  }
  for(const b of selected)for(const item of cache.get(b)??[]){
   const k=item.kind;
   const distance=Math.hypot(item.x-pos.x,item.y-pos.y,item.z-pos.z);
   if(distance<46){
    item.dustRadius??=roofDustRadius(b.tiers?.at(-1)?.p??b.p,item.x,item.z);
    dust.add(item.x,item.y,item.z,item.dustRadius);
   }
   if(counts[k]>=limit||total>=limit*3)continue;
   const fade=1-T.MathUtils.smoothstep(distance,range*.65,range);if(fade<=0)continue;
   dummy.position.set(item.x,item.y,item.z);dummy.rotation.set(0,item.yaw,0);dummy.scale.setScalar(item.scale*fade);dummy.updateMatrix();
   if(k!==1&&distance<range*.7&&item.salvage>=0&&detailCount<(mode==='low'?12:mode==='max'?40:24)){
    clusters[item.salvage].setMatrixAt(used[item.salvage]++,dummy.matrix);detailCount++;
   }else if(k===1){
    const roof=b.tiers?.length?{...b,p:b.tiers.at(-1).p}:b;
    page(item,(x,z)=>inside(roof,x,z)&&!occupied(x,z,.4,item.y,.65)&&!fallbackRoofOccupied(b,inside,x,z,.4),fade);counts[1]++;
   }else meshes[k].setMatrixAt(counts[k]++,dummy.matrix);
   total++;
  }
  meshes[1].geometry.attributes.printPanel.needsUpdate=true;
  dust.finish();
  clusters.forEach((m,i)=>{m.count=used[i];m.visible=m.count>0;if(m.count){m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();}});
  drawPages(time,pos);
  meshes.forEach((mesh,i)=>{mesh.count=counts[i];mesh.visible=counts[i]>0;if(counts[i]){mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();if(i===1)mesh.boundingSphere.radius+=2;}});
 }};
}
