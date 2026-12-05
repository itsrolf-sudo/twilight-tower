import {walkwayMaterials} from './walkway-finish.js';
import {roofEdgeSections} from './rooftop-openings.js';
import {advanceFrameWork} from './frame-work.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export let walkwayRevision=0;
export const walkways=[];const cells=new Map();
const key=(x,z)=>Math.floor(x/60)+','+Math.floor(z/60);
function register(c){const dx=c.end.x-c.start.x,dz=c.end.z-c.start.z,length=Math.hypot(dx,dz);const b={...c,length,dx:dx/length,dz:dz/length,slope:(c.end.y-c.start.y)/length};walkways.push(b);for(let x=Math.floor((Math.min(c.start.x,c.end.x)-2)/60);x<=Math.floor((Math.max(c.start.x,c.end.x)+2)/60);x++)for(let z=Math.floor((Math.min(c.start.z,c.end.z)-2)/60);z<=Math.floor((Math.max(c.start.z,c.end.z)+2)/60);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);}return b;}
function local(b,x,z){const dx=x-b.start.x,dz=z-b.start.z;return {a:dx*b.dx+dz*b.dz,s:-dx*b.dz+dz*b.dx};}
export function walkwayFloor(x,z,ceiling){let y=null;for(const b of cells.get(key(x,z))||[]){if(b.disabled)continue;const p=local(b,x,z);if(p.a<-.12||p.a>b.length+.12||Math.abs(p.s)>1.18)continue;const top=b.start.y+b.slope*T.MathUtils.clamp(p.a,0,b.length);if(top<=ceiling&&(y===null||top>y))y=top;}return y;}
export function walkwayBlocked(x,y,z,r,h){for(const b of cells.get(key(x,z))||[]){if(b.disabled)continue;const p=local(b,x,z),along=T.MathUtils.clamp(p.a,0,b.length);
 const endDistance=p.a-along;
 if(Math.abs(endDistance)>r)continue;
 const floor=b.start.y+b.slope*along,side=Math.abs(p.s);
 const gap=Math.max(0,1.14-side,side-1.325);
 if(y<floor+1.11&&y+h>floor+.10&&gap*gap+endDistance*endDistance<r*r)return true;}return false;}
