export class ScoutDeathAudio{
 constructor(){
  this.context=null;
  const voice=url=>{const audio=new Audio(url);audio.preload='auto';audio.loop=false;return {audio,actor:null};};
  this.pool=Array.from({length:4},()=>voice('./assets/scout-voices/death.mp3'));
  this.passenger=voice('./assets/raft-dialogue/raft-passenger-death.mp3');
  this.voices=[...this.pool,this.passenger];
 }
 stop(){for(const v of this.voices){if(v.actor||!v.audio.paused){v.audio.pause();v.audio.currentTime=0;v.actor=null;}}}
 play(actor,camera,enabled){if(!enabled||actor.p.distanceTo(camera.position)>100)return;try{const c=this.context??=new AudioContext();if(c.state==='suspended')c.resume();const v=actor.authoredPassenger?this.passenger:(this.pool.find(v=>v.audio.paused)??this.pool[0]);v.audio.pause();v.actor=actor;if(!v.pan){v.source=c.createMediaElementSource(v.audio);v.pan=c.createStereoPanner();v.source.connect(v.pan);v.pan.connect(c.destination);}this.spatial(v,camera);v.audio.currentTime=0;v.audio.play().catch(()=>{});}catch{}}
 spatial(v,camera){const p=v.actor.p,eye=camera.position,dx=p.x-eye.x,dy=p.y+1-eye.y,dz=p.z-eye.z,d=Math.hypot(dx,dy,dz);v.audio.volume=.95/(1+d*.075)*Math.max(0,1-d/100);if(v.pan){const e=camera.matrixWorld.elements;v.pan.pan.value=Math.max(-1,Math.min(1,(dx*e[0]+dy*e[1]+dz*e[2])/Math.max(1,d)));}}
 update(camera,enabled){if(!enabled){this.stop();return;}for(const v of this.voices)if(v.actor&&!v.audio.paused)this.spatial(v,camera);}
}
