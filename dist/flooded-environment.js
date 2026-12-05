import {isLesTenement,referenceRoofAnchor,referenceRoofTank} from './les-tenements.js';
import {buildRooftopAntenna} from './rooftop-antenna.js';
import {roofVentVapor, exhaustPuffs} from './roof-vent-vapor.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {neighborhoodAt} from './neighborhoods.js';
import {facadeEdges,architecture} from './facade-layout.js';
const chunks=[],collisionCells=new Map(),templates=new Map();let materials;
const dummy=new T.Object3D(),matrix=new T.Matrix4(),up=new T.Vector3(0,1,0);
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
function palette(){if(materials)return materials;const random=rng(991),c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#b0aaa0';ctx.fillRect(0,0,256,256);for(let i=0;i<2400;i++){ctx.fillStyle=i%3?'rgba(43,31,19,.13)':'rgba(244,224,187,.16)';ctx.fillRect(random()*256,random()*256,1+random()*2,1+random()*8);}for(let i=0;i<65;i++){ctx.fillStyle='rgba(54,36,22,.16)';ctx.fillRect(random()*256,random()*256,1,12+random()*45);}const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
 const make=(color,roughness=.8,metalness=0)=>new T.MeshStandardMaterial({color,map,bumpMap:map,bumpScale:.025,roughness,metalness});materials={vapor:roofVentVapor(),wood:make(0x8b7657),steel:make(0x636d6b,.55,.7),rust:make(0x81543e,.9,.3),green:make(0x284e41),hull:make(0xb8b6a6),rubber:make(0x252b2b),algae:make(0x32453a),tarp:make(0x686d59),soil:make(0x3a3727),leaf:make(0x5d7149),solar:make(0x213e56,.29,.45),white:make(0xd0cbc0),red:new T.MeshStandardMaterial({color:0xc63121,emissive:0xc51808,emissiveIntensity:1.8}),lamp:new T.MeshStandardMaterial({color:0xc0d7af,emissive:0x58885a,emissiveIntensity:0})};return materials;}
