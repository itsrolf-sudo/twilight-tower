import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {createShuttleTraffic,shuttlePose} from '../dist/shuttle-traffic.js';
import {buildingIntersection,waterIntersection} from '../dist/shot-intersections.js';

// Exercise the production camera, muzzle and damage path against moving traffic.
const game=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const actions=game.slice(game.indexOf('function shuttleSightline'),game.indexOf('let climbHintAt'));
for(const range of [150,1200,3500,6200]){
 const camera=new T.PerspectiveCamera(),pose=new T.Object3D(),events=[];
 const traffic=createShuttleTraffic(new T.Scene(),[1,2,3,4].map(x=>({x,z:0,w:3,d:3,h:30})),null,{damage:(point,hits,impact)=>events.push({hits,impact})});
 const blocks=[],hud={style:{},checked:false};
 const env={T,camera,eatingAction:{},pipe:null,arrivalWeapon:{owned:true},playerStagger:0,playerController:{weaponReady:true,fire(){},getMuzzlePoint:()=>camera.position.clone().add(new T.Vector3(.35,-.5,0))},traversal:{},fireCD:0,reloading:0,ammo:15,WEAPON:{interval:.1},tacticalScouts:null,pos:camera.position,dockRobots:null,$:()=>hud,cursorAim:false,collisionMeshes:[],cyberCity:{traffic},nearbyBuildings:()=>blocks,buildingIntersection,rooftopResidents:null,rooftopCat:null,drones:[],waterIntersection,wave:()=>0,time:0,rooftopCamps:null,greenhouses:null,tracer(){},pitch:0,precisionAim:false,setTimeout(){}};
 const fire=new Function(...Object.keys(env),actions+';shoot();');
 let target;
 for(let i=0;i<=6;i++){
  const t=1+i*.18;shuttlePose(traffic.routes[0],t,0,64,pose);
  const center=pose.position.clone().add(new T.Vector3(0,1,0));const outward=new T.Vector3(center.x-550,.01,center.z-550).normalize();camera.position.copy(center).addScaledVector(outward,range);
  camera.up.set(0,1,0);camera.lookAt(center);camera.updateMatrixWorld();traffic.update(t,camera.position,'high',camera);
  const ray=new T.Ray(camera.position,outward.clone().negate());target=traffic.shot(ray,range+10).item;
  if(i===0)blocks.push({x:(center.x+camera.position.x)/2,z:(center.z+camera.position.z)/2,w:30,d:30,h:center.y+range*.5});
  fire(...Object.values(env));blocks.length=0;
  assert.equal(target.hits||0,i,'range '+range+' tick '+i+' target '+target.r+','+target.i+' events '+JSON.stringify(events));assert.equal(!!target.crash,i===6);
 }
 assert.equal(events.filter(e=>e.impact).length,6);assert(events.some(e=>!e.impact&&e.hits<6));
 console.log('Passed moving shuttle, blocked shot, progressive damage and sixth-hit failure at',range,'m');
}
