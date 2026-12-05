import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createArrivalIntro,ARRIVAL_INTRO_DURATION} from '../dist/arrival-intro.js';
const oldAudio=globalThis.Audio;
globalThis.Audio=class{constructor(){throw Error('Silent intro must not load or play audio');}};
const intro=createArrivalIntro(()=>({x:0,z:0})),camera=new T.PerspectiveCamera(),p=new T.Vector3(0,1,55);
intro.start(p);assert(intro.locked);intro.camera(camera,0);
assert(camera.position.y>=1&&camera.position.y<1.5);assert(Math.abs(camera.getWorldDirection(new T.Vector3()).y)<.02);
const initial=camera.position.clone();intro.pause();intro.update(20,false,false);intro.restore(camera);intro.camera(camera,0);assert(camera.position.distanceTo(initial)<1e-6,'paused intro clock stays still');
for(const fps of [30,60,144]){
 intro.start(p);let previous=null;
 const frames=Math.ceil(ARRIVAL_INTRO_DURATION*fps);
 for(let i=0;i<=frames;i++){
  intro.update(i?1/fps:0,true,false); // Camera still works with sound disabled.
  camera.position.set(i/fps*.5,4,55-i/fps*4);camera.quaternion.identity();camera.fov=58;
  const desired=camera.position.clone();intro.camera(camera,1/fps);
  assert(Number.isFinite(camera.position.x));
  if(previous)assert(camera.position.distanceTo(previous)<2,'smooth cinematic movement');previous=camera.position.clone();
  if(i===frames){assert(!intro.locked);assert(camera.position.distanceTo(desired)<.001);assert(camera.quaternion.angleTo(new T.Quaternion())<.001);}
 }
 assert(intro.active,'HUD remains hidden until handoff finishes');
 for(let i=0;i<fps*2;i++){camera.position.set(0,4,20);intro.camera(camera,1/fps);}
 assert(!intro.active);
}
intro.start(p);assert(intro.active);intro.start(p,false);assert(!intro.active,'respawning skips cinematic');
intro.start(p);intro.update(1,true);intro.start(p);intro.camera(camera,0);assert(camera.position.distanceTo(initial)<1e-6,'new game restarts camera');
globalThis.Audio=oldAudio;
console.log('PASS silent cinematic, paused/muted clock, smooth 30/60/144 FPS handoff, HUD lifecycle, respawn and restart');
