import {hydrodynamicDrag} from './hydrodynamic-drag.js';
import {renderSettings} from './render-settings.js';
import {installRenderControls} from './render-controls.js';
import {createUrbanWaterField} from './urban-water-field.js';
import {installWaterlineMaterials,updateMoisture} from './waterline-materials.js';
import {createFishingBoat} from './fishing-boat.js';
import {historicPairBlocked} from './les-historic-pair.js';
import {addLesNeighborhood,addLesWalkwayWeathering} from './les-neighborhood.js';
import {addDockDumpsters} from './dock-dumpsters.js';
import {addLesDockDetail} from './les-dock-detail.js';
import {createLowerEastSideLanding,lowerEastSideResidentPlacement,lowerEastSideLanding} from './fast-travel.js';
import {geographicSignReport} from './geographic-signs.js';
let lowerEastSideSpawn=null,selectedSpawn='arrival';
import {carryRaftCamera} from './raft-camera.js';
import {createSurfaceShadows} from './surface-shadows.js';
import {installSoftSunShadows} from './soft-sun-shadows.js';
installSoftSunShadows();
import {addArrivalWindowUnits} from './arrival-window-ac.js';
import {createMarineFog} from './marine-fog.js';
import {createRooftopSunbeams,lesSkyRayStrength} from './rooftop-sunbeams.js';
import {shuttleImpactDetector} from './shuttle-impact.js';
import {createLensFocus} from './lens-focus.js';
import {startSoundtrack} from './music.js';
import {createSunShafts} from './sun-shafts.js';
import {bulletDamage} from './survival-rules.js';
import {createEatingAction,EatingAudio} from './eating.js';
import {createGpuTiming} from './gpu-timing.js';
import {eatGreenhouseFood} from './survival-rules.js';
import {createRooftopCat,CAT_HEIGHT} from './rooftop-cat.js';
let rooftopCat=null;
import {HarborAmbience} from './harbor-ambience.js';
import {createCharacterContacts,createCampShadows} from './local-shadows.js';
let campShadows=null;
import {createRooftopLitter} from './rooftop-litter.js';
let rooftopLitter=null;
import {createDockRobots} from './dock-robots.js';
let dockRobots=null;
import {createRaftPassenger} from './scout-model.js';
import {prepareRooftopFire} from './rooftop-fire.js';
import {createLibertyRatSki} from './liberty-rat-ski.js';
import {createLibertyDockResident} from './liberty-dock-resident.js';
import {createLibertyTender} from './liberty-tender.js';
import {loadRaftDoctor} from './raft-doctor.js';
import {createRaftDialogue} from './raft-dialogue.js';
const raftDialogue=createRaftDialogue();
import {arrivalWeaponPosition,createArrivalWeapon} from './arrival-weapon.js';
import {armyCargoSite,createArmyCargo,cargoContains,cargoHeight} from './army-cargo.js';
import {shelterSite,shelterContains,createShelter} from './arrival-shelter.js';
let firstRoofShelter=null;
let arrivalWeapon=null,pipe=null,armyCargo=null,armyCargoMesh=null;
import {createSalvagePipe} from './salvage-pipe.js';
function pipeContact(from,to){
 const delta=to.clone().sub(from),reach=delta.length();if(reach<.001)return false;
 const ray=new T.Ray(from,delta.divideScalar(reach));
 let hit=null,owner=null,limit=reach;
 for(const group of [tacticalScouts,dockRobots,rooftopResidents]){
  const candidate=group?.shot(ray,limit);
  if(candidate){hit=candidate;owner=group;limit=candidate.distance;}
 }
 if(!hit)return false;
 const origin=pos.clone();origin.y+=1.2;
 if(!scoutClearShot(origin,hit.point)||greenhouses?.shot(new T.Ray(origin,hit.point.clone().sub(origin).normalize()),origin.distanceTo(hit.point))<origin.distanceTo(hit.point)-.03)return false;
 const id='pipe-'+(++bulletSerial);
 if(owner===dockRobots)owner.hit(hit,id);else owner.hit(hit,delta,id);
 if(owner===rooftopResidents)bloodEffects.burst(hit.point,from);
 return true;
}
import {createLibertyInterior} from './liberty-interior.js';
import {LIBERTY_SITE} from './submerged-liberty.js';
import {ScoutDeathAudio} from './scout-death-audio.js';
const scoutDeathAudio=new ScoutDeathAudio();
import {createScoutVoice} from './scout-voice.js';
const scoutVoice=createScoutVoice();
import {createPolicePatrol} from './police-patrol.js';
let policePatrol=null,policeLoading=false,fishingBoat=null;
import {createBrooklynBridge} from './brooklyn-bridge.js';
let brooklynBridge=null;
import {createRooftopResidents} from './rooftop-residents.js';
let rooftopResidents=null,rooftopResidentsLoading=false;
import {createExplorableRuin,ruinPlacement} from './explorable-ruin.js';
import {registerWorldBuilding} from './manhattan.js';
import {streetMapSegments} from './geographic-signs.js';
let explorableRuin=null;
import {createTacticalScouts} from './tactical-scouts.js';
import {inventory,WEAPON,bulletHit} from './survival-rules.js';
import {createRagdoll} from './articulated-ragdoll.js';
let tacticalScouts=null,playerRagdoll=null,playerSurvival=inventory(),bulletSerial=0,playerStagger=0,lastImpact=new T.Vector3(0,0,1),lastHitPoint=new T.Vector3();
import {bridgeBlocked} from './skybridges.js';
import {walkways,planWalkways,arrivalScaffold,addWalkways,walkwayFloor} from './rooftop-walkways.js';
let rooftopWalkways=null,scoutArrival=null;
import {streamLibertyDetail} from './liberty-asset.js';
import {createArrivalIntro,harborCameraPath} from './arrival-intro.js';


import {createGramDomi} from './gram-domi.js';
import {planRooftopCamps} from './rooftop-camp-plan.js';
import {planSettlements} from './survivor-settlements.js';
import {createGreenhouses} from './rooftop-greenhouses.js';
let greenhouses=null;
import {updateSkylineLandmarks} from './skyline-visibility.js';
import {createRooftopCamps} from './rooftop-camps.js';
let rooftopCamps=null;
import {createApproachGuard,patrolTarget} from './patrol-safety.js';
import {createDroneVisibility} from './drone-visibility.js';
import {createArrivalRaft,arrivalJetSkiPosition} from './arrival-raft.js';
import {createArrivalDock} from './arrival-dock.js';
let crown=null,libertyTender=null,dockDumpsters=null;
let arrivalRaft=null,arrivalDock=null,arrivalAnnounced=false,propKickTime=-1;
import {updateLibertyWater} from './submerged-liberty.js';
import {createDroneShots} from './drone-shots.js';
import {createAmmoLoot,collectAmmo,reloadMagazine,START_RESERVE,MAX_RESERVE} from './ammo-loot.js';
let ammoLoot=null,reserveAmmo=START_RESERVE;
import {distributeEncounters} from './city-encounters.js';
let encountersDistributed=false;
import {createEnsoMonk} from './enso-monk.js';
let ratSki=null,libertyResident=null,ensoMonk=null,gramDomi=null;
import {createCyberCity} from './cyberpunk-city.js';
import {graphicsPresets} from './graphics-presets.js';
import {createCityReflectionProbe} from './city-reflection-probe.js';
import {loadFloatingCones} from './floating-cones.js';
import {followPlayerShadow} from './player-shadows.js';


import {createDroneExplosions} from './drone-explosions.js';
import {createDamageDirections} from './damage-direction.js';
import {animateDrone} from './drone-model.js';
import {createFrameMonitor} from './frame-monitor.js';
import {loadGeographicSigns,updateGeographicSigns} from './geographic-signs.js';
import {installTouchTraversal} from './touch-traversal.js';
import {makeSurfaces} from './traversal-surfaces.js';
import {createTraversal} from './traversal.js';
import {createParachute} from './parachute.js';
import {updateEnvironment,environmentBlocked,environmentRoofOccupied} from './flooded-environment.js';
import {updateDroneBeacons} from './drone-beacon.js';
import {WoodFootsteps,advanceWoodStride,footstepSurface} from './wood-footsteps.js';
const woodFootsteps=new WoodFootsteps();let woodDistance=0;
import {createPlayerHitEffects,PlayerHitAudio} from './player-hit.js';
import {createDroppedMagazines} from './dropped-magazines.js';
import {advanceReload,reloadClick,reloadCues,magazineReleasePhase} from './reload.js';
import {solarTransmission} from './solar-transmission.js';
import {DroneAudio} from './drone-audio.js';
const droneAudio=new DroneAudio();
import {WaterImpactAudio} from './water-impact-audio.js';
const waterImpactAudio=new WaterImpactAudio();let wadingDistance=0;
import {loadNeighborhoods,updateNeighborhood} from './neighborhoods.js';
import {addFactionOutposts,setupFactionUI,factionWaypoint,FactionAudio} from './factions.js';
import {installCityLighting} from './city-lighting.js';
import {waterIntersection,buildingIntersection} from './shot-intersections.js';
import {loadManhattan,updateCity,nearbyBuildings,pointInBuilding,setCityQuality,geo} from './manhattan.js';
import { GunshotAudio } from './gunshot-audio.js';
const gunshotAudio=new GunshotAudio();
import * as T from './vendor/three.module.js';
import { updateBuoyancy } from './buoyancy.js';
import { loadPlayer } from './player.js';
import { installJetSkis } from './vehicle.js';
import { createWatercraftEffects, WatercraftAudio } from './watercraft-effects.js';
import { createMinimap } from './minimap.js';
import {scene,makeWorld,batchStatic,makeWater,makeBoat,buildings,docks,watercraft,drones,crates,wave} from './world.js';
const $=id=>document.getElementById(id),canvas=$('world');
function loadingStatus(message){let status=$('loadingStatus');if(!status){status=document.createElement('p');status.id='loadingStatus';status.setAttribute('role','status');$('start').after(status);}status.textContent=message;}

