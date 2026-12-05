import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import * as T from '../dist/vendor/three.module.js';import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';import {MeshoptDecoder} from '../dist/vendor/meshopt_decoder.mjs';import {loadPlayer} from '../dist/player.js';import {inventory,bulletHit,eatGreenhouseFood} from '../dist/survival-rules.js';
async function fixture(name){const base=new URL('../dist/assets/'+name+'/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));let bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));if(manifest.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length));delete doc.images;delete doc.textures;doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const data=Buffer.concat([header,json,bin]);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}
globalThis.fetch=async url=>new Response(fs.readFileSync(new URL('../dist/'+String(url).replace(/^\.\//,''),import.meta.url)));
const player=await loadPlayer(()=>{},await fixture('player'));
player.setHealth(40);player.setMovement(4.6,true);player.setSprint(false);player.update(.016);assert.equal(player.movementAnimation,'451f617a-e458-4e14-8d4b-9a7ebab442d6');
player.setSprint(true);player.setMovement(7.4,true);for(let i=0;i<120;i++)player.update(1/60);assert.equal(player.movementAnimation,'451f617a-e458-4e14-8d4b-9a7ebab442d6');
player.setHealth(39);player.update(.016);assert(player.injured);
player.setHealth(100);player.update(.016);assert.equal(player.movementAnimation,'b7f76003-616e-4701-81fd-dada9ac1fc8a');
player.setHealth(40);player.setMovement(2,true,true);player.update(.016);assert.notEqual(player.movementAnimation,'451f617a-e458-4e14-8d4b-9a7ebab442d6');
const actor=inventory();actor.hp=40;bulletHit(actor,'first');assert(actor.hp<7&&!actor.dead);assert(eatGreenhouseFood(actor));assert.equal(actor.hp,100);assert.equal(actor.hits,0);assert(!bulletHit(actor,'first'));assert.equal(actor.hp,100);
assert(!eatGreenhouseFood(actor));for(const id of ['a','b','c'])bulletHit(actor,id);assert(actor.dead);assert(!eatGreenhouseFood(actor));
console.log('PASS actual injured clip at 40%/39%, healing restores normal run, swimming priority and duplicate-hit protection');
player.reset();player.setMovement(0,true,false);player.setArmed(true);player.setEating(0);player.update(1/60);
const food=player.root.getObjectByName('greenhouse-produce');assert(food?.visible);assert(player.eating);assert(!player.kick());
for(let i=0;i<168;i++){player.setEating(i/168);player.update(1/60);player.root.updateMatrixWorld(true);assert(food.position.toArray().every(Number.isFinite));for(const b of Object.values(player.bones))assert(b.quaternion.toArray().every(Number.isFinite));}
player.setEating(.5);player.update(1/60);player.root.updateMatrixWorld(true);
const hand=player.bones.RightHand.getWorldPosition(new T.Vector3()),head=player.bones.Head.getWorldPosition(new T.Vector3());assert(hand.distanceTo(head)<.28,'hand reaches mouth for bite');
const foot=player.bones.RightFoot.getWorldPosition(new T.Vector3());assert(foot.y<.2,'eating keeps feet planted');assert(!player.weaponReady);
player.setEating(null);player.update(.3);assert(!food.visible);player.setMovement(7.4,true);player.setSprint(true);player.setHealth(100);player.update(.3);assert.equal(player.movementAnimation,'b7f76003-616e-4701-81fd-dada9ac1fc8a');player.reset();assert(!player.eating);
console.log('PASS actual player rig eating IK, grounded feet, finite pose, food prop, holstered weapon and running recovery');

player.reset();player.setMovement(0,true);player.setArmed(false);
for(let i=0;i<149;i++)player.update(1/60);
assert.equal(player.movementAnimation,'b3bad373-1e88-4458-a5e6-1cf1e49c43c1','short stops use standing pose');
for(let i=0;i<3;i++)player.update(1/60);
assert.equal(player.movementAnimation,'b3bad373-1e88-4458-a5e6-1cf1e49c43c1','standing idle continues across 2.5 seconds');
player.setMovement(7.4,true);player.setSprint(true);player.update(1/60);assert.equal(player.movementAnimation,'b7f76003-616e-4701-81fd-dada9ac1fc8a');
player.setMovement(0,true);player.update(1/60);assert.equal(player.movementAnimation,'b3bad373-1e88-4458-a5e6-1cf1e49c43c1','movement resets idle delay');
assert(player.punch());player.update(1/60);assert.equal(player.movementAnimation,'b89f3c2c-846c-4772-8033-faa8c1becc28');
assert(!player.kick()&&!player.punch());for(let i=0;i<110;i++)player.update(1/60);
assert.equal(player.movementAnimation,'b3bad373-1e88-4458-a5e6-1cf1e49c43c1');
assert(player.kick());assert(!player.kick(),'held/repeated kick cannot restart action');player.update(1/60);assert.equal(player.movementAnimation,'1faf6762-de44-4261-96c7-444861b0e82f');
for(let i=0;i<90;i++)player.update(1/60);assert(!player.kicking);assert.equal(player.movementAnimation,'b3bad373-1e88-4458-a5e6-1cf1e49c43c1');
player.setAirborne(true,true);player.setVerticalSpeed(5);player.update(1/60);assert.equal(player.movementAnimation,'211970e9-825f-4ef7-8239-1bde7c580639');assert(!player.kick());
player.reset();player.die();player.update(.5);assert.equal(player.movementAnimation,'human_000014');
console.log('PASS replacement rig delayed idle, timer reset, kick one-shot, jump, death and legacy clip lookup');

player.reset();player.setMovement(0,true);player.setArmed(true);player.setAim(new T.Vector3(0,0,-1),false);
const magazine=player.weapon.getObjectByName('reload-magazine');assert(magazine);
let withdrawn=false,exchanged=false;
for(let frame=0;frame<=90;frame++){
 player.setReload(Math.max(0,1.5-frame/60));player.update(1/60);
 withdrawn ||= magazine.position.y<-.14;
 exchanged ||= !magazine.visible;
}
assert(withdrawn&&exchanged);assert(magazine.visible);assert.equal(magazine.position.length(),0);
console.log('PASS un-aimed reload draws rifle, exchanges magazine, and seats it at completion');

// Exercise the pipe with the real player rig, including contact-frame ownership.
const {createSalvagePipe}=await import('../dist/salvage-pipe.js');
player.reset();player.setArmed(false);
const mount=new T.Group();mount.position.set(0,.731,-.44);
let impacts=0;
const pipe=createSalvagePipe(mount,player,()=>{impacts++;return true;});
for(const fps of [30,60,144]){
 pipe.reset();assert(pipe.pickup(new T.Vector3()));
 for(let i=0;i<fps*1.3;i++){player.update(1/fps);pipe.update(1/fps,true);}
 assert(pipe.owned&&pipe.equipped&&!pipe.busy);
 const held=player.root.getObjectByName('Rusty threaded iron pipe');
 // The grip sits in the palm near the knuckles, beyond the wrist pivot.
 const palm=player.bones.RightHand.localToWorld(player.bones.RightHandMiddle1.position.clone().multiplyScalar(.88));
 assert(held&&held.getWorldPosition(new T.Vector3()).distanceTo(palm)<.03);
 const before=impacts;assert(pipe.swing());assert(!pipe.swing());
 for(let i=0;i<fps;i++){player.update(1/fps);pipe.update(1/fps,true);}
 assert.equal(impacts,before+1);
 pipe.equip(false);assert(!held.visible&&!pipe.swing());pipe.equip(true);assert(pipe.swing());pipe.update(.01,false);assert(!pipe.busy&&!held.visible);
}
console.log('PASS hand-held salvage pipe, pickup, one contact per swing, switching and cancellation at 30/60/144 Hz');

const deck=new T.Group(),landing=new T.Vector3(4,1.054,8);
deck.position.set(3,.5,5);deck.rotation.y=.7;
assert(pipe.drop(deck,landing,new T.Vector3(1,0,0)));
assert(!pipe.owned&&!pipe.equipped&&pipe.dropped&&!pipe.swing());
assert(pipe.gripPosition(new T.Vector3()).distanceTo(landing)<1e-6);
deck.position.x+=2;landing.x+=2;
const feet=landing.clone();feet.y-=.054;
assert(pipe.near(feet)&&!pipe.near(new T.Vector3()));
assert(pipe.pickup(feet));pipe.cancel();assert(pipe.dropped&&pipe.near(feet));
assert(pipe.pickup(feet));
for(let i=0;i<80;i++){player.update(1/60);pipe.update(1/60,true);}
assert(pipe.owned&&pipe.equipped&&!pipe.dropped);
pipe.reset();assert(pipe.near(new T.Vector3())&&!pipe.near(feet));
console.log('PASS dropping, moving-deck attachment, cancelled pickup, re-equipping and contract reset');

const {createCrownPantry}=await import('../dist/crown-pantry.js');
const room=new T.Group(),pantry=createCrownPantry(room,0);
room.position.set(2.48,0,-3.32);
const jugItem=pantry.nearest(new T.Vector3(-2.48,0,2.95));
const jug=jugItem.mesh.getObjectByName('Crown drinking jug');
player.reset();player.setArmed(false);
for(let i=0;i<=100;i++){
 const progress=i/100;player.setEating(progress,jug);player.update(.041);
 assert(!player.root.getObjectByName('greenhouse-produce').visible);
 assert.equal(jug.parent,player.root);
 if(i===25){assert(jug.getWorldPosition(new T.Vector3()).distanceTo(jugItem.mesh.getWorldPosition(new T.Vector3()))<.01);}
 if(i===73){
  const lip=jug.localToWorld(new T.Vector3(0,.455,0));const mouth=player.root.worldToLocal(player.bones.Head.getWorldPosition(new T.Vector3()));
  mouth.y-=.13;mouth.z-=.125;assert(lip.distanceTo(player.root.localToWorld(mouth))<.02);
  assert(jug.getObjectByName('jug-cap').position.length()>.1);
  assert(jug.getObjectByName('jug-water').scale.y<1);
 }
}
player.setEating(null);
assert.equal(jug.parent,jugItem.mesh);assert.equal(jug.getObjectByName('jug-water').scale.y,1);
assert(pantry.use(jugItem)&&!pantry.use(jugItem));
console.log('PASS crown jug reaches lips, cap clears mouth, liquid lowers and pantry consumes one bottle');
