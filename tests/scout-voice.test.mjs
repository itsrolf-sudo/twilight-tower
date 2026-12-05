import assert from 'node:assert/strict';import {createScoutVoice} from '../dist/scout-voice.js';const audio=[];const voice=createScoutVoice(url=>{const a={url,paused:true,play(){this.paused=false;this.plays=(this.plays||0)+1;return Promise.resolve();},pause(){this.paused=true;}};audio.push(a);return a;},()=>.8);const player={},a={id:1,dead:false,p:{distanceTo:()=>.7}},bumps=new Set([1]);voice.update(.1,[a],bumps,player,true);assert.equal(audio[2].plays,1);assert.equal(bumps.size,0);bumps.add(1);voice.update(20,[a],bumps,player,true);assert.equal(audio[2].plays,1);voice.update(.1,[a],bumps,player,false);assert(audio[2].paused);voice.reset();bumps.add(1);voice.update(.1,[a],bumps,player,true);assert.equal(audio[2].plays,2);console.log('PASS random clip, contact debounce, cooldown, mute and reset');

voice.reset();
const passenger={...a,id:0,authoredPassenger:true};
for(const state of ['RaftRide','Jump','Patrol']){
 passenger.state=state;
 voice.update(20,[passenger,a],new Set([passenger.id]),player,true);
}
assert.deepEqual(audio.map(clip=>clip.plays||0),[0,0,2]);
voice.update(20,[passenger,a],new Set([passenger.id,a.id]),player,true);
assert.equal(audio[2].plays,3);
console.log('PASS passenger excluded from scout voices on raft, at arrival and on rooftops, including simultaneous contacts');