const damageDirections=createDamageDirections($('hud'));
let renderer;try{renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});}catch(error){$('start').textContent='WEBGL 2 REQUIRED';$('start').disabled=true;loadingStatus('Enable hardware acceleration and reopen in a desktop browser.');throw error;}renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.15;
const surfaceShadows=createSurfaceShadows(renderer,scene);
const gpuTiming=createGpuTiming(renderer.getContext(),true);
let renderWithFocus;
const camera=new T.PerspectiveCamera(60,innerWidth/innerHeight,.15,22000);makeWorld();const droneVisibility=createDroneVisibility(scene,drones),approachGuard=createApproachGuard(geo),patrolDestination=new T.Vector3();installCityLighting(renderer,scene);batchStatic();const collisionMeshes=[];scene.traverse(o=>{if(!o.isMesh||o.geometry.type!=='BoxGeometry')return;let p=o;while(p){if(watercraft.some(v=>v.mesh===p)||drones.some(d=>d.mesh===p)||crates.some(c=>c.mesh===p))return;p=p.parent}collisionMeshes.push(o)});const droneExplosions=createDroneExplosions(scene);const droneShots=createDroneShots(scene);const water=makeWater(),character=new T.Group();scene.add(character);let playerController=null;const waterEffects=createWatercraftEffects(scene,wave),engineAudio=new WatercraftAudio(),harborAmbience=new HarborAmbience();const bloodEffects=createPlayerHitEffects(scene,wave,ground),playerHitAudio=new PlayerHitAudio();const clock=new T.Clock();let solarLight=1,solarTarget=1;let factionOutposts=null,floatingCones=null,cyberCity=null;const factionAudio=new FactionAudio();setupFactionUI();
const updateMarineFog=createMarineFog(scene);
const rooftopSunbeams=createRooftopSunbeams(scene,scene.getObjectByName("city-sun"));
const sunShafts=createSunShafts(scene,scene.getObjectByName("city-sun"));
const characterContacts=createCharacterContacts(scene,128);const cityProbe=createCityReflectionProbe(renderer,buildings,water.material);let graphicsMode='high';renderer.userData={qualityName:'Default',maxPixelRatio:1.6,gpuTiming};
renderWithFocus=createLensFocus(renderer,water);
const urbanWater=createUrbanWaterField(buildings,docks,water.material.uniforms);
const waterSun=scene.getObjectByName('city-sun');
function bindWaterSun(){
 const u=water.material.uniforms;
 u.sunDepthReady.value=renderer.shadowMap.enabled&&waterSun.shadow.map?1:0;
 u.sunDepth.value=waterSun.shadow.map?.texture??null;
 u.sunMatrix.value=waterSun.shadow.matrix;u.skyTransmission.value=solarLight*renderSettings.sunlight;
}
water.onBeforeRender=()=>{bindWaterSun();gpuTiming.begin('oceanNear');};water.onAfterRender=()=>gpuTiming.end('oceanNear');water.far.onBeforeRender=()=>{bindWaterSun();gpuTiming.begin('oceanFar');};water.far.onAfterRender=()=>gpuTiming.end('oceanFar');
renderer.info.autoReset=false;const frameMonitor=createFrameMonitor(renderer);
let time=0,active=false,started=false,paused=false,ended=false,yaw=0,pitch=.18,vehicle=null,hp=40,ammo=0,reloading=0,fireCD=0,cargo=0,kills=0,toastTime=0,frame=0,high=true,mouseDown=false,interact=null,audio=null;
let credits=0;try{credits=Number(localStorage.getItem('tower-credits'))||0}catch{}const pos=new T.Vector3(-22,3,70),keys={},effects=[];const home=new T.Vector3(-22,3,70);let look=new T.Vector3(),velocity=new T.Vector3();
const traversalSurfaces=makeSurfaces(nearbyBuildings,pointInBuilding,docks,environmentBlocked);
const staticFloor=traversalSurfaces.floor;traversalSurfaces.floor=(x,z,ceiling)=>{const tenderFloor=libertyTender?.floor(x,z,ceiling);if(tenderFloor!=null)return tenderFloor;const near=crown?.near(x,z);if(near){const interiorFloor=crown.floor(x,z,ceiling);if(crown.inside||interiorFloor!==null)return interiorFloor;}const a=staticFloor(x,z,ceiling),b=arrivalRaft?.floor(x,z,ceiling)??null;return a===null?b:b===null?a:Math.max(a,b);};traversalSurfaces.velocityAt=p=>arrivalRaft?.supported(p)?arrivalRaft.velocity:null;
const magazineVelocity=new T.Vector3();
let magazineReleased=false;
const droppedMagazines=createDroppedMagazines(scene,traversalSurfaces.floor,(x,z,y)=>{
 for(const deck of [arrivalRaft,libertyTender]){
  const h=deck?.floor(x,z,y+.08);if(h!=null&&Math.abs(h-y)<.025)return deck.mesh;
 }
 return null;
});
const originalBlocked=traversalSurfaces.blocked;traversalSurfaces.blocked=(from,to,r=.36,height=1.75)=>crown?.inside&&crown.near(from.x,from.z)?crown.blocked(to,from,r,height):originalBlocked(from,to,r,height)||(to.y<4&&!!fishingBoat?.blocked(to.x,to.z,r))||historicPairBlocked(from,to,r,height)||!!dockDumpsters?.blocked(from,to,r,height)||!!lowerEastSideSpawn?.blocked?.(from,to,r,height)||!!crown?.hatchBlocked(to,r,height)||!!crown?.dockPostBlocked(to,r,height)||!!libertyResident?.blocked(from,to,r,height)||!!rooftopResidents?.blocked(from,to,r,height)||!!greenhouses?.blocked(from,to,r,height)||!!rooftopCamps?.blocked(from,to,r,height)||!!libertyTender?.blocked(to,r,height)||!!arrivalRaft?.blocked(from,to,r,height)||!!arrivalDock?.blocked(from,to,r,height)||!!ensoMonk?.blocked(from,to,r,height)||!!dockRobots?.blocked(from,to,r,height)||!!gramDomi?.blocked(from,to,r,height);
const traversal=createTraversal(pos,{...traversalSurfaces,wall:(...args)=>crown?.inside?null:traversalSurfaces.wall(...args),grab:(...args)=>crown?.inside?null:traversalSurfaces.grab(...args),ceiling:(...args)=>crown?.inside?crown.ceiling(...args):traversalSurfaces.ceiling(...args),stepSurface:(...args)=>crown?.inside?null:traversalSurfaces.stepSurface?.(...args),blocked:(from,to,r,h)=>traversalSurfaces.blocked(from,to,r,h)||!!tacticalScouts?.blocked(from,to)},{notify:toast,onLand:(impact,water)=>{if(water){waterEffects.splash(pos.x,pos.z,time);if($('sound').checked)waterImpactAudio.play('landing');wadingDistance=0;}else playerController?.land(impact);if(impact>14)hurt(Math.min(100,(impact-14)*5));}});
const parachute=createParachute(character);
function toast(s){$('toast').textContent=s;$('toast').style.opacity=1;toastTime=4}
function tone(freq=90,duration=.12,type='sawtooth',vol=.04){if(!$('sound').checked)return;try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume();const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq,audio.currentTime);o.frequency.exponentialRampToValueAtTime(freq*.3,audio.currentTime+duration);g.gain.setValueAtTime(vol,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch{}}
let cameraSnap=true,orbitDelay=0,jumpVelocity=0,airborne=false;
const AIM_ZOOM_MULTIPLIER=2.5;
const AIM_FOV=2*Math.atan(Math.tan(46*Math.PI/360)/AIM_ZOOM_MULTIPLIER)*180/Math.PI;
let cursorAim=false,sensitivity=1,pendingLookX=0,pendingLookY=0,precisionAim=false;const aimPointer=new T.Vector2();
try{sensitivity=Number(localStorage.getItem('tower-sensitivity'))||1;}catch{}
$('sensitivity').value=sensitivity;$('sensitivity').oninput=e=>{sensitivity=Number(e.target.value);try{localStorage.setItem('tower-sensitivity',sensitivity)}catch{}};
function setCursorAim(value){cursorAim=value;mouseDown=false;pendingLookX=pendingLookY=0;aimPointer.set(0,0);$('crosshair').style.left='50%';$('crosshair').style.top='50%';canvas.style.cursor=value?'crosshair':'none';if(value)document.exitPointerLock?.();else if(active)lock();toast(value?'CURSOR AIM · Click your target · Hold right mouse to look · V switches mode':'MOUSE LOOK · Hold right mouse for precision aim · V for cursor aim');}const jumpDrift=new T.Vector3();
installTouchTraversal({keys,look:(x,y)=>{if(arrivalIntro.active)return;pendingLookX+=x;pendingLookY+=y;},active:()=>active&&!arrivalIntro.active});
const angleDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const arrivalIntro=createArrivalIntro(geo);
const eatingAudio=new EatingAudio();
let crownMeal=null,drinkingJug=null,drinkProgress=null;
function useCrownSupply(item){if(!active||hp<=0||hp>=100||playerSurvival.dead||!crown.useSupply(item,pos))return;hp=Math.min(100,hp+(item.kind==='water'?20:40));playerSurvival.hp=hp;playerSurvival.hits=Math.floor((100-hp)/bulletDamage);playerController.setHealth(hp);toast((item.kind==='water'?'FRESH WATER':'CANNED FOOD')+' · '+Math.ceil(hp)+'% HEALTH');}
const eatingAction=createEatingAction({pose:p=>{drinkProgress=drinkingJug?p:null;playerController?.setEating(p,drinkingJug);if(p===null)drinkingJug=null;},sound:eatingAudio,heal:()=>{
 if(crownMeal){useCrownSupply(crownMeal);crownMeal=null;return;}
 if(!active||playerSurvival.dead||!greenhouses?.foodNear(pos))return;playerSurvival.hp=hp;
 if(eatGreenhouseFood(playerSurvival)){hp=playerSurvival.hp;playerStagger=0;playerController.setHealth(hp);toast('FRESH PRODUCE · HEALTH RESTORED TO 100%');}
}});
function reset(){selectedSpawn='arrival';$('travelDestination').value='arrival';cyberCity?.traffic.reset();document.body.classList.remove('cinematic-hud');droppedMagazines.clear();magazineReleased=false;pipe?.reset();rooftopResidents?.reset();eatingAction.cancel();rooftopCat?.reset();harborAmbience.reset();policePatrol?.reset();fishingBoat?.reset();for(const key of Object.keys(keys))keys[key]=false;pendingLookX=pendingLookY=0;propKickTime=-1;raftDialogue.reset();arrivalWeapon?.reset();playerController?.setArmed(false);precisionAim=false;mouseDown=false;scoutDeathAudio.stop();scoutVoice.reset();arrivalAnnounced=false;ammoLoot?.reset();reserveAmmo=START_RESERVE;libertyResident?.reset();ensoMonk?.reset();gramDomi?.reset();dockRobots?.reset();droneExplosions.clear();droneShots.clear();damageDirections.clear();traversal.reset();bloodEffects.clear();woodFootsteps.start();woodDistance=0;playerHitAudio.start();playerHitAudio.setEnabled($('sound').checked);airborne=false;jumpVelocity=0;jumpDrift.set(0,0,0);cameraSnap=true;orbitDelay=0;if(!playerController)return;playerController.reset();engineAudio.start();factionAudio.start();waterImpactAudio.start();droneAudio.start(drones);wadingDistance=0;arrivalRaft.beginPickup(time);pos.copy(crown.reset());yaw=crown.heading+Math.PI*.9;character.position.copy(pos);character.rotation.set(0,yaw,0);pitch=.10;hp=40;ammo=arrivalWeapon?.owned?WEAPON.initial:0;playerSurvival=inventory();playerSurvival.hp=hp;playerController?.setHealth(hp);playerSurvival.ammo=ammo;playerStagger=0;playerRagdoll?.reset();tacticalScouts?.reset();cargo=0;kills=0;vehicle=null;ended=false;reloading=0;velocity.set(0,0,0);crates.forEach(c=>{c.collected=false;c.mesh.visible=true});drones.forEach(d=>{d.alive=true;d.hp=100;d.mesh.userData.destroyed=false;d.mesh.traverse(o=>{o.visible=true;});if(d.mesh.userData.droneRig)d.mesh.userData.droneRig.light.intensity=520;d.mesh.position.copy(d.home);d.flightVelocity=new T.Vector3();d.simElapsed=0});watercraft.forEach((v,i)=>{v.spawnX??=v.x;v.spawnZ??=v.z;v.x=v.spawnX;v.z=v.spawnZ;v.yaw=v.spawnYaw??0;v.speed=0;v.buoyancy=null});$('result').hidden=true;$('pause').hidden=true;$('menu').hidden=true;$('hud').hidden=false;active=true;started=true;paused=false;toast('LIBERTY CROWN · Descend the spiral stairs to the waterline hatch.');arrivalIntro.start(pos,false);document.body.classList.toggle('arrival-cinematic',arrivalIntro.active);lock();}
function lock(){if(matchMedia('(pointer: coarse)').matches)return;if(cursorAim){canvas.style.cursor='crosshair';return;}try{const p=canvas.requestPointerLock();p?.catch(()=>toast('Click the scene to enable mouse look.'))}catch{}}
function respawnAtDock(){pipe?.cancel();propKickTime=-1;raftDialogue.stop();
 if(!arrivalDock||!playerController)return; crown?.leave();if(arrivalRaft?.awaitingPickup)arrivalRaft.reset(time);
 scoutDeathAudio.stop();scoutVoice.reset();arrivalIntro.start(pos,false);arrivalRaft?.cancelRecovery();
 playerRagdoll?.reset();playerController.reset();playerController.setArmed(!!arrivalWeapon?.owned&&!pipe?.equipped);traversal.reset();
 const d=selectedSpawn==='eldridge-canal'&&lowerEastSideSpawn?lowerEastSideSpawn:arrivalDock.plan;pos.set(d.x,d.height,d.z+(d===lowerEastSideSpawn?0:3));yaw=d.yaw??0;pitch=.10;
 character.position.copy(pos);character.rotation.set(0,yaw,0);cameraSnap=true;orbitDelay=0;
 hp=100;ammo=arrivalWeapon?.owned?WEAPON.initial:0;reserveAmmo=START_RESERVE;playerSurvival=inventory();playerSurvival.hp=hp;playerController?.setHealth(hp);playerSurvival.ammo=ammo;playerStagger=0;cargo=0;
 vehicle=null;airborne=false;jumpVelocity=0;jumpDrift.set(0,0,0);velocity.set(0,0,0);reloading=0;fireCD=0;
 mouseDown=false;precisionAim=false;pendingLookX=pendingLookY=0;for(const key of Object.keys(keys))keys[key]=false;
 bloodEffects.clear();damageDirections.clear();interact=null;arrivalAnnounced=true;
 $('result').hidden=true;$('pause').hidden=true;$('menu').hidden=true;$('hud').hidden=false;
 ended=false;paused=false;active=true;started=true;toast((selectedSpawn==='eldridge-canal'?'ELDRIDGE & CANAL':'ARRIVAL DOCK')+' · Search the city for supplies');lock();
}
function fastTravel(){
 if(!paused||!started||playerSurvival.dead||!playerController)return;
 const id=$('travelDestination').value;
 const d=id==='eldridge-canal'?lowerEastSideSpawn:arrivalDock?.plan;
 if(!d){toast('Travel destination is still loading.');return;}
 const target=new T.Vector3(d.x,d.height,d.z+(id==='arrival'?3:0));
 if(traversalSurfaces.blocked(target,target,.4,1.75)){toast('Landing is occupied. Try again in a moment.');return;}
 selectedSpawn=id;
 pipe?.cancel();eatingAction.cancel();crownMeal=null;propKickTime=-1;raftDialogue.stop();scoutVoice.reset();
 arrivalIntro.start(pos,false);crown?.leave();arrivalRaft?.cancelRecovery();
 if(arrivalRaft?.awaitingPickup)arrivalRaft.reset(time);
 if(vehicle)vehicle.speed=0;
 vehicle=null;traversal.reset();airborne=false;jumpVelocity=0;jumpDrift.set(0,0,0);velocity.set(0,0,0);
 playerController.reset();playerController.setHealth(hp);playerController.setArmed(!!arrivalWeapon?.owned&&!pipe?.equipped);
 pos.copy(target);yaw=d.yaw??0;pitch=.10;character.position.copy(pos);character.rotation.set(0,yaw,0);
 cameraSnap=true;orbitDelay=0;reloading=0;fireCD=0;magazineReleased=false;mouseDown=false;precisionAim=false;pendingLookX=pendingLookY=0;
 for(const key of Object.keys(keys))keys[key]=false;
 interact=null;arrivalAnnounced=true;woodDistance=0;wadingDistance=0;damageDirections.clear();
 document.body.classList.remove('arrival-cinematic');document.querySelector('.mapwrap').classList.remove('large');
 resume();toast((id==='eldridge-canal'?'LOWER EAST SIDE · ELDRIDGE & CANAL':'ARRIVAL DOCK')+' · Respawn point set');
}
$('fastTravel').onclick=fastTravel;
$('start').onclick=reset;$('again').onclick=()=>playerSurvival.dead?respawnAtDock():reset();$('restart').onclick=reset;
function toggleInterface(){
 if(!active)return;
 const hidden=document.body.classList.toggle('cinematic-hud');
 if(hidden&&document.querySelector('.mapwrap').classList.contains('large')){
  document.querySelector('.mapwrap').classList.remove('large');lock();
 }
}
$('hideInterface').onclick=toggleInterface;
let restoreTouch=null;
canvas.addEventListener('touchstart',e=>{
 if(!active||!document.body.classList.contains('cinematic-hud'))return;
 if(e.touches.length===2){e.preventDefault();restoreTouch={time:performance.now(),points:Array.from(e.touches,t=>[t.identifier,t.clientX,t.clientY])};}
 else if(e.touches.length>2)restoreTouch=null;
},{passive:false});
canvas.addEventListener('touchmove',e=>{
 if(restoreTouch&&Array.from(e.touches).some(t=>restoreTouch.points.some(([id,x,y])=>id===t.identifier&&Math.hypot(t.clientX-x,t.clientY-y)>16)))restoreTouch=null;
},{passive:true});
canvas.addEventListener('touchcancel',()=>{restoreTouch=null;});
canvas.addEventListener('touchend',e=>{
 if(!restoreTouch||e.touches.length)return;
 if(performance.now()-restoreTouch.time<400&&document.body.classList.contains('cinematic-hud'))toggleInterface();
 restoreTouch=null;
});
function pause(){eatingAudio.stop();arrivalIntro.pause();if(!started||ended)return;document.body.classList.remove('cinematic-hud');paused=true;active=false;$('pause').hidden=false;document.exitPointerLock?.();for(const key of Object.keys(keys))keys[key]=false;mouseDown=false;precisionAim=false;pendingLookX=pendingLookY=0}
function resume(){paused=false;active=true;$('pause').hidden=true;lock()}
$('pauseBtn').onclick=pause;$('resume').onclick=resume;function applyGraphics(mode){graphicsMode=graphicsPresets[mode]?mode:'high';const preset=graphicsPresets[graphicsMode];high=graphicsMode!=='low';setCityQuality(preset.city);renderer.userData.qualityName=preset.name;renderer.userData.maxPixelRatio=preset.pixelRatio;renderer.setPixelRatio(Math.min(devicePixelRatio,preset.pixelRatio));renderer.shadowMap.enabled=!!preset.shadowSize;const sun=scene.getObjectByName('city-sun');if(sun&&preset.shadowSize&&sun.shadow.mapSize.x!==preset.shadowSize){sun.shadow.mapSize.setScalar(preset.shadowSize);sun.shadow.map?.dispose();sun.shadow.map=null;}water.material.uniforms.reflectOn.value=preset.reflections?1:0;water.material.uniforms.detailQuality.value=preset.waterDetail;cityProbe.setQuality(graphicsMode);water.setQuality(graphicsMode);cityProbe.setResolution(renderSettings.reflection);}
$('quality').onchange=e=>applyGraphics(e.target.value);applyGraphics('high');
installRenderControls($('pause').querySelector('.panel')??$('pause').firstElementChild,()=>{renderer.toneMappingExposure=renderSettings.exposure;scene.fog.density=.00015*renderSettings.atmosphere;cityProbe.setResolution(renderSettings.reflection);},()=>({...frameMonitor.report(),depthWaterActive:renderer.userData.depthWaterActive,gpuTimingSupported:gpuTiming.supported}));
function dropHeldPipe(){
 if(!pipe?.owned||pipe.busy||playerSurvival.dead||paused||vehicle||airborne||traversal.swimming||traversal.climbing||eatingAction.active)return;
 // Keep both threaded ends on the same reachable surface, including sloped bridges.
 for(const offset of [0,.8,-.8,Math.PI]){
  const angle=yaw+offset,dx=Math.cos(angle),dz=-Math.sin(angle);
  const at=pos.clone();at.x-=Math.sin(angle)*.68;at.z-=Math.cos(angle)*.68;
  const left=ground(at.x-dx*.21,at.z-dz*.21),right=ground(at.x+dx*.59,at.z+dz*.59);
  if(left==null||right==null||Math.max(Math.abs(left-pos.y),Math.abs(right-pos.y))>.45||Math.abs(right-left)>.44)continue;
  at.y=left+(right-left)*(.21/.8);
  if(traversalSurfaces.blocked(pos,at,.22,.3))continue;
  const onRaft=arrivalRaft?.supported(at);
  const parent=onRaft?arrivalRaft.mesh:crown?.inside?crown.pipeMount.parent:scene;
  at.y+=.054;
  const axis=new T.Vector3(dx,(right-left)/.8,dz).normalize();
  if(pipe.drop(parent,at,axis)){mouseDown=false;playerController.setArmed(!!arrivalWeapon?.owned);toast('IRON PIPE DROPPED · E to pick up');}
  return;
 }
 toast('Find a clear spot to drop the pipe');
}
window.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if([' ','arrowup','arrowdown','control'].includes(k))e.preventDefault();if(e.repeat)return;if(k==='escape'){if(paused)resume();else pause();return;}if(k==='h'&&active){toggleInterface();return;}if(!active||arrivalIntro.active)return;keys[k]=true;if(k==='g'){dropHeldPipe();return;}if(pipe?.busy&&['e','x','c','r',' ','f','p'].includes(k))return;
 if((k==='1'&&pipe?.owned||k==='2'&&arrivalWeapon?.owned)&&!pipe?.busy){
  pipe?.equip(k==='1');playerController.setArmed(k==='2');precisionAim=false;reloading=0;toast(k==='1'?'IRON PIPE EQUIPPED':'RIFLE EQUIPPED');return;
 }if(eatingAction.active&&['w','a','s','d',' ','c','x','r','f','p'].includes(k))eatingAction.cancel();if(k==='x'||k==='c'){if(!e.repeat&&!vehicle&&!airborne&&!traversal.climbing){if(k==='x')playerController?.punch();else if(playerController?.kick())propKickTime=.22;}return}if(k==='v'){setCursorAim(!cursorAim);return}if(playerController?.kicking&&[' ','e','f','p'].includes(k))return;if(k==='e'&&!e.repeat&&interact)interact.action();if(k==='r')reload();if(k===' '&&!vehicle){if(arrivalRaft?.beginRecovery(pos)){traversal.reset();yaw=arrivalRaft.yaw+Math.PI;waterImpactAudio.play('step');}else traversal.jump(yaw,!!keys.w);}if(k==='f'&&!vehicle)traversal.toggleClimb(yaw);if(k==='p'&&!vehicle)traversal.deploy(time,wave);if(k==='m'&&!document.body.classList.contains('cinematic-hud')){const large=document.querySelector('.mapwrap').classList.toggle('large');mouseDown=false;if(large)document.exitPointerLock?.();else lock();}});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',pause);
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&active&&!cursorAim&&!document.querySelector('.mapwrap').classList.contains('large'))pause()});
 document.addEventListener('mousemove',e=>{if(!active||arrivalIntro.active)return;
  if(cursorAim){const bounds=canvas.getBoundingClientRect();aimPointer.set((e.clientX-bounds.left)/bounds.width*2-1,1-(e.clientY-bounds.top)/bounds.height*2);$('crosshair').style.left=e.clientX+'px';$('crosshair').style.top=e.clientY+'px';}
  if(document.pointerLockElement===canvas||(cursorAim&&precisionAim)){pendingLookX+=e.movementX;pendingLookY+=e.movementY;orbitDelay=1.5;}
 });
 canvas.addEventListener('mousedown',e=>{if(!active||arrivalIntro.active||matchMedia('(pointer: coarse)').matches)return;if(e.button===2){precisionAim=!playerSurvival.dead&&!paused;return}if(e.button===0){if(!cursorAim&&document.pointerLockElement!==canvas){lock();return}mouseDown=true}});
 window.addEventListener('mouseup',e=>{if(e.button===0)mouseDown=false;if(e.button===2)precisionAim=false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
function reload(){if(pipe?.equipped||pipe?.busy||eatingAction.active)return;if(arrivalWeapon?.owned&&active&&ammo<WEAPON.capacity&&reloading<=0){if(reserveAmmo<=0){mouseDown=false;fireCD=.6;toast('NO RESERVE AMMO · Find cyan caches on the map');return;}reloading=WEAPON.reload;mouseDown=false;toast('RELOADING · CHANGING MAGAZINE');}}
let legacyBlockers=[],legacyBlockerCount=-1;
function blocked(x,z,r=1,ignoreRaft=false){if(legacyBlockerCount!==buildings.length){legacyBlockerCount=buildings.length;legacyBlockers=buildings.filter(b=>!b.p&&!b.landmark);}return !!fishingBoat?.blocked(x,z,r)||(!ignoreRaft&&!!arrivalRaft?.hullBlocked(x,z,r))||environmentBlocked(x,z,r)||nearbyBuildings(x,z,r+80).some(b=>b.h>4&&pointInBuilding(b,x,z,r))||legacyBlockers.some(b=>pointInBuilding(b,x,z,r))}
function ground(x,z){return traversalSurfaces.floor(x,z,pos.y+.45)}
function scoutClearShot(from,to){const delta=to.clone().sub(from),distance=delta.length();if(distance<.01)return true;delta.divideScalar(distance);for(const b of nearbyBuildings((from.x+to.x)/2,(from.z+to.z)/2,distance/2+90)){if(buildingIntersection(from,delta,b,distance-.3)!==null)return false;}const ray=new T.Raycaster(from,delta,.1,distance-.3);if(ray.intersectObjects(collisionMeshes,false).length)return false;const steps=Math.ceil(distance/1.2);let previous=from.clone();for(let i=1;i<steps;i++){const p=from.clone().lerp(to,i/steps);if(traversalSurfaces.blocked(previous,p,.025,.05))return false;previous=p;}return true;}
function hurt(n,source=null,point=null,bulletID=null){if(!active||hp<=0)return;if(source){damageDirections.hit(source);lastImpact.copy(pos).sub(source).normalize();}if(point)lastHitPoint.copy(point);else lastHitPoint.copy(pos).add(new T.Vector3(0,1,0));if(source&&point){bloodEffects.burst(point,source);if($('sound').checked)playerHitAudio.play();}if(bulletID!==null){playerSurvival.hp=hp;if(!bulletHit(playerSurvival,bulletID))return;hp=playerSurvival.hp;playerStagger=playerSurvival.hits===1?.22:.42;playerController?.hit(lastImpact,playerSurvival.hits);}else hp=Math.max(0,hp-n);eatingAction.cancel();playerSurvival.hp=hp;playerController?.setHealth(hp);$('hit').style.boxShadow='inset 0 0 120px #ff397c88';setTimeout(()=>$('hit').style.boxShadow='',220);if(hp<=0)finish(false)}
function finish(win){document.body.classList.remove('cinematic-hud');eatingAction.cancel();if(!win){playerSurvival.dead=true;playerSurvival.ammo=ammo;playerSurvival.reserve=reserveAmmo;playerSurvival.water=cargo;playerRagdoll?.start(lastImpact,velocity,lastHitPoint);}active=false;ended=true;mouseDown=false;if(win){credits+=600+kills*35;try{localStorage.setItem('tower-credits',credits)}catch{}}$('resultTag').textContent=win?'CONTRACT COMPLETE':'SIGNAL LOST';$('resultTitle').textContent=win?'A lifeline secured.':'Lost to the flood.';$('resultText').textContent=win?`Three freshwater canisters delivered. ${kills} drones disabled. +${600+kills*35} salvage credits banked.`:'Your cargo was lost. Respawn at the arrival dock and continue exploring.';$('again').textContent=win?'ANOTHER EXPEDITION ↗':'RESPAWN AT ARRIVAL DOCK';$('result').hidden=false;document.exitPointerLock?.();tone(win?450:70,.6,'sine')}
function tracer(start,end,color=0xffd48b){const geo=new T.BufferGeometry().setFromPoints([start,end]);const m=new T.LineBasicMaterial({color,transparent:true,opacity:.9});const line=new T.Line(geo,m);scene.add(line);effects.push({mesh:line,life:.12,max:.12})}
// Only long shots aimed at traffic need an extended city occlusion query.
function shuttleSightline(ray,distance){
 let nearest=distance;const seen=new Set();
 for(let start=0;start<nearest;start+=160){
  const step=Math.min(160,nearest-start),middle=start+step*.5;
  for(const b of nearbyBuildings(ray.origin.x+ray.direction.x*middle,ray.origin.z+ray.direction.z*middle,step*.5+8)){
   if(seen.has(b))continue;seen.add(b);
   const hit=buildingIntersection(ray.origin,ray.direction,b,nearest);if(hit!==null)nearest=hit;
  }
 }
 return nearest;
}
function shoot(){if(eatingAction.active||pipe?.picking)return;
 if(pipe?.equipped){if(!playerSurvival.dead&&!playerController.kicking&&!vehicle&&!airborne&&!traversal.climbing&&!traversal.swimming&&playerStagger<=0)pipe.swing();return;}if(!arrivalWeapon?.owned||playerStagger>0)return;if(playerController?.kicking||traversal.climbing||traversal.swimming||traversal.state==='glide')return;if(fireCD>0||reloading>0||!playerController?.weaponReady)return;if(ammo<=0){reload();return}ammo--;fireCD=WEAPON.interval;tacticalScouts?.noise(pos);dockRobots?.gunfire(pos);if($('sound').checked)gunshotAudio.play();playerController?.fire();const ray=new T.Raycaster();ray.setFromCamera(cursorAim?aimPointer:new T.Vector2(0,0),camera);const cameraSolid=ray.intersectObjects(collisionMeshes,false).find(h=>h.distance>.2)?.distance??Infinity;
 const shuttleAim=cyberCity?.traffic.shot(ray.ray,cameraSolid);
 const shotRange=shuttleAim?Math.max(220,shuttleAim.distance+12):220;
 let aimDistance=Math.min(cameraSolid,shuttleAim?.distance??220);
 if(aimDistance>220)aimDistance=shuttleSightline(ray.ray,aimDistance);
 for(const b of nearbyBuildings(camera.position.x+ray.ray.direction.x*110,camera.position.z+ray.ray.direction.z*110,120)){const h=buildingIntersection(ray.ray.origin,ray.ray.direction,b,aimDistance);if(h!==null)aimDistance=Math.min(aimDistance,h);}

 const aimedResident=rooftopResidents?.shot(ray.ray,Math.min(220,aimDistance));if(aimedResident)aimDistance=aimedResident.distance;
 const aimedScout=tacticalScouts?.shot(ray.ray,Math.min(220,aimDistance));if(aimedScout)aimDistance=aimedScout.distance;
 const aimedCat=rooftopCat?.shot(ray.ray,Math.min(220,aimDistance));if(aimedCat!=null)aimDistance=aimedCat;
 const aimedRobot=dockRobots?.shot(ray.ray,Math.min(220,aimDistance));if(aimedRobot)aimDistance=aimedRobot.distance;
 for(const d of drones)if(d.alive){const t=d.mesh.position.clone().sub(ray.ray.origin).dot(ray.ray.direction);if(t>0&&t<aimDistance&&ray.ray.distanceToPoint(d.mesh.position)<2.8)aimDistance=t;}
 const aimPoint=ray.ray.at(aimDistance,new T.Vector3()),muzzle=playerController.getMuzzlePoint();ray.ray.origin.copy(muzzle);ray.ray.direction.copy(aimPoint).sub(muzzle).normalize();const end=ray.ray.at(220,new T.Vector3());let best=null,dist=Infinity;for(const d of drones){if(!d.alive)continue;const center=d.mesh.position;const along=center.clone().sub(ray.ray.origin).dot(ray.ray.direction);if(along>0&&along<220&&ray.ray.distanceToPoint(center)<2.8&&along<dist){best=d;dist=along}}
const obstacles=ray.intersectObjects(collisionMeshes,false).filter(h=>h.distance>.2);let solidDistance=Math.min(obstacles[0]?.distance??Infinity,shotRange);
 if(solidDistance>220)solidDistance=shuttleSightline(ray.ray,solidDistance);
 for(const b of nearbyBuildings(camera.position.x+ray.ray.direction.x*110,camera.position.z+ray.ray.direction.z*110,120)){const hit=buildingIntersection(ray.ray.origin,ray.ray.direction,b,solidDistance);if(hit!==null)solidDistance=hit;}
 const waterLimit=ray.ray.direction.y>.001?Math.min(shotRange,Math.max(0,(.63-ray.ray.origin.y)/ray.ray.direction.y)+1):shotRange;
 const waterDistance=Math.min(ray.ray.origin.y,ray.ray.origin.y+ray.ray.direction.y*waterLimit)>.63?null:waterIntersection(ray.ray.origin,ray.ray.direction,time,wave,waterLimit);
 const shuttleHit=cyberCity?.traffic.shot(ray.ray,Math.min(solidDistance,waterDistance??shotRange,dist));if(shuttleHit)solidDistance=shuttleHit.distance;
 const campHit=rooftopCamps?.shot(ray.ray,Math.min(solidDistance,waterDistance??220,dist));if(campHit)solidDistance=Math.min(solidDistance,campHit.distance);
 const glassLimit=Math.min(220,solidDistance),glassHit=greenhouses?.shot(ray.ray,glassLimit);
 if(glassHit<glassLimit)solidDistance=glassHit;
 const residentHit=rooftopResidents?.shot(ray.ray,Math.min(solidDistance,waterDistance??220,dist));
 if(residentHit)solidDistance=residentHit.distance;
 const robotHit=dockRobots?.shot(ray.ray,Math.min(solidDistance,waterDistance??220,dist));
 const scoutHit=tacticalScouts?.shot(ray.ray,Math.min(solidDistance,waterDistance??220,dist,robotHit?.distance??220));
 const catHit=rooftopCat?.shot(ray.ray,Math.min(solidDistance,waterDistance??220,dist,robotHit?.distance??220,scoutHit?.distance??220));
 if(residentHit&&!robotHit&&!scoutHit&&catHit==null){if(rooftopResidents.hit(residentHit,ray.ray.direction,"player-"+(++bulletSerial)))bloodEffects.burst(residentHit.point,muzzle);best=null;}
 if(campHit&&campHit.distance===solidDistance&&!residentHit&&!robotHit&&!scoutHit&&catHit==null)rooftopCamps.hit(campHit,ray.ray.direction);
 if(catHit!=null){rooftopCat.hit();solidDistance=catHit;best=null;}
 if(catHit==null&&robotHit&&!scoutHit){dockRobots.hit(robotHit,"player-"+(++bulletSerial));solidDistance=robotHit.distance;best=null;}
 const impactDistance=Math.min(solidDistance,waterDistance??shotRange,scoutHit?.distance??shotRange);tacticalScouts?.playerShot(ray.ray,Math.min(impactDistance,dist));if(catHit==null&&scoutHit){tacticalScouts.hit(scoutHit,ray.ray.direction,"player-"+(++bulletSerial));best=null;}end.copy(ray.ray.at(impactDistance,new T.Vector3()));
 if(shuttleHit&&shuttleHit.distance===impactDistance&&!residentHit&&!robotHit&&!scoutHit&&catHit==null){cyberCity.traffic.hit(shuttleHit);$('crosshair').style.color='#ffbd65';setTimeout(()=>$('crosshair').style.color='',120);}
 if(!scoutHit&&waterDistance!==null&&waterDistance<solidDistance&&(!best||waterDistance<dist)){waterEffects.bulletSplash(end.x,end.z,time);if($('sound').checked)waterImpactAudio.play('bullet',waterDistance);}
 if(best&&dist<impactDistance){best.hp-=34;end.copy(best.mesh.position);$('crosshair').style.color='#ff63ad';setTimeout(()=>$('crosshair').style.color='',120);if(best.hp<=0){best.alive=false;best.mesh.userData.destroyed=true;best.mesh.traverse(o=>{if(o.isMesh||o.isSprite)o.visible=false;});if(best.mesh.userData.droneRig)best.mesh.userData.droneRig.light.intensity=0;kills++;toast('ORACLE DRONE DISABLED · +35 salvage on extraction');droneExplosions.burst(best.mesh.position);if($('sound').checked){const relative=best.mesh.position.clone().sub(pos),distance=relative.length();waterImpactAudio.explode(distance,(relative.x*Math.cos(yaw)-relative.z*Math.sin(yaw))/Math.max(1,distance));}}}tracer(muzzle,end);pitch-=precisionAim?.0015:.003}
let climbHintAt=0,climbHint=false;
function exitCrown(){pos.copy(crown.exit());yaw=crown.heading+Math.PI;character.position.copy(pos);traversal.reset();cameraSnap=true;}
function interaction(){interact=null;if(traversal.climbing){$('interact').style.display='block';$('interact').textContent=traversal.state==='mantle'?'CLIMBING OVER ROOF EDGE':'W / S CLIMB · SHIFT FAST · A / D TRAVERSE · F RELEASE';return;}if(airborne){$('interact').style.display='none';return;}let text='';
 if(!vehicle&&!traversal.swimming&&!eatingAction.active&&(pipe?.picking||pipe?.near(pos)&&(pipe.dropped||crown?.inside))){
  $('interact').style.display='block';$('interact').textContent=pipe.picking?'PICKING UP IRON PIPE':'[ E ] PICK UP RUSTED IRON PIPE';
  if(!pipe.picking)interact={action:()=>{if(pipe.pickup(pos)){playerController.setArmed(false);toast('IRON PIPE · Click to swing · G to drop');}}};
  return;
 }
 const reenter=!vehicle&&!traversal.swimming&&crown?.outsideHatch(pos);if(reenter||crown?.inside||arrivalRaft?.awaitingPickup&&crown?.atBerth(pos)){
 const ready=arrivalRaft.pickupReady,supply=crown.supplyNear(pos);
 if(reenter){text='[ E ]  OPEN HATCH · Enter Statue of Liberty';interact={action:()=>{
  const landing=crown.enter(pos);if(!landing)return;pos.copy(landing);yaw=crown.heading;character.position.copy(pos);traversal.reset();cameraSnap=true;interact=null;
 }};}
 else if(eatingAction.active){text=crownMeal?.kind==='water'?'DRINKING WATER… · Move to cancel':'EATING CANNED FOOD… · Move to cancel';}
 else if(supply){text=hp>=100?'SUPPLIES · HEALTH FULL':supply.kind==='water'?'[ E ]  DRINK WATER · +20 HEALTH':'[ E ]  EAT CANNED FOOD · +40 HEALTH';if(hp<100)interact={action:()=>{if(eatingAction.active||pipe?.busy||reloading>0||playerController.kicking)return;
    crownMeal=supply;drinkingJug=supply.kind==='water'?supply.mesh.getObjectByName('Crown drinking jug'):null;
    mouseDown=false;precisionAim=false;eatingAction.start(supply.kind);}};}
 else if(crown.atHatch(pos)){text='[ E ]  OPEN WATERLINE HATCH · Step outside';interact={action:exitCrown};}
 else if(crown.inside)text=ready?'RAFT WAITING · Descend to the waterline hatch':'LIBERTY CROWN · Follow the spiral stairs down to the waterline hatch';
 else if(ready){text='[ E ]  BOARD RAFT · Financial District';interact={action:()=>{const deck=arrivalRaft.board();if(!deck)return;pos.copy(deck);yaw=arrivalRaft.yaw;character.position.copy(pos);traversal.reset();cameraSnap=true;toast('ABOARD · Bound for the Financial District');}};}
 else text='PICKUP INBOUND · Wait on the landing';
 $('interact').style.display='block';$('interact').textContent=text;return;}if(vehicle){text='[ E ]  LEAVE '+(vehicle.jetski?'JET SKI':'MOTORBOAT');interact={action:()=>{const v=vehicle;pos.set(v.x+Math.cos(v.yaw)*1.5,v.mesh.position.y+1,v.z-Math.sin(v.yaw)*1.5);jumpVelocity=4.6;airborne=true;jumpDrift.set(Math.cos(v.yaw)*3,0,-Math.sin(v.yaw)*3);if(blocked(pos.x,pos.z))pos.set(v.x,1,v.z+5);vehicle=null;traversal.launch(4.6,jumpDrift);toast('W/S move · A/D turn · Approach a dock to climb out.')}}}else{for(const v of watercraft)if(v.scoutOwner==null&&Math.hypot(v.x-pos.x,v.z-pos.z)<9&&Math.abs(pos.y-v.mesh.position.y)<4){text='[ E ]  BOARD '+(v.jetski?'JET SKI':'MOTORBOAT');interact={action:()=>{traversal.reset();vehicle=v;yaw=v.yaw;orbitDelay=0;toast('WASD steer & throttle · Shift boost · Mouse aim · Click fire')}};break}}
for(const c of crates)if(!c.collected&&Math.hypot(c.x-pos.x,c.z-pos.z)<10&&Math.abs(pos.y-c.mesh.position.y)<4){text='[ E ]  RECOVER FRESHWATER';interact={action:()=>{if(c.collected)return;c.collected=true;c.mesh.visible=false;cargo++;tone(700,.2,'sine');toast(cargo===3?'ALL CARGO SECURED · Return to Gram’s dock.':`FRESHWATER RECOVERED · ${cargo} / 3`)}};break}
const cache=ammoLoot?.nearest(pos);if(cache&&reserveAmmo<MAX_RESERVE){text='[ E ]  COLLECT AMMO · +48 ROUNDS';interact={action:()=>{const result=collectAmmo(cache,reserveAmmo);reserveAmmo=result.reserve;if(result.added){toast('AMMO RECOVERED · +'+result.added+' ROUNDS');if($('sound').checked)reloadClick(1);ammoLoot.update(time,pos);}}};}else if(cache&&!text){text='AMMO RESERVE FULL';}
const body=tacticalScouts?.nearestBody(pos);if(body){text='[ E ] SEARCH TACTICAL SCOUT';interact={action:()=>{const bag={dead:false,reserve:reserveAmmo,water:cargo};const taken=tacticalScouts.loot(body,bag);reserveAmmo=bag.reserve;cargo=bag.water;toast('RECOVERED · '+taken.ammo+' ROUNDS · '+taken.water+' WATER');}};}
if(!vehicle&&!traversal.swimming&&arrivalWeapon?.near(pos)){text='[ E ] PICK UP RIFLE · 12 ROUNDS';interact={action:()=>{if(vehicle||traversal.swimming||traversal.climbing||airborne)return;const rounds=arrivalWeapon.collect(pos);if(!rounds)return;ammo=rounds;playerSurvival.ammo=ammo;pipe?.equip(false);playerController.setArmed(true);toast('RIFLE RECOVERED · 12 ROUNDS · Right-click aim · Click fire · 1 pipe / 2 rifle');if($('sound').checked)reloadClick(1);}};}
if(eatingAction.active){text='EATING FRESH PRODUCE… · Move to cancel';interact=null;}
else if(!vehicle&&!traversal.swimming&&!playerSurvival.dead&&hp<100&&greenhouses?.foodNear(pos)){text='[ E ] EAT GREENHOUSE PRODUCE · RESTORE HEALTH';interact={action:()=>{if(!active||vehicle||airborne||reloading>0||playerController.kicking||traversal.climbing||traversal.swimming||!greenhouses.foodNear(pos))return;mouseDown=false;precisionAim=false;crownMeal=null;eatingAction.start();}};}

if(cargo>=3&&pos.distanceTo(home)<30){text='[ E ]  EXTRACT · DELIVER CARGO';interact={action:()=>finish(true)}}if(!text&&!vehicle&&traversal.swimming)text='SWIM · W / S move · SHIFT faster · F grab a wall · SPACE climb onto raft';if(!text&&!vehicle&&arrivalRaft?.arrived&&arrivalRaft.supported(pos))text='[ SPACE + W ] JUMP ONTO THE WOODEN DOCK · Search for water and ammo · [ M ] MAP';if(!text&&!vehicle){if(time>=climbHintAt){climbHintAt=time+.25;const direction=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));climbHint=!!traversalSurfaces.wall(pos,direction,1.8);}if(climbHint)text='[ F ] GRAB WALL · [ W + SPACE ] JUMP / CLIMB';}$('interact').style.display=text?'block':'none';$('interact').textContent=text}
function update(dt,elapsed=dt){if(!eatingAction.active)crownMeal=null;if(eatingAction.active)eatingAction.update(dt,{running:active&&!paused&&!document.hidden,valid:!playerSurvival.dead&&!vehicle&&!airborne&&!traversal.climbing&&!traversal.swimming&&!keys.w&&!keys.a&&!keys.s&&!keys.d&&(crownMeal?crown?.supplyNear(pos)===crownMeal:!!greenhouses?.foodNear(pos)),audible:$('sound').checked});playerController?.setHealth(hp);
 // Match ground travel to the injured gait, including the 40% spawn state.
 armyCargoMesh?.userData.updateLights(time);
 keys.sprintSpeed=playerController?.injured?5.6:undefined;
 playerStagger=Math.max(0,playerStagger-dt);if(libertyTender&&crown.near(pos.x,pos.z))libertyTender.update(time+dt);const wasReady=arrivalRaft?.pickupReady;arrivalRaft?.update(dt,time+dt,pos,!vehicle&&!traversal.airborne&&!traversal.climbing,document.hidden?0:elapsed);if(!wasReady&&arrivalRaft?.pickupReady)toast('RAFT MOORED · Board from the landing outside the waterline hatch.');if(arrivalRaft?.arrived&&!arrivalAnnounced){arrivalAnnounced=true;if(Math.hypot(pos.x-arrivalRaft.x,pos.z-arrivalRaft.z)<35){toast('FINANCIAL DISTRICT · Jump onto the dock and follow the wooden ramp to the first rooftop to collect your rifle.');toastTime=12;}}ammoLoot?.update(time,pos);ratSki?.update(dt,time,pos);libertyResident?.update(dt,pos);ensoMonk?.update(dt,pos);gramDomi?.update(dt,pos);const blend=1-Math.exp(-dt*35),dx=pendingLookX*blend,dy=pendingLookY*blend;pendingLookX-=dx;pendingLookY-=dy;const factor=sensitivity*(precisionAim?.48/AIM_ZOOM_MULTIPLIER:1);yaw-=dx*.00165*factor;pitch=T.MathUtils.clamp(pitch+dy*.0015*factor,-.65,1.05);const previousPosition=pos.clone();time+=dt;fireCD-=dt;if(reloading>0){const before=reloading;reloading=advanceReload(reloading,dt);const release=WEAPON.reload*(1-magazineReleasePhase);magazineReleased=before>release&&reloading<=release;if($('sound').checked){for(let stage=0;stage<reloadCues.length;stage++){const cue=WEAPON.reload*(1-reloadCues[stage]);if(before>cue&&reloading<=cue)reloadClick(stage);}}if(reloading===0){const result=reloadMagazine(ammo,reserveAmmo);ammo=result.ammo;reserveAmmo=result.reserve;toast('RELOADED · '+ammo+' ROUNDS');}}if(mouseDown||keys.fire)shoot();let moving=0;if(vehicle){const v=vehicle;const throttle=(keys.w?1:0)-(keys.s?1:0);v.speed+=throttle*(v.jetski?15:10)*dt;v.speed=hydrodynamicDrag(v.speed,dt,throttle);v.speed=T.MathUtils.clamp(v.speed,-8,keys.shift?44:30);const turn=(keys.a?1:0)-(keys.d?1:0);const turnDelta=turn*dt*Math.min(Math.abs(v.speed)*.08,1.3)*(v.speed<0?-1:1);v.yaw+=turnDelta;yaw+=turnDelta;orbitDelay=Math.max(0,orbitDelay-dt);if(!orbitDelay&&!mouseDown&&!cursorAim&&!precisionAim)yaw+=angleDelta(yaw,v.yaw)*(1-Math.exp(-dt*3.5));v.roll=T.MathUtils.lerp(v.roll,-turn*v.speed*.007,dt*4);const nx=v.x-Math.sin(v.yaw)*v.speed*dt,nz=v.z-Math.cos(v.yaw)*v.speed*dt;if(!blocked(nx,nz,v.jetski?.85:1.8)){v.x=nx;v.z=nz}else{if(Math.abs(v.speed)>10)hurt(8);v.speed*=-.25}pos.set(v.x,1.0+wave(v.x,v.z,time),v.z);moving=Math.abs(v.speed);}
else if(arrivalRaft?.recovering){arrivalRaft.recover(dt,pos);airborne=false;jumpVelocity=0;character.rotation.y=yaw;if(!arrivalRaft.recovering)traversal.reset();}
else{const previousHeading=traversal.state==='glide'?traversal.flight.heading:null;if(!playerController?.kicking&&!traversal.climbing&&traversal.state!=='glide')yaw+=((keys.a?1:0)-(keys.d?1:0))*dt*1.9;traversal.update(dt,pipe?.picking||playerController?.kicking||playerStagger>0?{}:keys,yaw,time,wave);if(previousHeading!==null&&traversal.state==='glide')yaw+=angleDelta(previousHeading,traversal.flight.heading);airborne=traversal.airborne;jumpVelocity=traversal.verticalSpeed;if(pipe?.picking){
   const grip=pipe.gripPosition(new T.Vector3()),dx=grip.x-pos.x,dz=grip.z-pos.z,d=Math.hypot(dx,dz);
   if(d>.44){const approach=(d-.44)*(1-Math.exp(-dt*12))/d;pos.x+=dx*approach;pos.z+=dz*approach;}
   if(d>.02)yaw=Math.atan2(-dx,-dz);
  }
  if(drinkingJug&&drinkProgress!==null&&drinkProgress<.25){
   const bottle=crownMeal.mesh.getWorldPosition(new T.Vector3()),dx=bottle.x-pos.x,dz=bottle.z-pos.z,d=Math.hypot(dx,dz);
   if(d>.37){
    const step=Math.min(d-.37,dt*1.9)/d,next=pos.clone();next.x+=dx*step;next.z+=dz*step;
    if(!traversalSurfaces.blocked(pos,next))pos.copy(next);
   }
   if(d>.02)yaw+=angleDelta(yaw,Math.atan2(-dx,-dz))*(1-Math.exp(-dt*14));
  }
  const facing=traversal.facing??yaw;character.rotation.y+=angleDelta(character.rotation.y,facing)*(1-Math.exp(-dt*12));}
if(crown?.crossedHatch(pos))exitCrown();
// Open-water travel has no artificial rectangular world boundary.
for(const v of watercraft)updateBuoyancy(v,time,dt,wave);if(vehicle)pos.set(vehicle.x,vehicle.mesh.position.y+.7,vehicle.z);
if(!vehicle&&traversal.swimming){wadingDistance+=dt*T.MathUtils.clamp(.65+Math.hypot(pos.x-previousPosition.x,pos.z-previousPosition.z)/Math.max(dt,.001)*.18,.65,1.25);if(wadingDistance>2.2667){wadingDistance%=2.2667;if($('sound').checked)waterImpactAudio.play('stroke');waterEffects.swimStroke(pos.x,pos.z,time,yaw);}}else wadingDistance=0;
const supportFloor=traversalSurfaces.floor(pos.x,pos.z,pos.y+.1);
const stepSurface=footstepSurface(pos,supportFloor,walkwayFloor(pos.x,pos.z,pos.y+.1),docks,!vehicle&&!airborne&&!traversal.climbing&&!traversal.swimming&&!arrivalRaft?.recovering&&!arrivalRaft?.supported(pos));
const woodStride=advanceWoodStride(woodDistance,Math.hypot(pos.x-previousPosition.x,pos.z-previousPosition.z),!!stepSurface,!!keys.shift);woodDistance=woodStride.distance;if(woodStride.step&&$('sound').checked)woodFootsteps.play(!!keys.shift,stepSurface);
magazineVelocity.subVectors(pos,previousPosition).multiplyScalar(1/Math.max(.001,dt)).clampLength(0,32);character.position.copy(pos);character.rotation.x=0;character.rotation.z=0;if(arrivalRaft?.supported(pos)&&!airborne&&!vehicle){const difference=yaw-arrivalRaft.yaw;character.rotation.x=arrivalRaft.mesh.rotation.x*Math.cos(difference)*.65;character.rotation.z=arrivalRaft.mesh.rotation.z*Math.cos(difference)*.65;}if(vehicle){character.position.copy(vehicle.mesh.position);character.rotation.copy(vehicle.mesh.rotation)}playerController?.setRiding(!!vehicle);playerController?.setMovement(Math.hypot(pos.x-previousPosition.x,pos.z-previousPosition.z)/dt,!vehicle&&!airborne&&!traversal.climbing,traversal.swimming,(keys.s&&!keys.w)?-1:1);playerController?.setTraversal(traversal.state,traversal.phase,traversal.crouching,traversal.climbSpeed,traversal.lateralSpeed,traversal.mantleProgress);if(arrivalRaft?.recovering)playerController?.setTraversal('mantle',0,false,0,0,arrivalRaft.recoveryProgress);playerController?.setParachuteMotion(traversal.state==='glide'?traversal.flight:null);playerController?.setAirborne(airborne);playerController?.setVerticalSpeed(jumpVelocity);playerController?.setGroundClearance(pos.y-(supportFloor??wave(pos.x,pos.z,time)-.5));playerController?.setSprint(!!keys.shift&&!vehicle);
for(const c of crates)if(!c.collected){c.mesh.position.y=wave(c.x,c.z,time)+1;c.mesh.rotation.y=Math.sin(time*.22+c.x)*.08;c.mesh.rotation.x=Math.sin(time*1.1+c.x)*.035;c.mesh.rotation.z=Math.sin(time*.85+c.z)*.045}
for(const d of drones){if(!d.alive)continue;const distance=d.mesh.position.distanceTo(pos);d.simElapsed=(d.simElapsed||0)+dt;if(distance>1800&&d.simElapsed<.5)continue;const droneDt=Math.min(d.simElapsed,.55);d.simElapsed=0;d.cool-=droneDt;const hunt=distance<75&&approachGuard.allows(pos.x,pos.z,25);const dest=hunt?patrolDestination.set(pos.x+Math.sin(time*.3+d.angle)*16,pos.y+15,pos.z+Math.cos(time*.3+d.angle)*16):patrolTarget(d,time,patrolDestination);const delta=dest.sub(d.mesh.position);d.flightVelocity??=new T.Vector3();const desired=delta.multiplyScalar(.65).clampLength(0,hunt?8:(d.patrol?.speed??4));d.flightVelocity.lerp(desired,1-Math.exp(-droneDt*2.3));const step=d.flightVelocity.clone().multiplyScalar(droneDt),nx=d.mesh.position.x+step.x,nz=d.mesh.position.z+step.z;if(approachGuard.allows(nx,nz,6)&&!nearbyBuildings(nx,nz,40).some(b=>pointInBuilding(b,nx,nz,3)&&d.mesh.position.y+step.y<b.h+3))d.mesh.position.add(step);else{d.flightVelocity.x*=Math.exp(-droneDt*8);d.flightVelocity.z*=Math.exp(-droneDt*8);if(approachGuard.allows(nx,nz,6))d.mesh.position.y+=droneDt*3;}const heading=Math.atan2(pos.x-d.mesh.position.x,pos.z-d.mesh.position.z);d.mesh.rotation.y+=angleDelta(d.mesh.rotation.y,heading)*(1-Math.exp(-droneDt*2.4));d.mesh.rotation.z=0;if(d.nearDetail)animateDrone(d,droneDt,time,collisionMeshes);if(hunt&&distance<65&&d.cool<0){const hitPoint=playerController?.getHitPoint()??pos.clone().add(new T.Vector3(0,1,0));const dir=hitPoint.clone().sub(d.mesh.position);const ray=new T.Raycaster(d.mesh.position,dir.clone().normalize(),1,dir.length());const hits=ray.intersectObjects(collisionMeshes,false).filter(h=>h.object.geometry?.type==='BoxGeometry'&&h.distance<dir.length()-3);if(!hits.length){const muzzle=d.mesh.position.clone().addScaledVector(dir.clone().normalize(),.55);muzzle.y-=.18;droneShots.fire(muzzle,hitPoint);if($('sound').checked){const dx=d.mesh.position.x-pos.x,dz=d.mesh.position.z-pos.z;gunshotAudio.play({distance,pan:(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(1,distance)});}hurt(100/3,d.mesh.position,hitPoint,'drone-'+(++bulletSerial))}d.cool=2.2+Math.random()}}
tacticalScouts?.update(dt,pos,false);interaction();}
function updateCamera(dt){
 if(!started){camera.position.set(12,12,105);look.set(-30,45,-220);camera.lookAt(look);return}
 const distance=crown?.inside?1.55:vehicle?5.0:traversal.state==='glide'?7:traversal.climbing?4.0:airborne?4.2:3.1;
 const pivot=pos.clone().add(new T.Vector3(0,vehicle?.45:1.35,0));
 const right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
 const offset=new T.Vector3(Math.sin(yaw)*Math.cos(pitch)*distance,Math.sin(pitch)*distance+.35,Math.cos(yaw)*Math.cos(pitch)*distance).addScaledVector(right,vehicle?.2:.45);
 const desired=pivot.clone().add(offset);
 const ray=new T.Ray(pivot,desired.clone().sub(pivot).normalize());let safeDistance=crown?.inside?crown.cameraDistance(pivot,desired):traversalSurfaces.cameraDistance(pivot,desired);
 for(const b of nearbyBuildings(pos.x,pos.z,20)){if(b.traversalMesh)continue;const bounds=new T.Box3(new T.Vector3(b.x-b.w/2-.25,-5,b.z-b.d/2-.25),new T.Vector3(b.x+b.w/2+.25,b.h-3.8,b.z+b.d/2+.25));const hit=ray.intersectBox(bounds,new T.Vector3());if(hit)safeDistance=Math.min(safeDistance,Math.max(.65,pivot.distanceTo(hit)-.2));}
 desired.copy(ray.at(safeDistance,new T.Vector3()));desired.y=Math.max(desired.y,wave(desired.x,desired.z,time)+.65);
 carryRaftCamera(camera,arrivalRaft,pos,active&&!paused&&!airborne&&!vehicle&&!cameraSnap&&!arrivalIntro.active);
 if(cameraSnap){camera.position.copy(desired);cameraSnap=false}else camera.position.lerp(desired,1-Math.exp(-dt*18));
 // Recheck the smoothed camera arm so wall avoidance remains immediate.
 const arm=camera.position.clone().sub(pivot);if(crown?.inside)safeDistance=Math.min(safeDistance,crown.cameraDistance(pivot,camera.position));if(arm.length()>safeDistance)camera.position.copy(pivot).add(arm.setLength(safeDistance));
 camera.position.y=Math.max(camera.position.y,wave(camera.position.x,camera.position.z,time)+.65);
 look.copy(pivot).add(new T.Vector3(-Math.sin(yaw)*Math.cos(pitch)*10,-Math.sin(pitch)*10,-Math.cos(yaw)*Math.cos(pitch)*10));
 camera.lookAt(look);camera.fov=T.MathUtils.lerp(camera.fov,precisionAim?AIM_FOV:vehicle?60+Math.min(Math.abs(vehicle.speed)*.10,4):58,1-Math.exp(-dt*6));camera.updateProjectionMatrix();
}


const minimap=createMinimap($('map'),buildings,docks,()=>arrivalRaft);function hud(){ updateNeighborhood($('neighborhood'),pos); $('health').textContent=Math.ceil(hp);$('healthbar').style.width=hp+'%';$('ammo').textContent=!arrivalWeapon?.owned?'UNARMED':reloading>0?'··':ammo;$('crosshair').style.visibility=arrivalWeapon?.owned?'visible':'hidden';$('reserveAmmo').textContent=reserveAmmo;$('kills').textContent=`${kills} DRONES`;$('credits').textContent=`${credits} SALVAGE`;$('vehicle').textContent=vehicle?`${vehicle.jetski?'JET SKI':'MOTORBOAT'} · ${Math.round(Math.abs(vehicle.speed)*3.6)} KM/H`:(traversal.climbing?'CLIMBING · F RELEASE':traversal.state==='glide'?'PARACHUTE':airborne?'FALLING · P PARACHUTE':traversal.crouching?'CROUCHING':ground(pos.x,pos.z)?keys.shift?'RUNNING':'ON FOOT':keys.shift?'FAST WADING':'WADING');const heading=(((-yaw*180/Math.PI)%360)+360)%360;$('compass').textContent=`${heading<45||heading>315?'N':heading<135?'E':heading<225?'S':'W'} ─── ${String(Math.round(heading)).padStart(3,'0')}° ───`;
minimap.draw(pos,vehicle?vehicle.yaw:character.rotation.y,crates,drones,home,ammoLoot?.items||[],tacticalScouts?.actors||[],policePatrol?.roots??[]);}

function animate(){requestAnimationFrame(animate);gpuTiming.nextFrame();frameMonitor.begin(active&&!paused);const elapsed=clock.getDelta(),dt=Math.min(elapsed,.05);frame++;if(active)update(dt,elapsed);else if(!started)time+=dt;if(active&&!paused&&propKickTime>=0){propKickTime-=dt;if(propKickTime<0&&!playerSurvival.dead){if(!arrivalDock?.props.kick(pos,yaw))rooftopCamps?.kick(pos,yaw);}}arrivalDock?.props.update(active&&!paused?dt:0,time,pos);droneExplosions.update(paused?0:dt);droneShots.update(paused?0:dt);arrivalIntro.update(dt,active&&!paused&&!document.hidden,$('sound').checked);arrivalIntro.restore(camera);updateCamera(dt);arrivalIntro.camera(camera,paused?0:dt,pos);raftDialogue.update(tacticalScouts?.actors[0],tacticalScouts?.bumpContacts,pos,!arrivalRaft?.awaitingPickup&&active&&!paused&&!document.hidden&&$('sound').checked,arrivalIntro.active);document.body.classList.toggle('arrival-cinematic',arrivalIntro.active);damageDirections.update(paused?0:dt,camera,pos,active&&!paused);droneVisibility(pos,graphicsMode);updateDroneBeacons(time,camera);parachute.update(traversal.inflation,time,traversal.state==='ground',paused?0:dt,traversal.flight);explorableRuin?.update(pos,graphicsMode);rooftopWalkways?.userData.update(pos,graphicsMode);lowerEastSideSpawn?.update?.(pos,time);rooftopLitter?.update(time,pos,graphicsMode);greenhouses?.update(time,pos,graphicsMode);rooftopCamps?.update(active&&!paused?dt:0,time,pos,graphicsMode);rooftopResidents?.update(active&&!paused?dt:0,pos,active&&!paused&&!document.hidden&&$('sound').checked&&!raftDialogue.busy);floatingCones?.update(time,pos,high);cyberCity?.update(time,pos,graphicsMode,camera);updateEnvironment(pos,time,dt,wave,high?'high':'low');const sky=scene.getObjectByName('atmosphere-sky');if(sky){sky.position.copy(camera.position);sky.material.uniforms.skyTime.value=time;sky.material.uniforms.cloudOctaves.value=graphicsPresets[graphicsMode].cloudOctaves;}water.position.set(camera.position.x,0,camera.position.z);water.far.position.copy(water.position);updateMarineFog(time,solarLight,graphicsMode,!crown?.inside);updateCity(pos,camera,innerHeight);if(frame%12===0)updateGeographicSigns(pos,!high);const sun=scene.getObjectByName('city-sun');if(sun){if(frame%12===0||frame===1)solarTarget=solarTransmission(time,graphicsPresets[graphicsMode].cloudOctaves);solarLight+=(solarTarget-solarLight)*(1-Math.exp(-dt*3));sun.intensity=(.28+solarLight*1.22)*renderSettings.sunlight;followPlayerShadow(sun,pos);crown?.setSunlight(solarLight,time);sunShafts.update(camera,time,crown?.inside?0:solarLight,graphicsMode,renderer);const lesRays=lesSkyRayStrength(pos);rooftopSunbeams(camera,!crown?.inside&&graphicsMode!=="low"?(lesRays>0&&pos.y<8?0:pos.y>6?ground(pos.x,pos.z):null):null,solarLight,graphicsMode,time,lesRays);}characterContacts.begin(sun);

if(!paused&&!playerSurvival.dead){const aimRay=new T.Raycaster();aimRay.setFromCamera(cursorAim?aimPointer:new T.Vector2(),camera);const localAim=character.worldToLocal(aimRay.ray.at(100,new T.Vector3())).normalize();playerController?.setAim(localAim,!!arrivalWeapon?.owned&&!pipe?.equipped&&(precisionAim||cursorAim||mouseDown));playerController?.setReload(reloading);playerController?.update(dt);if(magazineReleased){const mag=playerController?.releasedMagazine;if(mag)droppedMagazines.drop(mag,magazineVelocity);magazineReleased=false;}pipe?.update(dt,!vehicle&&!airborne&&!traversal.swimming&&!traversal.climbing&&!eatingAction.active&&!playerController?.kicking&&traversal.state!=='glide');}if(!paused){if(playerSurvival.dead){if(ended)tacticalScouts?.update(dt,pos,true);playerRagdoll?.update(dt,time,true);if(playerRagdoll?.active)pos.copy(playerRagdoll.position);}bloodEffects.update(dt,time,camera);}playerHitAudio.setEnabled(!paused&&$('sound').checked);woodFootsteps.enabled(active&&$('sound').checked);waterImpactAudio.setEnabled(active&&!paused&&$('sound').checked);scoutDeathAudio.update(camera,active&&!paused&&!document.hidden&&$('sound').checked);scoutVoice.update(dt,tacticalScouts?.actors??[],tacticalScouts?.bumpContacts,pos,!arrivalRaft?.awaitingPickup&&active&&!paused&&!document.hidden&&$('sound').checked&&!raftDialogue.busy);rooftopCat?.update(dt,pos,active&&!paused&&!document.hidden&&!playerSurvival.dead,$('sound').checked,!raftDialogue.busy&&!arrivalIntro.active);dockRobots?.update(dt,pos,active&&!paused&&!document.hidden,$('sound').checked,!raftDialogue.busy&&!arrivalIntro.active);policePatrol?.update(active&&!paused?dt:0,time,pos);fishingBoat?.update(active&&!paused&&!document.hidden?dt:0,time,pos,vehicle?[vehicle]:[]);if(active)waterEffects.update(dt,time,vehicle??(arrivalRaft&&Math.hypot(pos.x-arrivalRaft.x,pos.z-arrivalRaft.z)<120?arrivalRaft:null),ratSki?.craft,arrivalRaft&&Math.hypot(pos.x-arrivalRaft.x,pos.z-arrivalRaft.z)<180?arrivalRaft:null,pos);factionOutposts?.update(time,pos);engineAudio.update(vehicle??(arrivalRaft&&Math.hypot(pos.x-arrivalRaft.x,pos.z-arrivalRaft.z)<100?arrivalRaft:null),active&&!paused&&$('sound').checked,dt,camera.position,Math.atan2(-camera.matrixWorld.elements[2],camera.matrixWorld.elements[0]));harborAmbience.update(arrivalRaft,arrivalDock?.plan,camera.position,camera,active&&!paused&&!document.hidden&&$('sound').checked,arrivalIntro.active,raftDialogue.busy);droneAudio.update(pos,yaw,time,active&&$('sound').checked);factionAudio.update(pos,time,active&&$('sound').checked);for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;if(e.vel){e.vel.y-=9.8*dt;e.mesh.position.addScaledVector(e.vel,dt)}if(e.wake){e.mesh.scale.multiplyScalar(1+dt*.8);e.mesh.material.opacity=.27*e.life/e.max}if(e.life<=0){scene.remove(e.mesh);e.mesh.geometry.dispose();e.mesh.material.dispose();effects.splice(i,1)}}updateLibertyWater(time,wave,pos);water.material.uniforms.time.value=time;water.material.uniforms.eye.value.copy(camera.position);if(started){const probeStart=performance.now();cityProbe.update(pos,time,true,camera);renderer.userData.reflectionCpuMs=performance.now()-probeStart;}updateSkylineLandmarks(camera);
 if(active){
  if(vehicle&&!playerSurvival.dead)characterContacts.rider(vehicle.mesh,!renderer.shadowMap.enabled);
  else if(!traversal.swimming&&!playerSurvival.dead)characterContacts.actor(playerController?.root,pos,traversalSurfaces.floor,!renderer.shadowMap.enabled);
  for(const a of tacticalScouts?.actors??[])if(!a.dead&&a.controller.root.visible&&a.p.distanceToSquared(pos)<35**2){
   if(a.boat)characterContacts.rider(a.boat.mesh,!renderer.shadowMap.enabled);
   else characterContacts.actor(a.controller.root,a.controller.root.position,traversalSurfaces.floor,!renderer.shadowMap.enabled);
  }
  for(const a of dockRobots?.actors??[])if(!a.dead&&a.root.visible&&a.root.position.distanceToSquared(pos)<35**2)characterContacts.actor(a.root,a.root.position,traversalSurfaces.floor,!renderer.shadowMap.enabled);
  for(const root of [libertyResident?.root,ensoMonk?.root,gramDomi?.root,...(rooftopResidents?.roots??[])])if(root?.visible&&root.position.distanceToSquared(pos)<35**2)characterContacts.actor(root,root.position,traversalSurfaces.floor,!renderer.shadowMap.enabled);
 }
 if(active&&rooftopCat?.root.visible)characterContacts.fireActor(rooftopCat.root,rooftopCat.root.position,true);
 if(rooftopCat?.root.visible)characterContacts.add(rooftopCat.root.position,traversalSurfaces.floor,!renderer.shadowMap.enabled,.6*CAT_HEIGHT/.48,.85,CAT_HEIGHT);
 campShadows?.update(time,pos,renderer.shadowMap.enabled&&active,active?characterContacts:null,traversalSurfaces.floor);characterContacts.end();
gpuTiming.begin('localShadows');try{surfaceShadows.update(pos,sun,time,graphicsMode,started,!!crown?.inside);}finally{gpuTiming.end('localShadows');}renderer.userData.localShadows=surfaceShadows.stats;
crown?.updateReflections(renderer,camera,character,time,graphicsMode);
arrivalDock?.updateReflection(renderer,camera,time,graphicsMode);
if(active&&!paused)droppedMagazines.update(dt);urbanWater.update(pos);updateMoisture(active&&!paused?dt:0,time,traversal.swimming);gpuTiming.begin('scene');try{renderWithFocus(scene,camera,dt,active&&!paused&&!playerSurvival.dead&&precisionAim&&!arrivalIntro.active,cursorAim?aimPointer:null,graphicsMode,active&&!paused);}finally{gpuTiming.end('scene');}frameMonitor.end(active,high);if(started&&frame%3===0)hud();if(toastTime>0){toastTime-=dt;if(toastTime<=0)$('toast').style.opacity=0}}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});$('credits').textContent=credits+' SALVAGE';animate();

