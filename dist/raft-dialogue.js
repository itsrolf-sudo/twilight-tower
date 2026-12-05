export const RAFT_DIALOGUE=['raft-passenger-intro-voice-1.mp3','raft-passenger-intro-voice-2.mp3','raft-passenger-arrival-voice.mp3','raft-passenger-rooftop-voice-1.mp3','raft-passenger-rooftop-voice-2.mp3'];
export function createRaftDialogue(makeAudio=url=>new Audio(url)){
 const clips=RAFT_DIALOGUE.map(file=>{const a=makeAudio('./assets/raft-dialogue/'+file);a.preload='auto';a.loop=false;return a;});
 const [introFirst,introSecond,arrival,firstRoof,greenhouseRoof]=clips;
 let introduced=false,arrived=false,rooftop=false,greenhouse=false,queue=[],current=null,allowed=false,blocked=false,speaker=null,generation=0,starting=false,suspended=false,cancelled=false;
 const finished=a=>a.ended===true||(Number.isFinite(a.duration)&&a.duration>0&&a.currentTime>=a.duration);
 function complete(a){if(current!==a)return;a.pause();a.onended=a.onerror=null;current=null;starting=suspended=false;generation++;advance();}
 function advance(){if(cancelled||current||!queue.length||!allowed||blocked)return;current=queue.shift();current.currentTime=0;suspended=false;const a=current,token=++generation;
  a.onended=a.onerror=()=>{if(token===generation)complete(a);};play();
 }
 function play(){if(!current||starting||!allowed||blocked)return;const a=current,token=generation;if(a===arrival&&speaker)speaker.arrivalVoiceStarted=true;starting=true;suspended=false;
  Promise.resolve(a.play()).then(()=>{if(token!==generation)return;starting=false;if(!allowed||blocked){suspended=true;a.pause();}}).catch(()=>{if(token!==generation)return;starting=false;if(suspended||!allowed||blocked)return;complete(a);});
 }
 function stop(){generation++;cancelled=true;starting=suspended=false;queue=[];current=null;for(const a of clips){a.onended=a.onerror=null;a.pause();a.currentTime=0;}}
 return {get busy(){return !!current||queue.length>0;},stop,reset(){stop();cancelled=false;introduced=arrived=rooftop=greenhouse=false;speaker=null;},
 update(actor,bumps,listener,enabled,introPlaying=false){
  allowed=enabled;blocked=introPlaying;speaker=actor;
  if(actor){actor.arrivalVoiceManaged=true;actor.arrivalVoiceMuted=!enabled;}
  if(!actor||actor.dead){if(current||queue.length)stop();return;}
  if(actor.state==='RaftRide'){
   bumps?.delete(actor.id); // Raft contacts must not trigger a second conversation.
   if(!introduced&&!cancelled){introduced=true;queue.push(introFirst,introSecond);}
  }
  if(cancelled)return;
  if(actor.arrivalDockReached&&!arrived){arrived=true;queue.push(arrival);}
  if(actor.arrivalRoofReached&&!rooftop){rooftop=true;queue.push(firstRoof);}
  if(rooftop&&actor.greenhouseRoofReached&&!greenhouse){greenhouse=true;queue.push(greenhouseRoof);}
  // A finished HTMLAudioElement is paused before its queued ended event arrives.
  // Never call play() on it: that would restart it from the beginning.
  if(current&&finished(current))complete(current);
  if(!allowed||blocked){if(current){suspended=true;current.pause();}return;}
  if(current){current.volume=.9*Math.max(0,1-speaker.p.distanceTo(listener)/50);if(suspended&&!starting)play();}
  else {for(const a of clips)a.volume=.9*Math.max(0,1-speaker.p.distanceTo(listener)/50);advance();}
 }};
}
