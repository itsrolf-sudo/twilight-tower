import assert from 'node:assert/strict';
import {createRaftDialogue,RAFT_DIALOGUE} from '../dist/raft-dialogue.js';
const clips=[],played=[];
const dialogue=createRaftDialogue(url=>{const a={url,paused:true,currentTime:0,pause(){this.paused=true;},play(){this.paused=false;played.push(url.split('/').at(-1));return Promise.resolve();}};clips.push(a);return a;});
const actor={id:0,state:'RaftRide',dead:false,p:{distanceTo:()=>2}},bumps=new Set();
const update=(enabled=true,intro=false)=>dialogue.update(actor,bumps,{},enabled,intro);
const end=async i=>{await Promise.resolve();clips[i].paused=true;clips[i].onended();await Promise.resolve();};
update(true,true);assert.equal(played.length,0);assert(dialogue.busy);assert.equal(bumps.size,0);
update();await Promise.resolve();assert.deepEqual(played,[RAFT_DIALOGUE[0]]);
bumps.add(0);update();await end(0);assert.equal(played.at(-1),RAFT_DIALOGUE[1]);
clips[1].currentTime=1.2;update(false);assert(clips[1].paused);update();await Promise.resolve();assert.equal(clips[1].currentTime,1.2);

actor.arrivalDockReached=true;actor.state='ArrivalRoute';update();assert.equal(played.at(-1),RAFT_DIALOGUE[1]);
assert(!actor.arrivalVoiceStarted);await end(1);assert(actor.arrivalVoiceStarted);assert.equal(played.at(-1),RAFT_DIALOGUE[2]);await end(2);update();assert(!dialogue.busy);
assert.equal(played.filter(x=>x===RAFT_DIALOGUE[0]).length,1);assert.equal(played.filter(x=>x===RAFT_DIALOGUE[2]).length,1);
dialogue.reset();actor.arrivalDockReached=false;actor.state='RaftRide';bumps.add(0);update();await Promise.resolve();actor.dead=true;update();assert(!dialogue.busy);assert(clips.every(a=>a.paused));
dialogue.reset();actor.dead=false;actor.arrivalDockReached=true;actor.state='ArrivalRoute';update();assert.equal(played.at(-1),RAFT_DIALOGUE[2],'arrival plays even without a bump');
console.log('PASS ordered recordings, automatic one-shot conversation, intro priority, pause/mute resume, dock line, death/reset and no overlap');
// Browser completion can be observed by a frame before the ended event is delivered.
{
 const audio=[],starts=[];
 const d=createRaftDialogue(url=>{const a={paused:true,ended:false,duration:2,currentTime:0,pause(){this.paused=true;},play(){assert(!audio.some(other=>other!==this&&!other.paused),'voices must never overlap');this.paused=false;this.ended=false;starts.push(url);return Promise.resolve();}};audio.push(a);return a;});
 const a={id:7,state:'RaftRide',p:{distanceTo:()=>1}},contacts=new Set();
 const tick=()=>d.update(a,contacts,{},true);
 contacts.add(7);tick();await Promise.resolve();
 for(let i=0;i<3;i++){
  if(i===1){a.arrivalDockReached=true;tick();}
  const lateEnded=audio[i].onended;audio[i].currentTime=2;audio[i].ended=true;audio[i].paused=true;
  tick();await Promise.resolve();lateEnded(); // stale event cannot finish the next recording
  for(let j=0;j<240;j++){contacts.add(7);tick();}
 }
 assert.equal(starts.length,3);assert.equal(new Set(starts).size,3);assert(!d.busy);
 a.arrivalDockReached=false;tick();a.arrivalDockReached=true;tick();assert.equal(starts.length,3);
 d.stop();contacts.add(7);tick();assert.equal(starts.length,3,'respawn/stop cannot rearm dialogue');
 d.reset();a.arrivalDockReached=false;contacts.add(7);tick();assert.equal(starts.length,4,'explicit new journey rearms dialogue');
 assert(audio.every(x=>x.loop===false));
}
// Late promises/events from a stopped journey cannot advance a new queue.
{
 const audio=[],pending=[];
 const d=createRaftDialogue(()=>{const a={paused:true,currentTime:0,pause(){this.paused=true;},play(){this.paused=false;return new Promise((resolve,reject)=>pending.push({resolve,reject}));}};audio.push(a);return a;});
 const a={id:0,state:'RaftRide',p:{distanceTo:()=>0}},b=new Set([0]);d.update(a,b,{},true);
 const stale=audio[0].onended;d.reset();b.add(0);d.update(a,b,{},true);
 pending[0].reject(Error('stale'));await Promise.resolve();await Promise.resolve();stale();
 assert(d.busy);assert(!audio[0].paused);assert(audio.slice(1).every(x=>x.paused));
 pending[1].resolve();await Promise.resolve();d.stop();
}
console.log('PASS delayed ended events, 960 repeated contacts, persistent arrival trigger, stale promises, stop and explicit restart');

// Rooftop milestones queue once, in order, without interrupting arrival dialogue.
{
 const audio=[],starts=[];
 const d=createRaftDialogue(url=>{const a={currentTime:0,paused:true,pause(){this.paused=true;},play(){assert(!audio.some(b=>b!==this&&!b.paused));this.paused=false;starts.push(url.split('/').at(-1));return Promise.resolve();}};audio.push(a);return a;});
 const a={id:0,state:'Explore',arrivalDockReached:true,p:{distanceTo:()=>3}},tick=()=>d.update(a,new Set(),{},true);
 tick();await Promise.resolve();a.arrivalRoofReached=true;tick();a.greenhouseRoofReached=true;tick();
 assert.deepEqual(starts,[RAFT_DIALOGUE[2]]);
 for(const i of [2,3,4]){audio[i].onended();await Promise.resolve();}
 for(let i=0;i<300;i++)tick();
 assert.deepEqual(starts,RAFT_DIALOGUE.slice(2));assert(!d.busy);
 d.reset();a.arrivalDockReached=false;a.arrivalRoofReached=false;a.greenhouseRoofReached=false;tick();assert(!d.busy);
 a.arrivalRoofReached=true;tick();await Promise.resolve();a.dead=true;tick();assert(!d.busy&&audio.every(c=>c.paused));
}
const {markPassengerGreenhouseRoof}=await import('../dist/scout-arrival.js');
{
 const first={},second={},other={},arrival={building:first,greenhouseRoofs:new Set([first,second])};
 const a={authoredPassenger:true,traversal:{airborne:false,swimming:false}};
 markPassengerGreenhouseRoof(a,arrival,second);assert(!a.greenhouseRoofReached);a.arrivalRoofReached=true;
 for(const roof of [first,other,undefined]){markPassengerGreenhouseRoof(a,arrival,roof);assert(!a.greenhouseRoofReached);}
 a.traversal.airborne=true;markPassengerGreenhouseRoof(a,arrival,second);assert(!a.greenhouseRoofReached);a.traversal.airborne=false;
 markPassengerGreenhouseRoof(a,arrival,second);assert(a.greenhouseRoofReached);
}
console.log('PASS rooftop recordings queue once, correct greenhouse roof/grounding, restart and death cancellation');