const startButton=$('start');
async function preparePlayer(){
 loadingStatus('');startButton.disabled=true;startButton.textContent='LOADING OPERATIVE · 0%';if(playerController){character.remove(playerController.root);playerController=null;}
 try{
  engineAudio.start();const harborReady=harborAmbience.prepare(engineAudio.context);
  await loadNeighborhoods();
  if(!buildings.some(b=>b.p)){await loadManhattan(scene,buildings,p=>{startButton.textContent='LOADING MANHATTAN…';});factionOutposts=addFactionOutposts(scene,docks,watercraft);await loadGeographicSigns(scene,nearbyBuildings,pointInBuilding,environmentBlocked);}
  if(!watercraft.some(v=>v.arrivalSupply)){
   const berth=arrivalJetSkiPosition(geo,(x,z,r)=>!blocked(x,z,r,true)&&!watercraft.some(v=>!v.arrivalSupply&&Math.hypot(x-v.x,z-v.z)<r+3)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r));
   const ski=makeBoat(berth.x,berth.z,true);ski.arrivalSupply=true;ski.spawnX=berth.x;ski.spawnZ=berth.z;ski.spawnYaw=ski.yaw=berth.yaw;ski.mesh.rotation.y=berth.yaw;watercraft.push(ski);
  }
  const progress=[0,0],report=(i,p)=>{progress[i]=p;startButton.textContent=`LOADING MODELS · ${Math.round((progress[0]+progress[1])/2)}%`;};
  if(!watercraft.some(v=>v.lesSupply)){
   const landing=lowerEastSideLanding(geographicSignReport());
   const ski=makeBoat(landing.x-5.5,landing.z,true);
   ski.lesSupply=true;ski.spawnX=ski.x;ski.spawnZ=ski.z;ski.spawnYaw=ski.yaw=0;
   ski.mesh.name='Lower East Side dock jet ski';watercraft.push(ski);
  }
  const [loadedPlayer]=await Promise.all([loadPlayer(p=>report(0,p)),installJetSkis(watercraft,p=>report(1,p))]);
  playerController=loadedPlayer;playerController.setArmed(false);character.add(playerController.root);
  if(!encountersDistributed){distributeEncounters(crates,drones,geo,(x,z,r)=>!blocked(x,z,r)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r),(x,z)=>Math.max(0,...nearbyBuildings(x,z,40).filter(b=>pointInBuilding(b,x,z,40)).map(b=>b.h-4)));encountersDistributed=true;}
  if(!arrivalRaft)arrivalRaft=createArrivalRaft(scene,geo,wave,(x,z,r)=>!blocked(x,z,r,true)&&!watercraft.some(v=>!v.arrivalSupply&&Math.hypot(x-v.x,z-v.z)<r+3)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r));
  if(!crown)crown=createLibertyInterior(scene,geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),arrivalRaft.pickupBerth);
  if(!pipe)pipe=createSalvagePipe(crown.pipeMount,playerController,pipeContact);
  if(!libertyTender)libertyTender=createLibertyTender(scene,geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),arrivalRaft.pickupBerth,wave);
  if(!libertyTender.mesh.getObjectByName('raft-dead-doctor')){startButton.textContent='LOADING RESCUE RAFT…';await loadRaftDoctor(libertyTender);}
  if(!ratSki)ratSki=createLibertyRatSki(scene,watercraft.find(v=>v.arrivalSupply).mesh.children[0],arrivalRaft,geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),wave);
  cityProbe.setHarbor([...watercraft,ratSki.craft],libertyTender.mesh,crown.pier);
  if(!arrivalDock)arrivalDock=createArrivalDock(scene,docks,arrivalRaft.route);
  if(!lowerEastSideSpawn){lowerEastSideSpawn=createLowerEastSideLanding(scene,docks,geographicSignReport());addLesDockDetail(scene,lowerEastSideSpawn,buildings);addLesNeighborhood(scene,lowerEastSideSpawn,buildings);}
  if(!libertyResident){libertyResident=createLibertyDockResident(scene,lowerEastSideResidentPlacement(lowerEastSideSpawn));libertyResident.root.name='Lower East Side dock crowman';}
  if(!fishingBoat){startButton.textContent='LOADING FISHING BOAT…';fishingBoat=await createFishingBoat(scene,wave);cityProbe.setFishing(fishingBoat);scene.userData.fishingBoat=fishingBoat;}
  cityProbe.setDock(scene.getObjectByName('eldridge-canal-fast-travel-landing'));
  if(!dockDumpsters)dockDumpsters=addDockDumpsters(scene,crown,lowerEastSideSpawn);
  cityProbe.setArrival(arrivalRaft,arrivalDock);
  const arrivalSki=watercraft.find(v=>v.arrivalSupply);
  if(arrivalSki){const berth=arrivalJetSkiPosition(geo,(x,z,r)=>!blocked(x,z,r,true)&&!watercraft.some(v=>v!==arrivalSki&&Math.hypot(x-v.x,z-v.z)<r+3)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r),arrivalRaft.route);arrivalSki.x=arrivalSki.spawnX=berth.x;arrivalSki.z=arrivalSki.spawnZ=berth.z;arrivalSki.yaw=arrivalSki.spawnYaw=berth.yaw;arrivalSki.mesh.position.set(berth.x,wave(berth.x,berth.z,time),berth.z);arrivalSki.mesh.visible=true;}
  if(!ammoLoot)ammoLoot=createAmmoLoot(scene,buildings,pointInBuilding,(x,z,r)=>!blocked(x,z,r)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r),traversalSurfaces,environmentRoofOccupied,wave);
  if(!greenhouses){const legacy=planRooftopCamps(buildings,pointInBuilding,environmentRoofOccupied,traversalSurfaces.floor,ammoLoot.items);greenhouses=createGreenhouses(scene,buildings,pointInBuilding,environmentRoofOccupied,traversalSurfaces,legacy.items,ammoLoot.items);}
  if(!rooftopCamps){const placement=planSettlements(greenhouses.plan.items,pointInBuilding,environmentRoofOccupied,traversalSurfaces.floor,ammoLoot.items);rooftopCamps=createRooftopCamps(scene,buildings,pointInBuilding,(x,z,r,y,h)=>environmentRoofOccupied(x,z,r,y,h)||greenhouses.blocked(new T.Vector3(x,y,z),new T.Vector3(x,y,z),r,h),traversalSurfaces,ammoLoot.items,nearbyBuildings,placement);}
  if(!rooftopWalkways){
   const occupied=(x,z,r,y,h)=>ammoLoot.items.some(a=>Math.abs(a.y-y)<2.5&&Math.hypot(a.x-x,a.z-z)<r+1.2)||bridgeBlocked(x,y,z,r,h)||environmentRoofOccupied(x,z,r,y,h)||greenhouses.blocked(new T.Vector3(x,y,z),new T.Vector3(x,y,z),r,h)||rooftopCamps.blocked(new T.Vector3(x,y,z),new T.Vector3(x,y,z),r,h);
   const plan=await planWalkways(buildings,pointInBuilding,occupied),arrival=arrivalScaffold(arrivalDock.plan,buildings,pointInBuilding,occupied);
   addArrivalWindowUnits(scene,arrival);
   rooftopWalkways=await addWalkways(scene,[...plan.links,...arrival.links],traversalSurfaces.blocked);
   addLesWalkwayWeathering(scene,walkways);
   scoutArrival={raft:arrivalRaft,dock:arrivalDock.plan,links:arrival.links,building:arrival.building,greenhouseRoofs:new Set(greenhouses.plan.items.map(g=>g.building))};
   if(!arrivalWeapon)arrivalWeapon=createArrivalWeapon(scene,playerController.weapon,arrivalWeaponPosition(arrival,pointInBuilding,occupied,traversalSurfaces));scene.userData.walkwayCoverage={eligible:plan.eligible,connected:rooftopWalkways.userData.coverage.connected,links:rooftopWalkways.userData.coverage.segments,arrivalFlights:arrival.links.length};
  }
  if(!campShadows)campShadows=createCampShadows(scene,rooftopCamps.bodies);
  if(!rooftopLitter){
   const litterPoint=new T.Vector3();
   const occupied=(x,z,r,y,h)=>{
    litterPoint.set(x,y,z);
    return shelterContains(firstRoofShelter,x,z,r,y,h)||cargoContains(armyCargo,x,z,r,y,h)||environmentRoofOccupied(x,z,r,y,h)||bridgeBlocked(x,y,z,r+1,h)||
     ammoLoot.items.some(a=>Math.abs(a.y-y)<2&&Math.hypot(a.x-x,a.z-z)<r+1.6)||
     greenhouses.reserved(litterPoint,r+.3)||
     (walkwayFloor(x,z,y+1.5)??-Infinity)>=y-.1||
     rooftopCamps.blocked(litterPoint,litterPoint,r+.5,h);
   };
   const dockPages=[];
   for(const deck of [...docks,crown.paperDeck]){
    const liberty=deck===crown.paperDeck,height=deck.height??3;
    const offsets=[[3.15,.85,.6],[5.2,-.48,1.8],[-4.5,-2.45,3.4],[-2,2.5,4.8]];
    // Spread additional sheets across each deck, with a different phase per dock.
    const phase=deck.x*.173+deck.z*.317;
    for(let i=0;i<10;i++){
     const u=((i*.61803398875+Math.sin(phase)*.5)%1+1)%1;
     const v=((i*.41421356237+Math.cos(phase)*.5)%1+1)%1;
     offsets.push([(u-.5)*deck.w*.8,(v-.5)*deck.d*.8,(i*2.399+phase)%(Math.PI*2)]);
    }
    for(const [dx,dz,yaw] of offsets){
     const start=new T.Vector3(deck.x+dx,height+.018,deck.z+dz);
     if(liberty)crown.pier.localToWorld(start);
     const sample=new T.Vector3();
     const page={x:start.x,y:start.y,z:start.z,yaw,scale:.82+.3*Math.abs(Math.sin(yaw)),clear(x,z){
      sample.set(x,start.y,z);
      if(liberty?crown.dockPostBlocked(sample,.38,.4):deck===arrivalDock.plan&&arrivalDock.blocked(sample,sample,.38,.4))return false;
      if(liberty)crown.pier.worldToLocal(sample);
      if(!liberty&&deck!==arrivalDock.plan&&sample.z<deck.z-deck.d/2+5)return false;
      return Math.abs(sample.x-deck.x)<deck.w/2-.45&&Math.abs(sample.z-deck.z)<deck.d/2-.45;
     }};
     if(page.clear(start.x,start.z))dockPages.push(page);
    }
   }
   const dustDocks=[];
   for(const deck of [...docks,crown.paperDeck]){
    const y=deck.height??3;
    for(const u of [-.30,0,.30])for(const v of [-.22,.22]){
     const anchor=new T.Vector3(deck.x+u*deck.w,y,deck.z+v*deck.d);
     if(deck===crown.paperDeck)crown.pier.localToWorld(anchor);
     const r=Math.min(3.15,(.5-Math.abs(u))*deck.w-.65,(.5-Math.abs(v))*deck.d-.65);
     dustDocks.push({x:anchor.x,y:anchor.y,z:anchor.z,r});
    }
   }
   rooftopLitter=createRooftopLitter(scene,nearbyBuildings,pointInBuilding,occupied,traversalSurfaces.floor,dockPages,dustDocks);
  }
  if(!brooklynBridge){brooklynBridge=createBrooklynBridge(scene,geo);for(const b of brooklynBridge.collision){buildings.push(b);registerWorldBuilding(b);}}
  if(!explorableRuin){startButton.textContent='BUILDING EXPLORABLE RUIN…';const route=arrivalRaft.route,exclude=[];for(let t=0;t<=1;t+=.025)exclude.push({x:route.start.x+(route.end.x-route.start.x)*t,z:route.start.z+(route.end.z-route.start.z)*t,w:30,d:30});const site=ruinPlacement(buildings,docks,streetMapSegments,arrivalDock.plan,exclude);explorableRuin=createExplorableRuin(scene,site);buildings.push(explorableRuin.building);registerWorldBuilding(explorableRuin.building);const oldStep=traversalSurfaces.stepSurface;traversalSurfaces.stepSurface=(...args)=>explorableRuin.step(...args)??oldStep?.(...args);scene.userData.explorableRuin=explorableRuin;}
  if(!policePatrol&&!policeLoading){policeLoading=true;await createPolicePatrol(scene,streetMapSegments,(x,z,r)=>blocked(x,z,r,true)||docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r),wave,arrivalRaft.route).then(p=>{policePatrol=p;cityProbe.setPolice(p?.boats);scene.userData.policePatrol=p;}).catch(console.error).finally(()=>policeLoading=false);}
  if(!tacticalScouts){startButton.textContent='LOADING TACTICAL SCOUTS…';tacticalScouts=await createTacticalScouts({scene,arrival:scoutArrival,passengerFactory:createRaftPassenger,player:playerController,buildings,inside:pointInBuilding,surfaces:traversalSurfaces,ammoItems:ammoLoot.items,waterItems:crates,vehicles:watercraft,playerVehicle:()=>vehicle,playerStart:arrivalRaft.mesh.position,wave,playerCorpse:()=>({item:playerSurvival,position:()=>playerRagdoll?.position.clone()??pos.clone()}),clearShot:scoutClearShot,onShot:(from,to)=>{tracer(from,to);if($('sound').checked){const distance=from.distanceTo(pos);if(distance<250)gunshotAudio.play({distance,pan:(from.x-pos.x)/Math.max(1,distance)});}},onPlayerHit:(id,from,to)=>hurt(100/3,from,to,id),onDeath:a=>{if(a.authoredPassenger)raftDialogue.stop();scoutDeathAudio.play(a,camera,active&&!paused&&$('sound').checked);},onBlood:(p,source)=>bloodEffects.burst(p,source),onSplash:p=>{if(p.distanceTo(pos)<150)waterEffects.splash(p.x,p.z,time);}});scene.userData.tacticalScouts=tacticalScouts;}
  if(!rooftopCat){startButton.textContent='LOADING ROOFTOP COMPANION…';rooftopCat=await createRooftopCat({scene,weapon:arrivalWeapon.root.position,arrivalRoof:scoutArrival.building,graph:tacticalScouts.graph,surfaces:traversalSurfaces});scene.userData.rooftopCat=rooftopCat;}
  if(!armyCargo && rooftopCat){
   const sample=new T.Vector3(),occupied=(x,z,r,y,h)=>{
    sample.set(x,y,z);
    return environmentRoofOccupied(x,z,r,y,h)||bridgeBlocked(x,y,z,r,h)||
     (walkwayFloor(x,z,y+1.5)??-Infinity)>=y-.15||greenhouses.reserved(sample,r)||
     rooftopCamps.blocked(sample,sample,r,h)||ammoLoot.items.some(a=>Math.abs(a.y-y)<2.5&&Math.hypot(a.x-x,a.z-z)<r+1.2)||
     Math.hypot(arrivalWeapon.root.position.x-x,arrivalWeapon.root.position.z-z)<2.5;
   };
   armyCargo=armyCargoSite(scoutArrival.building,rooftopCat.root.position,pointInBuilding,occupied,traversalSurfaces.floor);
   if(armyCargo){
    armyCargoMesh=createArmyCargo(armyCargo);scene.add(armyCargoMesh);
    const oldFloor=traversalSurfaces.floor,top=armyCargo.y+cargoHeight;
    traversalSurfaces.floor=(x,z,ceiling)=>{
     const surface=oldFloor(x,z,ceiling);
     return top<=ceiling&&cargoContains(armyCargo,x,z,0,armyCargo.y,1)?Math.max(surface??-Infinity,top):surface;
    };
    const oldBlocked=traversalSurfaces.blocked;
    traversalSurfaces.blocked=(a,b,r=.36,h=1.75)=>cargoContains(armyCargo,b.x,b.z,r,b.y,h)||oldBlocked(a,b,r,h);
   }
  }
  if(!firstRoofShelter&&scoutArrival){
   const sample=new T.Vector3(),landing=scoutArrival.links.at(-1).end;
   const occupied=(x,z,r,y,h)=>{
    sample.set(x,y,z);
    return cargoContains(armyCargo,x,z,r,y,h)||environmentRoofOccupied(x,z,r,y,h)||bridgeBlocked(x,y,z,r,h)||
     (walkwayFloor(x,z,y+1.5)??-Infinity)>=y-.15||greenhouses.reserved(sample,r)||rooftopCamps.blocked(sample,sample,r,h)||
     ammoLoot.items.some(a=>Math.abs(a.y-y)<2.5&&Math.hypot(x-a.x,z-a.z)<r+1.2)||
     sample.distanceTo(arrivalWeapon.root.position)<r+2||sample.distanceTo(rooftopCat.root.position)<r+1.2;
   };
   firstRoofShelter=shelterSite(scoutArrival.building,landing,pointInBuilding,occupied,traversalSurfaces.floor);
   if(firstRoofShelter){
    scene.add(createShelter(firstRoofShelter));
    const oldBlocked=traversalSurfaces.blocked;
    traversalSurfaces.blocked=(a,b,r=.36,h=1.75)=>shelterContains(firstRoofShelter,b.x,b.z,r,b.y,h)||oldBlocked(a,b,r,h);
   }
  }
  playerRagdoll??=createRagdoll(playerController,traversalSurfaces,wave,{splash:p=>waterEffects.splash(p.x,p.z,time)});
  if(!gramDomi)gramDomi=createGramDomi(scene,docks,geo(-73.9728,40.7586));
  if(!dockRobots){startButton.textContent='LOADING DOCK CHARACTERS…';dockRobots=await createDockRobots(scene,arrivalDock,toast);scene.userData.dockRobots=dockRobots;}
  if(!ensoMonk)ensoMonk=createEnsoMonk(scene,docks,{floor:traversalSurfaces.floor,wave,time:()=>time});
  if(!floatingCones){startButton.textContent='LOADING FLOATING DEBRIS…';floatingCones=await loadFloatingCones(scene,buildings,nearbyBuildings,pointInBuilding,docks,wave);floatingCones.update(time,pos,high);}
  if(!rooftopResidents&&!rooftopResidentsLoading){rooftopResidentsLoading=true;await createRooftopResidents(scene,rooftopCamps.plan.items,traversalSurfaces).then(value=>{rooftopResidents=value;}).catch(error=>console.error('Rooftop resident loading failed',error)).finally(()=>{rooftopResidentsLoading=false;});}
  rooftopResidents?.reset();
  if(!cyberCity)cyberCity=createCyberCity(scene,buildings,nearbyBuildings,pointInBuilding,water.material,docks,{
    damage:(...hit)=>droneExplosions.damage(...hit),
    trail:(point,velocity)=>droneExplosions.trail(point,velocity),
    collision:shuttleImpactDetector(nearbyBuildings,wave),
    impact:(point,kind,velocity)=>{
     const distance=point.distanceTo(pos);
     if(kind==='water'){
      waterEffects.shuttleSplash(point,time,velocity);
      if($('sound').checked)waterImpactAudio.play('landing',distance);
     }else{
      droneExplosions.burst(point,velocity);
      if($('sound').checked)waterImpactAudio.explode(distance,((point.x-pos.x)*Math.cos(yaw)-(point.z-pos.z)*Math.sin(yaw))/Math.max(1,distance));
     }
    }
   });cyberCity.update(time,pos,graphicsMode);
  startButton.textContent='PREPARING HARBOR REFLECTIONS…';
  const harbor=arrivalRaft.mesh.position.clone(),warmCamera=camera.clone();
  const liberty=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat);
  await streamLibertyDetail(harbor);
  warmCamera.position.copy(harborCameraPath(liberty,harbor).points[0]);
  warmCamera.lookAt(liberty.x,1.1,liberty.z);
  await cityProbe.prepare(harbor,time,warmCamera);
  rooftopWalkways?.userData.update(new T.Vector3(arrivalDock.plan.x,arrivalDock.plan.height,arrivalDock.plan.z),graphicsMode);
  await rooftopWalkways?.userData.prepare(renderer,camera);
  await harborReady;
  await arrivalDock?.props.prepare(renderer,camera);
  await prepareRooftopFire(renderer);
  startButton.textContent='PREPARING SOFT SHADOWS…';
  await surfaceShadows.prepare(harbor,scene.getObjectByName('city-sun'),time,graphicsMode);
  installWaterlineMaterials(scene,character);
  await renderer.compileAsync(scene,camera);
  await renderWithFocus.prepare(scene,camera);
  // Compilation alone does not upload vertex buffers. Exercise both ends
  // of the actual shot on the main framebuffer while the splash is up.
  const savedScissor=renderer.getScissor(new T.Vector4());
  const savedScissorTest=renderer.getScissorTest();
  try {
   renderer.setScissor(0,0,1,1);
   renderer.setScissorTest(true);
   for(const onRaft of [false,true]){
    if(onRaft){warmCamera.position.copy(harbor).add(new T.Vector3(0,3,5));warmCamera.lookAt(harbor);}
    warmCamera.updateMatrixWorld(true);
    updateSkylineLandmarks(warmCamera);
    renderer.render(scene,warmCamera);
   }
  } finally {
   renderer.setScissor(savedScissor);
   renderer.setScissorTest(savedScissorTest);
   updateSkylineLandmarks(camera);
  }
  startButton.innerHTML='ENTER THE FLOOD';startButton.disabled=false;startButton.onclick=()=>{startSoundtrack();reset();};
 }catch(error){console.error('Game loading failed',error);startButton.disabled=false;startButton.textContent='RETRY LOADING ↻';startButton.onclick=preparePlayer;loadingStatus('Loading failed: '+(error.message||'Unknown error')+'. Select Retry Loading.');}
}
preparePlayer();

document.addEventListener('visibilitychange',()=>{if(document.hidden){eatingAudio.stop();arrivalIntro.pause();}});

document.addEventListener('visibilitychange',()=>{if(document.hidden)harborAmbience.mute();});
window.addEventListener('blur',()=>harborAmbience.mute());
