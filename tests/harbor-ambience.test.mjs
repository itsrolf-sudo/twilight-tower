import assert from 'node:assert/strict';
import {HarborAmbience,harborMix} from '../dist/harbor-ambience.js';
const open=harborMix(500,3,500,false,false,false),near=harborMix(0,3,5,true,false,false),away=harborMix(0,300,300,true,false,false);
assert(open.wind>near.wind&&open.ocean>near.ocean);assert.equal(open.dock,0);assert(near.dock>.8);assert.deepEqual(away,{wind:0,ocean:0,dock:0});
const duck=harborMix(500,3,500,false,true,false);assert(duck.wind<open.wind&&duck.ocean<open.ocean);
let last=0;for(let remaining=85;remaining>=0;remaining--){const m=harborMix(remaining,3,5,false,false,false);assert(m.dock>=last);assert(m.dock-last<.03);last=m.dock;}
let created=0,started=0,stopped=0,decoded=0,requests=0,scheduled=0;
const parameter=()=>({value:0,cancelScheduledValues(){},setTargetAtTime(v){assert(Number.isFinite(v));this.value=v;scheduled++;}});
const node=()=>({connect(){},disconnect(){}});
const context={currentTime:0,destination:{},createGain(){created++;return {...node(),gain:parameter()};},createStereoPanner(){created++;return {...node(),pan:parameter()};},createBufferSource(){created++;return {...node(),start(){started++;},stop(){stopped++;}};},async decodeAudioData(){decoded++;return {};}};
const ambience=new HarborAmbience(async()=>{requests++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)};});
await Promise.all([ambience.prepare(context),ambience.prepare(context)]);assert.equal(requests,3);assert.equal(decoded,3);assert.equal(started,3);assert(ambience.layers.every(l=>l.source.loop));
const raft={route:{end:{x:100,z:0}},mesh:{position:{x:0,y:0,z:0}},arrived:false},dock={x:100,z:0,height:1},listener={x:0,y:2,z:0},camera={matrixWorld:{elements:[1,0,0]}};
const baseline=created;for(let frame=0;frame<600;frame++){context.currentTime=frame/60;ambience.update(raft,dock,listener,camera,true);}
assert.equal(created,baseline,'steady playback allocates no audio nodes');assert(scheduled<410,'gain/pan updates bounded near 10 Hz');
ambience.update(raft,dock,listener,camera,false);assert.equal(ambience.master.gain.value,0);ambience.update(raft,dock,listener,camera,true);assert.equal(started,3,'resume must not duplicate loops');
ambience.reset();assert.equal(ambience.master.gain.value,0);ambience.dispose();assert.equal(stopped,3);
const failed=new HarborAmbience(async()=>{throw Error('offline');});await failed.prepare(context);assert(!failed.master,'asset failure cannot block gameplay');
console.log('PASS proximity crossfade, dialogue ducking, departure fade, mute/resume/reset, 3 pooled loops, 10 Hz automation and load failure');
