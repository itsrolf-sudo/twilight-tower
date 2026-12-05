import assert from 'node:assert/strict';
import {createEatingAction,eatingPose,EatingAudio} from '../dist/eating.js';
let healed=0,poses=[],bites=[];
const action=createEatingAction({pose:p=>poses.push(p),heal:()=>healed++,sound:{unlock(){},bite:i=>bites.push(i),stop(){}}});
assert(action.start());assert(!action.start());action.update(.5);assert.equal(healed,0);action.update(10,{running:false});assert(action.active);assert.equal(bites.length,0);
for(let i=0;i<150;i++)action.update(1/60);assert.equal(healed,1);assert.deepEqual(bites,[0,1,2]);assert(!action.active);action.update(10);assert.equal(healed,1);assert.equal(poses.at(-1),null);
for(const fps of [30,60,144]){action.start();for(let i=0;i<fps*4;i++)action.update(1/fps,{audible:false});}assert.equal(healed,4);assert.equal(bites.length,3);
action.start();action.update(1);action.update(.1,{valid:false});assert(!action.active);assert.equal(healed,4);action.update(10);assert.equal(healed,4);
assert.equal(eatingPose(0).weight,0);assert.equal(eatingPose(1).weight,0);assert.equal(eatingPose(.5).weight,1);
let created=0,started=0,stopped=0;
class AudioContext{constructor(){this.sampleRate=8000;this.currentTime=0;this.state='running';}createBuffer(n,length){created++;return {getChannelData:()=>new Float32Array(length)};}resume(){return Promise.resolve();}createBufferSource(){return {playbackRate:{},connect(){},disconnect(){},start(){started++;},stop(){stopped++;this.onended?.();}};}createBiquadFilter(){return {frequency:{},Q:{},connect(){},disconnect(){}};}createGain(){return {gain:{},connect(){},disconnect(){}};}close(){}}
const sound=new EatingAudio(AudioContext);sound.unlock();sound.unlock();assert.equal(created,1);sound.bite(0);sound.bite(1);assert.equal(started,4);assert.equal(stopped,2);sound.stop();assert.equal(stopped,4);sound.dispose();
console.log('PASS once-only delayed healing, repeat input, pause/mute, cancellation, 30/60/144Hz timing, pose blending and audio cleanup');

const earlierBites=bites.length;action.start('water');action.update(2.9);assert(action.active&&healed===4);
action.update(.1,{valid:false});assert(!action.active&&healed===4);
action.start('water');action.update(4.1);assert.equal(healed,5);
assert.equal(bites.length,earlierBites,'drinking must not trigger food crunches');
console.log('PASS drink completion, interruption and water-specific timing');
