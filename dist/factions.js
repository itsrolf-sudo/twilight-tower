import {addDockNeon} from './dock-neon.js';
import {addDroneBeacon} from './drone-beacon.js';
import {addDockDetail} from './dock-detail.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import * as T from './vendor/three.module.js';
import {geo,nearbyBuildings,pointInBuilding} from './manhattan.js';
export const factions=[
 {id:'liberty',name:'SONS OF LIBERTY',tower:'The Tower of Liberty',location:'Fifth Avenue',color:'#e9bf62',lon:-73.9752,lat:40.7611,bonus:'Strength + Health',resources:'Weapons · Ammunition · Fuel · Medicine · Armor',role:'Frontline combat, armored defense and aggressive raids.',shortage:'Food and electricity',identity:'Gold and black military fortification'},
 {id:'gram',name:'GRAM’S TOWER',tower:'Seagram Building',location:'375 Park Avenue',color:'#edaa66',lon:-73.9728,lat:40.7586,bonus:'Creativity + Intelligence',resources:'Power · Archives · Intelligence · Fabrication · The Wake fleet',role:'Hacking, decoys, drone disruption and communications.',shortage:'Military equipment and food',identity:'Bronze modernism and neon amber'},
 {id:'wrench',name:'THE RED WRENCH',tower:'56 Leonard — The Stack',location:'56 Leonard Street',color:'#e47856',lon:-74.0058,lat:40.7184,bonus:'Endurance + Craft',resources:'Food · Freshwater · Sustainable materials · Repairs',role:'Vertical agriculture, crafting, traps and survival equipment.',shortage:'Military defenses and medicine',identity:'Concrete cantilevers and hanging gardens'},
 {id:'enso',name:'THE ENSO',tower:'The Oracle — 590 Madison',location:'590 Madison Avenue',color:'#8bcaff',lon:-73.9725,lat:40.7628,bonus:'Tech + Perception',resources:'AI drones · Surveillance · Neural implants · Computing',role:'SOPHIA, an AI built from harvested human consciousness, directs scanning, tracking and electronic warfare.',shortage:'People, food and raw materials',identity:'Black monoliths and cold blue circular symbols'}
].map(f=>({...f,...geo(f.lon,f.lat)}));
export let factionWaypoint=null;
export function setupFactionUI(){
 const wrap=document.querySelector('.mapwrap'),panel=document.createElement('div');panel.className='faction-map-panel';panel.innerHTML='<div class="eyebrow">FACTION TERRITORIES</div><nav aria-label="Faction locations"></nav><div class="faction-dossier"></div>';wrap.append(panel);
 const dossier=panel.querySelector('.faction-dossier');
 function show(f){panel.style.setProperty('--faction',f.color);panel.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.faction===f.id)));dossier.innerHTML=`<h3>${f.tower}</h3><p>${f.location} · ${f.identity}</p><b>${f.bonus}</b><p>${f.resources}</p><p>${f.role}</p><small>SHORTAGES · ${f.shortage}</small><button class="faction-waypoint">SET WAYPOINT ↗</button><small>Faction profile · bonuses are not yet applied to player stats.</small>`;dossier.querySelector('button').onclick=()=>{factionWaypoint=f;dossier.querySelector('button').textContent='WAYPOINT SET ✓';};}
 for(const f of factions){const button=document.createElement('button');button.dataset.faction=f.id;button.textContent=String(factions.indexOf(f)+1).padStart(2,'0')+' · '+f.name;button.style.color=f.color;button.onclick=()=>show(f);panel.querySelector('nav').append(button);}show(factions[0]);
}
// Distinct faction docking stations and equipment; merged/shared materials keep props cheap.
export function addFactionOutposts(scene,docks,watercraft){
 const black=new T.MeshStandardMaterial({color:0x303439,roughness:.67,metalness:.3}),concrete=new T.MeshStandardMaterial({color:0x9b9a8c,roughness:.9}),green=new T.MeshStandardMaterial({color:0x3c6745,roughness:.9});
 const drones=[];
 for(const [index,f]of factions.entries()){
  const accent=new T.MeshStandardMaterial({color:f.color,emissive:f.color,emissiveIntensity:.12,roughness:.5,metalness:.3});const root=new T.Group();root.position.set(f.x,0,f.z);root.userData.cityChunk=true;scene.add(root);
  const box=(w,h,d,x,y,z,mat=black,parent=root)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
  const cyl=(r,h,x,y,z,mat=black,parent=root)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,h,12),mat);o.position.set(x,y,z);parent.add(o);return o;};
  let dockX=0,dockZ=45;outer:for(const radius of[45,65,85,110])for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){const x=Math.sin(angle)*radius,z=Math.cos(angle)*radius;if(!nearbyBuildings(f.x+x,f.z+z,20).some(b=>pointInBuilding(b,f.x+x,f.z+z,16))){dockX=x;dockZ=z;break outer;}}root.position.x+=dockX;root.position.z+=dockZ-45;const dockWorldX=f.x+dockX,dockWorldZ=f.z+dockZ;dockZ=45;docks.push({x:dockWorldX,z:dockWorldZ,w:22,d:17,faction:f.id});
  for(const x of[-10,10]){cyl(.35,9,x,4,dockZ);box(2,.25,1,x,8.5,dockZ,accent);for(const z of[38,51])cyl(.5,7,x,0,z);}
  // Keep steady, full-detail neon independent of the outpost's distance cutoff.
  addDockNeon(scene,{text:["LIBERTY DOCK","GRAM'S DOCK","RED WRENCH DOCK","ENSO DOCK"][index],position:[dockWorldX,8,dockWorldZ-7],colors:[[0xffcf70,0xffe4b0],[0x36d6c3,0xff5ba7],[0xff6248,0xffb284],[0x67bdff,0xb7e5ff]][index],name:f.id+'-tower-dock-neon',spillLight:false});
  // Outpost uniforms: helmet, vest, shoulder insignia and faction equipment.
  for(const x of[-6,6]){const guard=new T.Group();guard.position.set(x,3,43);root.add(guard);const cloth=new T.MeshStandardMaterial({color:[0x30322a,0x6b5141,0x596342,0x272f3a][index],roughness:.85});box(.48,.65,.28,0,1.15,0,cloth,guard);box(.5,.36,.35,0,1.22,.02,black,guard);box(.21,.75,.23,-.14,.4,0,cloth,guard);box(.21,.75,.23,.14,.4,0,cloth,guard);box(.18,.65,.2,-.34,1.1,0,cloth,guard);box(.18,.65,.2,.34,1.1,0,cloth,guard);cyl(.17,.28,0,1.65,0,black,guard);box(.26,.06,.06,0,1.65,.18,accent,guard);box(.12,.13,.02,.34,1.33,.12,accent,guard);
   box(index===0?.15:.08,.12,index===0?1:.65,.35,1,.4,black,guard);box(.09,.06,.23,.35,1.1,.37,accent,guard);
  }
  // Different workboat silhouettes: armor, solar canopy, repair gantry, scanner arch.
  const vessel=new T.Group();vessel.position.set(dockWorldX+17,0,dockWorldZ+4);scene.add(vessel);box(3.4,.8,6,0,.25,0,black,vessel);box(3.55,.15,6.1,0,.7,0,accent,vessel);box(1.2,.65,1.5,0,1,.6,black,vessel);
  if(index===0){box(3,.8,1.4,0,1,-1.8,black,vessel);box(.25,.25,2.2,0,1.8,-2.4,black,vessel);box(1.3,.7,1.2,0,1.45,-1.4,accent,vessel);}
  if(index===1){for(const x of[-1.2,1.2])box(.08,1.7,.08,x,1.5,0,black,vessel);box(3,.13,3,0,2.35,0,accent,vessel);box(2.8,.03,2.8,0,2.44,0,new T.MeshStandardMaterial({color:0x253d53,roughness:.3}),vessel);}
  if(index===2){for(const x of[-1.1,1.1]){box(.12,2,.12,x,1.7,1.4,accent,vessel);box(.8,.6,.8,x,1.05,-1.7,green,vessel);}box(2.4,.18,.2,0,2.7,1.4,accent,vessel);box(.1,1,.1,0,2,1.4,black,vessel);}
  if(index===3){const ring=new T.Mesh(new T.TorusGeometry(1.2,.08,8,32),accent);ring.position.set(0,2,1.3);vessel.add(ring);box(2.2,.2,2.3,0,1.2,-1.5,black,vessel);}
  watercraft.push({mesh:vessel,x:dockWorldX+17,z:dockWorldZ+4,speed:0,yaw:0,roll:0,jetski:false,faction:f.id});
  // Faction drone silhouettes, mounted above each dock as patrol units.
  const drone=new T.Group();root.add(drone);box(index===3?1.2:.8,.35,index===0?1.2:.8,0,0,0,black,drone);box(.25,.12,.25,0,-.2,.4,accent,drone);
  if(index===3){const ring=new T.Mesh(new T.TorusGeometry(1.1,.09,8,32),accent);ring.rotation.x=Math.PI/2;drone.add(ring);}else for(const x of[-.8,.8])for(const z of[-.7,.7]){cyl(.38,.06,x,.1,z,accent,drone);box(1.8,.06,.07,0,0,z,black,drone);}addDroneBeacon(drone,index*.23);drones.push({mesh:drone,faction:f,index});
  // Bake static dock props into material batches; keep patrol drones and boats animated.
  root.updateWorldMatrix(true,true);const batches=new Map();root.traverse(o=>{if(!o.isMesh)return;let ancestor=o;while(ancestor&&ancestor!==root){if(ancestor===drone)return;ancestor=ancestor.parent;}const geometry=o.geometry.clone();geometry.applyMatrix4(o.matrixWorld);geometry.applyMatrix4(root.matrixWorld.clone().invert());geometry.clearGroups();if(!batches.has(o.material))batches.set(o.material,[]);batches.get(o.material).push({geometry,o});});for(const[material,items]of batches){const geometries=items.map(v=>v.geometry.index?v.geometry.toNonIndexed():v.geometry),merged=mergeGeometries(geometries,false);if(merged){const mesh=new T.Mesh(merged,material);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);for(const item of items){item.o.parent.remove(item.o);item.geometry.dispose();}geometries.forEach(g=>g.dispose());}}

 }
 for(const d of docks.filter(d=>d.faction))addDockDetail(scene,d.x,d.z,d.w,d.d);
 return {update(time,position){for(const d of drones){d.mesh.position.set(Math.sin(time*.3+d.index)*6,10+Math.sin(time)*.6,45+Math.cos(time*.3+d.index)*4);d.mesh.rotation.y=-time*.3;d.mesh.parent.visible=Math.hypot(position.x-d.faction.x,position.z-d.faction.z)<1500;}}};
}
export class FactionAudio {
 start(){if(this.context){this.context.resume();return}try{const c=this.context=new AudioContext();this.voices=factions.map((f,i)=>{const gain=c.createGain();gain.gain.value=0;gain.connect(c.destination);for(const frequency of [[44,66],[130.81,196],[70,105],[220,330]][i]){const oscillator=c.createOscillator();oscillator.type=['sawtooth','sine','triangle','sine'][i];oscillator.frequency.value=frequency;oscillator.connect(gain);oscillator.start();}return gain;});}catch{}}
 update(pos,time,enabled){if(!this.context)return;factions.forEach((f,i)=>{const distance=Math.hypot(pos.x-f.x,pos.z-f.z),pulse=i===2?.5+.5*Math.sin(time*3):i===3?Math.max(0,Math.sin(time*1.7))**10:1;this.voices[i].gain.setTargetAtTime(enabled?Math.max(0,1-distance/120)*.012*pulse:0,this.context.currentTime,.15);});}
}