// Shared by the player and any navigator using the traversal surface interface.
export function walkwayStep(from,x,z){
 for(const b of cells.get(key(x,z))||[]){if(b.disabled)continue;const a=local(b,from.x,from.z),p=local(b,x,z);if(a.a<-.3||a.a>b.length+.3||p.a<-.12||p.a>b.length+.12||Math.abs(a.s)>1.2||Math.abs(p.s)>1.18)continue;const old=b.start.y+b.slope*T.MathUtils.clamp(a.a,0,b.length);if(Math.abs(from.y-old)>.3)continue;return {y:b.start.y+b.slope*T.MathUtils.clamp(p.a,0,b.length),speed:1/Math.sqrt(1+b.slope*b.slope)};}
 return null;
}
function edges(b){const p=b.tiers?.at(-1)?.p??b.p;return p.map((a,i)=>{const v=p[(i+1)%p.length],dx=v[0]-a[0],dz=v[1]-a[1],length=Math.hypot(dx,dz);return {x:(a[0]+v[0])/2,z:(a[1]+v[1])/2,nx:dz/length,nz:-dx/length,length};}).filter(e=>e.length>4);}
export async function planWalkways(buildings,inside,occupied=()=>false){
 const eligible=buildings.filter(b=>b.p&&!b.landmark&&b.h>12),grid=new Map(),degree=new Map(),pairs=new Set(),links=[];const ids=new Map(eligible.map((b,i)=>[b,i]));
 const buildingGrid=new Map(),linkGrid=new Map();
 const visitCells=(minX,maxX,minZ,maxZ,fn)=>{for(let x=Math.floor(minX/60);x<=Math.floor(maxX/60);x++)for(let z=Math.floor(minZ/60);z<=Math.floor(maxZ/60);z++)fn(x+','+z);};
 const addGrid=(grid,item,minX,maxX,minZ,maxZ)=>visitCells(minX,maxX,minZ,maxZ,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(item);});
 const along=(grid,start,end,pad=2)=>{const found=new Set();visitCells(Math.min(start.x,end.x)-pad,Math.max(start.x,end.x)+pad,Math.min(start.z,end.z)-pad,Math.max(start.z,end.z)+pad,k=>{for(const item of grid.get(k)||[])found.add(item);});return [...found];};
 for(const b of buildings)addGrid(buildingGrid,b,b.x-(b.w||0)/2-3,b.x+(b.w||0)/2+3,b.z-(b.d||0)/2-3,b.z+(b.d||0)/2+3);
 for(const b of eligible){const k=key(b.x,b.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);b.walkEdges=edges(b);}
 let scanned=0;for(let pass=0;pass<3;pass++)for(const a of eligible){if(++scanned%48===0)await new Promise(r=>setTimeout(r,0));if((degree.get(a)||0)>=pass+1)continue;let choices=[];for(let x=-2;x<=2;x++)for(let z=-2;z<=2;z++)for(const b of grid.get(key(a.x+x*60,a.z+z*60))||[])if(a!==b&&(degree.get(b)||0)<5&&!pairs.has([ids.get(a),ids.get(b)].sort((a,b)=>a-b).join(',')))choices.push(b);
 choices.sort((b,c)=>Math.hypot(a.x-b.x,a.z-b.z)-Math.hypot(a.x-c.x,a.z-c.z));let chosen=null;
 for(const b of choices.slice(0,28)){for(const e of a.walkEdges)for(const f of b.walkEdges){const length=Math.hypot(e.x-f.x,e.z-f.z);if(length<3||length>85||Math.abs(a.h-b.h)/Math.max(1,length-2)>.8)continue;if((f.x-e.x)*e.nx+(f.z-e.z)*e.nz<0||(e.x-f.x)*f.nx+(e.z-f.z)*f.nz<0)continue;
 const start=new T.Vector3(e.x-e.nx*1.5,a.h-4+.38,e.z-e.nz*1.5),end=new T.Vector3(f.x-f.nx*1.5,b.h-4+.38,f.z-f.nz*1.5);if(!inside({...a,p:a.tiers?.at(-1)?.p??a.p},start.x,start.z)||!inside({...b,p:b.tiers?.at(-1)?.p??b.p},end.x,end.z))continue;
 const near=along(buildingGrid,start,end);let safe=true;
 for(let t=0;t<=1;t+=1/Math.ceil(length)){const p=start.clone().lerp(end,t);if(occupied(p.x,p.z,1.6,p.y,2.4)||near.some(o=>o!==a&&o!==b&&o.h-4>p.y-.2&&inside(o,p.x,p.z,1.5))){safe=false;break;}}
 if(safe){for(const existing of along(linkGrid,start,end)){if(Math.hypot((existing.start.x+existing.end.x-start.x-end.x)/2,(existing.start.z+existing.end.z-start.z-end.z)/2)>length+existing.length)continue;const dx=end.x-start.x,dz=end.z-start.z,ex=existing.end.x-existing.start.x,ez=existing.end.z-existing.start.z,den=dx*ez-dz*ex;if(Math.abs(den)<.01)continue;const ax=existing.start.x-start.x,az=existing.start.z-start.z,t=(ax*ez-az*ex)/den,u=(ax*dz-az*dx)/den;if(t>.04&&t<.96&&u>.04&&u<.96&&Math.abs(start.y+(end.y-start.y)*t-existing.start.y-(existing.end.y-existing.start.y)*u)<2.5){safe=false;break;}}}
 const axis=end.clone().sub(start).setY(0).normalize(),da=axis.x*e.nx+axis.z*e.nz,db=-axis.x*f.nx-axis.z*f.nz,lipA=(1.95+1.35*Math.sqrt(Math.max(0,1-da*da)))/Math.max(.1,da),lipB=(1.95+1.35*Math.sqrt(Math.max(0,1-db*db)))/Math.max(.1,db),span=Math.hypot(end.x-start.x,end.z-start.z)-lipA-lipB;if(da<.45||db<.45||span<2||Math.abs(end.y-start.y)/span>.8)safe=false;
 if(safe&&(!chosen||length<chosen.length))chosen={a,b,start,end,length,edgeA:e,edgeB:f};}if(chosen)break;}
 if(chosen){chosen.routeGroup=links.length;const dir=chosen.end.clone().sub(chosen.start);dir.y=0;const length=dir.length();dir.normalize();const da=dir.x*chosen.edgeA.nx+dir.z*chosen.edgeA.nz,db=-dir.x*chosen.edgeB.nx-dir.z*chosen.edgeB.nz;const lipA=(1.5+1.35*Math.sqrt(Math.max(0,1-da*da))+.45)/Math.max(.1,da),lipB=(1.5+1.35*Math.sqrt(Math.max(0,1-db*db))+.45)/Math.max(.1,db);if(da<.45||db<.45||length-lipA-lipB<2||Math.abs(chosen.end.y-chosen.start.y)/(length-lipA-lipB)>.8)continue;const first=chosen.start.clone().addScaledVector(dir,lipA),last=chosen.end.clone().addScaledVector(dir,-lipB);links.push({...chosen,end:first,length:lipA,landing:true},{...chosen,start:first,end:last,length:length-lipA-lipB},{...chosen,start:last,length:lipB,landing:true});for(const link of links.slice(-3))addGrid(linkGrid,link,Math.min(link.start.x,link.end.x)-2,Math.max(link.start.x,link.end.x)+2,Math.min(link.start.z,link.end.z)-2,Math.max(link.start.z,link.end.z)+2);degree.set(a,(degree.get(a)||0)+1);degree.set(chosen.b,(degree.get(chosen.b)||0)+1);pairs.add([ids.get(a),ids.get(chosen.b)].sort((a,b)=>a-b).join(','));}
 }
 for(const b of eligible)delete b.walkEdges;
 return {links,eligible:eligible.length,connected:degree.size};
}
export function arrivalScaffold(dock,buildings,inside,occupied=()=>false){
 // Nearest clear facade, joined by one uninterrupted incline and a short roof lip.
 const choices=buildings.filter(b=>b.p&&!b.landmark&&b.h>8).flatMap(b=>edges(b).map(e=>({b,e,d:Math.hypot(e.x-dock.x,e.z-dock.z)}))).sort((a,b)=>a.d-b.d);
 for(const {b,e} of choices){const top=b.h-4+.18,end=new T.Vector3(e.x-e.nx*1.6,top,e.z-e.nz*1.6);if(!inside({...b,p:b.tiers?.at(-1)?.p??b.p},end.x,end.z))continue;
 const direction=new T.Vector3(e.x-dock.x,0,e.z-dock.z).normalize();
 const reach=Math.min((dock.w/2-.8)/Math.max(.001,Math.abs(direction.x)),(dock.d/2-.8)/Math.max(.001,Math.abs(direction.z)));
 const start=new T.Vector3(dock.x,dock.height,dock.z).addScaledVector(direction,reach-.6);
 const lip=new T.Vector3(e.x+e.nx*.9,top,e.z+e.nz*.9);
 const links=[{start,end:lip,scaffold:true,direct:true},{start:lip,end,scaffold:true,direct:true}];
 let safe=true;
 for(const link of links){const len=link.start.distanceTo(link.end);for(let t=0;t<=1;t+=1/Math.ceil(len)){const q=link.start.clone().lerp(link.end,t);if(occupied(q.x,q.z,1.4,q.y,2.2)||buildings.some(o=>o.h-4>q.y-.1&&Math.hypot(o.x-q.x,o.z-q.z)<Math.max(o.w||0,o.d||0)+3&&inside(o,q.x,q.z,1.3))){safe=false;break;}}if(!safe)break;}
 if(safe)return {links,building:b};
 }throw Error('No clear arrival scaffold connection');
}
export async function addWalkways(scene,links,blocked=null){
 walkways.length=0;cells.clear();
 const {deck,steel,cyan,glass}=walkwayMaterials();
 const group=new T.Group();group.name='survivor-rooftop-walkways';scene.add(group);
 group.userData.prepare=async(renderer,camera)=>{for(const texture of [deck.map,deck.normalMap,deck.roughnessMap])if(texture?.image)renderer.initTexture(texture);const warm=new T.Group(),geometry=new T.BoxGeometry();geometry.setAttribute('litSpan',new T.BufferAttribute(new Float32Array(geometry.attributes.position.count),1));for(const material of[deck,steel,cyan,glass]){const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;warm.add(mesh);}try{await renderer.compileAsync(warm,camera,scene);}finally{geometry.dispose();}};
 const records=links.map(register),active=new Map();
 if(blocked){let count=0;for(const b of records){if(++count%48===0)await new Promise(r=>setTimeout(r,0));if(b.disabled)continue;let previous=b.start.clone(),valid=true;for(const density of[10,4]){previous.copy(b.start);const n=Math.ceil(b.start.distanceTo(b.end)*density);for(let i=1;i<=n;i++){const p=b.start.clone().lerp(b.end,i/n);if(blocked(previous,p,.36,1.75)||blocked(p,previous,.36,1.75)){valid=false;break;}previous=p;}if(!valid)break;}if(!valid){if(b.scaffold)throw Error('Arrival scaffold walking path blocked');for(const o of records)if(o===b||o.routeGroup!==undefined&&o.routeGroup===b.routeGroup)o.disabled=true;}}}
 group.userData.coverage={segments:records.filter(b=>!b.disabled).length,connected:new Set(records.filter(b=>!b.disabled).flatMap(b=>[b.a,b.b]).filter(Boolean)).size};let selected=[],next=0,buildJob=null;
 function* build(b){const lod=new T.LOD();lod.position.copy(b.start);lod.rotation.y=-Math.atan2(b.dz,b.dx);
 for(const level of[0,1]){const bucket=new Map(),g=new T.Group();const box=(w,h,d,x,y,z,mat,tint=mat===cyan?0x57e9f5:0x545d62,lean=0)=>{
 const geo=new T.BoxGeometry(w,h,d).toNonIndexed();geo.rotateX(lean);geo.translate(x,y,z);
 if(mat===steel||mat===cyan){const c=new T.Color(tint),rgb=new Float32Array(geo.attributes.position.count*3);
 for(let i=0;i<rgb.length;i+=3)c.toArray(rgb,i);geo.setAttribute('color',new T.BufferAttribute(rgb,3));}
 if(mat===deck){
  const span=level===0&&b.length>2.5?b.length:0;
  geo.setAttribute('litSpan',new T.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(span),1));
  const uv=geo.attributes.uv,points=geo.attributes.position;
  for(let i=0;i<uv.count;i++)uv.setXY(i,points.getX(i)*Math.hypot(1,b.slope)/4,points.getZ(i)/4);
 }
 const p=geo.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+b.slope*p.getX(i));geo.computeVertexNormals();if(!bucket.has(mat))bucket.set(mat,[]);bucket.get(mat).push(geo);};
 if(level===0){
  const n=Math.max(1,Math.ceil(b.length/2)),pitch=b.length/n;
  for(let i=0;i<n;i++){yield;const x=(i+.5)*pitch;
   box(pitch-.012,.14,2.36,x,-.07,0,deck);
   for(const sign of [-1,1]){
    box(pitch-.016,.19,.10,x,-.115,sign*1.15,steel,0x373e43);
    box(pitch*.62,.045,.014,x,-.09,sign*1.207,cyan);
    box(pitch*.19,.012,.068,x+pitch*.35,.008,sign*1.04,steel,0xeeb54f);
   }
  }
 }else box(b.length,.14,2.36,b.length/2,-.07,0,deck);
 if(b.landing&&!level){for(const x of[.25,b.length-.25]){box(.18,.035,2.2,x,.018,0,steel);for(const z of[-.85,.85])box(.055,.025,.055,x,.045,z,steel);}}
 for(const side of [-1,1]){
  const rail=side*1.2, count=Math.ceil(b.length/(level?6:2.5)),bay=b.length/count;
  box(b.length,.22,.15,b.length/2,-.23,side*.94,steel);
  box(b.length,.12,.11,b.length/2,1.05,side*1.27,steel,0x69757b);
  const detailed=!level&&b.length>2.5;
  box(b.length,.096,.095,b.length/2,.55,rail,steel,0x303e45);
  if(detailed){
   // A single thin ribbon per side avoids overlapping front/back glass layers.
   const pane=new T.PlaneGeometry(b.length,.79).toNonIndexed();
   pane.rotateX(side*.11);pane.translate(b.length/2,.61,side*1.22);
   const points=pane.attributes.position;
   for(let i=0;i<points.count;i++)points.setY(i,points.getY(i)+b.slope*points.getX(i));
   pane.computeVertexNormals();if(!bucket.has(glass))bucket.set(glass,[]);bucket.get(glass).push(pane);
  }
  for(let i=0;i<count;i++){
   yield;
   const x=(i+.5)*bay;
   if(detailed)box(bay-.14,.034,.112,x,.55,rail,cyan);
   if(i===0)continue;
   const joint=i*bay;
   box(.13,1.2,.14,joint,.49,side*1.22,steel,0x454f56,side*.11);
   if(b.scaffold&&!b.direct&&!level)box(.09,3.5,.09,joint,-1.7,rail,steel);
   if(!level){
    box(.26,.19,.21,joint,.06,side*1.17,steel,0x667077);
    box(.22,.15,.18,joint,1.05,side*1.27,steel,0x829099);
    box(.042,.19,.16,joint,.52,side*1.21,cyan,0xffba6e,side*.11);
   }
  }
 }
 for(const [mat,geos] of bucket){yield;const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.receiveShadow=true;mesh.castShadow=!level&&mat!==cyan&&mat!==glass;g.add(mesh);geos.forEach(o=>o.dispose());}lod.addLevel(g,level?180:0,.18);}
 group.add(lod);return lod;}
 group.userData.update=(pos,mode='default')=>{
  if(performance.now()>next){next=performance.now()+300;const candidates=[];for(const b of records){if(b.disabled)continue;const dx=(b.start.x+b.end.x)/2-pos.x,dz=(b.start.z+b.end.z)/2-pos.z;if(Math.abs(dx)>600||Math.abs(dz)>600)continue;const d=Math.hypot(dx,(b.start.y+b.end.y)/2-pos.y,dz);if(d<600)candidates.push({b,d});}selected=candidates.sort((a,b)=>a.d-b.d).slice(0,mode==='low'?48:mode==='max'?160:96).map(p=>p.b);const keep=new Set(selected);for(const [b,lod] of active)if(!keep.has(b)){group.remove(lod);lod.traverse(o=>o.geometry?.dispose());active.delete(b);}}
  if(!buildJob){const b=selected.find(b=>!active.has(b));if(b)buildJob={b,iterator:build(b)};}
  if(buildJob){const result=advanceFrameWork(buildJob.iterator,1,64);if(result.done){active.set(buildJob.b,result.value);buildJob=null;}}
 };
 walkwayRevision++;return group;
}

export function rooftopLedgeSections(edge,y){const found=new Set();for(let x=Math.floor((Math.min(edge.a[0],edge.c[0])-2)/60);x<=Math.floor((Math.max(edge.a[0],edge.c[0])+2)/60);x++)for(let z=Math.floor((Math.min(edge.a[1],edge.c[1])-2)/60);z<=Math.floor((Math.max(edge.a[1],edge.c[1])+2)/60);z++)for(const b of cells.get(x+','+z)||[])found.add(b);return roofEdgeSections(edge,y,found);}