function sign(text){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#172824';x.fillRect(0,0,512,128);x.fillStyle='#e2e3d5';x.font='bold 34px Arial';x.fillText(text,18,57);x.font='20px Arial';x.fillText('ENTRANCE CLOSED · FLOOD ZONE',18,100);const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;return new T.MeshStandardMaterial({map,roughness:.8});}
// Each template is merged by material; copies are instanced per spatial chunk.
function template(kind,level){const key=kind+level;if(templates.has(key))return templates.get(key);const m=palette(),parts=new Map(),detail=level===0;const add=(g,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(1,1,1);dummy.updateMatrix();g.applyMatrix4(dummy.matrix);if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(g.index?g.toNonIndexed():g);};
 const box=(mat,w,h,d,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(w,h,d,detail?2:1),m[mat],x,y,z,rx,ry,rz);
 const cyl=(mat,r,h,x=0,y=0,z=0)=>add(new T.CylinderGeometry(r,r,h,level===2?8:20),m[mat],x,y,z);
 const ring=(mat,r,t,x,y,z,rx=Math.PI/2)=>add(new T.TorusGeometry(r,t,detail?6:4,level===2?10:24),m[mat],x,y,z,rx);
 const rod=(mat,a,b,r=.035)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),delta=q.clone().sub(p),g=new T.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.normalize()));p.add(q).multiplyScalar(.5);add(g,m[mat],p.x,p.y,p.z);};
 if(kind==='tank'){
  for(const x of[-1.1,1.1])for(const z of[-1.1,1.1]){box('steel',.12,2.3,.12,x,1.15,z);if(level<2)rod('rust',[x,0,z],[-x,2,z],.045);}cyl('wood',1.55,3,0,3.7);add(new T.ConeGeometry(1.68,.7,20),m.steel,0,5.55,0);for(const y of[2.3,3.2,4.2,5.1])ring('steel',1.57,.04,0,y,0);if(detail){for(let i=0;i<32;i++){const a=i*Math.PI/16;box('rust',.018,2.96,.025,Math.sin(a)*1.554,3.7,Math.cos(a)*1.554,0,a);}for(const x of[-.24,.24])rod('steel',[x,.1,1.75],[x,5.7,1.75]);for(let y=.2;y<5.7;y+=.3)rod('steel',[-.24,y,1.75],[.24,y,1.75]);}cyl('rust',.09,3.3,1.2,1.65,.4);
 if(level<2){cyl('steel',.22,.12,0,5.9,0);for(const x of[-1.1,1.1])for(const z of[-1.1,1.1]){box('steel',.42,.08,.42,x,.04,z);rod('steel',[x,.2,z],[-x,2.1,z],.04);}for(const y of[.45,1.6,2.9])ring('steel',.13,.027,1.2,y,.4);rod('rust',[1.2,.4,.4],[.3,.4,.4],.09);ring('rust',.17,.025,.35,.6,.4,0);}
 if(detail){for(const y of[2.3,3.2,4.2,5.1])for(let j=0;j<8;j++){const a=j*Math.PI/4;box('steel',.075,.11,.06,Math.sin(a)*1.59,y,Math.cos(a)*1.59,0,a);}for(let j=0;j<12;j++){const a=j*Math.PI/6;rod('steel',[0,5.9,0],[Math.sin(a)*1.66,5.21,Math.cos(a)*1.66],.014);}}
 }else if(kind==='hvac'){
  // Sheet-metal cabinet on a sealed roof curb. All details share chunk batches.
  box('rubber',3.5,.16,2.2,0,.12);box('steel',3.8,1.7,2.5,0,1.05);
  box('steel',3.86,.07,2.56,0,1.92);
  for(const x of[-.95,.95]){
   cyl('rubber',.70,.09,x,1.99);ring('steel',.72,.035,x,2.08,0);
   if(level<2){
    // Guard clears the animated rotor below it, avoiding intersecting blades.
    for(const r of[.24,.40,.55,.67])ring('steel',r,.012,x,2.18,0);
    for(let i=0;i<8;i++){const a=i*Math.PI/4;rod('steel',[x,2.18,0],[x+Math.sin(a)*.70,2.18,Math.cos(a)*.70],.012);}
    for(const z of[-.69,.69])rod('steel',[x,2.03,z],[x,2.18,z],.018);
   }
  }
  if(level<2){
   // Recessed dark condenser coils with pitched intake louvers on both sides.
   for(const side of[-1,1]){
    box('rubber',3.48,1.23,.025,0,1.02,side*1.263);
    for(let y=.49;y<1.62;y+=detail?.115:.23)box('steel',3.48,.048,.095,0,y,side*1.29,side*.28);
    for(const x of[-1.76,0,1.76])box('steel',.045,1.32,.09,x,1.02,side*1.29);
    box('steel',3.57,.06,.11,0,.36,side*1.27);
   }
   // Access doors, folded seams, handles and rain-shedding top lips.
   for(const side of[-1,1]){
    box('rubber',.018,1.37,2.16,side*1.909,1.05,0);
    box('steel',.026,1.29,2.08,side*1.926,1.05,0);
    box('rubber',.035,.80,.018,side*1.944,1.10,.35);
    box('rubber',.045,.20,.07,side*1.95,1.15,.48);
    box('white',.012,.13,.29,side*1.95,1.55,-.65);
   }
   for(const x of[-1.5,1.5])box('steel',.18,.12,2.3,x,.25,0);
  }
  if(level<2){
   // Capped discharge with a flashing collar, spun elbow and outdoor isolator.
   cyl('steel',.21,.055,1.54,1.99,-.86);cyl('rust',.13,.39,1.54,2.20,-.86);
   cyl('rubber',.115,.018,1.54,2.405,-.86);ring('steel',.137,.013,1.54,2.41,-.86);
   for(const puff of exhaustPuffs())add(puff,m.vapor,1.54,2.42,-.86);
  }
  if(detail){
   for(const side of[-1,1])for(const z of[-.92,.92])for(const y of[.47,1.63])add(new T.SphereGeometry(.024,6,4),m.steel,side*1.95,y,z);
   box('steel',.36,.48,.12,-1.43,1.13,1.38);box('rubber',.27,.34,.026,-1.43,1.13,1.456);
   box('rust',.048,.15,.036,-1.34,1.11,1.48);
   rod('steel',[-1.45,.90,1.38],[-1.45,.44,1.38],.032);
   rod('steel',[-1.45,.44,1.38],[-.87,.44,1.38],.032);
   add(new T.TorusGeometry(.10,.038,6,10,Math.PI/2),m.steel,-.87,.54,1.38);
   // Weathered refrigerant line and insulated return stay inside the roof footprint.
   rod('rust',[-1.5,.32,-1.15],[.65,.32,-1.15],.037);
   rod('rust',[.65,.32,-1.15],[.65,.75,-1.15],.037);
   rod('rubber',[-1.5,.33,1.1],[.7,.33,1.1],.065);
   for(const x of[-1.4,-.3,.6])box('steel',.045,.15,.18,x,.32,1.1);
   for(const side of[-1,1])for(let x=-1.5;x<1.6;x+=.24)box('rubber',.012,.99,.012,x,1.03,side*1.28);
  }
 }else if(kind==='fan'){
  // Pitched six-blade impeller rather than a flat rotating cross.
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute([.09,0,-.025,.23,.028,-.087,.60,.022,-.066,.56,-.019,.085,.24,-.020,.049],3));
   g.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.28,0,1,.1,.94,1,.28,.88],2));
   g.setIndex([0,4,1,1,4,3,1,3,2]);g.computeVertexNormals();add(g,m.steel,0,0,0,0,-a);
  }
  cyl('steel',.12,.09);cyl('rubber',.065,.10);
 }else if(kind==='relay'){
  buildRooftopAntenna({add,box,cyl,ring,rod,m,level});
 }else if(kind==='shelter'||kind==='les-shelter'){
  for(const x of[-1.6,1.6])for(const z of[-1.4,1.4])box('wood',.12,2.3,.12,x,1.15,z);box('tarp',3.5,.07,3.1,0,2.4,0,0,0,.10);box('rust',3.2,1.9,.06,0,1,-1.4);box('wood',.06,1.9,2.8,-1.6,1,0);box('solar',1.3,.06,.9,.6,2.7,-.4,0,0,.10);if(detail)for(let i=0;i<5;i++)box('steel',.016,.015,.86,.05+i*.26,2.79,-.4);for(const z of[-.7,.6]){box('wood',1.1,.4,.8,2.4,.25,z);box('soil',1,.05,.7,2.4,.47,z);for(let i=0;i<5;i++)add(new T.ConeGeometry(.15,.45,5),m.leaf,2.0+i*.18,.7,z);}cyl('green',.35,.9,-2,.5,.3);box('wood',.8,.7,.7,.6,.35,.5);

  if(kind==='les-shelter'){
   m.lesLamp??=new T.MeshStandardMaterial({color:0xd5a564,emissive:0xe3a04c,emissiveIntensity:.7,roughness:.65});
   add(new T.BoxGeometry(.025,.62,.45),m.lesLamp,1.643,1.45,-.3);
   for(const x of[-1.25,0,1.25])add(new T.SphereGeometry(.055,6,4),m.lesLamp,x,2.08,1.52);
   // Fit the established shelter collider and roof reservation. Reclaimed timber
   // walls, corrugated roof, framed windows and a small front canopy.
   for(let i=0;i<15;i++){
    const x=-1.48+i*.21;box(i%3?'wood':'rust',.19,2.05,.065,x,1.06,-1.45);
    if(Math.abs(x)>.55)box('wood',.19,2.05,.065,x,1.06,1.32);
   }
   for(let i=0;i<13;i++)box(i%4?'wood':'rust',.07,2.05,.20,1.58,1.06,-1.3+i*.21);
   for(const x of[-.58,.58])box('green',.09,2.12,.13,x,1.06,1.38);
   box('green',1.25,.12,.13,0,2.12,1.38);
   box('rubber',.65,.85,.04,1.63,1.45,-.3,0,Math.PI/2);
   for(const z of[-.68,.08])box('wood',.10,1.02,.09,1.66,1.45,z);
   for(const y of[.96,1.45,1.96])box('wood',.10,.06,.80,1.66,y,-.3);
   for(let i=0;i<18;i++)box(i%4?'steel':'rust',.09,.045,3.08,-1.65+i*.19,2.44+Math.sin(.10)*(-1.65+i*.19),0);
   if(level<2){
    for(const x of[-1.55,1.55])rod('rust',[x,0,1.65],[x,2.15,1.65],.035);
    box('tarp',3.3,.045,.40,0,2.2,1.48,0,0,.04);
    for(let i=0;i<9;i++)box('wood',.34,.045,.35,-1.4+i*.35,.08,1.47);
    cyl('steel',.12,.65,-.85,2.65,-.7);add(new T.ConeGeometry(.21,.10,8),m.rust,-.85,3,-.7);
    box('wood',.55,.42,.5,-.85,.27,.55);box('rust',.4,.3,.38,.85,.21,.55);
   }
  }
 }else if(kind==='subway'){
  for(const x of[-1.05,1.05]){for(const z of[-2,2])cyl('green',.065,3.5,x,-.55,z);for(const y of[-.5,.3])rod('green',[x,y,-2],[x,y,2],.05);if(level<2)for(let z=-2;z<=2;z+=.3)cyl('green',.02,1.1,x,-.25,z);cyl('green',.1,2.5,x,-.15,-2);add(new T.SphereGeometry(.24,12,8),m.lamp,x,1.25,-2);}box('green',2.3,.65,.12,0,.63,-2);if(level<2){m.subway??=sign('Subway');add(new T.PlaneGeometry(2.1,.55),m.subway,0,.63,-2.067,0,Math.PI);}// Cast-iron post collars, masonry stairwell cheeks and white/green globe assemblies.
  for(const x of[-1.05,1.05]){
   box('hull',.24,.7,4.4,x,-.95,0);box('algae',.25,.20,4.4,x,-.66,0);
   for(const z of[-2,2]){cyl('green',.12,.18,x,.39,z);cyl('green',.11,.22,x,-.74,z);add(new T.SphereGeometry(.095,8,6),m.green,x,.55,z);}
   // A white lower hemisphere beneath the familiar green entrance globe.
   add(new T.SphereGeometry(.245,12,8,0,Math.PI*2,Math.PI/2,Math.PI/2),m.white,x,1.25,-2);cyl('green',.25,.045,x,1.25,-2);cyl('green',.13,.1,x,.99,-2);
   if(detail){for(let z=-1.8;z<1.9;z+=.3){box('green',.065,.065,.065,x,.29,z);box('green',.065,.065,.065,x,-.5,z);}for(const z of[-1.9,1.9])box('steel',.08,.035,.08,x,-.57,z);}
   if(level<2)rod('steel',[x*.78,-1.0,-1.6],[x*.78,-2.0,1.6],.032);
  }
  box('green',2.4,.06,.2,0,.99,-2);box('green',2.4,.06,.2,0,.27,-2);
  // Duplicate sign on the reverse face, so either approach reads correctly.
  if(level<2)add(new T.PlaneGeometry(2.1,.55),m.subway,0,.63,-1.933);
  box('algae',2.5,.25,4.5,0,-1.2);for(let i=0;i<5;i++)box('steel',2,.17,.4,0,-1.3-i*.18,-1.5+i*.4);
 }else if(kind==='pallet'){
  for(const x of[-.5,0,.5])box('wood',.12,.14,1.15,x,-.05);for(let i=0;i<6;i++)box('wood',1.25,.075,.14,0,.06,-.5+i*.20);if(detail)for(const x of[-.5,.5])for(const z of[-.5,.5])cyl('steel',.016,.008,x,.102,z);
 }else if(kind==='drum'){
  cyl('rust',.3,.85,0,-.17);for(const y of[-.55,-.15,.23])ring('steel',.305,.023,0,y,0);cyl('steel',.045,.018,.12,.265,.1);ring('algae',.3,.025,0,-.1,0);
 }else if(kind==='tire'){ring('rubber',.36,.13,0,-.035,0);if(detail)for(let i=0;i<20;i++){const a=i*Math.PI/10;box('rubber',.07,.15,.03,Math.sin(a)*.475,-.035,Math.cos(a)*.475,0,a);}
 }else if(kind==='wreck'){
  // Inverted curved hull, tapered bow and hollow underside, rather than a solid box boat.
  const shape=new T.Shape();shape.moveTo(-1,-2.2);shape.lineTo(1,-2.2);shape.quadraticCurveTo(1.2,.8,0,2.7);shape.quadraticCurveTo(-1.2,.8,-1,-2.2);const g=new T.ExtrudeGeometry(shape,{depth:.5,bevelEnabled:true,bevelThickness:.12,bevelSize:.15,bevelSegments:2,steps:1});g.rotateX(Math.PI/2);add(g,m.hull,0,.2,0);box('algae',.17,.16,4.1,0,.26,0);for(const x of[-.8,.8])rod('rust',[x,-.2,-1.9],[x*.5,-.2,1.6],.05);box('steel',.45,.65,.45,0,-.1,-2.25);
 }else if(kind==='sensor'){
  cyl('green',.62,.5,0,-.2);ring('rubber',.64,.09,0,-.05,0);cyl('steel',.065,1.5,0,.75);box('solar',.9,.05,.55,0,.85,.1,.25);box('white',.28,.25,.5,0,1.55);cyl('steel',.018,.7,.2,1.7);add(new T.SphereGeometry(.065,8,6),m.red,0,1.76,0);box('rubber',.13,.13,.03,0,1.55,.265);
 }
 if((kind==='hvac'||kind==='relay')&&detail&&!m.galvanized){
  const loader=new T.TextureLoader(),map=loader.load('./assets/roofs/galvanized.webp');
  const response=loader.load('./assets/roofs/galvanized-response.webp');
  map.colorSpace=T.SRGBColorSpace;
  m.galvanized=new T.MeshStandardMaterial({map,roughnessMap:response,metalnessMap:response,metalness:1,roughness:1,bumpMap:map,bumpScale:.003});
 }
 const result=[];for(const[mat,geos]of parts){result.push({geometry:mergeGeometries(geos,false),material:(kind==='hvac'||kind==='relay')&&detail&&mat===m.steel?m.galvanized:mat});geos.forEach(g=>g.dispose());}templates.set(key,result);return result;
}
const reserved=(x,z,r)=>x>-215-r&&x<215+r&&z>-555-r&&z<115+r;
function addCollider(p){const r=p.radius;for(let x=Math.floor((p.x-r)/80);x<=Math.floor((p.x+r)/80);x++)for(let z=Math.floor((p.z-r)/80);z<=Math.floor((p.z+r)/80);z++){const key=x+','+z;if(!collisionCells.has(key))collisionCells.set(key,[]);collisionCells.get(key).push(p);}}
export function environmentBlocked(x,z,r=1){for(let a=Math.floor((x-r)/80);a<=Math.floor((x+r)/80);a++)for(let b=Math.floor((z-r)/80);b<=Math.floor((z+r)/80);b++)for(const p of collisionCells.get(a+','+b)||[])if(p.roof===undefined&&Math.hypot(x-p.x,z-p.z)<r+p.radius)return true;return false;}
function propTop(p,x,z){const dx=x-p.x,dz=z-p.z,co=Math.cos(p.angle||0),si=Math.sin(p.angle||0),lx=dx*co-dz*si,lz=dx*si+dz*co;if(p.kind==='hvac'&&Math.abs(lx)<1.9&&Math.abs(lz)<1.25)return p.roof+(Math.hypot(Math.abs(lx)-.95,lz)<.72?2.06:1.9);if(p.kind==='tank'&&Math.hypot(dx,dz)<1.68)return p.roof+5.9-.7*Math.hypot(dx,dz)/1.68;if(p.kind==='shelter'&&Math.abs(lx)<1.75&&Math.abs(lz)<1.55)return p.roof+2.435+Math.sin(.1)*lx;return null;}
export function environmentRoofSurface(x,z,ceiling){let y=null;for(const p of collisionCells.get(Math.floor(x/80)+','+Math.floor(z/80))||[]){if(p.roof===undefined)continue;const top=propTop(p,x,z);if(top!==null&&top<=ceiling&&(y===null||top>y))y=top;}return y;}
export function environmentRoofBlocked(x,z,r,y,height=1.75){for(let a=Math.floor((x-r)/80);a<=Math.floor((x+r)/80);a++)for(let b=Math.floor((z-r)/80);b<=Math.floor((z+r)/80);b++)for(const p of collisionCells.get(a+','+b)||[])if(p.roof!==undefined&&(propTop(p,x,z)===null||y<propTop(p,x,z)-.06)&&y<p.roof+p.height&&y+height>p.roof&&Math.hypot(x-p.x,z-p.z)<r+p.radius)return true;return false;}
// Loot reserves the full prop silhouette, including attachments and overhead parts.
// Unlike character collision this never treats a prop's walkable top as empty space.
export function environmentRoofOccupied(x,z,r,y,height=1.8){
 const reach=r+3.5;
 for(let a=Math.floor((x-reach)/80);a<=Math.floor((x+reach)/80);a++)for(let b=Math.floor((z-reach)/80);b<=Math.floor((z+reach)/80);b++)for(const p of collisionCells.get(a+','+b)||[]){
  const radius={tank:1.85,hvac:3.2,shelter:3.5,relay:2}[p.kind];
  if(p.roof!==undefined&&radius&&y<p.roof+p.height&&y+height>p.roof&&Math.hypot(x-p.x,z-p.z)<r+radius)return true;
 }return false;
}
export function planEnvironment(scene,list,nearby,inside,landmarks){const objects=[],first=list[0],cx=Math.floor(first.x/320)*320+160,cz=Math.floor(first.z/320)*320+160,random=rng((Math.round(cx*193)^Math.round(cz*97))>>>0);const free=(x,z,r)=>!reserved(x,z,r)&&!landmarks.some(l=>Math.hypot(x-l.x,z-l.z)<75+r)&&!nearby(x,z,r+8).some(b=>inside(b,x,z,r))&&!objects.some(p=>p.floating&&Math.hypot(x-p.x,z-p.z)<r+3);
 let rooftopCount=0;for(const source of list){const b=referenceRoofAnchor(source,inside);const arch=architecture(b),roof=b.h-4,roofOutline=b.tiers?.length>1?{...b,p:b.tiers.at(-1).p}:b,roofFits=!b.lesReplacement&&roof>8&&[-4,0,4].every(dx=>[-4,0,4].every(dz=>inside(roofOutline,b.x+dx,b.z+dz)))&&!nearby(b.x,b.z,8).some(o=>o!==b&&o.h>b.h&&inside(o,b.x,b.z,5));if(roofFits&&!b.bridgeAnchor&&rooftopCount<16&&(b.referenceLes||random()<.68)&&!landmarks.some(l=>Math.hypot(b.x-l.x,b.z-l.z)<80)){const neighborhood=neighborhoodAt(b.x,b.z);let kind=arch.style==='housing'?'hvac':arch.style==='loft'?'tank':/Lower East Side|East Village|Chinatown/.test(neighborhood)?'shelter':/Financial District/.test(neighborhood)?'relay':arch.style==='tenement'||arch.style==='brownstone'?'tank':b.h>70?'relay':'hvac';if(kind==='relay'&&random()<.65)kind='hvac';if(kind==='shelter'&&!isLesTenement(b)&&random()<.55)kind='tank';if(isLesTenement(b))kind='shelter';if(kind==='hvac'&&arch.style!=='housing'&&random()<.25)kind='tank';rooftopCount++;const angle=random()*6.28;addCollider({kind,angle,x:b.x,z:b.z,radius:kind==='tank'?1.6:kind==='hvac'?2.3:kind==='shelter'?2.6:.85,roof,height:kind==='tank'?5.9:kind==='relay'?5:2.8});source.environmentRoof=b.environmentRoof=true;objects.push({kind:kind==='shelter'&&isLesTenement(b)?'les-shelter':kind,x:b.x,z:b.z,y:roof,angle,floating:false});if(kind==='hvac')for(const side of[-.95,.95])objects.push({kind:'fan',x:b.x+Math.cos(angle)*side,z:b.z-Math.sin(angle)*side,y:roof+2.07,angle,floating:false});}
 if(source.referenceLes&&source.environmentRoof){const tank=referenceRoofTank(source,inside,b);if(tank){addCollider({kind:'tank',...tank,roof,angle:0,radius:1.85,height:5.9});objects.push({kind:'tank',...tank,y:roof,angle:0,floating:false});}}
 if(objects.filter(p=>p.floating||p.kind==='subway').length>=18||random()>.15)continue;for(const e of facadeEdges(b)){if(e.length<15||e.length>70)continue;const x=(e.a[0]+e.c[0])/2+e.nx*5,z=(e.a[1]+e.c[1])/2+e.nz*5;if(!free(x,z,3))continue;const kind=random()<.24?'subway':random()<.15?'sensor':random()<.22?'wreck':'pallet',floating=kind!=='subway';const p={kind,x,z,y:0,angle:e.rotation,phase:random()*6.28,floating,radius:kind==='subway'||kind==='wreck'?2.7:.7};objects.push(p);if(kind==='subway'||kind==='wreck'||kind==='sensor')addCollider(p);if(kind==='pallet')for(let j=0;j<2;j++){const dx=x+e.dx/e.length*(j?4:-4),dz=z+e.dz/e.length*(j?4:-4);if(free(dx,dz,.6))objects.push({kind:j?'drum':'tire',x:dx,z:dz,y:0,angle:random()*6.28,phase:random()*6.28,floating:true});}break;}}
 const chunk={scene,cx,cz,objects,group:null,batches:[],lastLevel:-1,lastTime:0};chunks.push(chunk);return chunk;
}
function build(chunk,level){if(chunk.group){chunk.scene.remove(chunk.group);for(const b of chunk.batches)b.mesh.dispose();}const group=new T.Group();group.name='flooded-environment-chunk';const buckets=new Map();for(const p of chunk.objects){if(level===2&&p.kind==='fan')continue;if(level===2&&p.floating&&p.kind!=='wreck'&&p.kind!=='sensor')continue;if(!buckets.has(p.kind))buckets.set(p.kind,[]);buckets.get(p.kind).push(p);}chunk.batches=[];for(const[kind,items]of buckets)for(const part of template(kind,level)){const mesh=new T.InstancedMesh(part.geometry,part.material,items.length);mesh.castShadow=!part.material.transparent&&level===0;mesh.receiveShadow=true;const dynamic=items.some(p=>p.floating||p.kind==='fan');mesh.instanceMatrix.setUsage(dynamic?T.DynamicDrawUsage:T.StaticDrawUsage);group.add(mesh);chunk.batches.push({mesh,items,dynamic,initialized:false});}chunk.group=group;chunk.lastLevel=level;chunk.scene.add(group);}
export function updateEnvironment(pos,time,dt,wave,quality='high'){
 if(materials)materials.vapor.uniforms.clock.value=time;
 if(materials)materials.red.emissiveIntensity=(time%1.4<.18)?2.5:.15;let built=false;const radius=quality==='low'?300:560;
 for(const c of chunks){const distance=Math.hypot(pos.x-c.cx,pos.z-c.cz);if(distance>radius+260){if(c.group){c.group.visible=false;if(distance>1400){c.scene.remove(c.group);for(const b of c.batches)b.mesh.dispose();c.group=null;c.batches=[];}}continue;}let level=distance<100?0:distance<300?1:2;if(c.lastLevel===0&&distance<125)level=0;if(c.lastLevel===1&&distance>80&&distance<340)level=1;if(c.lastLevel===2&&distance>270)level=2;if((!c.group||c.lastLevel!==level)&&!built){build(c,level);built=true;c.lastTime=-100;}if(!c.group)continue;c.group.visible=true;if(time-c.lastTime<(distance>300?.3:distance>100?.1:0))continue;const elapsed=Math.min(.35,Math.max(0,time-c.lastTime));c.lastTime=time;
 for(const batch of c.batches){if(batch.initialized&&!batch.dynamic)continue;batch.items.forEach((p,i)=>{let y=p.y,pitch=0,roll=0;if(p.floating&&p.updatedAt!==time){p.updatedAt=time;const size=p.kind==='wreck'?2:.55,co=Math.cos(p.angle),si=Math.sin(p.angle),front=wave(p.x+si*size,p.z+co*size,time),back=wave(p.x-si*size,p.z-co*size,time),left=wave(p.x-co*size,p.z+si*size,time),right=wave(p.x+co*size,p.z-si*size,time),blend=1-Math.exp(-elapsed*3);if(p.yWave===undefined){p.yWave=(front+back)/2;p.pitch=0;p.roll=0;}p.yWave+=((front+back+left+right)/4-p.yWave)*blend;p.pitch+=(-Math.atan2(front-back,2*size)-p.pitch)*blend;p.roll+=(Math.atan2(right-left,2*size)-p.roll)*blend;}if(p.floating){y=p.yWave;pitch=p.pitch;roll=p.roll;}dummy.position.set(p.x,y,p.z);dummy.rotation.set(pitch,p.angle+(p.kind==='fan'?time*2.3:0),roll,'YXZ');dummy.scale.set(1,1,1);dummy.updateMatrix();batch.mesh.setMatrixAt(i,dummy.matrix);});batch.initialized=true;batch.mesh.instanceMatrix.needsUpdate=true;if(!batch.mesh.boundingSphere){batch.mesh.computeBoundingSphere();batch.mesh.boundingSphere.radius+=2;}}
 }
}
export function environmentStats(){return {chunks:chunks.length,objects:chunks.reduce((n,c)=>n+c.objects.length,0),types:chunks.flatMap(c=>c.objects).reduce((a,p)=>(a[p.kind]=(a[p.kind]||0)+1,a),{}),activeChunks:chunks.filter(c=>c.group?.visible).length};}

export function setEnvironmentReflectionMode(enabled){for(const c of chunks)if(c.group){if(enabled){c.reflectionVisible=c.group.visible;c.group.visible=false;}else c.group.visible=c.reflectionVisible;}}
