import {createCrownWindowReflections} from './crown-window-reflections.js';
import {addLibertyCargo} from './liberty-cargo.js';
import {crownSunlight} from './crown-sunlight.js';
import {crownMetal,crownUV} from './crown-metals.js';
import {arrivalDockPlatform} from './arrival-dock.js';
import {addDockDetail} from './harbor-platform.js';
import {crownEquipment} from './crown-equipment.js';
import {createCrownPantry} from './crown-pantry.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

const TAU=2*Math.PI, top=19.2, bottom=1.2;
const stepsPerTurn=42, steps=2*stepsPerTurn, turn=TAU/stepsPerTurn;
const rise=(top-bottom)/steps;
const treadHeight=i=>bottom+(steps-i-1)*rise;
const hatchHeight=2.85, hatchRadius=3.35;
const hatchHalfWidth=hatchRadius*Math.sin(TAU/24);
function inHatch(x,y,z,radius=.36,height=1.75){
 return Math.abs(x)+radius<hatchHalfWidth && z>=2.5 && z<=4.5 &&
        y>=bottom-.24 && y+height<=bottom+hatchHeight;
}
const point=(r,a,y)=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a));
const material=(color,roughness,metalness)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});
// Inner face of the copper shell, including the projecting iron ribs and
// the chord between adjacent panels. Heights are relative to the crown deck.
const crownProfile=[[0,4.56],[2.36,4.02],[2.65,3.81],[3.25,2.60],[3.55,.08]];
const panelInset=Math.cos(Math.PI/48),ribRadius=.10;
function crownClearRadius(y){
 const h=Math.max(0,y-top);
 for(let i=1;i<crownProfile.length;i++){
  const [lo,a]=crownProfile[i-1],[hi,b]=crownProfile[i];
  if(h<=hi){
   const panel=a+(b-a)*(h-lo)/(hi-lo);
   const diagonal=h<2.36?Infinity:4.02-(4.02-.09)*(h-2.36)/1.20;
   return Math.min(panel,diagonal)*panelInset-ribRadius;
  }
 }
 return 0;
}
function crownHeadroom(radius){
 const reach=(radius+ribRadius)/panelInset;
 for(let i=1;i<crownProfile.length;i++){
  const [lo,a]=crownProfile[i-1],[hi,b]=crownProfile[i];
  if(reach>=b){
   const panel=lo+(hi-lo)*Math.max(0,(a-reach)/(a-b));
   const diagonal=2.36+1.20*Math.max(0,(4.02-reach)/(4.02-.09));
   return top+Math.min(panel,diagonal);
  }
 }
 return top+3.55;
}
export function crownFloor(x,z,ceiling){
 const radius=Math.hypot(x,z);
 if(ceiling>=bottom&&ceiling<bottom+1&&Math.abs(x)<.9&&z>=2&&z<=4.5)return bottom;
 if(radius>4.7)return null;
 if(radius>=2.45&&ceiling>=top)return top;
 if(radius>=.82&&radius<=2.54){
  const angle=(Math.atan2(x,z)+TAU)%TAU;
  for(let i=Math.floor(angle/turn);i<steps;i+=stepsPerTurn){
   const y=treadHeight(i);
   if(y<=ceiling+.0001)return y;
  }
 }
 return ceiling>=bottom&&radius<=3.3&&(radius<=2.6||(Math.abs(x)<.875&&z>1.84&&z<3.26))?bottom:null;
}
export function createLibertyInterior(scene,site,berth){
 const room=new T.Group(),pier=new T.Group(),origin=new T.Vector3(site.x,0,site.z);
 const heading=Math.atan2(berth.x-site.x,berth.z-site.z);
 room.position.copy(origin);pier.position.copy(origin);room.rotation.y=pier.rotation.y=heading;
 scene.add(room,pier);
 const wall=crownMetal('stairwell',1),green=crownMetal('copper',1.75),steel=crownMetal('iron',.65),rust=crownMetal('iron',.65,0xc29779,1,.64),deck=crownMetal('tread',.84),rail=crownMetal('iron',.65,0xfff5e6,.68,1),black=material(0x2c2925,.8,.18);
 const glass=new T.MeshStandardMaterial({color:0xb8c6ac,transparent:true,opacity:.095,depthWrite:false,side:T.DoubleSide,roughness:.26,metalness:.13});
 const lamp=new T.MeshStandardMaterial({color:0xffdc9a,emissive:0xffab42,emissiveIntensity:2.8});
 // Welded compartments share batches; rivets, tread and stamped panels cast real shadows.
 let buckets=new Map();
 function add(g,m,customUV=false){if(g.index){const flat=g.toNonIndexed();g.dispose();g=flat;}if(m.userData.tileWidth){if(!customUV)crownUV(g,m.userData.tileWidth,m===green);}else g.deleteAttribute('uv');if(!buckets.has(m))buckets.set(m,[]);buckets.get(m).push(g);}
 function finish(group){for(const [m,gs] of buckets){const mesh=new T.Mesh(mergeGeometries(gs),m);mesh.castShadow=m!==glass;mesh.receiveShadow=true;group.add(mesh);gs.forEach(g=>g.dispose());}buckets=new Map();}
 function bar(a,b,r,m=rail){const d=b.clone().sub(a),g=new T.CylinderGeometry(r,r,d.length(),8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));const mid=a.clone().lerp(b,.5);add(g.translate(mid.x,mid.y,mid.z),m);}
 function box(x,y,z,w,h,d,m,rotation=0){add(new T.BoxGeometry(w,h,d).rotateY(rotation).translate(x,y,z),m);}
 function face(a,b,c,d,m,treadIndex=null){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...d,...b,...c,...d],3));g.computeVertexNormals();
  if(m===wall){
   // One continuous unwrap from the flooded base to the crown. Keep each
   // triangle on the same side of the angular seam as its first vertex.
   const p=g.attributes.position,uv=new Float32Array(p.count*2);
   const start=Math.atan2(a.x,a.z);
   for(let i=0;i<p.count;i++){
    const delta=Math.atan2(p.getX(i),p.getZ(i))-start;
    uv[i*2]=(start+Math.atan2(Math.sin(delta),Math.cos(delta)))/TAU;
    uv[i*2+1]=(p.getY(i)+2)/(top+2);
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2));
  }
  if(treadIndex!==null){
   // Each wedge is cut from a separate plate with its tread aligned to the nosing.
   const angle=(treadIndex+.5)*turn,s=Math.sin(angle),c=Math.cos(angle);
   const p=g.attributes.position,uv=new Float32Array(p.count*2),size=m.userData.tileWidth;
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    uv[i*2]=(x*s+z*c)/size+(treadIndex*17%23)/23;
    uv[i*2+1]=(x*c-z*s)/size+(treadIndex*7%19)/19;
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2));
  }
  add(g,m,treadIndex!==null||m===wall);}
 const crownRails=[];
 for(let i=0;i<48;i++){
  const a=i*TAU/48,b=(i+1)*TAU/48;
  face(point(2.45,a,top),point(4.7,a,top),point(4.7,b,top),point(2.45,b,top),deck);
  // Inward-leaning observation windows below a corrugated copper vault.
  for(const [r,y,R,Y,m] of [[4.7,top,4.55,top+1,green],[4.06,top+2.36,3.81,top+2.65,green],[3.81,top+2.65,2.6,top+3.25,steel],[2.6,top+3.25,.08,top+3.55,green],[3.35,-2,3.35,top,wall]]){
   if(y<0&&(i===0||i===1||i>=46)){face(point(r,a,bottom+hatchHeight),point(R,a,Y),point(R,b,Y),point(r,b,bottom+hatchHeight),m);continue;}
   face(point(r,a,y),point(R,a,Y),point(R,b,Y),point(r,b,y),m);
  }
  for(const [r,y] of [[4.55,top+1],[4.06,top+2.36],[3.81,top+2.65]])bar(point(r,a,y),point(r,b,y),.046);
  face(point(4.55,a,top+1),point(4.06,a,top+2.36),point(4.06,b,top+2.36),point(4.55,b,top+1),glass);
  bar(point(4.55,a,top+1),point(4.06,a,top+2.36),.052,steel);
  if(i%4===0){
   bar(point(4.56,a,top),point(4.02,a,top+2.36),.095);
   bar(point(4.02,a,top+2.36),point(.09,a,top+3.56),.085);
   for(let j=0;j<6;j++){const p=point(4.46-j*.055,a,top+.19+j*.32);add(new T.IcosahedronGeometry(.048,1).translate(...p),steel);}
  }
  if(i>3&&i<46){crownRails.push([point(2.48,a,top),point(2.48,b,top)]);bar(point(2.48,a,top+.97),point(2.48,b,top+.97),.044);if(i%2===0)bar(point(2.48,a,top),point(2.48,a,top+.97),.027);}
 }
 // Iron armature follows the skin, clear of the 2.54 m outer stair radius.
 for(const bay of [3,9,16,23,31,39,45]){
  const a=bay*TAU/48;
  const upright=point(3.25,a,(top+bottom)/2);
  box(upright.x,upright.y,upright.z,.074,top-bottom,.078,steel,a);
  for(const y of [3.9,9.1,15.8]){
   const pad=point(3.22,a,y);
   box(pad.x,y,pad.z,.24,.37,.053,rust,a);
   for(const offset of [-.12,.12]){
    const head=point(3.18,a,y+offset);
    add(new T.IcosahedronGeometry(.033,0).translate(head.x,head.y,head.z),steel);
   }
  }
 }
 for(let i=0;i<steps;i++){
  const a=i*turn,b=a+turn,y=treadHeight(i);
  face(point(.82,a,y),point(2.54,a,y),point(2.54,b,y),point(.82,b,y),deck,i);
  face(point(.82,a,y),point(2.54,a,y),point(2.54,a,y+rise),point(.82,a,y+rise),rust);
  bar(point(.84,a,y+1.05),point(.84,b,y+1.05-rise),.04);
  if(i%2===0)bar(point(.84,a,y),point(.84,a,y+1.05),.028);
  bar(point(.84,b,y+.015),point(2.54,b,y+.015),.019);
 }
 add(new T.CylinderGeometry(2.6,2.6,.16,48).translate(0,bottom-.08,0),deck);
 box(0,bottom-.08,2.55,1.75,.16,1.42,deck);
 // Service chest beside the crown entrance supports the loose salvage pipe.
 box(-.30,top+.32,3.78,1.14,.64,.44,steel);
 box(-.30,top+.66,3.78,1.18,.04,.48,black);
 const pipeMount=new T.Group();pipeMount.position.set(-.48,top+.731,3.78);room.add(pipeMount);
 const l=crownEquipment({add,bar,top,point,black,steel,rail,lamp});
 const light=new T.PointLight(0xffae64,8,5);light.position.copy(l);room.add(light);
 finish(room);
 const windowReflections=createCrownWindowReflections(scene,room,glass,top);
 const sun=scene.getObjectByName('city-sun');
 const windowLight=sun?crownSunlight(room,top,sun,heading):null;
 const pantry=createCrownPantry(room,top);
 const length=origin.distanceTo(berth)-2;
 // The arrival deck terminates at the original boarding point. Retain the
 // narrow access gangway alongside the rescue tender, clear of both hulls.
 const landing={x:0,z:length-6.4,w:18,d:12.8,height:bottom};
 const joint=length-landing.d;
 const gangway=addDockDetail(pier,0,(joint+2)/2,1.8,joint-2,false,true);
 gangway.position.y=bottom-3;
 const {root:platform,posts}=arrivalDockPlatform(pier,landing);
 const {cases:cargo,updateArcLight}=addLibertyCargo(pier,landing);
 // Water reflection batching consumes the pier's immediate mesh children.
 for(const group of [gangway,platform]){
  for(const part of [...group.children]){part.position.add(group.position);pier.add(part);}
  pier.remove(group);
 }
 pier.updateWorldMatrix(true,true);room.updateWorldMatrix(true,true);
 const reach=length+6;
 const shell=scene.getObjectByName('Statue of Liberty')?.userData.libertyLOD;
 // Fit the door to the outer folds of the robe at the actual pier heading.
 let doorZ=hatchRadius;
 if(shell){
  shell.updateWorldMatrix(true,true);
  const inward=new T.Vector3(-Math.sin(heading),0,-Math.cos(heading));
  const hull=shell.levels?.[0]?.object??shell;
  for(const x of [-.85,0,.85])for(const h of [.15,1.35,2.6]){
   const start=pier.localToWorld(new T.Vector3(x,bottom+h,length));
   const hit=new T.Raycaster(start,inward,0,length-hatchRadius).intersectObject(hull,true)[0];
   if(hit)doorZ=Math.max(doorZ,length-hit.distance);
  }
 }
 doorZ=Math.min(length-2,doorZ+.12);
 const hatch=new T.Group();hatch.name='Liberty exterior waterline hatch';
 const lip=material(0x54695e,.65,.52),seal=material(0x252b2b,.86,.12);
 box(0,bottom+1.36,doorZ-.48,2.14,2.78,1.02,lip);
 box(0,bottom+1.33,doorZ+.05,1.92,2.66,.10,seal);
 box(0,bottom+1.33,doorZ+.12,1.78,2.54,.09,steel);
 for(const x of [-.83,.83])for(const y of [.49,2.16])box(x,bottom+y,doorZ+.18,.15,.19,.10,rail);
 box(0,bottom+2.07,doorZ+.18,.61,.17,.05,black);
 box(0,bottom+2.07,doorZ+.21,.44,.065,.016,lamp);
 const wheelZ=doorZ+.26;
 add(new T.TorusGeometry(.24,.025,8,32).translate(.27,bottom+1.22,wheelZ),rail);
 for(let i=0;i<3;i++){
  const angle=i*TAU/3;
  bar(new T.Vector3(.27,bottom+1.22,wheelZ),new T.Vector3(.27+.23*Math.cos(angle),bottom+1.22+.23*Math.sin(angle),wheelZ),.014,rail);
 }
 finish(hatch);pier.add(hatch);
 const local=p=>p.clone().sub(origin).applyAxisAngle(new T.Vector3(0,1,0),-heading);
 const world=(x,y,z)=>room.localToWorld(new T.Vector3(x,y,z));
 let inside=false;
 function setInside(value){inside=value;room.visible=value;hatch.visible=!value;if(shell)shell.visible=!value;}
 setInside(false);
 return {updateReflections(renderer,camera,player,time,mode){windowReflections.update(renderer,camera,player,time,mode,inside);},pipeMount,pier,paperDeck:landing,residentPosition:world(-2.6,bottom,landing.z+1.4),setSunlight(transmission,time=0){updateArcLight(time);if(windowLight){windowLight.light.value=transmission;windowLight.time.value=time;}},get inside(){return inside;},heading,supplyNear(p){return inside?pantry.nearest(local(p)):null;},useSupply(item,p){return inside&&item===pantry.nearest(local(p))&&pantry.use(item);},near(x,z){return Math.abs(x-origin.x)<reach&&Math.abs(z-origin.z)<reach;},reset(){pantry.reset();setInside(true);return world(-1.4,top,3.15);},exit(){setInside(false);return world(0,bottom,doorZ+1.15);},outsideHatch(p){if(inside||!this.near(p.x,p.z))return false;const q=local(p);return Math.abs(q.x)<.92&&Math.abs(q.y-bottom)<.28&&q.z>=doorZ+.05&&q.z<doorZ+2.1;},
 enter(p){if(!this.outsideHatch(p))return null;setInside(true);return world(0,bottom,2.55);},
 dockPostBlocked(p,r,h){if(inside||!this.near(p.x,p.z)||p.y>=bottom+2||p.y+h<=bottom)return false;const q=local(p);return cargo.some(c=>p.y<bottom+c.h-.015&&Math.abs(q.x-c.x)<c.w/2+r&&Math.abs(q.z-c.z)<c.d/2+r)||(p.y<bottom+.65)&&posts.some(post=>Math.hypot(q.x-post.x,q.z-post.z)<r+.35);},
 hatchBlocked(p,r,h){if(inside||!this.near(p.x,p.z))return false;const q=local(p);return Math.abs(q.x)<1.07+r&&q.y+h>bottom&&q.y<bottom+2.76&&q.z>doorZ-1-r&&q.z<doorZ+.18+r;},
 leave(){setInside(false);},
 floor(x,z,ceiling){const p=local(new T.Vector3(x,0,z));if(inside)return crownFloor(p.x,p.z,ceiling);const dx=Math.abs(p.x),dz=Math.abs(p.z-landing.z);
 for(const c of cargo){const top=bottom+c.h;if(ceiling>=top&&Math.abs(p.x-c.x)<=c.w/2&&Math.abs(p.z-c.z)<=c.d/2)return top;}
 const deck=dx<=9&&dz<=6.4&&dx+dz<=15.4-.78;
 return ceiling>=bottom&&(deck||(dx<.9&&p.z>=2&&p.z<=joint))?bottom:null;},
 blocked(p,from,radius=.36,height=1.75){const q=local(p),r=Math.hypot(q.x,q.z);if(inHatch(q.x,q.y,q.z,radius,height))return false;if(q.y<top+1.014&&q.y+height>top&&Math.abs(r-2.48)<radius+.06){
   for(const [a,b] of crownRails){
    const dx=b.x-a.x,dz=b.z-a.z;
    const t=T.MathUtils.clamp(((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.hypot(q.x-a.x-t*dx,q.z-a.z-t*dz)<radius+.044)return true;
   }
  }
  if(r<.88+radius)return true;
  if(q.y<top-.01&&r+radius>3.14)return true;
  if(q.y+height>=top&&r+radius>crownClearRadius(q.y+height))return true;
  return q.y>bottom+.5&&q.y<top-.4&&r>2.52;},
 ceiling(p){const q=local(p);return crownHeadroom(Math.hypot(q.x,q.z)+.36);},
 crossedHatch(p){if(!inside)return false;const q=local(p);return q.z>=hatchRadius&&inHatch(q.x,q.y,q.z);},
 atHatch(p){return inside&&p.y<bottom+.5&&local(p).z>1.15;},
 atBerth(p){const q=local(p);return !inside&&Math.abs(q.x)<2&&q.z>length-2&&q.z<length+5&&Math.abs(q.y-bottom)<1.8;},
 cameraDistance(p,end){
  const start=local(p),delta=local(end).sub(start),dist=delta.length();
  const count=Math.max(1,Math.ceil(dist/.10)),pad=.13;
  for(let i=1;i<=count;i++){
   const t=i/count,x=start.x+delta.x*t,y=start.y+delta.y*t,z=start.z+delta.z*t,r=Math.hypot(x,z);
   const outer=y<top?3.14:crownClearRadius(y+pad);
   const angle=(Math.atan2(x,z)+TAU)%TAU;
   const atCrownRail=angle>=4*TAU/48&&angle<=46*TAU/48&&Math.abs(r-2.48)<pad+.045&&y>=top-pad&&y<=top+1.02+pad;
   if(r+pad>outer||r<.88+pad||atCrownRail)return dist*(i-1)/count;
  }
  return dist;
 }
 };
}
