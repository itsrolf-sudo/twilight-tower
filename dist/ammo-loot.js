import {WEAPON} from './survival-rules.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {buildingSections} from './neighborhood-architecture.js';
import {facadeEdges} from './facade-layout.js';
export const AMMO_PICKUP=48,MAX_RESERVE=240,START_RESERVE=0;
export function reloadMagazine(ammo,reserve){const rounds=Math.min(WEAPON.capacity-ammo,reserve);return {ammo:ammo+rounds,reserve:reserve-rounds};}
export function collectAmmo(item,reserve){if(item.collected||reserve>=MAX_RESERVE)return {reserve,added:0};const added=Math.min(AMMO_PICKUP,MAX_RESERVE-reserve);item.collected=true;return {reserve:reserve+added,added};}
// Reserve fallback equipment even before its visual detail chunk has streamed in.
export function fallbackRoofOccupied(building,inside,x,z,r=1.3){
 for(const b of buildingSections(building)){
  if(b.h!==building.h||b.environmentRoof)continue;
  if(![-2,0,2].every(dx=>[-2,0,2].every(dz=>inside(b,b.x+dx,b.z+dz))))continue;
  // Equipment body is at most 4 x 4 m; the tank and supports fit inside it.
  const dx=Math.max(0,Math.abs(x-b.x)-Math.min(4,b.w*.2)/2),dz=Math.max(0,Math.abs(z-b.z)-Math.min(4,b.d*.2)/2);
  if(Math.hypot(dx,dz)<r||Math.hypot(x-b.x,z-b.z)<r+1.6)return true;
 }return false;
}
export function planAmmoLoot(buildings,inside,clear,floor,roofBlocked){const water=[],roofs=[],wetCells=new Set(),roofCells=new Set(),ordered=[...buildings].filter(b=>b.p&&!b.landmark).sort((a,b)=>Math.sin(a.x*13+a.z*7)-Math.sin(b.x*13+b.z*7));
 for(const b of ordered){const key=Math.floor(b.x/550)+','+Math.floor(b.z/550);
 if(water.length<48&&!wetCells.has(key)){for(const edge of facadeEdges(b)){if(edge.length<10)continue;const x=(edge.a[0]+edge.c[0])/2+edge.nx*9,z=(edge.a[1]+edge.c[1])/2+edge.nz*9;if(!clear(x,z,3))continue;let open=true;for(let j=0;j<8;j++)if(!clear(x+Math.cos(j*Math.PI/4)*5,z+Math.sin(j*Math.PI/4)*5,1.2))open=false;if(!open)continue;water.push({x,z,y:0,kind:'water',collected:false});wetCells.add(key);break;}}
 if(roofs.length<48&&!roofCells.has(key)&&!b.bridgeAnchor&&b.h>16){const outline=b.tiers?.length>1?{...b,p:b.tiers.at(-1).p}:b,top=b.h-4;for(const [dx,dz]of[[0,0],[3,3],[-3,3],[3,-3],[-3,-3],[6,0],[-6,0]]){const x=b.x+dx,z=b.z+dz;let fits=true;for(const a of[-1.5,1.5])for(const c of[-1.5,1.5])if(!inside(outline,x+a,z+c))fits=false;if(!fits||fallbackRoofOccupied(b,inside,x,z)||roofBlocked(x,z,1.3,top,1.8)||buildings.some(other=>other!==b&&other.h>b.h+1&&inside(other,x,z,1.5)))continue;const height=floor(x,z,top+.15);if(height===null||Math.abs(height-top)>.1)continue;roofs.push({x,z,y:top+.32,kind:'roof',collected:false});roofCells.add(key);break;}}
 if(water.length===48&&roofs.length===48)break;
 }return [...water,...roofs];}
export function createAmmoLoot(scene,buildings,inside,clear,surfaces,roofBlocked,wave){const items=planAmmoLoot(buildings,inside,clear,surfaces.floor,roofBlocked),body=new T.MeshStandardMaterial({color:0x3d5148,metalness:.22,roughness:.64}),metal=new T.MeshStandardMaterial({color:0x252c31,metalness:.7,roughness:.44}),accent=new T.MeshStandardMaterial({color:0xd0b064,roughness:.6});
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#263d36';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#c4d1ba';ctx.lineWidth=3;ctx.strokeRect(7,7,242,114);ctx.fillStyle='#e1e7d6';ctx.textAlign='center';ctx.font='bold 49px monospace';ctx.fillText('AMMO',128,63);ctx.font='16px monospace';ctx.fillText('48 ROUNDS / 5.56',128,95);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;const label=new T.MeshStandardMaterial({map:texture,roughness:.72});
 const parts=new Map();function box(w,h,d,x,y,z,mat){const g=new T.BoxGeometry(w,h,d).toNonIndexed();g.translate(x,y,z);if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(g);}
 box(1.3,.64,.85,0,0,0,body);box(1.35,.08,.9,0,.30,0,metal);for(const x of[-.54,.54]){box(.08,.66,.88,x,0,0,metal);box(.12,.16,.06,x,.19,.47,accent);}box(.9,.38,.012,0,.01,.431,label);box(.9,.38,.012,0,.01,-.431,label);box(.38,.05,.12,0,.37,0,metal);
 const meshes=[];for(const [mat,geos]of parts){const mesh=new T.InstancedMesh(mergeGeometries(geos,false),mat,items.length);mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.count=0;scene.add(mesh);meshes.push(mesh);geos.forEach(g=>g.dispose());}
 const object=new T.Object3D();return {items,reset(){for(const item of items)item.collected=false;},nearest(pos){let best=null,distance=Infinity;for(const item of items){const d=Math.hypot(pos.x-item.x,pos.z-item.z);if(!item.collected&&d<4.5&&d<distance&&Math.abs(pos.y-item.y)<2.4){best=item;distance=d;}}return best;},update(time,pos){let count=0;for(const item of items){if(item.collected)continue;if(item.kind==='water')item.y=wave(item.x,item.z,time)+.12;const distance=Math.hypot(item.x-pos.x,item.z-pos.z);if(distance>500)continue;object.position.set(item.x,item.y,item.z);object.rotation.set(item.kind==='water'?Math.sin(time+item.x)*.045:0,Math.sin(item.x*7+item.z)*Math.PI,item.kind==='water'?Math.cos(time*.8+item.z)*.04:0);object.scale.setScalar(1-T.MathUtils.smoothstep(distance,430,500));object.updateMatrix();for(const mesh of meshes)mesh.setMatrixAt(count,object.matrix);count++;}for(const mesh of meshes){mesh.count=count;mesh.visible=count>0;mesh.instanceMatrix.needsUpdate=true;}}};}
